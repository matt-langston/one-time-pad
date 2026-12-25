/* The cipher and the message rules. Practice letters only. Nothing here is a real key. */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import "../js/core.js";
import { letters, pick, pickText, shuffled, wholeNumber } from "./support/random.js";

const pad = globalThis.OneTimePad;
const { LETTERS, SYMBOLS } = pad;
const slide = (move, boxes, key) => [...boxes].map((c, i) => move(c, key[i])).join("");

describe("the slider", () => {
  test("gives the answers worked out by hand", () => {
    assert.equal(slide(pad.encodeBox, "LOCKOPENS7-24-13", "FACE".repeat(4)), "FNZFIOBIM;?%@+%.");
  });

  test("decodes every character with every key letter, and keeps it on its own row", () => {
    for (const row of [LETTERS, SYMBOLS]) {
      for (const c of row) {
        for (const key of LETTERS) {
          const code = pad.encodeBox(c, key);
          assert.ok(row.includes(code));
          assert.equal(pad.decodeBox(code, key), c);
        }
      }
    }
  });

  test("can turn a letter into any other, so a code letter alone says nothing", () => {
    for (const c of LETTERS) {
      const codes = new Set([...LETTERS].map((key) => pad.encodeBox(c, key)));
      assert.equal(codes.size, 26);
    }
  });
});

test("the slider follows the rule that proof/Cipher.lean is about, for every letter and key", () => {
  for (let m = 0; m < 26; m++) {
    for (let k = 0; k < 26; k++) {
      const code = (m - k - 1 + 52) % 26;
      assert.equal(pad.encodeBox(LETTERS[m], LETTERS[k]), LETTERS[code]);
      assert.equal(pad.decodeBox(LETTERS[code], LETTERS[k]), LETTERS[m]);
    }
  }
});

describe("the MESSAGE row", () => {
  const ROWS = {
    "Meet at 7:45 PM": "MEETXATXQJOYHKXPMXNNNN",
    "Yes!": "YESQJUXNNNN",
    Seven: "SEVENXNNNN",
    "Six boxes": "SIQJXXBOQJXESXNNNN",
    7: "QJOXNNNN",
    "Room 7 12": "ROOMXQJOXQJACXNNNN",
  };
  for (const [text, row] of Object.entries(ROWS)) {
    test(`${text} becomes ${row}`, () => assert.equal(pad.prepare(text).row, row));
  }

  test("tidies ordinary typing", () => {
    assert.equal(pad.prepare("  Don\u2019t   go,\nJos\u00e9 ").message, "DONT GO JOSE");
    assert.equal(pad.prepare("\"Hi\" 'there' `now`").message, "HI THERE NOW");
    assert.equal(pad.prepare("50% off").readsAs, "50 PERCENT OFF");
    assert.equal(pad.prepare("3\u20134").readsAs, "3-4");
    assert.equal(pad.prepare("7:45PM").readsAs, "7:45 PM");
  });

  test("refuses what cannot be sent, and says why", () => {
    const refused = {
      AQJB: /Q followed by J/,
      NNNN: /NNNN is the end signal/,
      "HI \u{1F600}": /does not have \u{1F600}$/u,
      "A*B*_": /does not have \* _$/,
    };
    for (const [text, reason] of Object.entries(refused)) {
      const { row, problems } = pad.prepare(text);
      assert.equal(row, "", text);
      assert.equal(problems.length, 1, text);
      assert.match(problems[0], reason);
    }
  });

  test("is empty for an empty message", () => {
    assert.deepEqual(pad.prepare("  "), { message: "", row: "", readsAs: "", problems: [] });
  });
});

describe("a message for one reader", () => {
  /* Writes and reads one message, and checks everything that must hold. Returns false if it cannot be sent. */
  function roundTrip(text, sheet, filler) {
    const { message, row, readsAs, problems } = pad.prepare(text);
    if (problems.length || !row) return false;
    const key = letters(row.length);
    const code = pad.encode(row, key, sheet, filler);
    assert.match(code, /^[A-Z]+$/);
    assert.equal(code.length % sheet, 0);

    const read = pad.decode(code, key + letters(code.length));
    assert.deepEqual([read.ended, read.used, read.text], [true, row.length, readsAs], text);
    assert.equal(readsAs.replaceAll(" ", ""), message.replaceAll(" ", ""), text);
    return true;
  }

  test("reads back: every message up to 5 long from the awkward characters", () => {
    const allN = (n) => "N".repeat(n);
    let texts = [""];
    let sent = 0;
    for (let length = 1; length <= 5; length++) {
      texts = texts.flatMap((text) => [..."ANQJX7; "].map((c) => text + c));
      sent += texts.filter((text) => roundTrip(text, 40, allN)).length;
    }
    assert.ok(sent > 30000, `${sent}`);
  });

  test("reads back: 5,000 random messages on both sheet sizes", () => {
    const pool = LETTERS + LETTERS + SYMBOLS + " ".repeat(6);
    let sent = 0;
    while (sent < 5000) sent += roundTrip(pickText(pool, 1 + wholeNumber(120)), pick([40, 50]));
  });

  test("adds no second sheet when it fills the first exactly", () => {
    for (const [length, boxes] of [
      [35, 40],
      [36, 80],
    ]) {
      const { row } = pad.prepare("A".repeat(length));
      assert.equal(pad.encode(row, letters(row.length)).length, boxes);
    }
  });

  test("needs exactly the right number of key letters, and only letters", () => {
    const { row } = pad.prepare("HELLO");
    for (const n of [0, row.length - 1, row.length + 1]) {
      assert.throws(() => pad.encode(row, letters(n)), /exactly 10 key letters/);
    }
    assert.throws(() => pad.encode(row, "ABCDE12345"), /exactly 10 key letters/);
  });

  test("must be a prepared row", () => {
    assert.throws(() => pad.encode("HELLO", letters(5)), /Prepare the message first/);
    assert.throws(() => pad.encode("7XNNNN", letters(6)), /Prepare the message first/);
  });

  test("shows no end signal with the wrong key, except by rare luck", () => {
    const { row } = pad.prepare("MEET AT 7:45 PM");
    let lucky = 0;
    for (let i = 0; i < 2000; i++) {
      lucky += pad.decode(pad.encode(row, letters(row.length)), letters(40)).ended;
    }
    assert.ok(lucky < 5, `${lucky}`);
  });

  test("is not ended by too few key letters", () => {
    const { row } = pad.prepare("MEET AT NOON");
    const key = letters(row.length);
    const code = pad.encode(row, key);
    for (let n = 0; n < row.length; n++) {
      const { ended, used } = pad.decode(code, key.slice(0, n));
      assert.deepEqual([ended, used], [false, n]);
    }
  });

  test("loses one box, and no more, to one wrong code letter", () => {
    const { row } = pad.prepare("BRING 2 PIES");
    const key = letters(row.length);
    const code = pad.encode(row, key);
    for (let i = 0; i < row.length; i++) {
      const others = [...LETTERS].filter((c) => c !== code[i]);
      const wrong = code.slice(0, i) + pick(others) + code.slice(i + 1, row.length);
      const read = slide(pad.decodeBox, wrong, key);
      const spoiled = [...read].flatMap((c, j) => (c === row[j] ? [] : [j]));
      assert.deepEqual(spoiled, [i]);
    }
  });

  test("can still be read if a number was coded straight on the bottom row", () => {
    const key = letters(8);
    assert.equal(pad.decode(slide(pad.encodeBox, "AT7XNNNN", key), key).text, "AT7");
  });
});

describe("a team message", () => {
  test("appears only after the last turn, for 2 to 6 readers in any order", () => {
    for (let i = 0; i < 3000; i++) {
      const text = `MEET AT ${letters(1 + (i % 60)).replace(/QJ|NNNN/g, "A")}`;
      const { row, readsAs } = pad.prepare(text);
      const sheet = pick([40, 50]);
      const size = pad.wholeSheets(row.length, sheet);
      const keys = Array.from({ length: 2 + (i % 5) }, () => letters(size));

      let given = pad.encodeTeam(row, keys, sheet).at(-1);
      assert.equal(given.length, size);
      shuffled(keys).forEach((key, turn) => {
        const { out, text: shown, ended } = pad.takeTurn(given, key);
        if (turn === keys.length - 1) assert.deepEqual([ended, shown], [true, readsAs]);
        else assert.ok(!shown.startsWith("MEET AT"));
        given = out;
      });
    }
  });

  test("could still be any message at all if one reader is missing", () => {
    const { row } = pad.prepare("MEET AT NOON");
    const other = pad.prepare("STAY AT HOME").row + letters(23);
    const keys = [letters(40), letters(40), letters(40)];
    const code = pad.encodeTeam(row, keys).at(-1);
    for (const missing of keys) {
      const present = keys.filter((key) => key !== missing);
      const left = present.reduce((given, key) => pad.takeTurn(given, key).out, code);
      const findKey = (c, i) => [...LETTERS].find((key) => pad.decodeBox(c, key) === other[i]);
      const fits = [...left].map(findKey).join("");
      assert.equal(pad.takeTurn(left, fits).text, "STAY AT HOME");
    }
  });

  test("does not end at four Ns without the X in front", () => {
    const key = letters(40);
    const code = slide(pad.encodeBox, "ANNNN".padEnd(40, "A"), key);
    assert.deepEqual([pad.takeTurn(code, key).ended, pad.takeTurn(code, key).text], [false, ""]);
  });

  test("refuses wrong key lengths, shared keys and an unprepared row", () => {
    const { row } = pad.prepare("HELLO");
    const key = letters(40);
    assert.throws(() => pad.encodeTeam(row, [key, letters(39)]), /exactly 40/);
    assert.throws(() => pad.encodeTeam(row, [key, key]), /different key page/);
    assert.throws(() => pad.encodeTeam("HELLO", [key, letters(40)]), /Prepare the message first/);
    assert.throws(() => pad.encodeTeam("7XNNNN", [key, letters(40)]), /Prepare the message first/);
    assert.throws(() => pad.takeTurn(key, "ABC"), /exactly 40/);
  });
});

describe("letters", () => {
  test("random letters come in the number asked for, all 26 about equally often", () => {
    for (const n of [0, 1, 63, 64, 65]) assert.match(pad.randomLetters(n), new RegExp(`^[A-Z]{${n}}$`));
    const counts = {};
    for (const c of pad.randomLetters(260000)) counts[c] = (counts[c] ?? 0) + 1;
    // The scatter is about 98, so 600 is far beyond luck.
    for (const c of LETTERS) assert.ok(Math.abs(counts[c] - 10000) < 600, `${c}: ${counts[c]}`);
  });

  test("are laid out like the paper sheet", () => {
    assert.equal(pad.layout(""), "");
    assert.equal(pad.layout("ABCDE"), "ABCDE");
    assert.equal(pad.layout("ABCDEFGHIJK"), "ABCDE FGHIJ\nK");
    assert.equal(pad.layout("ABCDEFGHIJKLMNOPQ"), "ABCDE FGHIJ\nKLMNO PQ");
  });

  test("are picked out of anything pasted with them", () => {
    assert.equal(pad.onlyLetters("ab1 C-d\n"), "ABCD");
    assert.equal(pad.onlyCode("ab1 C-d\n~"), "AB1C-D");
  });
});
