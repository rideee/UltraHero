import { type Mood } from './beatPerformer';
import type { CrowdSize } from '../render/quality';

/** Who stands where in the hall and what they do. Kept apart from the drawing (crowd.ts), so that it can be tested. */
export type Kind = 'fan' | 'talker' | 'dancer';
export interface Person {
  /** Index in MODELS. */
  model: number;
  kind: Kind;
  x: number; y: number; z: number; turn: number;
  size: number; wide: number;
  /** Undefined: the hair of the model as it is. */
  hair?: number; shirt: number; trousers: number;
  /** How much of the print on the shirt is left (0 = a plain one) and how much of the colour of the trousers is new. */
  print: number; dye: number;
  /** Tone of the skin, index in TONES. */
  tone: number;
  /** Own number for the order of movements, and how far beside the beat this person is, in beats. */
  seed: number; late: number;
}

/**
 * People made by tools/people.py, files crowd-<name>.glb. `shades`: usual brightness of hair, top and trousers in the
 * texture (the script prints them), so that another colour comes out as bright as it is meant to be.
 * Models with the same `face` never stand side by side.
 */
export const MODELS = [
  { name: 'long', face: 'a', woman: false, shades: [.0355, .0133, .0125] },
  { name: 'rock', face: 'b', woman: false, shades: [.0102, .0079, .0499] },
  { name: 'plaid', face: 'c', woman: false, shades: [.0216, .0693, .0702] },
  { name: 'shirt', face: 'a', woman: false, shades: [.0355, .0656, .0702] },
  { name: 'jacket', face: 'a', woman: false, shades: [.0355, .0146, .0152] },
  { name: 'curly', face: 'd', woman: true, shades: [.0126, .0103, .005] },
  { name: 'goth', face: 'e', woman: true, shades: [.4013, .0102, .0071] },
  { name: 'crop', face: 'f', woman: true, shades: [.014, .0045, .9327] },
  { name: 'blonde', face: 'h', woman: true, shades: [.304, .0023, .1508] },
  { name: 'dancer', face: 'i', woman: true, shades: [.0061, 1, 1] },
  { name: 'dancer2', face: 'h', woman: true, shades: [.304, 1, 1] },
] as const;
/** Shirts with buttons, which can be checked. */
export const CHECKERED: ReadonlySet<string> = new Set(['shirt', 'plaid']);
/** Plainer hair, ragged edges of the clothes: good enough in the depth of the hall, never near the camera (author 2026-12-25). */
export const PLAIN: ReadonlySet<string> = new Set(['plaid', 'shirt']);
export const FRONT = 7;
const FANS = MODELS.filter((m) => !m.name.startsWith('dancer')).length;

/** Podiums of the dancers at the back wall, left and right of the neon sign. */
export const PODIUM = { x: 3.75, z: 17.25, radius: 1.25, height: 1.05 };
export const PILLARS = [-13.2, 13.2].flatMap((x) => [7.6, 13.4].map((z) => [x, z]));

let seed = 20261223;
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const pick = <A>(list: readonly A[]) => list[Math.floor(random() * list.length)];

// Mostly dark clothes: the hall is dark and the band has to stand out.
const SHIRTS = [0x0b0c10, 0x0d0d11, 0x3a0d12, 0x12224a, 0x143021, 0x4a2a12, 0x34363f, 0x3d1c48, 0x5b564c, 0x6e1a1c, 0x1d4a52, 0x8a8782];
const LEATHER = [0x0b0c10, 0x0d0d11, 0x1c100c, 0x14161f, 0x240c0e];
const CHECKED = [0x7a1b1b, 0x1f3f7a, 0x2c5a34, 0x8a5a22, 0x5a5f6b];
const TROUSERS = [0x0c0d11, 0x14161c, 0x182238, 0x1f3154, 0x3a4c6c, 0x2a2c31, 0x2d2a1c, 0x3a2a1e];
// Fair hair takes any colour. Dark hair has no strands to show in a light one, so it stays dark.
const HAIR = [0x24140a, 0x3a2412, 0x6b4a22, 0xa8803f, 0x5a1c0c, 0x7a3312, 0x8a6a48];
const DARK = [0x0b0807, 0x150d08, 0x24140a, 0x2e1a0f, 0x14141a];
const DYED = [0x6a1444, 0x26346a, 0x1a5048, 0x6e1616];
/** They multiply the skin in the texture. */
export const TONES = [[1, 1, 1], [1, 1, 1], [1.04, .97, .92], [.88, .8, .74], [.66, .52, .44], [.42, .31, .26], [.8, .68, .6]] as const;

// Everybody has a turn before anybody comes again, and the same face is never seen twice in one place.
let bag: number[] = [];
const stand: { x: number; z: number; face: string }[] = [];
export const APART = 2.2;
function nextModel(x: number, z: number) {
  const fits = (m: number) => z > FRONT || !PLAIN.has(MODELS[m].name);
  const room = (m: number) => Math.min(APART, ...stand.filter((o) => o.face === MODELS[m].face).map((o) => Math.hypot(o.x - x, o.z - z)));
  const more = () => {
    const all = Array.from({ length: FANS }, (_, i) => i);
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    bag.push(...all);
  };
  // The first in the queue whose face is farthest from its double. When all of them have one near, everybody comes again.
  const choose = () => bag.filter(fits).reduce((a, b) => (room(b) > room(a) ? b : a));
  if (!bag.some(fits)) more();
  let best = choose();
  if (room(best) < APART) { more(); best = choose(); }
  bag.splice(bag.indexOf(best), 1);
  stand.push({ x, z, face: MODELS[best].face });
  return best;
}

function person(x: number, z: number, kind: Kind, towards?: [number, number]): Person {
  const [tx, tz] = towards ?? [x * .35, -1];
  const model = nextModel(x, z), { name, woman, shades } = MODELS[model], fair = shades[0] > .2;
  const buttoned = CHECKERED.has(name), checked = buttoned && random() < .7;
  return {
    model, kind, x, y: 0, z,
    // The models look along +z.
    turn: Math.atan2(tx - x, tz - z) + (random() - .5) * (towards ? .5 : .36),
    size: (woman ? .89 : .955) * (.95 + random() * .1), wide: .93 + random() * .15,
    hair: random() < (fair ? .25 : .6) ? undefined : pick(!fair ? DARK : random() < .16 ? DYED : HAIR), shirt: pick(checked ? CHECKED : name === 'jacket' ? LEATHER : SHIRTS), trousers: pick(TROUSERS),
    print: buttoned ? Number(checked) : random() < .35 ? 0 : .5 + random() * .5, dye: name === 'crop' || random() < .7 ? 1 : 0,
    tone: Math.floor(random() * TONES.length), seed: Math.floor(random() * 40) + random(), late: (random() - .5) * .16,
  };
}

const placed: [number, number][] = [];
const free = (x: number, z: number) => z > 3.6 && z < 18.2 && Math.abs(x) < 20
  && placed.every(([ox, oz]) => Math.hypot(ox - x, oz - z) > .7)
  && PILLARS.every(([px, pz]) => Math.max(Math.abs(x - px), Math.abs(z - pz)) > .7)
  && [-1, 1].every((k) => Math.hypot(x - k * PODIUM.x, z - PODIUM.z) > PODIUM.radius + .5 && Math.max(Math.abs(x - k * (PODIUM.x + PODIUM.radius + .28)), Math.abs(z - PODIUM.z)) > .75);

/** Friends stand together: a loose ring that never lets two of them into each other. */
function group(x: number, z: number, count: number, kind: Kind = 'fan'): Person[] {
  const at: [number, number][] = [];
  for (let tries = 0; at.length < count && tries < 400; tries++) {
    const a = random() * Math.PI * 2, r = (.35 + .33 * Math.sqrt(count)) * Math.sqrt(random()) * (1 + tries / 200);
    const px = x + Math.cos(a) * r * 1.25, pz = z + Math.sin(a) * r;
    if (free(px, pz)) { at.push([px, pz]); placed.push([px, pz]); }
  }
  return at.map(([px, pz]) => person(px, pz, kind, kind === 'talker' ? [x, z] : undefined));
}

export const AUDIENCE: Person[] = [
  // Dark heads at the lower edge of the usual picture, left and right of the highway.
  ...[[-2.25, 5.55], [-2.95, 5.15], [-3.6, 5.75], [2.3, 5.6], [3.05, 5.2], [3.7, 5.65]].map(([x, z]) => { placed.push([x, z]); return person(x, z, 'fan'); }),
  // At the barrier, beside the usual picture.
  ...group(-6.9, 4.5, 4), ...group(7, 4.6, 4), ...group(-9.9, 4.9, 4), ...group(10.2, 4.8, 4), ...group(-13.6, 5.2, 4), ...group(14, 5.4, 4), ...group(-17.4, 5.4, 3), ...group(17.6, 5.6, 3),
  // The floor.
  ...group(-5.4, 7.2, 4), ...group(5.6, 7.3, 4), ...group(-8.4, 7.6, 4), ...group(8.6, 7.4, 4), ...group(-2.5, 9, 4), ...group(2.7, 9.3, 4), ...group(0, 11.6, 5),
  ...group(-6, 9.9, 4), ...group(6.2, 10, 4), ...group(-4.2, 12.2, 5), ...group(4.4, 12.3, 5), ...group(-9.2, 10.8, 4), ...group(9.3, 11, 4),
  ...group(-11, 8.2, 3), ...group(11.2, 8.1, 3), ...group(-16, 8.6, 4), ...group(16.4, 8.8, 4), ...group(-16.8, 11.2, 3, 'talker'), ...group(17, 11.4, 3, 'talker'),
  ...group(-10.6, 13.2, 4), ...group(10.5, 13.3, 4), ...group(16.4, 14.2, 3, 'talker'), ...group(-16.6, 14.4, 3, 'talker'),
  // Where the bar was: around the podiums and under the sign.
  ...group(-1.9, 14.5, 5), ...group(1.9, 14.7, 5), ...group(0, 16.8, 3, 'talker'), ...group(-6.8, 15, 4), ...group(7, 15.1, 4),
  ...group(-9.6, 16.4, 3, 'talker'), ...group(9.9, 16.3, 3, 'talker'), ...group(-13.4, 16.5, 3), ...group(13.3, 16.6, 3),
];

export const DANCERS: Person[] = [-1, 1].map((side) => ({
  model: FANS + (side < 0 ? 0 : 1), kind: 'dancer', x: side * PODIUM.x, y: PODIUM.height, z: PODIUM.z, turn: Math.atan2(-side * 2, -17),
  size: .92, wide: 1, shirt: 0, trousers: 0, print: 1, dye: 0, tone: 0, seed: side < 0 ? .1 : 2.6, late: 0,
}));

/** Half of the hall is every other one, but the dark heads in the usual picture always stay. */
const HALF = new Set(AUDIENCE.filter((_, i) => i < 6 || i % 2));
export function present(p: Person, crowd: CrowdSize, dancers: boolean): boolean {
  if (p.kind === 'dancer') return dancers;
  return crowd === 'full' || (crowd === 'half' ? HALF.has(p) : crowd === 'front' && p.z < 6.3);
}

/** `still`: no music or a crowd that has had enough. */
export type Moment = 'still' | 'calm' | 'lively' | 'wild';

export function moment(waiting: boolean, mood: Mood, bpm: number): Moment {
  if (waiting || mood.energy < .1) return 'still';
  if (mood.ultra || mood.solo) return 'wild';
  return mood.energy < .3 || bpm < 96 ? 'calm' : 'lively';
}

const MOVES: Record<Kind, Record<Moment, string[]>> = {
  fan: {
    still: ['wait', 'wait', 'talk'],
    calm: ['sway', 'reach', 'sway', 'arms', 'clap', 'cheer'],
    lively: ['cheer', 'sway', 'clap', 'bang', 'reach', 'cheer', 'arms', 'jump'],
    wild: ['jump', 'cheer', 'applaud', 'reach', 'bang', 'jump'],
  },
  talker: { still: ['talk', 'wait'], calm: ['talk', 'wait', 'sway'], lively: ['talk', 'sway', 'wait', 'cheer'], wild: ['cheer', 'applaud', 'sway'] },
  dancer: {
    still: ['wait'], calm: ['danceCherish', 'danceTurn', 'danceNight'],
    lively: ['danceNight', 'danceArms', 'danceTurn', 'danceCherish'], wild: ['danceArms', 'danceNight', 'danceTurn'],
  },
};
/** Dancers work also when the hall is bored, only slower (author 2026-12-23). They rest when there is no music. */
export const tired = (kind: Kind, state: Moment, waiting: boolean): boolean => kind === 'dancer' && state === 'still' && !waiting;

export const movesFor = (kind: Kind, state: Moment) => MOVES[kind][state];

/** Shape of a person seen from `far` metres: 0 the full one, 3 the lightest (dancers have three). `detail` is what the graphics card can take. */
// 0.6.10: nearer than before (9 and 17 m). Triangles smaller than a pixel took half of the time of the card in the shots from behind the band.
export const shapeAt = (far: number, detail: number, dancer: boolean) => dancer ? (detail < 1 || far > 12 ? 1 : 0) : far < 4.6 * detail ? 0 : far < 7.5 * detail ? 1 : far < 12.5 * detail ? 2 : 3;
// 0.6.13: the shape for 10 m had so few triangles in the arms that a bent elbow was a sharp corner. A finer one there, a fourth and lighter one behind it.

/** Takes detail away from the hall when pictures come slower than 45 a second for a few seconds in a row. */
export class DetailGuard {
  value = 1;
  private mean = 0;
  private slow = 0;

  frame(dt: number) {
    // Loading, another tab: says nothing about the graphics card.
    if (dt <= 0 || dt > .2) return;
    this.mean += (dt - this.mean) * .05;
    this.slow = this.mean > 1 / 45 ? this.slow + dt : 0;
    if (this.slow > 4 && this.value > 0) { this.value -= .5; this.slow = 0; this.mean = 0; }
  }
}

/** Half time in fast songs, double in very slow ones, so that people keep a human speed. `slow`: a tired dancer. */
export function loopBeats(beats: number, bpm: number, slow = false): { beats: number; rate: number } {
  let rate = bpm > 148 ? .5 : bpm < 62 ? 2 : 1;
  if (slow) rate *= bpm * rate >= 80 ? 1 / 2 : 2 / 3;
  return { beats: beats / rate, rate };
}
