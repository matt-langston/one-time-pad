/* The statistics on the citizen scientist page, checked against published values and exact results. */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import "../js/stats.js";
import { letters } from "./support/random.js";

const { ENOUGH, chiSquaredTail, binomialTails, test: testLetters } = globalThis.LetterStats;
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function assertClose(actual, expected, tolerance = 1e-12) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not close to ${expected}`);
}

describe("the chi-squared tail", () => {
  test("matches the NIST table of critical values", () => {
    // https://itl.nist.gov/div898/handbook/eda/section3/eda3674.htm, given there to three decimals
    const TABLE = [
      [25, 11.524, 0.99],
      [25, 14.611, 0.95],
      [25, 37.652, 0.05],
      [25, 44.314, 0.01],
      [25, 52.62, 0.001],
      [1, 3.841, 0.05],
      [10, 18.307, 0.05],
      [100, 124.342, 0.05],
    ];
    for (const [freedom, x, tail] of TABLE) assertClose(chiSquaredTail(x, freedom), tail, 3e-5);
  });

  test("is exact for 2 and 4 degrees of freedom, where there is a simple formula", () => {
    for (let x = 0.01; x < 100; x *= 1.1) {
      assertClose(chiSquaredTail(x, 2), Math.exp(-x / 2), 1e-13);
      assertClose(chiSquaredTail(x, 4), Math.exp(-x / 2) * (1 + x / 2), 1e-13);
    }
  });

  test("has no jump where the method changes", () => {
    const change = 2 * (25 / 2 + 1);
    assertClose(chiSquaredTail(change - 1e-9, 25), chiSquaredTail(change + 1e-9, 25), 1e-9);
  });

  test("is certain at zero", () => assert.equal(chiSquaredTail(0, 25), 1));
});

describe("the binomial tails", () => {
  test("match small cases counted by hand", () => {
    assertClose(binomialTails(2, 4, 0.5).atMost, 11 / 16);
    assertClose(binomialTails(2, 4, 0.5).atLeast, 11 / 16);
    assertClose(binomialTails(0, 4, 0.5).atLeast, 1);
    assertClose(binomialTails(4, 4, 0.5).atMost, 1);
    assertClose(binomialTails(4, 4, 0.5).atLeast, 1 / 16);
    assertClose(binomialTails(0, 199, 1 / 26).atMost, (25 / 26) ** 199, 1e-15);
  });

  test("share exactly the chance of k itself, and stay between 0 and 1", () => {
    for (let k = 0; k <= 60; k++) {
      const { atMost, atLeast } = binomialTails(k, 60, 1 / 26);
      const above = k < 60 ? binomialTails(k + 1, 60, 1 / 26).atLeast : 0;
      assertClose(atMost + above, 1);
      assert.ok(atMost >= 0 && atMost <= 1 && atLeast >= 0 && atLeast <= 1);
    }
  });
});

describe("testing letters", () => {
  test("counts letters and doubles, and says what to expect", () => {
    // 260 letters: 10 expected of each. AA, BB and CC are doubles, and AAA has two.
    const sample = `AAABBCC${ALPHABET.repeat(10)}`.slice(0, 260);
    const result = testLetters(sample);
    assert.equal(result.n, 260);
    assert.equal(result.counts[0], 13);
    assert.equal(result.counts.length, 26);
    assert.equal(
      result.counts.reduce((a, b) => a + b),
      260,
    );
    assert.equal(result.doubles, 4);
    assertClose(result.expected, 10);
    assertClose(result.spread, Math.sqrt((260 * 25) / 26 ** 2));
    assertClose(result.doublesExpected, 259 / 26);
    assertClose(result.doublesSpread, Math.sqrt((259 * 25) / 26 ** 2));
    assertClose(result.atMost, binomialTails(4, 259, 1 / 26).atMost);
  });

  test("uses 25 degrees of freedom", () => {
    // Half the letters 9 times and half 11 times: chi-squared is 26 x 1 / 10 = 2.6.
    const sample = ALPHABET.slice(0, 13).repeat(9) + ALPHABET.slice(13).repeat(11);
    const { chiSquared, uneven, even } = testLetters(sample);
    assertClose(chiSquared, 2.6);
    assertClose(uneven, chiSquaredTail(2.6, 25));
    assertClose(even, 1 - uneven);
  });

  test("finds the repeated alphabet too even, with too few doubles", () => {
    const result = testLetters(ALPHABET.repeat(8));
    assertClose(result.chiSquared, 0);
    assert.equal(result.doubles, 0);
    assert.ok(result.even < 0.01);
    assert.ok(result.atMost < 0.01);
  });

  test("finds one repeated letter too uneven, with too many doubles", () => {
    const result = testLetters("E".repeat(ENOUGH));
    assert.equal(result.doubles, ENOUGH - 1);
    assert.ok(result.uneven < 1e-9);
    assert.ok(result.atLeast < 1e-9);
  });

  test("marks fair letters as odd only a few times in a hundred", () => {
    const ODD = 0.01;
    let odd = 0;
    for (let i = 0; i < 4000; i++) {
      const { uneven, even, atMost, atLeast } = testLetters(letters(200));
      if ([uneven, even, atMost, atLeast].some((chance) => chance < ODD)) odd++;
    }
    assert.ok(odd > 40 && odd < 200, `${odd} of 4000`);
  });

  test("waits for five expected in each bin", () => assert.equal(ENOUGH, 130));
});
