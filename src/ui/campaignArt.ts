// Zastępcze obrazki kampanii (0.4.58, docs/kampania.md krok 4): pikselowe, rysowane kodem, do czasu grafik autora (krok 6).
// SPDX-License-Identifier: GPL-3.0-or-later

import { rng } from '../game/campaign';

const W = 96;
const H = 72;
type Rect = (x: number, y: number, w: number, h: number, c: string, o?: number) => void;

function draw(paint: (r: Rect) => void): string {
  let out = '';
  paint((x, y, w, h, c, o) => (out += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"${o != null ? ` opacity="${o.toFixed(2)}"` : ''}/>`));
  return `<svg viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges" aria-hidden="true">${out}</svg>`;
}

const LIGHTS = ['#3ddc5a', '#ff4d5e', '#ffd23f', '#4aa8ff', '#ff9a3c'];
/** Niebo i ściana: od podwórka przez kluby po orbitę. */
const SKY = ['#2b3f5c', '#33203f', '#2a1c48', '#1f2a55', '#27184f', '#1a1d4c', '#141a44', '#05060f'];
const HAIR = ['#14101f', '#1d1730', '#251a2c', '#19213a'];

/** Scena miejsca koncertu: im wyższy poziom (0–7), tym większa scena, więcej świateł i ludzi. */
export function venueArt(tier: number, seed: number, confetti = false): string {
  const rand = rng((seed + tier * 977) >>> 0);
  const half = 14 + tier * 4;
  const cx = W / 2;
  const top = 30 - tier * 3;
  return draw((r) => {
    r(0, 0, W, H, SKY[tier]!);
    // Gwiazdy na dworze i na orbicie.
    if (tier === 0 || tier >= 3) for (let i = 0; i < 10 + tier * 5; i++) r(Math.floor(rand() * W), Math.floor(rand() * 26), 1, 1, '#fff', 0.35 + rand() * 0.5);
    if (tier === 7) {
      r(72, 1, 18, 6, '#2f6fd0');
      r(76, 1, 7, 3, '#58c46a');
    }
    // Rama sceny i tył.
    r(cx - half, top, half * 2, 2, '#5b5487');
    r(cx - half, top, 2, 52 - top, '#5b5487');
    r(cx + half - 2, top, 2, 52 - top, '#5b5487');
    r(cx - half + 2, top + 2, half * 2 - 4, 48 - top, '#0e0b1e');
    if (tier > 1) {
      const sw = half - 4;
      for (let i = 0; i < sw; i += 3) {
        const h = 2 + Math.floor(rand() * (8 + tier));
        r(Math.round(cx - sw / 2) + i, 36 - h, 2, h, LIGHTS[(i / 3) % 5]!, 0.55);
      }
    }
    // Snopy świateł: schodki w dół.
    const lamps = 2 + Math.floor(tier / 2);
    const step = Math.floor((46 - top) / 6);
    for (let i = 0; i < lamps; i++) {
      const x = Math.round(cx - half + 5 + (i * (half * 2 - 12)) / Math.max(1, lamps - 1));
      const c = LIGHTS[(i + tier) % 5]!;
      const dir = x < cx ? 1 : -1;
      for (let s = 0; s < 6; s++) r(x + dir * s - Math.floor(s / 2), top + 4 + s * step, 2 + s, step, c, 0.28);
      r(x - 1, top + 2, 4, 2, c);
    }
    // Zespół: gitara, bas, a na większych scenach także perkusja.
    const man = (x: number, c: string): void => {
      r(x, 38, 3, 3, '#e8b48c');
      r(x, 37, 3, 1, '#6b4630');
      r(x - 1, 41, 5, 5, c);
      r(x - 1, 46, 2, 4, '#3a4a78');
      r(x + 2, 46, 2, 4, '#3a4a78');
    };
    if (tier > 2) {
      man(cx - 1, '#9a55c4');
      r(cx - 6, 44, 4, 5, '#c9c4e6');
      r(cx + 4, 44, 4, 5, '#c9c4e6');
      r(cx - 2, 45, 6, 5, '#ff4d5e');
    }
    man(cx - 12, '#6a62b0');
    r(cx - 15, 43, 8, 1, '#ffb84a');
    r(cx - 12, 42, 4, 3, '#ffb84a');
    man(cx + 10, '#a04a64');
    r(cx + 7, 43, 8, 1, '#4aa8ff');
    r(cx + 9, 42, 4, 3, '#4aa8ff');
    r(cx - half - 1, 50, half * 2 + 2, 3, '#7a5a3c');
    r(cx - half - 1, 53, half * 2 + 2, 2, '#4d3826');
    for (const x of [cx - half - 6, cx + half]) {
      r(x, 40, 6, 15, '#1a1629');
      r(x + 1, 42, 4, 4, '#4b4570');
      r(x + 1, 48, 4, 4, '#4b4570');
    }
    // Publiczność: rzędy głów, część z rękami w górze.
    const rows = 1 + Math.ceil(tier / 3);
    for (let row = 0; row < rows; row++) {
      const y = 64 - (rows - 1 - row) * 4;
      for (let x = (row % 2) * 3 - 1; x < W; x += tier === 0 ? 11 : 7) {
        if (tier === 0 && rand() < 0.25) continue;
        const c = HAIR[Math.floor(rand() * HAIR.length)]!;
        r(x, y, 4, 4, c);
        r(x - 1, y + 4, 6, 8, c);
        if (rand() < 0.35) {
          r(x - 1, y - 4, 1, 8, c);
          r(x + 4, y - 4, 1, 8, c);
        }
      }
    }
    if (confetti) for (let i = 0; i < 60; i++) r(Math.floor(rand() * W), Math.floor(rand() * 60), 1 + (i % 2), 1, LIGHTS[i % 5]!);
  });
}

/** Kontrakt: kartka z tekstem, pieczęć i podpis. */
export function contractArt(seed: number): string {
  const rand = rng(seed >>> 0);
  return draw((r) => {
    r(0, 0, W, H, '#2a1a22');
    for (let y = 0; y < H; y += 9) r(0, y, W, 1, '#1d1118');
    r(23, 7, 54, 62, '#000', 0.4);
    r(20, 4, 54, 62, '#f1e6c8');
    r(20, 4, 54, 2, '#d8c79a');
    r(34, 10, 26, 3, '#8a2d3f');
    for (let i = 0; i < 8; i++) r(26, 18 + i * 4, 20 + Math.floor(rand() * 22), 1, '#8d8064');
    r(26, 60, 20, 1, '#8d8064');
    [0, 2, 4, 1, 3, 5, 2, 4, 1, 3].forEach((p, i) => r(27 + i * 2, 57 - p, 2, 2, '#26357a'));
    // Pieczęć z błyskawicą.
    r(56, 50, 12, 12, '#c8334a');
    r(54, 52, 16, 8, '#c8334a');
    r(62, 51, 3, 3, '#ffd76a');
    r(60, 54, 5, 2, '#ffd76a');
    r(60, 56, 3, 4, '#ffd76a');
    // Kostka i moneta na stole.
    r(4, 50, 10, 6, '#ffb84a');
    r(6, 56, 6, 3, '#ffb84a');
    r(8, 59, 2, 2, '#ffb84a');
    r(82, 14, 8, 10, '#ffd76a');
    r(81, 16, 10, 6, '#ffd76a');
    r(85, 16, 2, 6, '#a8741a');
  });
}

/** Początek trasy: bus zespołu na nocnej drodze. */
export function vanArt(seed: number): string {
  const rand = rng(seed >>> 0);
  return draw((r) => {
    r(0, 0, W, H, '#141433');
    r(0, 26, W, 14, '#33204f');
    for (let i = 0; i < 26; i++) r(Math.floor(rand() * W), Math.floor(rand() * 24), 1, 1, '#fff', 0.4 + rand() * 0.6);
    r(74, 6, 9, 9, '#ffe9a8');
    r(72, 8, 13, 5, '#ffe9a8');
    for (let x = 0; x < W; x += 8) {
      const h = 3 + Math.floor(rand() * 12);
      r(x, 40 - h, 8, h, '#1d1638');
    }
    r(0, 40, W, 32, '#221d33');
    for (let x = 2; x < W; x += 16) r(x, 63, 8, 2, '#ffd23f');
    // Bus ze wzmacniaczem i gitarą na dachu.
    r(24, 24, 12, 6, '#1a1629');
    r(26, 25, 4, 4, '#5b5487');
    r(40, 27, 18, 2, '#a8741a');
    r(54, 25, 8, 5, '#ff4d5e');
    r(16, 30, 56, 22, '#d9502e');
    r(72, 38, 8, 14, '#d9502e');
    r(16, 42, 64, 3, '#ffe9a8');
    r(20, 33, 11, 7, '#8fe3ff');
    r(34, 33, 11, 7, '#8fe3ff');
    r(62, 33, 9, 8, '#8fe3ff');
    r(78, 45, 3, 3, '#fff2b0');
    for (let i = 0; i < 5; i++) r(81 + i * 3, 45 - i, 3, 4 + i * 2, '#fff2b0', 0.4 - i * 0.07);
    for (const x of [25, 62]) {
      r(x, 48, 9, 9, '#0c0a14');
      r(x + 3, 51, 3, 3, '#8d88a8');
    }
    r(10, 49, 4, 2, '#8d88a8', 0.6);
    r(5, 46, 5, 3, '#8d88a8', 0.35);
  });
}
