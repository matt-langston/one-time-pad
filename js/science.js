/* The citizen scientist page: type "random" letters and see how random they look. */
"use strict";
(() => {
  const pad = globalThis.OneTimePad;
  const stats = globalThis.LetterStats;
  const { byId, show, say, addRow, addCopyIcon } = globalThis.Ui;

  /* A result that fair letters give less often than this is called odd. */
  const ODD = 0.01;

  /* The opening of Moby-Dick, by Herman Melville (1851). */
  const ENGLISH =
    "Call me Ishmael. Some years ago, never mind how long precisely, having little or no money in my purse, " +
    "and nothing particular to interest me on shore, I thought I would sail about a little and see the watery " +
    "part of the world. It is a way I have of driving off the spleen and regulating the circulation.";

  function howOften(chance) {
    if (chance < 0.0001) return "less than 1 time in 10,000";
    if (chance < 0.1) return `about 1 time in ${Math.round(1 / chance).toLocaleString("en-US")}`;
    return `about ${Math.round(chance * 100)} times in 100`;
  }

  function changed() {
    const letters = pad.onlyLetters(byId("sample").value);
    const n = letters.length;
    const isEnough = n >= stats.ENOUGH;
    if (isEnough) byId("sampleCount").textContent = `${n} letters.`;
    else if (n) {
      byId("sampleCount").textContent = `${n} letters. Type ${stats.ENOUGH - n} more to see the results.`;
    } else byId("sampleCount").textContent = "";

    show("results", isEnough);
    if (!isEnough) return;
    const result = stats.test(letters);
    showHistogram(result);
    showEvenness(result);
    showDoubles(result);
    showCounts(result);
  }

  function showHistogram(result) {
    const note = document.createElement("p");
    note.className = "note";
    note.textContent = `Dashed line: ${result.expected.toFixed(1)} expected of each letter. Shaded band: give or take ${result.spread.toFixed(1)}.`;
    byId("histogram").replaceChildren(globalThis.Histogram.draw(result), note);
  }

  function showEvenness({ chiSquared, uneven, even }) {
    byId("chiResult").textContent =
      `Chi-squared is ${chiSquared.toFixed(1)} with 25 degrees of freedom. Fair letters give about 25, give or take 7.`;
    if (uneven < ODD) {
      say(
        "chiVerdict",
        `Odd: too uneven. Fair letters would be this uneven or more ${howOften(uneven)}.`,
        "warn",
      );
    } else if (even < ODD) {
      say("chiVerdict", `Odd: too even. Fair letters would be this even or more ${howOften(even)}.`, "warn");
    } else {
      say(
        "chiVerdict",
        `Nothing odd found. Fair letters are this uneven or more ${howOften(uneven)}.`,
        "good",
      );
    }
  }

  function showDoubles({ doubles, doublesExpected, doublesSpread, atMost, atLeast }) {
    byId("doubleResult").textContent =
      `You have ${doubles} ${doubles === 1 ? "double" : "doubles"}, such as TT. Fair letters give about ${doublesExpected.toFixed(1)}, give or take ${doublesSpread.toFixed(1)}.`;
    if (atMost < ODD) {
      say(
        "doubleVerdict",
        `Odd: too few. Fair letters have this few or fewer ${howOften(atMost)}. Avoiding repeats is the classic human habit.`,
        "warn",
      );
    } else if (atLeast < ODD) {
      say(
        "doubleVerdict",
        `Odd: too many. Fair letters have this many or more ${howOften(atLeast)}.`,
        "warn",
      );
    } else {
      say("doubleVerdict", "Nothing odd found.", "good");
    }
  }

  /* The counts as a table, for anyone who cannot use the picture. */
  function showCounts({ counts }) {
    const PER_LINE = 13;
    const table = document.createElement("table");
    for (let start = 0; start < pad.LETTERS.length; start += PER_LINE) {
      addRow(table, "LETTER", pad.LETTERS.slice(start, start + PER_LINE));
      addRow(table, "COUNT", counts.slice(start, start + PER_LINE));
    }
    byId("countTable").replaceChildren(table);
  }

  function fill(text) {
    byId("sample").value = text;
    changed();
  }

  /* The same English, coded with fresh random key letters that are then forgotten. */
  function fillCoded() {
    const letters = pad.onlyLetters(ENGLISH);
    const key = pad.randomLetters(letters.length);
    fill(pad.layout([...letters].map((letter, i) => pad.encodeBox(letter, key[i])).join("")));
  }

  addCopyIcon("sample", "the letters");
  byId("sample").addEventListener("input", changed);
  byId("sampleFair").addEventListener("click", () => fill(pad.layout(pad.randomLetters(200))));
  byId("sampleAlphabet").addEventListener("click", () => fill(pad.layout(pad.LETTERS.repeat(8))));
  byId("sampleEnglish").addEventListener("click", () => fill(ENGLISH));
  byId("sampleCoded").addEventListener("click", fillCoded);
  byId("sampleClear").addEventListener("click", () => fill(""));
})();
