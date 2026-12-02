// A tiny seeded random generator (mulberry32) so a game started with a
// seed always deals the same words in the same order. The live game seeds
// from the clock; the screenshot states seed from a fixed number.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick `n` different items from `list` using `rng`, in picked order. */
export function pickDifferent(rng, list, n) {
  const copy = [...list];
  const out = [];
  const count = Math.min(n, copy.length);
  for (let i = 0; i < count; i++) {
    const at = Math.floor(rng() * copy.length);
    out.push(copy.splice(at, 1)[0]);
  }
  return out;
}

/** A whole number from 1 to `max` inclusive, from `rng`. */
export function roll(rng, max) {
  return 1 + Math.floor(rng() * max);
}
