// objects.js — lays out a plate's population and chooses where the mirror
// lies. A difference is one object plus one mutation; both panels share the
// same object list, so click coordinates are identical on A and B.

import { mulberry32, range, shuffled } from './rng.js';
import { PANEL_W, PANEL_H } from './plates.js';

// Mutation vocabulary. `label` is what the game tells the player on a find.
export const MUTATIONS = {
  recolour: 'changed colour',
  vanish: 'vanished from the mirror',
  appear: 'appeared only in the mirror',
  shrink: 'shrank in the mirror',
  grow: 'grew in the mirror',
  flip: 'faces the other way',
  tilt: 'leans in the mirror',
  pattern: 'gained a pattern',
  dark: 'its light went out',
};

// Flying / swimming kinds live higher on the plate; the rest stand on ground.
const AIRBORNE = new Set(['gull', 'kite', 'star', 'fish', 'lantern']);
const TALL = new Set(['lighthouse', 'pagoda', 'windmill', 'clock', 'gate', 'palm', 'blossomTree', 'roundTree', 'pine']);
// Things that must never float in the sky row, and things that belong on
// water / the ground plane rather than the skyline row.
const GROUND_ONLY = new Set(['boat', 'sail', 'buoy', 'crate', 'barrel', 'pumpkin', 'book',
  'mushroom', 'shell', 'starfish', 'coral', 'kelp', 'sunflower', 'flower', 'cactus',
  'snowman', 'telescope', 'stall', 'tent', 'igloo', 'sign', 'umbrella', 'house']);
const WATER_ONLY = new Set(['boat', 'sail', 'buoy']);

const SKYLINE = new Set(['house', 'stall', 'tent', 'igloo', 'pagoda', 'gate', 'clock',
  'windmill', 'lighthouse', 'lamp', 'lantern', 'sign', 'roundTree', 'pine', 'blossomTree', 'palm']);

/** Sprite kinds allowed on a given stage row (0 sky … 3 foreground). */
function kindsForRow(plate, row) {
  const kinds = plate.kinds;
  let pool;
  if (row === 0) pool = kinds.filter((k) => AIRBORNE.has(k) && !GROUND_ONLY.has(k));
  else if (row === 1) pool = kinds.filter((k) => AIRBORNE.has(k) || TALL.has(k) || SKYLINE.has(k));
  else pool = kinds.filter((k) => !AIRBORNE.has(k) || k === 'fish' || k === 'lantern');
  if (row === 0 && pool.length === 0) pool = ['kite', 'star', 'lantern'];
  return pool.length ? pool : kinds.filter((k) => !WATER_ONLY.has(k));
}

/**
 * Build the object population for a plate.
 * Returns { objects, differences } where each difference is
 * { id, objectId, x, y, r, mutation, kind } in panel coordinates.
 */
export function buildPlateLayout(plate) {
  const rng = mulberry32(plate.seed);
  const objects = [];

  // A jittered 6x4 stage grid keeps objects readable and spread out, the way
  // a real spot-the-difference illustrator composes a page.
  const cols = 6, rows = 4;
  let id = 0;
  const rowY = [138, 292, 428, 532];
  for (let row = 0; row < rows; row++) {
    const pool = kindsForRow(plate, row);
    for (let col = 0; col < cols; col++) {
      const kind = pool[(col + row * 3) % pool.length];
      const cellW = PANEL_W / cols;
      let x = col * cellW + cellW / 2 + range(rng, -24, 24);
      let y = rowY[row] + range(rng, -16, 16);
      if (AIRBORNE.has(kind) && row === 0) y -= range(rng, 4, 26);
      const base = TALL.has(kind) ? range(rng, 42, 54) : range(rng, 27, 40);
      const scaleByRow = 0.84 + row * 0.11; // nearer rows stand taller
      objects.push({
        id: id++, kind, x, y,
        r: base * scaleByRow,
        colour: Math.floor(rng() * plate.palette.length),
        flip: rng() < 0.5 ? -1 : 1,
        tilt: range(rng, -0.05, 0.05),
        variant: Math.floor(rng() * 4),
        row,
      });
    }
  }

  // A deco layer of small identical details (flowers, shells, candles…)
  // fills the plate the way an illustrator fills a page; deco never hosts
  // a difference, so every lie stays on a readable main object.
  const decoKinds = plate.kinds.filter((k) =>
    ['flower', 'shell', 'candle', 'star', 'lantern', 'mushroom', 'crystal', 'sunflower'].includes(k));
  if (decoKinds.length) {
    for (let i = 0; i < 16; i++) {
      objects.push({
        id: id++,
        kind: decoKinds[i % decoKinds.length],
        x: range(rng, 36, PANEL_W - 36),
        y: range(rng, 96, PANEL_H - 36),
        r: range(rng, 11, 19),
        colour: Math.floor(rng() * plate.palette.length),
        flip: rng() < 0.5 ? -1 : 1,
        tilt: range(rng, -0.08, 0.08),
        variant: Math.floor(rng() * 4),
        row: 1, deco: true,
      });
    }
  }

  // Two landmark anchors, larger, left-of-centre and right-of-centre, so each
  // plate has a focal point worth studying.
  const tallKinds = plate.kinds.filter((k) => TALL.has(k));
  const skylineKinds = plate.kinds.filter((k) => SKYLINE.has(k) && !TALL.has(k));
  const landmarkA = tallKinds[0] || skylineKinds[0];
  const landmarkB = tallKinds.find((k) => k !== landmarkA) || skylineKinds.find((k) => k !== landmarkA);
  if (landmarkA) {
    objects.push({ id: id++, kind: landmarkA, x: 150, y: 330, r: 72,
      colour: 0, flip: 1, tilt: 0, variant: 1, row: 2, landmark: true });
  }
  if (landmarkB) {
    objects.push({ id: id++, kind: landmarkB, x: 618, y: 330, r: 62,
      colour: 1 % plate.palette.length, flip: -1, tilt: 0, variant: 2, row: 2, landmark: true });
  }

  // Choose difference hosts: well spread (min distance), mixed sizes.
  const candidates = shuffled(rng, objects.filter((o) => !o.deco));
  const hosts = [];
  for (const obj of candidates) {
    if (hosts.length >= plate.diffs) break;
    if (hosts.every((h) => Math.hypot(h.x - obj.x, h.y - obj.y) > 118)) hosts.push(obj);
  }
  for (const obj of candidates) { // relax spacing if the plate is crowded
    if (hosts.length >= plate.diffs) break;
    if (!hosts.includes(obj)) hosts.push(obj);
  }

  // Assign mutations by object size so every lie is fair: big things change
  // colour/light/pattern; small things may vanish or appear.
  const bigCycle = ['recolour', 'dark', 'pattern', 'flip', 'tilt', 'shrink'];
  const smallCycle = ['vanish', 'appear', 'recolour', 'grow', 'flip', 'pattern'];
  let bi = 0, si = 0;
  const differences = hosts.map((obj, i) => {
    const big = obj.r >= 37;
    let mutation = big ? bigCycle[bi++ % bigCycle.length] : smallCycle[si++ % smallCycle.length];
    if (mutation === 'dark' && !['lantern', 'lamp', 'candle', 'house', 'clock', 'stall', 'tent', 'igloo'].includes(obj.kind)) {
      mutation = 'recolour';
    }
    if (mutation === 'flip' && ['house', 'stall', 'igloo', 'clock', 'pagoda', 'gate'].includes(obj.kind)) {
      mutation = 'pattern';
    }
    return {
      id: i, objectId: obj.id, kind: obj.kind,
      x: obj.x, y: obj.y, r: Math.max(34, obj.r + 16),
      mutation,
    };
  });

  return { objects, differences };
}

/** The mutation (if any) the mirror applies to this object. */
export function mutationFor(differences, objectId) {
  const d = differences.find((diff) => diff.objectId === objectId);
  return d ? d.mutation : null;
}
