/**
 * Gitary PS4 i PS5 przez WebHID (0.6.3): zwykłe API pada pokazuje ich progi i strum, ale nie whammy i przechył.
 * Aplikacja ma zgodę od razu, w Chrome i Edge gracz raz wybiera gitarę z listy przeglądarki.
 * Bez WebHID (Firefox, strona bez HTTPS) gitara działa dalej przez zwykłe API.
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { guitarByIds, guitarPad, KNOWN_GUITARS, psState, type GuitarModel } from './knownGuitars';

interface HidDevice extends EventTarget {
  opened: boolean;
  vendorId: number;
  productId: number;
  open(): Promise<void>;
}
interface Hid extends EventTarget {
  getDevices(): Promise<HidDevice[]>;
  requestDevice(o: { filters: { vendorId: number; productId: number }[] }): Promise<HidDevice[]>;
}
type HidEvent = Event & { device: HidDevice; reportId: number; data: DataView };

const FIRST_INDEX = 32;
const hid = (): Hid | undefined => (navigator as unknown as { hid?: Hid }).hid;
const live = new Map<HidDevice, { model: GuitarModel; index: number; pad: Gamepad; raw: string }>();
let keys = new Set<string>();

const hidModel = (d: HidDevice) => {
  const m = guitarByIds(d.vendorId, d.productId);
  return m?.kind === 'ps4' || m?.kind === 'ps5' ? m : null;
};

async function attach(d: HidDevice): Promise<boolean> {
  const model = hidModel(d);
  if (!model) return false;
  if (live.has(d)) return true;
  try {
    if (!d.opened) await d.open();
  } catch {
    return false; // zajęta przez inny program: zostaje zwykłe API pada
  }
  const used = new Set([...live.values()].map((x) => x.index));
  let index = FIRST_INDEX;
  while (used.has(index)) index++;
  d.addEventListener('inputreport', (ev) => {
    const e = ev as HidEvent;
    if (e.reportId !== 1) return;
    const bytes = new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength);
    const s = psState(model.kind as 'ps4' | 'ps5', bytes, model.stick);
    if (!s) return;
    const id = `${model.name} Guitar (WebHID, Vendor: ${model.key.slice(0, 4)} Product: ${model.key.slice(5)})`;
    // Pad z WebHID zastępuje pad przeglądarki dopiero, gdy naprawdę przysyła dane.
    live.set(d, { model, index, pad: guitarPad(s, { id, index, timestamp: e.timeStamp }), raw: `1:${[...bytes.slice(0, 48)].map((x) => x.toString(16).padStart(2, '0')).join('')}` });
    if (!keys.has(model.key)) keys = new Set(keys).add(model.key);
  });
  return true;
}

export const hidAvailable = (): boolean => !!hid();
export const hidPads = (): Gamepad[] => [...live.values()].map((x) => x.pad);
export const hidGuitarKeys = (): Set<string> => keys;
export const hidRaw = (): string[] => [...live.values()].map((x) => x.raw);

/** Podłącza gitary, na które gra ma już zgodę. */
export function startHidGuitars(): void {
  const h = hid();
  if (!h) return;
  h.addEventListener('connect', (e) => void attach((e as HidEvent).device));
  h.addEventListener('disconnect', (e) => {
    live.delete((e as HidEvent).device);
    keys = new Set([...live.values()].map((x) => x.model.key));
  });
  void h.getDevices().then((list) => list.forEach((d) => void attach(d)), () => undefined);
}

/** Prośba o gitarę PS4 / PS5 (musi iść z naciśnięcia klawisza albo myszy). */
export async function requestHidGuitar(): Promise<boolean> {
  const filters = KNOWN_GUITARS.filter((g) => g.kind === 'ps4' || g.kind === 'ps5').map((g) => ({ vendorId: parseInt(g.key.slice(0, 4), 16), productId: parseInt(g.key.slice(5), 16) }));
  try {
    const list = (await hid()?.requestDevice({ filters })) ?? [];
    return (await Promise.all(list.map(attach))).some(Boolean);
  } catch {
    return false;
  }
}
