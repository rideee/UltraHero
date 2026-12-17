import { describe, expect, it } from 'vitest';
import { CrowdMeter, METER_START } from './crowdMeter';

describe('CrowdMeter', () => {
  it('kilka pudeł z rzędu nie kończy utworu', () => {
    const m = new CrowdMeter();
    for (let i = 0; i < 15; i++) expect(m.miss('miss')).toBe(false);
    expect(m.failed).toBe(false);
  });

  it('długa seria pudeł kończy', () => {
    const m = new CrowdMeter();
    let n = 0;
    while (!m.miss('miss')) n++;
    expect(n + 1).toBeGreaterThanOrEqual(20);
    expect(m.failed).toBe(true);
    expect(m.miss('miss')).toBe(false);
  });

  it('dwie z trzech trafionych utrzymują pasek', () => {
    const m = new CrowdMeter();
    for (let i = 0; i < 300; i++) {
      if (i % 3 === 2) m.miss('miss');
      else m.hit('good');
    }
    expect(m.failed).toBe(false);
    expect(m.value).toBeGreaterThanOrEqual(METER_START - 0.05);
  });

  it('połowa trafień powoli prowadzi do przegranej', () => {
    const m = new CrowdMeter();
    for (let i = 0; i < 400 && !m.failed; i++) {
      if (i % 2) m.miss('miss');
      else m.hit('good');
    }
    expect(m.failed).toBe(true);
  });

  it('wskrzeszenie wraca do gry', () => {
    const m = new CrowdMeter();
    while (!m.miss('miss'));
    m.hit('perfect');
    expect(m.value).toBe(0);
    m.revive();
    expect(m.failed).toBe(false);
    expect(m.value).toBe(0.5);
  });
});
