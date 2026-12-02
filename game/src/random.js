// A small deterministic random source (mulberry32) so a seeded run always
// plays out the same way: the screenshot scenes and real play share it.

export function makeRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one entry from `weighted` ({weight} on each) using `rand`. */
export function pickWeighted(rand, weighted) {
  let total = 0;
  for (const entry of weighted) total += entry.weight;
  let roll = rand() * total;
  for (const entry of weighted) {
    roll -= entry.weight;
    if (roll <= 0) return entry;
  }
  return weighted[weighted.length - 1];
}

/** An integer in [min, max] from `rand`. */
export function intBetween(rand, min, max) {
  return min + Math.floor(rand() * (max - min + 1));
}
