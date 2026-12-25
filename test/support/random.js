/* Repeatable random choices for the tests. The same seed always gives the same choices, so a failure can be
   repeated. TEST_SEED=7 npm test tries other choices. Never use this for real key letters. */
import "../../js/core.js";

const { LETTERS } = globalThis.OneTimePad;
export const SEED = Number(process.env.TEST_SEED ?? 1);

/* The mulberry32 generator by Tommy Ettinger, in the public domain. */
let state = SEED;
export function random() {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
}

export const wholeNumber = (below) => Math.floor(random() * below);
export const pick = (list) => list[wholeNumber(list.length)];
export const pickText = (pool, length) => Array.from({ length }, () => pick(pool)).join("");
export const letters = (length) => pickText(LETTERS, length);

export function shuffled(list) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = wholeNumber(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
