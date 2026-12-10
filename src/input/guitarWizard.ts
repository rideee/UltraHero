/**
 * Kreator gitary USB (autor 2026-12-10, 0.3): gra prosi po kolei o każdy próg, strum, whammy, Ultra i Start,
 * a sama rozpoznaje, co gitara zgłosiła: przycisk, oś (z kierunkiem i spoczynkiem) albo przełącznik kierunków.
 * Tu jest czysta logika (testy bez gitary); ekran to `ControlsScreen` w `settingsScreen.ts`.
 *
 * Gitary w przeglądarce widać jako pady, ale każdy model zgłasza się inaczej: gitary Xbox 360 jak zwykły pad
 * (progi A B Y X LB, strum na krzyżaku, whammy na osi prawej gałki, przechył na drugiej osi), gitary PS3/Wii
 * i część adapterów przez DirectInput (progi jako dowolne przyciski, strum na przełączniku kierunków jako osi).
 */
import { AXIS_FULL, AXIS_HALF, GAME_ACTIONS, HAT, hatPosition, type Bindings, type GameAction, type PadLike } from './input';

/** Kolejność kroków kreatora. */
export const WIZARD_STEPS: GameAction[] = ['fret0', 'fret1', 'fret2', 'fret3', 'fret4', 'strumDown', 'strumUp', 'whammy', 'ultra', 'pause'];

/** Stan spoczynku pada: przyciski zawsze puszczone, osie takie, jak w chwili startu kreatora. */
export interface PadRest {
  axes: number[];
}

export function restOf(gp: PadLike): PadRest {
  return { axes: [...gp.axes] };
}

const isHatFree = (v: number) => v > 1.05;

/**
 * Co gracz właśnie zrobił na padzie względem spoczynku: kod do przypisania albo null. Wygrywa największa zmiana;
 * przycisk liczy się jako pełna zmiana.
 */
export function detectInput(rest: PadRest, gp: PadLike): number | null {
  let best: { code: number; amount: number } | null = null;
  const offer = (code: number, amount: number) => {
    if (!best || amount > best.amount) best = { code, amount };
  };
  gp.buttons.forEach((b, i) => {
    if (b.pressed || b.value > 0.5) offer(i, 1 + b.value);
  });
  gp.axes.forEach((v, a) => {
    const r = rest.axes[a] ?? 0;
    if (isHatFree(r)) {
      // Przełącznik kierunków: liczą się tylko cztery główne kierunki (skos czeka na wyraźny ruch).
      const pos = hatPosition(v);
      const dir = pos === null ? -1 : [0, -1, 3, -1, 1, -1, 2, -1][pos];
      if (dir >= 0) offer(HAT + a * 4 + dir, 1.5);
      return;
    }
    if (Math.abs(v) > 1.05) return;
    const diff = v - r;
    if (Math.abs(diff) < 0.6) return;
    const plus = diff > 0;
    // Oś w spoczynku na przeciwnym końcu (whammy): cały zakres, inaczej wychylenie od środka.
    const full = Math.abs(r) > 0.8 && r > 0 !== plus;
    offer((full ? AXIS_FULL : AXIS_HALF) + a * 2 + (plus ? 1 : 0), Math.abs(diff));
  });
  return (best as { code: number } | null)?.code ?? null;
}

/** Czy pad wrócił do spoczynku (wszystko puszczone), zanim kreator poprosi o następną rzecz. */
export function isAtRest(rest: PadRest, gp: PadLike): boolean {
  if (gp.buttons.some((b) => b.pressed || b.value > 0.3)) return false;
  return gp.axes.every((v, a) => {
    const r = rest.axes[a] ?? 0;
    return isHatFree(r) ? isHatFree(v) : Math.abs(v - r) < 0.35;
  });
}

/**
 * Wynik kreatora → przypisania pada profilu. Rozpoznane akcje dostają swój kod. Akcje pominięte zostają przy
 * dawnych przyciskach, ale bez gałek i osi (na gitarze to whammy i przechył, nie strum) i bez kodów zajętych
 * przez gitarę (np. Y = żółty próg zamiast dawnego Ultra).
 */
export function applyWizard(bindings: Bindings, found: Partial<Record<GameAction, number>>): void {
  const used = new Set(Object.values(found));
  for (const a of GAME_ACTIONS) {
    const code = found[a];
    bindings.gamepad[a] = code !== undefined ? [code] : bindings.gamepad[a].filter((c) => c < 100 && !used.has(c));
  }
}
