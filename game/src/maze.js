// Maze generation and route-finding. A garden is a grid of cells; each cell
// carries a wall bitmask (N=1, E=2, S=4, W=8). Generation carves a spanning
// tree with a recursive backtracker, then braids loops open so a sealed wake
// is a commitment the player chose, never a coin flip.

import { makeRng } from './random.js';

export const DIRS = [
  { name: 'north', dx: 0, dy: -1, bit: 1, opposite: 4 },
  { name: 'east',  dx: 1, dy: 0,  bit: 2, opposite: 8 },
  { name: 'south', dx: 0, dy: 1,  bit: 4, opposite: 1 },
  { name: 'west',  dx: -1, dy: 0, bit: 8, opposite: 2 },
];

export function cellKey(x, y) { return x + ',' + y; }
export function parseKey(key) {
  const comma = key.indexOf(',');
  return { x: Number(key.slice(0, comma)), y: Number(key.slice(comma + 1)) };
}

export function generateGarden(spec, seed) {
  const rng = makeRng(seed);
  const { w, h } = spec;
  const walls = new Uint8Array(w * h).fill(15);
  const seen = new Uint8Array(w * h);
  const at = (x, y) => y * w + x;

  // Recursive backtracker, iterative so big gardens never blow the stack.
  const stack = [{ x: 0, y: h - 1 }];
  seen[at(0, h - 1)] = 1;
  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const options = [];
    for (const d of DIRS) {
      const nx = cur.x + d.dx, ny = cur.y + d.dy;
      if (nx >= 0 && ny >= 0 && nx < w && ny < h && !seen[at(nx, ny)]) options.push(d);
    }
    if (options.length === 0) { stack.pop(); continue; }
    const d = options[rng.int(options.length)];
    const nx = cur.x + d.dx, ny = cur.y + d.dy;
    walls[at(cur.x, cur.y)] &= ~d.bit;
    walls[at(nx, ny)] &= ~d.opposite;
    seen[at(nx, ny)] = 1;
    stack.push({ x: nx, y: ny });
  }

  const garden = {
    w, h, walls,
    start: { x: 0, y: h - 1 },
    gate: { x: w - 1, y: 0 },
    seed,
  };

  // Braid: open extra walls at dead ends so loops exist to escape through.
  const deadEnds = listDeadEnds(garden);
  rng.shuffle(deadEnds);
  const toOpen = Math.floor(deadEnds.length * spec.braid);
  let opened = 0;
  for (const cell of deadEnds) {
    if (opened >= toOpen) break;
    const walled = DIRS.filter((d) => {
      const nx = cell.x + d.dx, ny = cell.y + d.dy;
      return nx >= 0 && ny >= 0 && nx < w && ny < h && (walls[at(cell.x, cell.y)] & d.bit);
    });
    if (walled.length === 0) continue;
    const d = walled[rng.int(walled.length)];
    walls[at(cell.x, cell.y)] &= ~d.bit;
    walls[at(cell.x + d.dx, cell.y + d.dy)] &= ~d.opposite;
    opened++;
  }

  garden.solution = findPath(garden, garden.start, garden.gate, null);
  garden.seeds = placeMoonseeds(garden, spec.seeds, rng.derive('seeds'));
  garden.par = Math.max(12, Math.round(garden.solution.length * 0.62));
  return garden;
}

export function openNeighbours(garden, x, y, sealed) {
  const out = [];
  const mask = garden.walls[y * garden.w + x];
  for (const d of DIRS) {
    if (mask & d.bit) continue;
    const nx = x + d.dx, ny = y + d.dy;
    if (nx < 0 || ny < 0 || nx >= garden.w || ny >= garden.h) continue;
    if (sealed && sealed.has(cellKey(nx, ny))) continue;
    out.push({ x: nx, y: ny, dir: d });
  }
  return out;
}

export function degreeOf(garden, x, y) {
  const mask = garden.walls[y * garden.w + x];
  let degree = 0;
  for (const d of DIRS) if (!(mask & d.bit)) degree++;
  return degree;
}

export function listDeadEnds(garden) {
  const out = [];
  for (let y = 0; y < garden.h; y++) {
    for (let x = 0; x < garden.w; x++) {
      if (degreeOf(garden, x, y) === 1) out.push({ x, y });
    }
  }
  return out;
}

// Breadth-first route from one cell to another, honouring walls and seals.
// Returns the list of cells to step onto, or null when the hedge says no.
export function findPath(garden, from, to, sealed) {
  const prev = new Map();
  const queue = [{ x: from.x, y: from.y }];
  prev.set(cellKey(from.x, from.y), null);
  while (queue.length > 0) {
    const cur = queue.shift();
    if (cur.x === to.x && cur.y === to.y) {
      const path = [];
      let key = cellKey(cur.x, cur.y);
      while (key && key !== cellKey(from.x, from.y)) {
        path.unshift(parseKey(key));
        key = prev.get(key);
      }
      return path;
    }
    for (const n of openNeighbours(garden, cur.x, cur.y, sealed)) {
      const key = cellKey(n.x, n.y);
      if (!prev.has(key)) {
        prev.set(key, cellKey(cur.x, cur.y));
        queue.push(n);
      }
    }
  }
  return null;
}

export function distanceField(garden, from) {
  const dist = new Map([[cellKey(from.x, from.y), 0]]);
  const queue = [{ x: from.x, y: from.y }];
  while (queue.length > 0) {
    const cur = queue.shift();
    const d = dist.get(cellKey(cur.x, cur.y));
    for (const n of openNeighbours(garden, cur.x, cur.y, null)) {
      const key = cellKey(n.x, n.y);
      if (!dist.has(key)) {
        dist.set(key, d + 1);
        queue.push(n);
      }
    }
  }
  return dist;
}

// Moonseeds wait where the walking is worst: dead ends first, far from the
// start, never on the solution's doorstep if the garden can help it.
function placeMoonseeds(garden, count, rng) {
  const dist = distanceField(garden, garden.start);
  const onSolution = new Set(garden.solution.map((c) => cellKey(c.x, c.y)));
  const candidates = [];
  for (let y = 0; y < garden.h; y++) {
    for (let x = 0; x < garden.w; x++) {
      if ((x === garden.start.x && y === garden.start.y) ||
          (x === garden.gate.x && y === garden.gate.y)) continue;
      const d = dist.get(cellKey(x, y)) || 0;
      if (d < 4) continue;
      candidates.push({
        x, y, d,
        deadEnd: degreeOf(garden, x, y) === 1,
        onSolution: onSolution.has(cellKey(x, y)),
        jitter: rng.float(),
      });
    }
  }
  candidates.sort((a, b) => {
    const score = (c) => (c.deadEnd ? 100 : 0) + (c.onSolution ? -40 : 0) + c.d + c.jitter * 6;
    return score(b) - score(a);
  });
  const chosen = [];
  for (const c of candidates) {
    if (chosen.length >= count) break;
    if (chosen.some((s) => Math.abs(s.x - c.x) + Math.abs(s.y - c.y) < 3)) continue;
    chosen.push({ x: c.x, y: c.y, taken: false });
  }
  // A small garden may not offer spaced candidates; fill from what remains.
  for (const c of candidates) {
    if (chosen.length >= count) break;
    if (!chosen.some((s) => s.x === c.x && s.y === c.y)) {
      chosen.push({ x: c.x, y: c.y, taken: false });
    }
  }
  return chosen;
}
