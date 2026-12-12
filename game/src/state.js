// Game state and the rules of the sealing hedge. Every step grows a wall
// behind you: the cell you leave seals shut, and there is no backtracking
// unless the shears say otherwise.

import { GARDENS, FEATS } from './config.js';
import { generateGarden, findPath, openNeighbours, cellKey, DIRS } from './maze.js';
import { seedFromText } from './random.js';

const SAVE_KEY = 'hedgebound-ledger-v1';

export function freshLedger() {
  return {
    unlocked: 1,               // gardens open to walk
    medals: {},                // garden index -> 1 bronze, 2 silver, 3 gold
    bestTimes: {},
    stats: {
      seals: 0, seeds: 0, gardens: 0, uncutClears: 0, cleanClears: 0,
      flares: 0, pings: 0, underPar: 0, golds: 0, traps: 0, comebacks: 0,
    },
    featsDone: [],
    muted: false,
  };
}

export function loadLedger() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return freshLedger();
    const parsed = JSON.parse(raw);
    const base = freshLedger();
    return { ...base, ...parsed, stats: { ...base.stats, ...(parsed.stats || {}) } };
  } catch {
    return freshLedger();
  }
}

export function saveLedger(ledger) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(ledger)); } catch { /* hosted pages may refuse */ }
}

export class Game {
  constructor(runSeed) {
    this.runSeed = runSeed;
    this.ledger = loadLedger();
    this.mode = 'play';        // play | won | trapped | paused
    this.events = [];          // {type, ...} drained by render/audio each frame
    this.startGarden(0);
  }

  gardenSeed(index) {
    return seedFromText('hedgebound:' + this.runSeed + ':' + index);
  }

  startGarden(index) {
    this.gardenIndex = index;
    this.spec = GARDENS[index];
    this.garden = generateGarden(this.spec, this.gardenSeed(index));
    this.player = { x: this.garden.start.x, y: this.garden.start.y };
    this.facing = 'east';
    this.sealed = new Set();
    this.sealBornAt = new Map();       // cellKey -> clock time the seal sprouted
    this.explored = new Set();
    this.steps = 0;
    this.sealsGrown = 0;
    this.seedsGot = 0;
    this.shears = this.spec.shears;
    this.flares = this.spec.flares;
    this.pings = this.spec.pings;
    this.shearsUsed = 0;
    this.trappedThisGarden = false;
    this.clock = 0;                     // seconds since the garden opened
    this.runTime = 0;                   // seconds since the first step
    this.started = false;
    this.mode = 'play';
    this.route = [];                    // click-to-walk queue of cells
    this.banner = null;                 // {title, sub, until}
    this.story = 'Wren steps in. The hedge is already listening.';
    this.flareUntil = -1;
    this.pingUntil = -1;
    this.tutorial = index === 0;
    this.result = null;
    this.revealAround(this.player.x, this.player.y, 2.3);
    this.showBanner('GARDEN ' + (index + 1) + ' — ' + this.spec.name.toUpperCase(),
      'Every step grows a wall behind you. Reach the golden gate.', 4.2);
  }

  get exploredPct() {
    return Math.round((100 * this.explored.size) / (this.garden.w * this.garden.h));
  }

  get gateSteps() {
    const path = findPath(this.garden, this.player, this.garden.gate, this.sealed);
    return path ? path.length : -1;
  }

  showBanner(title, sub, seconds) {
    this.banner = { title, sub, until: this.clock + seconds };
  }

  emit(type, data) {
    this.events.push({ type, ...data });
  }

  revealAround(x, y, radius) {
    const r = Math.ceil(radius);
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.hypot(dx, dy) > radius) continue;
        const cx = x + dx, cy = y + dy;
        if (cx >= 0 && cy >= 0 && cx < this.garden.w && cy < this.garden.h) {
          this.explored.add(cellKey(cx, cy));
        }
      }
    }
  }

  canStep(dirName) {
    const d = DIRS.find((entry) => entry.name === dirName);
    const mask = this.garden.walls[this.player.y * this.garden.w + this.player.x];
    if (mask & d.bit) return null;
    const nx = this.player.x + d.dx, ny = this.player.y + d.dy;
    if (nx < 0 || ny < 0 || nx >= this.garden.w || ny >= this.garden.h) return null;
    if (this.sealed.has(cellKey(nx, ny))) return null;
    return { x: nx, y: ny, dir: d };
  }

  // One step. The cell left behind seals shut — that is the whole game.
  step(dirName) {
    if (this.mode !== 'play') return false;
    const target = this.canStep(dirName);
    this.facing = dirName;
    if (!target) {
      this.emit('bump', { x: this.player.x, y: this.player.y, dir: dirName });
      return false;
    }
    const left = { ...this.player };
    this.player = { x: target.x, y: target.y };
    this.steps++;
    this.started = true;
    if (this.tutorial && this.steps >= 6) this.tutorial = false;

    const leftKey = cellKey(left.x, left.y);
    if (!this.sealed.has(leftKey)) {
      this.sealed.add(leftKey);
      this.sealBornAt.set(leftKey, this.clock);
      this.sealsGrown++;
      this.ledger.stats.seals++;
      this.emit('seal', { x: left.x, y: left.y, count: this.sealsGrown });
    }
    this.emit('step', { x: target.x, y: target.y, dir: dirName });
    this.revealAround(target.x, target.y, 2.3);
    this.checkFeats();

    const seed = this.garden.seeds.find((s) => !s.taken && s.x === target.x && s.y === target.y);
    if (seed) {
      seed.taken = true;
      this.seedsGot++;
      this.ledger.stats.seeds++;
      this.story = 'Moonseed pocketed — ' + this.seedsGot + ' of ' + this.spec.seeds +
        '. The way back is already hedge.';
      this.showBanner('MOONSEED +' + '1', this.seedsGot + ' of ' + this.spec.seeds +
        ' gathered. Dead ends pay, if you can leave them.', 2.4);
      this.emit('seed', { x: target.x, y: target.y });
      this.checkFeats();
    }

    if (target.x === this.garden.gate.x && target.y === this.garden.gate.y) {
      this.winGarden();
      return true;
    }
    this.afterMove();
    return true;
  }

  afterMove() {
    const exits = openNeighbours(this.garden, this.player.x, this.player.y, this.sealed);
    if (exits.length === 0) {
      if (this.shears > 0) {
        this.story = 'A dead end, and the hedge has closed behind you. Shears, Wren — X, then a direction.';
        this.showBanner('DEAD END', 'The hedge sealed behind you. Press X, then walk at a seal to cut it.', 3.2);
        this.emit('deadend', { x: this.player.x, y: this.player.y });
      } else {
        this.trapGarden();
      }
    } else if (exits.length === 1 && this.steps > 2) {
      this.story = 'One way onward. The hedge is keeping count: ' + this.sealsGrown + ' seals grown.';
    }
  }

  // Shears: cut one sealed cell open so it can be entered again.
  cutSeal(dirName) {
    if (this.mode !== 'play' || this.shears <= 0) return false;
    const d = DIRS.find((entry) => entry.name === dirName);
    const mask = this.garden.walls[this.player.y * this.garden.w + this.player.x];
    if (mask & d.bit) return false;
    const nx = this.player.x + d.dx, ny = this.player.y + d.dy;
    const key = cellKey(nx, ny);
    if (!this.sealed.has(key)) return false;
    this.sealed.delete(key);
    this.sealBornAt.delete(key);
    this.shears--;
    this.shearsUsed++;
    this.story = 'Snip. One seal cut — ' + this.shears + ' shears left. It will grow back behind you.';
    this.emit('snip', { x: nx, y: ny });
    return true;
  }

  useFlare() {
    if (this.mode !== 'play' || this.flares <= 0) return false;
    this.flares--;
    this.ledger.stats.flares++;
    this.flareUntil = this.clock + 2.6;
    this.revealAround(this.player.x, this.player.y, 5.2);
    this.story = 'Moonflare up — the fog lifts and the map remembers ' + this.exploredPct + '% of the garden.';
    this.emit('flare', { x: this.player.x, y: this.player.y });
    this.checkFeats();
    return true;
  }

  useCompass() {
    if (this.mode !== 'play' || this.pings <= 0) return false;
    this.pings--;
    this.ledger.stats.pings++;
    this.pingUntil = this.clock + 2.6;
    const steps = this.gateSteps;
    this.story = steps >= 0
      ? 'The compass needle settles: the golden gate is ' + steps + ' steps by open path.'
      : 'The compass spins. No open path — the shears will have to argue.';
    this.emit('ping', { x: this.player.x, y: this.player.y });
    this.checkFeats();
    return true;
  }

  // Click-to-walk: route by BFS over open, unsealed ground.
  routeTo(x, y) {
    if (this.mode !== 'play') return false;
    if (this.sealed.has(cellKey(x, y))) {
      // Clicking a neighbouring seal with shears in hand cuts it.
      const dx = x - this.player.x, dy = y - this.player.y;
      const dir = DIRS.find((d) => d.dx === dx && d.dy === dy);
      if (dir && this.cutSeal(dir.name)) return true;
      return false;
    }
    const path = findPath(this.garden, this.player, { x, y }, this.sealed);
    if (!path || path.length === 0) return false;
    this.route = path;
    return true;
  }

  tick(dt) {
    this.clock += dt;
    if (this.mode === 'play' && this.started) this.runTime += dt;
    if (this.banner && this.clock > this.banner.until) this.banner = null;
  }

  winGarden() {
    this.mode = 'won';
    const par = this.garden.par;
    const medal = this.runTime <= par ? 3 : this.runTime <= par * 1.6 ? 2 : 1;
    const score = this.seedsGot * 250 +
      Math.max(0, Math.round((par - this.runTime) * 10)) +
      this.shears * 100 + this.exploredPct * 2;
    this.result = {
      time: this.runTime, par, medal, score,
      steps: this.steps, seals: this.sealsGrown,
      seeds: this.seedsGot, seedsTotal: this.spec.seeds,
      exploredPct: this.exploredPct,
    };
    const stats = this.ledger.stats;
    stats.gardens++;
    if (this.shearsUsed === 0) stats.uncutClears++;
    if (!this.trappedThisGarden) stats.cleanClears++;
    if (this.runTime <= par) stats.underPar++;
    if (medal === 3) stats.golds++;
    if (this.trappedThisGarden) stats.comebacks++;
    const prevMedal = this.ledger.medals[this.gardenIndex] || 0;
    if (medal > prevMedal) this.ledger.medals[this.gardenIndex] = medal;
    const prevBest = this.ledger.bestTimes[this.gardenIndex];
    if (!prevBest || this.runTime < prevBest) this.ledger.bestTimes[this.gardenIndex] = this.runTime;
    if (this.gardenIndex + 2 > this.ledger.unlocked) {
      this.ledger.unlocked = Math.min(GARDENS.length, this.gardenIndex + 2);
    }
    this.story = 'The golden gate swings wide. Garden ' + (this.gardenIndex + 1) +
      ' is walked, sealed and counted.';
    this.emit('win', { x: this.player.x, y: this.player.y });
    this.checkFeats();
    saveLedger(this.ledger);
  }

  trapGarden() {
    this.mode = 'trapped';
    this.trappedThisGarden = true;
    this.ledger.stats.traps++;
    this.story = 'No way on, no way back, no shears. The hedge has Wren — this time.';
    this.showBanner('THE HEDGE HAS YOU', 'Trapped after ' + this.steps + ' steps and ' +
      this.sealsGrown + ' seals. Press R to walk the garden again.', 6);
    this.emit('trapped', { x: this.player.x, y: this.player.y });
    this.checkFeats();
    saveLedger(this.ledger);
  }

  checkFeats() {
    for (const feat of FEATS) {
      if (this.ledger.featsDone.includes(feat.id)) continue;
      if ((this.ledger.stats[feat.stat] || 0) >= feat.goal) {
        this.ledger.featsDone.push(feat.id);
        this.emit('feat', { name: feat.name });
      }
    }
  }

  get featsDoneCount() { return this.ledger.featsDone.length; }
  get medalsWon() {
    return Object.values(this.ledger.medals).reduce((sum, m) => sum + m, 0);
  }
}
