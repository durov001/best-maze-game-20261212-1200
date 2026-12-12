// Seeded randomness the game owns outright: one seed, one garden, every time.
// SplitMix32 — small, fast, and its sequence never changes under us.

export function makeRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  function next() {
    state = (state + 0x9e3779b9) >>> 0;
    let z = state;
    z = Math.imul(z ^ (z >>> 16), 0x21f0aaad);
    z = Math.imul(z ^ (z >>> 15), 0x735a2d97);
    return (z ^ (z >>> 15)) >>> 0;
  }
  return {
    next,
    float() { return next() / 4294967296; },
    int(n) { return next() % n; },
    range(lo, hi) { return lo + (next() % (hi - lo + 1)); },
    pick(list) { return list[next() % list.length]; },
    shuffle(list) {
      for (let i = list.length - 1; i > 0; i--) {
        const j = next() % (i + 1);
        const t = list[i]; list[i] = list[j]; list[j] = t;
      }
      return list;
    },
    // A child stream for one system, so decoration rolls never reshuffle layout.
    derive(tag) {
      let h = seed >>> 0;
      for (let i = 0; i < tag.length; i++) h = Math.imul(h ^ tag.charCodeAt(i), 0x01000193);
      return makeRng(h >>> 0);
    },
  };
}

// A stable hash of two integers, for per-blob jitter that must not move
// between frames: same wall, same leaves, every render.
export function hash2(a, b) {
  let h = Math.imul(a + 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0xc2b2ae35, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 13), 0x165667b1);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function seedFromText(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
