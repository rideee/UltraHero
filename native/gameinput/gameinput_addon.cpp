// Ultra Hero: odczyt kontrolerów przez GameInput (Windows) dla aplikacji Electron.
//
// Gitary Rock Band 4 / Guitar Hero Live na Xbox One (np. PDP Jaguar przez adapter Xbox) Windows pokazuje
// tylko przez GameInput i Windows.Gaming.Input, a dane dostaje wyłącznie proces z aktywnym oknem.
// Przeglądarka ich nie widzi, a program pomocniczy w tle nie dostaje naciśnięć (autor 2026-12-12).
// Ten moduł działa w głównym procesie aplikacji, który ma okno gry, więc dostaje wszystko.
//
// Moduł N-API bez node-gyp: funkcje napi_* pobieramy z procesu, który nas ładuje (Electron / node.exe).
// Budowanie: native/gameinput/build.cmd (Visual Studio Build Tools, Windows SDK z GameInput.h).
// SPDX-License-Identifier: GPL-3.0-or-later

#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <GameInput.h>
#include <cfgmgr32.h>
#include <cstdio>
#include <mutex>
#include <string>
#include <vector>

// ---------- minimalne N-API ----------
typedef struct napi_env__ *napi_env;
typedef struct napi_value__ *napi_value;
typedef struct napi_callback_info__ *napi_callback_info;
typedef int napi_status;
typedef napi_value (*napi_callback)(napi_env, napi_callback_info);

#define NAPI_FN(ret, name, args) typedef ret(__cdecl *name##_t) args; static name##_t p_##name;
NAPI_FN(napi_status, napi_create_function, (napi_env, const char *, size_t, napi_callback, void *, napi_value *))
NAPI_FN(napi_status, napi_set_named_property, (napi_env, napi_value, const char *, napi_value))
NAPI_FN(napi_status, napi_create_object, (napi_env, napi_value *))
NAPI_FN(napi_status, napi_create_array_with_length, (napi_env, size_t, napi_value *))
NAPI_FN(napi_status, napi_set_element, (napi_env, napi_value, uint32_t, napi_value))
NAPI_FN(napi_status, napi_create_uint32, (napi_env, uint32_t, napi_value *))
NAPI_FN(napi_status, napi_create_double, (napi_env, double, napi_value *))
NAPI_FN(napi_status, napi_create_string_utf8, (napi_env, const char *, size_t, napi_value *))
NAPI_FN(napi_status, napi_get_boolean, (napi_env, bool, napi_value *))
NAPI_FN(napi_status, napi_get_undefined, (napi_env, napi_value *))

template <typename T> static bool load(T &fn, const char *name) {
  fn = reinterpret_cast<T>(GetProcAddress(GetModuleHandleW(nullptr), name));
  return fn != nullptr;
}

static bool loadNapi() {
  return load(p_napi_create_function, "napi_create_function") && load(p_napi_set_named_property, "napi_set_named_property") &&
         load(p_napi_create_object, "napi_create_object") && load(p_napi_create_array_with_length, "napi_create_array_with_length") &&
         load(p_napi_set_element, "napi_set_element") && load(p_napi_create_uint32, "napi_create_uint32") &&
         load(p_napi_create_double, "napi_create_double") && load(p_napi_create_string_utf8, "napi_create_string_utf8") &&
         load(p_napi_get_boolean, "napi_get_boolean") && load(p_napi_get_undefined, "napi_get_undefined");
}

static napi_value str(napi_env env, const std::string &s) {
  napi_value v;
  p_napi_create_string_utf8(env, s.c_str(), s.size(), &v);
  return v;
}
static napi_value num(napi_env env, double d) {
  napi_value v;
  p_napi_create_double(env, d, &v);
  return v;
}
static void set(napi_env env, napi_value obj, const char *key, napi_value v) { p_napi_set_named_property(env, obj, key, v); }

// ---------- GameInput ----------
struct Device {
  IGameInputDevice *dev;
  std::string id;
  std::string name;
  uint16_t vid, pid;
  uint32_t kinds;
  // Czy Windows miał to urządzenie na liście podłączonych (tylko wtedy jego brak coś znaczy).
  bool listed = false;
  bool gone = false;
};

static IGameInput *gi = nullptr;
static GameInputCallbackToken token = 0;
static std::mutex lock;
static std::vector<Device> devices;
static std::string lastError;

static std::string hex(const uint8_t *data, size_t n) {
  static const char *d = "0123456789abcdef";
  std::string s;
  s.reserve(n * 2);
  for (size_t i = 0; i < n; i++) {
    s += d[data[i] >> 4];
    s += d[data[i] & 15];
  }
  return s;
}

static void CALLBACK onDevice(GameInputCallbackToken, void *, IGameInputDevice *device, uint64_t, GameInputDeviceStatus current,
                              GameInputDeviceStatus) {
  const GameInputDeviceInfo *info = device->GetDeviceInfo();
  std::lock_guard<std::mutex> g(lock);
  const std::string id = hex(info->deviceId.value, sizeof(info->deviceId.value));
  for (size_t i = 0; i < devices.size(); i++) {
    if (devices[i].id != id) continue;
    if (!(current & GameInputDeviceConnected)) {
      devices[i].dev->Release();
      devices.erase(devices.begin() + i);
    } else if (devices[i].dev != device) {
      // Ta sama gitara po ponownym włączeniu: liczy się nowy obiekt.
      device->AddRef();
      devices[i].dev->Release();
      devices[i].dev = device;
    }
    return;
  }
  if (!(current & GameInputDeviceConnected)) return;
  Device d{device, id, "", info->vendorId, info->productId, static_cast<uint32_t>(info->supportedInput)};
  if (info->displayName && info->displayName->data) d.name = info->displayName->data;
  device->AddRef();
  devices.push_back(d);
}

// Wyłączona gitara bezprzewodowa (autor 2026-12-26): GameInput potrafi dalej podawać jej ostatni stan, a Windows
// usuwa ją z listy podłączonych urządzeń od razu. Dlatego co pół sekundy sprawdzamy też tę listę.
static std::string presentIds() {
  std::string all;
  for (const char *bus : {"USB", "HID"}) {
    const ULONG flags = CM_GETIDLIST_FILTER_ENUMERATOR | CM_GETIDLIST_FILTER_PRESENT;
    ULONG n = 0;
    if (CM_Get_Device_ID_List_SizeA(&n, bus, flags) != CR_SUCCESS || n < 2) continue;
    std::vector<char> b(n);
    if (CM_Get_Device_ID_ListA(bus, b.data(), n, flags) != CR_SUCCESS) return "";
    for (char &c : b) c = c ? static_cast<char>(toupper(static_cast<unsigned char>(c))) : '\n';
    all.append(b.data(), b.size());
  }
  return all;
}

static void checkPresent() {
  static ULONGLONG next = 0;
  const ULONGLONG now = GetTickCount64();
  if (now < next) return;
  next = now + 500;
  // Pusta lista to nieudany odczyt, a nie komputer bez urządzeń.
  const std::string all = devices.empty() ? "" : presentIds();
  if (all.empty()) return;
  for (Device &d : devices) {
    if (!d.vid) continue;
    char key[24];
    snprintf(key, sizeof key, "VID_%04X&PID_%04X", d.vid, d.pid);
    const bool here = all.find(key) != std::string::npos;
    d.listed = d.listed || here;
    d.gone = d.listed && !here;
  }
}

static bool init() {
  if (gi) return true;
  HRESULT hr = GameInputCreate(&gi);
  if (FAILED(hr)) {
    char b[64];
    snprintf(b, sizeof b, "GameInputCreate 0x%08lx", static_cast<unsigned long>(hr));
    lastError = b;
    gi = nullptr;
    return false;
  }
  hr = gi->RegisterDeviceCallback(nullptr, static_cast<GameInputKind>(0x010FFFFF), GameInputDeviceConnected, GameInputBlockingEnumeration, nullptr,
                                  onDevice, &token);
  if (FAILED(hr)) {
    char b[64];
    snprintf(b, sizeof b, "RegisterDeviceCallback 0x%08lx", static_cast<unsigned long>(hr));
    lastError = b;
  }
  return true;
}

// poll(): lista kontrolerów z bieżącym stanem.
// [{ id, name, vid, pid, kinds, ts, buttons: "0101…", axes: [0..1], switches: [pozycje], raw: "hex" }]
static napi_value poll(napi_env env, napi_callback_info) {
  napi_value out;
  if (!init()) {
    p_napi_create_array_with_length(env, 0, &out);
    return out;
  }
  std::lock_guard<std::mutex> g(lock);
  checkPresent();
  p_napi_create_array_with_length(env, 0, &out);
  uint32_t n = 0;
  for (const Device &d : devices) {
    if (d.gone || !(d.dev->GetDeviceStatus() & GameInputDeviceConnected)) continue;
    napi_value o;
    p_napi_create_object(env, &o);
    set(env, o, "id", str(env, d.id));
    set(env, o, "name", str(env, d.name));
    set(env, o, "vid", num(env, d.vid));
    set(env, o, "pid", num(env, d.pid));
    // Rodzaje wejścia (GameInputKind): zwykły pad ma bit Gamepad 0x40000; takie pomija aplikacja.
    set(env, o, "kinds", num(env, d.kinds));
    IGameInputReading *r = nullptr;
    if (SUCCEEDED(gi->GetCurrentReading(static_cast<GameInputKind>(GameInputKindController | GameInputKindRawDeviceReport), d.dev, &r)) && r) {
      set(env, o, "ts", num(env, static_cast<double>(r->GetTimestamp())));
      const uint32_t nb = r->GetControllerButtonCount();
      bool *b = new bool[nb ? nb : 1];
      r->GetControllerButtonState(nb, b);
      std::string bs(nb, '0');
      for (uint32_t i = 0; i < nb; i++) bs[i] = b[i] ? '1' : '0';
      delete[] b;
      set(env, o, "buttons", str(env, bs));
      const uint32_t na = r->GetControllerAxisCount();
      std::vector<float> a(na ? na : 1);
      r->GetControllerAxisState(na, a.data());
      napi_value axes;
      p_napi_create_array_with_length(env, na, &axes);
      for (uint32_t i = 0; i < na; i++) p_napi_set_element(env, axes, i, num(env, a[i]));
      set(env, o, "axes", axes);
      const uint32_t ns = r->GetControllerSwitchCount();
      std::vector<GameInputSwitchPosition> s(ns ? ns : 1);
      r->GetControllerSwitchState(ns, s.data());
      napi_value sw;
      p_napi_create_array_with_length(env, ns, &sw);
      for (uint32_t i = 0; i < ns; i++) p_napi_set_element(env, sw, i, num(env, s[i]));
      set(env, o, "switches", sw);
      IGameInputRawDeviceReport *raw = nullptr;
      if (r->GetRawReport(&raw) && raw) {
        const size_t sz = raw->GetRawDataSize();
        std::vector<uint8_t> data(sz ? sz : 1);
        raw->GetRawData(sz, data.data());
        set(env, o, "raw", str(env, std::to_string(raw->GetReportInfo()->id) + ":" + hex(data.data(), sz)));
        raw->Release();
      }
      r->Release();
    }
    p_napi_set_element(env, out, n++, o);
  }
  return out;
}

static napi_value status(napi_env env, napi_callback_info) {
  napi_value o;
  p_napi_create_object(env, &o);
  napi_value ok;
  p_napi_get_boolean(env, init(), &ok);
  set(env, o, "ok", ok);
  set(env, o, "error", str(env, lastError));
  return o;
}

extern "C" __declspec(dllexport) int32_t node_api_module_get_api_version_v1() { return 8; }

extern "C" __declspec(dllexport) napi_value napi_register_module_v1(napi_env env, napi_value exports) {
  if (!loadNapi()) return exports;
  napi_value f;
  p_napi_create_function(env, "poll", 4, poll, nullptr, &f);
  set(env, exports, "poll", f);
  p_napi_create_function(env, "status", 6, status, nullptr, &f);
  set(env, exports, "status", f);
  return exports;
}
