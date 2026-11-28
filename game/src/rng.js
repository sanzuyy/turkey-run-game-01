// A tiny seeded random generator (mulberry32), so a screenshot seed always
// replays the same run and a real game still feels different every time.

export function makeRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random integer from `lo` to `hi` inclusive, from `rng`. */
export function rollInt(rng, lo, hi) {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

/** Pick one entry of `list` at random, from `rng`. */
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
