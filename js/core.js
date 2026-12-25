/* The cipher and the message rules. The app and the command-line tool both use this file.
   It has no network access, saves nothing and never makes key letters. docs/design.md explains the rules. */
"use strict";
(() => {
  const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const SYMBOLS = "1@2$3&?4+-5/6;7()=89!#0%:."; // the slider's bottom row: 1 is under A, @ is under B, ...
  const LOOK_DOWN = "QJ"; // read the bottom row until the next X
  const STOP = "NNNN";
  const END = `X${STOP}`;

  const isLetter = (c) => c.length === 1 && LETTERS.includes(c);
  const isSymbol = (c) => c.length === 1 && SYMBOLS.includes(c);
  const above = (symbol) => LETTERS[SYMBOLS.indexOf(symbol)];
  const below = (letter) => SYMBOLS[LETTERS.indexOf(letter)];

  /* ---- The slider: one box, one key letter ---- */

  /* With the arrow under the key letter, the slider's A sits one place further right.
     That is the 1 in both directions. */
  const encodeBox = (c, key) => shift(c, -(LETTERS.indexOf(key) + 1));
  const decodeBox = (c, key) => shift(c, LETTERS.indexOf(key) + 1);

  function shift(c, places) {
    const row = isSymbol(c) ? SYMBOLS : LETTERS;
    return row[(row.indexOf(c) + places + row.length) % row.length];
  }

  /* Applies encodeBox or decodeBox to every box, each with its own key letter. */
  const slide = (move, boxes, key) => [...boxes].map((c, i) => move(c, key[i])).join("");

  /* ---- Before the slider: what goes in the MESSAGE row ---- */

  /* Turns typed text into the characters the slider has.
     Anything it cannot carry stays in, so that prepare() can report it. */
  function tidy(text) {
    return text
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "") // accents
      .toUpperCase()
      .replace(/[\u2010-\u2015]/g, "-") // long and short dashes
      .replace(/%/g, " PERCENT ") // its letter is X, which would end the symbols
      .replace(/['"\u2018-\u201f`]/g, "") // straight and curly quotes
      .replace(/[,\s]+/g, " ")
      .trim();
  }

  function findProblems(message) {
    const problems = [];
    const isUnknown = (c) => c !== " " && !isLetter(c) && !isSymbol(c);
    const unknown = new Set([...message].filter(isUnknown));
    if (unknown.size) problems.push(`The slider does not have ${[...unknown].join(" ")}`);
    if (message.includes(LOOK_DOWN)) {
      problems.push("Q followed by J is the signal for numbers. Say it another way");
    }
    if (message.includes(STOP)) problems.push(`${STOP} is the end signal. Say it another way`);
    return problems;
  }

  /* Returns {message, row, readsAs, problems}.
     row is every box that needs a key letter, end signal included. It is empty if there is a problem. */
  function prepare(text) {
    const message = tidy(text);
    const problems = findProblems(message);
    if (problems.length || !message) return { message, row: "", readsAs: "", problems };

    let row = "";
    let inSymbols = false;
    for (const c of message) {
      if (isSymbol(c)) {
        row += (inSymbols ? "" : LOOK_DOWN) + above(c);
        inSymbols = true;
        continue;
      }
      // One X closes the symbols, and is also the space after them.
      if (inSymbols) row += "X";
      if (c === " ") row += inSymbols ? "" : "X";
      else if (c === "X") row += `${LOOK_DOWN}X`;
      else row += c;
      inSymbols = false;
    }
    return { message, row: row + END, readsAs: scan(row).text, problems };
  }

  /* ---- After the slider: what the decoded letters say ---- */

  /* Returns {text, looking}. looking is true if the row stops in the middle of some symbols. */
  function scan(row) {
    let text = "";
    let looking = false;
    let symbolCount = 0;
    for (let i = 0; i < row.length; i++) {
      const c = row[i];
      if (!looking && row.startsWith(LOOK_DOWN, i)) {
        looking = true;
        symbolCount = 0;
        i++; // the signal is two letters
      } else if (looking && c !== "X") {
        text += isLetter(c) ? below(c) : c;
        symbolCount++;
      } else if (looking) {
        text += symbolCount ? " " : "X"; // QJX, with nothing in between, is a real X
        looking = false;
      } else {
        text += c === "X" ? " " : c;
      }
    }
    return { text: text.replace(/ +/g, " ").trim(), looking };
  }

  /* ---- Messages for one reader ---- */

  function checkRow(row) {
    if (![...row].every(isLetter) || !row.endsWith(END)) throw new Error("Prepare the message first.");
  }
  const isKey = (key, length) => /^[A-Z]*$/.test(key) && key.length === length;

  /* How many boxes there are on the sheets needed for n boxes. */
  const wholeSheets = (n, sheet) => Math.ceil(n / sheet) * sheet;

  /* Codes the row, then fills the last sheet with random letters that use no key letters. */
  function encode(row, key, sheet = 40, filler = randomLetters) {
    checkRow(row);
    if (!isKey(key, row.length)) throw new Error(`This message needs exactly ${row.length} key letters.`);
    return slide(encodeBox, row, key) + filler(wholeSheets(row.length, sheet) - row.length);
  }

  /* Decodes as far as the key letters reach, and stops at the end signal.
     Returns {row, text, ended, used}. used is how many key letters to cross out. It is final only when
     ended is true. */
  function decode(code, key) {
    const length = Math.min(code.length, key.length);
    let row = "";
    while (row.length < length) {
      row += decodeBox(code[row.length], key[row.length]);
      if (row.endsWith(STOP) && !scan(row).looking) {
        const { text } = scan(row.slice(0, -STOP.length));
        return { row, text, ended: true, used: row.length };
      }
    }
    return { row, text: scan(row).text, ended: false, used: row.length };
  }

  /* ---- Team messages: every reader has a different key, and all of them must take a turn ----
     The first reader cannot see where the message ends, so everybody uses a whole sheet of key letters. */

  /* keys[0] belongs to the reader who goes first.
     Returns every step, from the filled MESSAGE row to the code. */
  function encodeTeam(row, keys, sheet = 40, filler = randomLetters) {
    checkRow(row);
    const size = wholeSheets(row.length, sheet);
    if (!keys.every((key) => isKey(key, size))) {
      throw new Error(`Every reader needs exactly ${size} key letters.`);
    }
    if (new Set(keys).size !== keys.length) {
      throw new Error("Two readers have the same key letters. Everyone needs a different key page.");
    }
    const steps = [row + filler(size - row.length)];
    for (const key of [...keys].reverse()) steps.push(slide(encodeBox, steps.at(-1), key));
    return steps;
  }

  /* One reader's turn. The message appears only when the last reader has taken a turn.
     Returns {out, text, ended}. out goes to the next reader when ended is false. */
  function takeTurn(code, key) {
    if (!isKey(key, code.length)) throw new Error(`This turn needs exactly ${code.length} key letters.`);
    const { row, text, ended: stopped } = decode(code, key);
    // Four Ns turn up by luck now and then. Asking for the X as well makes a false end 26 times rarer.
    const ended = stopped && row.endsWith(END);
    return { out: slide(decodeBox, code, key), text: ended ? text : "", ended };
  }

  /* ---- Letters ---- */

  const onlyLetters = (text) => text.toUpperCase().replace(/[^A-Z]/g, "");
  const onlyCode = (text) => [...text.toUpperCase()].filter((c) => isLetter(c) || isSymbol(c)).join("");

  /* Letters for padding, from the device's secure random generator.
     A byte has 256 values. Using only the first 234 = 9 x 26 makes every letter equally likely. */
  function randomLetters(n) {
    let letters = "";
    while (letters.length < n) {
      const bytes = [...crypto.getRandomValues(new Uint8Array(64))].filter((byte) => byte < 234);
      letters += bytes.map((byte) => LETTERS[byte % 26]).join("");
    }
    return letters.slice(0, n);
  }

  /* ABCDE FGHIJ, ten to a line like the paper sheet. */
  function layout(letters) {
    const lines = letters.match(/.{1,10}/g) ?? [];
    return lines.map((line) => line.replace(/^(.{5})(?=.)/, "$1 ")).join("\n");
  }

  globalThis.OneTimePad = {
    LETTERS,
    SYMBOLS,
    encodeBox,
    decodeBox,
    prepare,
    encode,
    decode,
    wholeSheets,
    encodeTeam,
    takeTurn,
    onlyLetters,
    onlyCode,
    randomLetters,
    layout,
  };
})();
