// A small reproducible PRNG; no game or screenshot decision uses Math.random.
export function seedNumber(value) {
  const parsed = Number(value);
  if (Number.isFinite(parsed) && value !== null && value !== '') return parsed >>> 0;
  let hash = 2166136261;
  for (const character of String(value ?? 'lantern-atlas')) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  }
  return hash >>> 0;
}
export function createRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6D2B79F5;
    let t = state;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
export function shuffled(values, random) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export function coordinateNoise(x, y, seed = 0) {
  let value = Math.imul(x + seed, 374761393) + Math.imul(y, 668265263);
  value = Math.imul(value ^ value >>> 13, 1274126177);
  return ((value ^ value >>> 16) >>> 0) / 4294967296;
}
