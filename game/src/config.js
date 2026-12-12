// HEDGEBOUND configuration: frame layout, paper-ephemera palette, the twelve
// gardens, tools, feats and every number the ledger panels print. Brief
// keywords: paper ephemera — cream ledger panels, almanac notes, ink-navy type.

export const VIEW = {
  width: 1280,
  height: 800,
  cell: 120,                       // one maze cell, pixels: the subject stays huge
  mazeX: 24, mazeY: 58,            // viewport the camera looks through
  mazeW: 872, mazeH: 658,
  railX: 920, railW: 336,          // cream ledger cards on the right
  topH: 46,                        // counts strip
  bottomY: 724, bottomH: 64,       // content-volume + keys strip
};

export const INK = '#1b2a4a';        // ink-navy type
export const INK_SOFT = '#3c4c6e';
export const CREAM = '#f7efdb';      // ledger paper
export const CREAM_DEEP = '#efe2c4';
export const GOLD = '#d9a441';       // reserved for gate, seeds, payoff numbers
export const GOLD_BRIGHT = '#f4c95d';
export const RUST = '#b5522f';       // warnings, dead ends

// Four seasons dress the same hedge four ways; the gate stays gold in all.
export const SEASONS = [
  { name: 'Spring', hedgeDark: '#1e4d2e', hedgeMid: '#2e7d46', hedgeLit: '#57a863',
    leaf: '#8fce7e', flower: '#f2a7c3', ground: '#e9dcbc', groundSpeck: '#cdbb8d',
    mist: 'rgba(27,42,74,0.34)', sky: '#22355c' },
  { name: 'Summer', hedgeDark: '#123d24', hedgeMid: '#1f6b3a', hedgeLit: '#3f9e57',
    leaf: '#7cc46a', flower: '#f4c95d', ground: '#ecdfba', groundSpeck: '#d3bf8f',
    mist: 'rgba(18,34,64,0.38)', sky: '#1a2c50' },
  { name: 'Autumn', hedgeDark: '#3d3418', hedgeMid: '#6b5a22', hedgeLit: '#a8842f',
    leaf: '#d9a441', flower: '#b5522f', ground: '#e6d3ac', groundSpeck: '#c4a878',
    mist: 'rgba(46,32,52,0.36)', sky: '#2c2440' },
  { name: 'Winter', hedgeDark: '#17384a', hedgeMid: '#24586b', hedgeLit: '#4d8aa3',
    leaf: '#bfe0ea', flower: '#ffffff', ground: '#e8e4d2', groundSpeck: '#c9c2a8',
    mist: 'rgba(20,36,66,0.42)', sky: '#16263f' },
];

// The twelve gardens. Braid = share of dead ends opened into loops, so a
// sealed wake is a commitment, not a coin flip. Seeds wait in dead ends.
export const GARDENS = [
  { name: 'First Furrow',    w: 11, h: 9,  braid: 0.55, seeds: 2, shears: 3, flares: 2, pings: 3 },
  { name: 'Bramble Turn',    w: 13, h: 9,  braid: 0.50, seeds: 3, shears: 3, flares: 2, pings: 3 },
  { name: 'Seedling Rows',   w: 13, h: 11, braid: 0.48, seeds: 3, shears: 3, flares: 2, pings: 3 },
  { name: 'Long Shadows',    w: 15, h: 11, braid: 0.45, seeds: 4, shears: 3, flares: 2, pings: 3 },
  { name: 'The Squeeze',     w: 15, h: 13, braid: 0.42, seeds: 4, shears: 2, flares: 2, pings: 3 },
  { name: 'Foxglove Bend',   w: 17, h: 13, braid: 0.40, seeds: 5, shears: 3, flares: 2, pings: 2 },
  { name: 'Hollow Heart',    w: 17, h: 13, braid: 0.36, seeds: 5, shears: 2, flares: 2, pings: 2 },
  { name: 'Thicket Stairs',  w: 19, h: 13, braid: 0.34, seeds: 6, shears: 3, flares: 2, pings: 2 },
  { name: 'Moonseed Deep',   w: 19, h: 15, braid: 0.32, seeds: 6, shears: 2, flares: 2, pings: 2 },
  { name: 'The Long Seal',   w: 21, h: 15, braid: 0.30, seeds: 7, shears: 3, flares: 2, pings: 2 },
  { name: 'Winter Approach', w: 21, h: 15, braid: 0.27, seeds: 7, shears: 2, flares: 2, pings: 2 },
  { name: 'The Golden Hedge', w: 23, h: 17, braid: 0.24, seeds: 9, shears: 3, flares: 2, pings: 2 },
];

export const TOTAL_SEEDS = GARDENS.reduce((sum, g) => sum + g.seeds, 0); // 61
export const TOTAL_MEDALS = GARDENS.length * 3;                          // 36

// Tools that change the route. Keys are printed on the tutorial card.
export const TOOLS = [
  { id: 'shears',  key: 'X', name: 'Shears',    note: 'cut one seal open' },
  { id: 'flare',   key: 'F', name: 'Moonflare', note: 'lift the fog wide' },
  { id: 'compass', key: 'C', name: 'Compass',   note: 'ping the gate' },
];

// Twenty feats, each a counter the game really keeps.
export const FEATS = [
  { id: 'first-seal',   name: 'First Seal',    goal: 1,    stat: 'seals' },
  { id: 'seals-50',     name: 'Fifty Seals',   goal: 50,   stat: 'seals' },
  { id: 'seals-250',    name: 'Hedge Ledger',  goal: 250,  stat: 'seals' },
  { id: 'seals-1000',   name: 'The Long Wall', goal: 1000, stat: 'seals' },
  { id: 'first-seed',   name: 'First Moonseed', goal: 1,   stat: 'seeds' },
  { id: 'seeds-10',     name: 'Seed Keeper',   goal: 10,   stat: 'seeds' },
  { id: 'seeds-30',     name: 'Moon Harvest',  goal: 30,   stat: 'seeds' },
  { id: 'seeds-61',     name: 'Full Basket',   goal: 61,   stat: 'seeds' },
  { id: 'garden-1',     name: 'First Garden',  goal: 1,    stat: 'gardens' },
  { id: 'garden-6',     name: 'Halfway Hedge', goal: 6,    stat: 'gardens' },
  { id: 'garden-12',    name: 'All Twelve',    goal: 12,   stat: 'gardens' },
  { id: 'no-shears',    name: 'Uncut',         goal: 1,    stat: 'uncutClears' },
  { id: 'clean-run',    name: 'Clean Run',     goal: 1,    stat: 'cleanClears' },
  { id: 'flares-10',    name: 'Flare Artist',  goal: 10,   stat: 'flares' },
  { id: 'pings-10',     name: 'Compass Rose',  goal: 10,   stat: 'pings' },
  { id: 'under-par',    name: 'Under Par',     goal: 1,    stat: 'underPar' },
  { id: 'gold-1',       name: 'Gold Leaf',     goal: 1,    stat: 'golds' },
  { id: 'gold-3',       name: 'Three Golds',   goal: 3,    stat: 'golds' },
  { id: 'trapped-1',    name: 'The Hedge Has You', goal: 1, stat: 'traps' },
  { id: 'comeback',     name: 'Comeback',      goal: 1,    stat: 'comebacks' },
];

// The content-volume strip, printed along the bottom of every frame.
export const VOLUME_LINE =
  '12 GARDENS · 4 SEASONS · 61 MOONSEEDS IN DEAD ENDS · 3 TOOLS · 36 PAR MEDALS · 20 FEATS · SEEDED MAZES · NO WAY BACK';

export const KEYS_LINE =
  'WASD / ARROWS or CLICK a path to walk · X shears · F flare · C compass · R restart · M sound';

export const THESIS = 'EVERY STEP GROWS A WALL BEHIND YOU';

export function seasonOf(gardenIndex) {
  return SEASONS[Math.min(3, Math.floor(gardenIndex / 3))];
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
}

export function formatPar(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds - m * 60);
  return m + ':' + (s < 10 ? '0' : '') + s;
}
