// Sunset Coast Grand Prix — tiny seeded random generator.
// Used for the scenery scatter and the AI's small speed jitter so a
// screenshot seed reproduces the same track dressing every time.
export function createRandom(seed) {
  let s = seed >>> 0 || 1;
  function next() {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  }
  function range(min, max) {
    return min + next() * (max - min);
  }
  function pick(list) {
    return list[Math.floor(next() * list.length)];
  }
  return { next, range, pick };
}
