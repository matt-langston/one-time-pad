#!/usr/bin/env node
/* Command-line tool. It asks for the message and key instead of taking them as arguments,
   so they do not end up in the terminal's history. Only the result goes to standard output. */
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";
import "./js/core.js";
import "./version.js";

const USAGE = `Usage: node cli.mjs encode [--sheet 40|50] [--team 2-6]
       node cli.mjs decode [--turn]
       node cli.mjs --version`;

const pad = globalThis.OneTimePad;
const input = createInterface({ input: process.stdin });
const lines = input[Symbol.asyncIterator]();
const say = (text) => console.error(text);
const nextLine = async () => (await lines.next()).value ?? "";

async function ask(question) {
  process.stderr.write(`${question}\n> `);
  return nextLine();
}

/* A key or code can be typed over several lines. It is finished when there are enough letters,
   or at an empty line. */
async function askLetters(question, clean, enough = Infinity) {
  let letters = "";
  let line = await ask(`${question} Finish with an empty line.`);
  while (line.trim()) {
    letters += clean(line);
    if (letters.length >= enough) break;
    process.stderr.write("> ");
    line = await nextLine();
  }
  return letters;
}

async function encode({ sheet, team }) {
  const { row, readsAs, problems } = pad.prepare(await ask("Message, on one line:"));
  if (problems.length) throw new Error(`${problems.join(". ")}.`);
  if (!row) throw new Error("The message is empty.");
  say(`\nThey will read: ${readsAs}\nMESSAGE row:\n${pad.layout(row)}\n`);
  await (team > 1 ? encodeForTeam(row, sheet, team) : encodeForOne(row, sheet));
}

async function encodeForOne(row, sheet) {
  const key = await askLetters(`The next ${row.length} unused key letters.`, pad.onlyLetters, row.length);
  const code = pad.encode(row, key, sheet);
  say(`\nCross out those ${row.length} key letters. Never use them again.\nCODE to send:`);
  console.log(pad.layout(code));
}

async function encodeForTeam(row, sheet, team) {
  const size = pad.wholeSheets(row.length, sheet);
  const keys = [];
  for (let reader = 1; reader <= team; reader++) {
    const question = `Reader ${reader}: the next ${size} unused letters from the key page you share.`;
    keys.push(await askLetters(question, pad.onlyLetters, size));
  }
  const code = pad.encodeTeam(row, keys, sheet).at(-1);
  say(
    `\nCross out those ${size} key letters on all ${team} key pages. Never use them again.\nCODE for reader 1:`,
  );
  console.log(pad.layout(code));
}

async function decode() {
  const code = await askLetters("The code.", pad.onlyCode);
  const key = await askLetters("Key letters, from the first unused one.", pad.onlyLetters, code.length);
  const { row, text, ended, used } = pad.decode(code, key);
  if (!ended) {
    throw new Error(
      `No end signal found. Either more key letters are needed, the wrong ones were used, or part of the code is missing.\nDecoded so far:\n${pad.layout(row)}`,
    );
  }
  say(`\nEnd signal found. Cross out ${used} key letters, up to and including ${key[used - 1]}.\nMESSAGE:`);
  console.log(text);
}

async function takeTurn() {
  const code = await askLetters("The letters you were given.", pad.onlyCode);
  const question = `Your next ${code.length} unused key letters.`;
  const key = await askLetters(question, pad.onlyLetters, code.length);
  const { out, text, ended } = pad.takeTurn(code, key);
  say(`\nCross out those ${code.length} key letters.`);
  if (ended) {
    say("MESSAGE:");
    console.log(text);
  } else {
    say(
      "No message yet. PASS THIS ON to the next reader. If you are the last reader, a key letter is wrong or a turn was missed.",
    );
    console.log(pad.layout(out));
  }
}

/* Returns the chosen command, or null if the arguments make no sense. */
function readArguments() {
  let parsed;
  try {
    parsed = parseArgs({
      allowPositionals: true,
      options: {
        sheet: { type: "string", default: "40" },
        team: { type: "string", default: "1" },
        turn: { type: "boolean", default: false },
        version: { type: "boolean", default: false },
      },
    });
  } catch {
    return null;
  }
  const { values, positionals } = parsed;
  if (values.version) return () => console.log(globalThis.APP_VERSION);

  const command = positionals.join(" ");
  const sheet = Number(values.sheet);
  const team = Number(values.team);
  if (command === "encode" && [40, 50].includes(sheet) && [1, 2, 3, 4, 5, 6].includes(team)) {
    return () => encode({ sheet, team });
  }
  if (command === "decode") return values.turn ? takeTurn : decode;
  return null;
}

const run = readArguments();
if (!run) {
  say(USAGE);
  process.exitCode = 2;
} else {
  try {
    await run();
  } catch (error) {
    say(`\n${error.message}`);
    process.exitCode = 1;
  }
}
input.close();
