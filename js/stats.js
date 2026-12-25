/* Simple tests for "random" letters, used by the citizen scientist page. */
"use strict";
(() => {
  const BINS = 26;

  /* Fewest letters worth testing: five expected in each bin, the usual rule of thumb for chi-squared. */
  const ENOUGH = 5 * BINS;

  /* Natural log of the gamma function, by the Lanczos approximation (g = 7, nine terms). */
  const LANCZOS = [
    676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  function logGamma(x) {
    const sum = LANCZOS.reduce((total, term, i) => total + term / (x + i), 0.99999999999980993);
    const t = x + 6.5;
    return 0.5 * Math.log(2 * Math.PI) + (x - 0.5) * Math.log(t) - t + Math.log(sum);
  }

  /* The regularized incomplete gamma functions. lowerGamma + upperGamma = 1.
     Each is accurate on its own side of z = a + 1. */
  const gammaFactor = (a, z) => Math.exp(a * Math.log(z) - z - logGamma(a));

  function lowerGamma(a, z) {
    let term = 1 / a;
    let sum = term;
    for (let n = 1; term > sum * 1e-15; n++) {
      term *= z / (a + n);
      sum += term;
    }
    return gammaFactor(a, z) * sum;
  }

  /* A continued fraction, evaluated by Lentz's method. */
  function upperGamma(a, z) {
    let b = z + 1 - a;
    let c = Infinity;
    let d = 1 / b;
    let fraction = d;
    let step = 0;
    for (let n = 1; Math.abs(step - 1) > 1e-14; n++) {
      const numerator = -n * (n - a);
      b += 2;
      d = 1 / (numerator * d + b);
      c = b + numerator / c;
      step = c * d;
      fraction *= step;
    }
    return gammaFactor(a, z) * fraction;
  }

  /* The chance that chi-squared with this many degrees of freedom is at least x. */
  function chiSquaredTail(x, freedom) {
    if (x <= 0) return 1;
    const a = freedom / 2;
    const z = x / 2;
    return z < a + 1 ? 1 - lowerGamma(a, z) : upperGamma(a, z);
  }

  /* The exact chances of at most k, and of at least k, successes in n tries. */
  function binomialTails(k, n, p) {
    const chanceOf = (i) =>
      Math.exp(
        logGamma(n + 1) - logGamma(i + 1) - logGamma(n - i + 1) + i * Math.log(p) + (n - i) * Math.log(1 - p),
      );
    let below = 0;
    for (let i = 0; i < k; i++) below += chanceOf(i);
    // Rounding can carry a sum a hair past 1.
    return { atMost: Math.min(1, below + chanceOf(k)), atLeast: Math.max(0, 1 - below) };
  }

  /* Tests a string of letters A to Z. A double is a letter that equals the one before it. For fair letters
     the doubles are independent of each other, so their number follows the binomial distribution exactly. */
  function test(letters) {
    const n = letters.length;
    const pairs = n - 1;
    const p = 1 / BINS;
    const expected = n * p;

    const counts = Array(BINS).fill(0);
    for (const letter of letters) counts[letter.charCodeAt(0) - 65]++;
    let doubles = 0;
    for (let i = 1; i < n; i++) if (letters[i] === letters[i - 1]) doubles++;

    const chiSquared = counts.reduce((sum, count) => sum + (count - expected) ** 2 / expected, 0);
    const uneven = chiSquaredTail(chiSquared, BINS - 1);
    return {
      n,
      counts,
      expected,
      spread: Math.sqrt(n * p * (1 - p)),
      chiSquared,
      uneven, // the chance that fair letters are at least this uneven
      even: 1 - uneven, // the chance that fair letters are at least this even
      doubles,
      doublesExpected: pairs * p,
      doublesSpread: Math.sqrt(pairs * p * (1 - p)),
      ...binomialTails(doubles, pairs, p),
    };
  }

  globalThis.LetterStats = { ENOUGH, chiSquaredTail, binomialTails, test };
})();
