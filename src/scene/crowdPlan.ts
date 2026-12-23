import { type Mood } from './beatPerformer';

/** Who stands where in the hall and what they do. Kept apart from the drawing (crowd.ts), so that it can be tested. */
export type Kind = 'fan' | 'talker' | 'dancer' | 'barman';
export interface Person {
  /** 0 man, 1 woman. */
  model: number;
  kind: Kind;
  x: number; y: number; z: number; turn: number;
  size: number; wide: number;
  shirt: number; hair: number;
  /** How much of the print on the shirt is left, 0 = a plain one. */
  print: number;
  /** Own number for the order of movements, and how far beside the beat this person is, in beats. */
  seed: number; late: number;
}

/** Podiums of the dancers at the sides of the hall. */
export const PODIUM = { x: 8.3, z: 10.4, radius: 1.25, height: .82 };
/** Middle of the bar and its size against the model. The front faces the stage. */
export const BAR_AT = { z: 17.2, scale: 3.1 };

let seed = 20261223;
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const pick = <A>(list: A[]) => list[Math.floor(random() * list.length)];

// Mostly dark shirts: the hall is dark and the band has to stand out.
const SHIRTS = [0x08090c, 0x0a0a0d, 0x1c0709, 0x0a1226, 0x0c1a12, 0x25160a, 0x1b1c22, 0x24122a, 0x2c2a26];
const HAIR = [0x0b0807, 0x150d08, 0x24140a, 0x3a2412, 0x6b4a22, 0x35100a, 0x14141a];

function person(x: number, z: number, kind: Kind, towards?: [number, number]): Person {
  const [tx, tz] = towards ?? [x * .35, -1];
  const model = random() < .55 ? 0 : 1;
  return {
    model, kind, x, y: 0, z,
    // The models look along +z.
    turn: Math.atan2(tx - x, tz - z) + (random() - .5) * (towards ? .5 : .36),
    size: (model ? 1.02 : 1.09) * (.95 + random() * .11), wide: .95 + random() * .14,
    shirt: pick(SHIRTS), hair: pick(HAIR), print: random() < .55 ? 0 : .25 + random() * .5, seed: Math.floor(random() * 40) + random(), late: (random() - .5) * .16,
  };
}

/** Friends stand together: a loose ring that never lets two of them into each other. */
function group(x: number, z: number, count: number, kind: Kind = 'fan'): Person[] {
  const at: [number, number][] = [];
  for (let tries = 0; at.length < count && tries < 400; tries++) {
    const a = random() * Math.PI * 2, r = (.35 + .33 * Math.sqrt(count)) * Math.sqrt(random()) * (1 + tries / 200);
    const px = x + Math.cos(a) * r * 1.25, pz = z + Math.sin(a) * r;
    if (at.every(([ox, oz]) => Math.hypot(ox - px, oz - pz) > .72)) at.push([px, pz]);
  }
  return at.map(([px, pz]) => person(px, pz, kind, kind === 'talker' ? [x, z] : undefined));
}

export const AUDIENCE: Person[] = [
  // At the barrier, beside the usual picture.
  ...group(-6.9, 4.5, 4), ...group(7, 4.6, 4), ...group(-9.9, 4.9, 4), ...group(10.2, 4.8, 4), ...group(-13.6, 5.2, 3), ...group(14, 5.4, 3),
  // Dark heads at the lower edge of the usual picture, left and right of the highway.
  ...[[-2.25, 5.55], [-2.95, 5.15], [-3.6, 5.75], [2.3, 5.6], [3.05, 5.2], [3.7, 5.65]].map(([x, z]) => person(x, z, 'fan')),
  // The floor.
  ...group(-5.4, 7.2, 4), ...group(5.6, 7.3, 4), ...group(-2.5, 9, 4), ...group(2.7, 9.3, 4), ...group(0, 11.6, 5),
  ...group(-4.4, 12, 4), ...group(4.6, 12.2, 4), ...group(-10.8, 8, 3), ...group(11, 8.1, 3), ...group(-16, 8.4, 3), ...group(16.4, 8.8, 3),
  ...group(-10.4, 12.8, 3), ...group(10.3, 12.9, 3), ...group(16.2, 13, 3, 'talker'), ...group(-16.6, 13.6, 3, 'talker'),
  // At the bar: turned to the counter or to each other.
  ...[[-2, 14.9], [-1.2, 15], [1.1, 14.95], [2.3, 14.9]].map(([x, z]) => person(x, z, 'talker', [x * .55, 17])),
  ...group(-5, 15.4, 2, 'talker'), ...group(5.4, 15.2, 3, 'talker'),
];

export const DANCERS: Person[] = [-1, 1].map((side) => ({
  model: 0, kind: 'dancer', x: side * PODIUM.x, y: PODIUM.height, z: PODIUM.z, turn: Math.atan2(-side * 5, -11),
  size: 1.04, wide: 1, shirt: 0x08090c, hair: side < 0 ? 0x0b0807 : 0x3a0f0a, print: 1, seed: side < 0 ? .1 : 2.6, late: 0,
}));

export const BARMAN: Person = {
  model: 0, kind: 'barman', x: -.75, y: .06, z: BAR_AT.z + .1, turn: Math.PI, size: 1.09, wide: 1, shirt: 0x0a0b10, hair: 0x24140a, print: 0, seed: 3.4, late: 0,
};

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
    calm: ['sway', 'arms', 'sway', 'cheer', 'arms', 'shuffle'],
    lively: ['cheer', 'sway', 'clap', 'bang', 'cheer', 'shuffle', 'jump'],
    wild: ['jump', 'cheer', 'bang', 'jump', 'clap'],
  },
  talker: { still: ['talk', 'wait'], calm: ['talk', 'wait', 'sway'], lively: ['talk', 'sway', 'wait', 'cheer'], wild: ['cheer', 'clap', 'sway'] },
  barman: { still: ['wait', 'talk'], calm: ['wait', 'talk'], lively: ['wait', 'sway', 'talk'], wild: ['sway', 'clap'] },
  dancer: {
    still: ['wait'], calm: ['danceCherish', 'danceTurn', 'danceNight'],
    lively: ['danceNight', 'danceArms', 'danceTurn', 'danceCherish'], wild: ['danceArms', 'danceNight', 'danceTurn'],
  },
};
export const movesFor = (kind: Kind, state: Moment) => MOVES[kind][state];

/** Half time in fast songs, double in very slow ones, so that people keep a human speed. */
export function loopBeats(beats: number, bpm: number): { beats: number; rate: number } {
  const rate = bpm > 148 ? .5 : bpm < 62 ? 2 : 1;
  return { beats: beats / rate, rate };
}
