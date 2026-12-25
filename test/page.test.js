/* Checks on the app's files that need no browser. The browser tests are in e2e/. */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import "../js/core.js";
import "../version.js";

const pad = globalThis.OneTimePad;
const pathOf = (name) => new URL(`../${name}`, import.meta.url);
const read = (name) => readFileSync(pathOf(name), "utf8");
const page = read("index.html");
const allMatches = (text, pattern) => [...text.matchAll(pattern)].map((match) => match[1]);

test("the worked example on the Help page is right", () => {
  const shown = page.match(/id="padded">([^]*?)<\/pre>/)[1];
  const [code, padding] = shown.split(/<span class="padding">|<\/span>/).map(pad.onlyLetters);
  const { row } = pad.prepare("MEET AT 7:45 PM");
  const noPadding = () => "";
  assert.equal(code, pad.encode(row, "PRACTICEKEYLETTERSONLY", 40, noPadding));
  assert.deepEqual([code.length, padding.length], [22, 18]);
});

test("one code really does fit all three messages shown", () => {
  const shown = page.match(/id="fits">([^]*?)<\/pre>/)[1];
  const lines = [...shown.matchAll(/Key ([A-Z]{5}) gives ([A-Z]{5})/g)];
  assert.equal(lines.length, 3);
  for (const [, key, message] of lines) {
    const decoded = [..."WMDQD"].map((c, i) => pad.decodeBox(c, key[i])).join("");
    assert.equal(decoded, message);
  }
});

test("every file the app needs is saved for offline use", () => {
  const saved = allMatches(read("sw.js").match(/FILES = \[([^\]]+)\]/)[1], /"([^"]+)"/g);
  const used = [
    ...allMatches(page, /(?:src|href)="([^"#:]+)"/g),
    ...JSON.parse(read("manifest.webmanifest")).icons.map((icon) => icon.src),
  ];
  for (const name of used) assert.ok(saved.includes(name), `${name} is not saved`);
  for (const name of saved) assert.ok(existsSync(pathOf(name)), `${name} does not exist`);
});

test("every link on the page is secure, and opens without giving the new page any control", () => {
  for (const [tag] of page.matchAll(/<a [^>]+>/g)) {
    assert.match(tag, /href="(https:\/\/|pdf\/)/);
    assert.match(tag, /target="_blank" rel="noopener"/);
  }
});

test("the version is the same everywhere", () => {
  const version = globalThis.APP_VERSION;
  assert.match(version, /^\d+\.\d+\.\d+$/);
  assert.equal(JSON.parse(read("package.json")).version, version);
  assert.match(read("CHANGELOG.md"), new RegExp(`^## ${version.replaceAll(".", "\\.")} `, "m"));
});
