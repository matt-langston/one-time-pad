/* The command-line tool, run the way a person runs it. */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import "../js/core.js";
import "../version.js";
import { letters } from "./support/random.js";

const pad = globalThis.OneTimePad;
const CLI = fileURLToPath(new URL("../cli.mjs", import.meta.url));
const KEY = "PRACTICEKEYLETTERSONLY";
const TEAM = ["PRACTICEKEYFORPERSONONEDONOTUSEITFORREAL", "THISISAPRETENDKEYFORPERSONTWOONLYFORPLAY"];

/* Runs the tool and types these lines into it. */
function run(args, ...typed) {
  const input = typed.map((line) => `${line}\n`).join("");
  return spawnSync(process.execPath, [CLI, ...args], { input, encoding: "utf8" });
}

describe("one reader", () => {
  test("the practice message is coded and read back", () => {
    const sent = run(["encode"], "Meet at 7:45 PM", KEY);
    assert.equal(sent.status, 0, sent.stderr);
    assert.match(
      sent.stderr,
      /They will read: MEET AT 7:45 PM\nMESSAGE row:\nMEETX ATXQJ\nOYHKX PMXNN\nNN\n/,
    );
    assert.match(sent.stderr, /Cross out those 22 key letters/);
    const code = pad.onlyLetters(sent.stdout);
    assert.equal(code.length, 40);
    assert.equal(code.slice(0, 22), "WMDQDRQSFEPMCQDKUEYZBO");

    const read = run(["decode"], sent.stdout.trimEnd(), "", KEY + letters(18));
    assert.equal(read.status, 0, read.stderr);
    assert.equal(read.stdout, "MEET AT 7:45 PM\n");
    assert.match(read.stderr, /Cross out 22 key letters, up to and including Y\./);
  });

  test("a key can be typed over several lines", () => {
    const sent = run(["encode", "--sheet", "50"], "Meet at 7:45 PM", KEY.slice(0, 10), KEY.slice(10));
    assert.equal(sent.status, 0, sent.stderr);
    assert.equal(pad.onlyLetters(sent.stdout).length, 50);
  });

  test("reading with too few key letters shows what it has, and fails", () => {
    const code = pad.encode(pad.prepare("Meet at 7:45 PM").row, KEY);
    const read = run(["decode"], code, "", KEY.slice(0, 7), "");
    assert.equal(read.status, 1);
    assert.equal(read.stdout, "");
    assert.match(read.stderr, /No end signal found[^]*Decoded so far:\nMEETX AT\n/);
  });

  test("a message that cannot be sent is refused with a reason", () => {
    for (const [message, reason] of [
      ["", /The message is empty\./],
      ["A*B NNNN", /The slider does not have \*\. NNNN is the end signal\. Say it another way\./],
    ]) {
      const { status, stdout, stderr } = run(["encode"], message);
      assert.deepEqual([status, stdout], [1, ""]);
      assert.match(stderr, reason);
    }
  });

  test("a key of the wrong length is refused", () => {
    const { status, stderr } = run(["encode"], "Hi", "ABC", "");
    assert.equal(status, 1);
    assert.match(stderr, /exactly 7 key letters/);
  });
});

describe("a team", () => {
  test("two readers take a turn each", () => {
    const sent = run(["encode", "--team", "2"], "Meet at 7:45 PM", ...TEAM);
    assert.equal(sent.status, 0, sent.stderr);
    assert.match(sent.stderr, /Reader 1: the next 40 unused letters[^]*Reader 2: /);
    assert.match(sent.stderr, /Cross out those 40 key letters on all 2 key pages/);

    const first = run(["decode", "--turn"], sent.stdout.trimEnd(), "", TEAM[0]);
    assert.equal(first.status, 0, first.stderr);
    assert.match(first.stderr, /No message yet\. PASS THIS ON/);

    const second = run(["decode", "--turn"], first.stdout.trimEnd(), "", TEAM[1]);
    assert.equal(second.stdout, "MEET AT 7:45 PM\n");
  });

  test("six is the most readers", () => {
    const keys = Array.from({ length: 6 }, () => letters(40));
    assert.equal(run(["encode", "--team", "6"], "Hi", ...keys).status, 0);
    assert.equal(run(["encode", "--team", "7"], "Hi").status, 2);
  });
});

describe("the arguments", () => {
  test("the version is shown", () => {
    assert.equal(run(["--version"]).stdout, `${globalThis.APP_VERSION}\n`);
  });

  test("anything that makes no sense shows how to use the tool", () => {
    for (const args of [
      [],
      ["code"],
      ["encode", "decode"],
      ["encode", "--sheet", "45"],
      ["encode", "--sheet"],
      ["encode", "--team", "0"],
      ["encode", "--team", "two"],
      ["encode", "--key", "ABC"],
    ]) {
      const { status, stdout, stderr } = run(args);
      assert.deepEqual([status, stdout], [2, ""], args.join(" "));
      assert.match(stderr, /^Usage: node cli\.mjs encode/);
    }
  });
});
