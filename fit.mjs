// Illustrative dense decoder profiles. Cache sizes assume two bytes per element.
export const profiles = [
  { name: 'Finch', paramsB: 3, layers: 24, kvHeads: 4, width: 128 },
  { name: 'Heron', paramsB: 8, layers: 32, kvHeads: 8, width: 128 },
  { name: 'Osprey', paramsB: 14, layers: 40, kvHeads: 8, width: 128 },
  { name: 'Condor', paramsB: 32, layers: 64, kvHeads: 8, width: 128 }
];

export const defaults = { memory: 12, bits: 4, tokens: 8192, sessions: 1 };
export const formats = [4, 8, 16];

export function compare(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('Provide an object with memory, bits, tokens and sessions.');
  }
  for (const [key, lo, hi] of [['memory', 1, 256], ['tokens', 128, 131072], ['sessions', 1, 32]]) {
    if (!Number.isInteger(input[key]) || input[key] < lo || input[key] > hi) {
      throw new RangeError(key + ' must be a whole number from ' + lo + ' to ' + hi + '.');
    }
  }
  if (!formats.includes(input.bits)) throw new RangeError('Choose 4, 8 or 16 bits.');
  const { memory, bits, tokens, sessions } = input;
  const gib = 2 ** 30;
  return profiles.map(({ name, paramsB, layers, kvHeads, width }) => {
    const weights = paramsB * 1e9 * bits / 8 / gib;
    const cache = 2 * layers * kvHeads * width * 2 * tokens * sessions / gib;
    const reserve = 1 + weights * 0.1;
    const total = weights + cache + reserve;
    return { name, paramsB, weights, cache, reserve, total, remaining: memory - total, fits: total <= memory };
  });
}
