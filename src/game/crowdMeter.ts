/**
 * Pasek publiczności (autor 2026-12-17, plan 0.5 krok 1): rośnie przy trafieniach, spada przy pudłach.
 * Przy zerze gracz przegrywa (gdy przegrana jest włączona). Wyrozumiały: ze startu ok. 20 pudeł
 * z rzędu, a przy zwykłej grze trzeba trafiać mniej więcej 2 z 3 nut, żeby pasek nie spadał.
 */
import type { Grade } from './judge';

/** Stan paska na starcie utworu i po wskrzeszeniu w kooperacji. */
export const METER_START = 0.7;
export const METER_REVIVE = 0.5;
/** Poniżej tego publiczność gwiżdże, pasek miga. */
export const METER_WARN = 0.25;
export const METER_GAIN: Record<Grade, number> = { perfect: 0.03, good: 0.025, ok: 0.02, miss: 0 };
export const METER_LOSS = { miss: 0.035, overstrum: 0.02 };

export class CrowdMeter {
  value = METER_START;
  /** Pasek doszedł do zera (gracz odpadł / przegrał). */
  failed = false;

  reset(): void {
    this.value = METER_START;
    this.failed = false;
  }

  hit(grade: Grade): void {
    if (this.failed) return;
    this.value = Math.min(1, this.value + METER_GAIN[grade]);
  }

  /** Pudło albo overstrum; zwraca true, gdy pasek właśnie doszedł do zera. */
  miss(kind: 'miss' | 'overstrum'): boolean {
    if (this.failed) return false;
    this.value = Math.max(0, this.value - METER_LOSS[kind]);
    if (this.value > 0) return false;
    this.failed = true;
    return true;
  }

  /** Wskrzeszenie (kooperacja: Ultra innego gracza). */
  revive(): void {
    this.failed = false;
    this.value = Math.max(this.value, METER_REVIVE);
  }

  get warning(): boolean {
    return !this.failed && this.value < METER_WARN;
  }
}
