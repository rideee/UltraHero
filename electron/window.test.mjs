import { describe, expect, it } from 'vitest';
import { savedBounds } from './window.mjs';

const main = { x: 0, y: 0, width: 5120, height: 1400 };
const side = { x: -1920, y: 200, width: 1920, height: 1040 };

describe('miejsce okna gry', () => {
  it('wraca tam, gdzie było, także na drugim monitorze', () => {
    const w = { x: -1800, y: 260, width: 1280, height: 720, maximized: false };
    expect(savedBounds(w, [main, side])).toEqual({ x: -1800, y: 260, width: 1280, height: 720 });
  });
  it('odłączony monitor, brak zapisu i śmieci = zwykłe okno', () => {
    expect(savedBounds({ x: -1800, y: 260, width: 1280, height: 720 }, [main])).toBeNull();
    expect(savedBounds(undefined, [main])).toBeNull();
    expect(savedBounds({ x: 0, y: 0, width: 10, height: 5 }, [main])).toBeNull();
  });
});
