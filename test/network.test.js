/* The page's scripts may use only what is listed here, so nothing that can reach a network gets in unnoticed.
   docs/security.md explains why the browser's own policy is not enough. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
const withoutComments = (code) => code.replace(/\/\*[^]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");
const scripts = [
  "version.js",
  ...readdirSync(new URL("../js/", import.meta.url)).map((name) => `js/${name}`),
];

const ALLOWED = {
  navigator: ["clipboard", "maxTouchPoints", "serviceWorker", "share", "standalone", "storage", "userAgent"],
  location: ["protocol", "reload"],
  globalThis: [
    "APP_VERSION",
    "HelpPage",
    "Histogram",
    "LetterStats",
    "OneTimePad",
    "ReadPage",
    "Ui",
    "WritePage",
  ],
};
const FORBIDDEN =
  /\b(fetch|XMLHttpRequest|WebSocket|WebSocketStream|WebTransport|EventSource|RTC\w+|sendBeacon|Worker|SharedWorker|BroadcastChannel|Image|Audio|FontFace|FormData|bluetooth|usb|serial|hid|nfc|NDEFReader|geolocation|mediaDevices|eval|Function|import|importScripts|require|postMessage|localStorage|sessionStorage|indexedDB|cookie|caches|cookieStore|window|self|parent|opener|frames|open|href|src|srcset|action|submit|assign|pushState|replaceState|navigate|innerHTML|outerHTML|insertAdjacentHTML|write|writeln|DOMParser|cssText|setProperty|backgroundImage)\b/;

for (const name of scripts) {
  test(`${name} uses nothing that can reach a network or save what is typed`, () => {
    const code = withoutComments(read(name)).replace(/"(?:[^"\\\n]|\\.)*"/g, '""');
    assert.equal(code.match(FORBIDDEN)?.[0], undefined);
    for (const [object, allowed] of Object.entries(ALLOWED)) {
      // Every use has to name what it uses. navigator[something] or const n = navigator would hide it.
      for (const [use, , property] of code.matchAll(new RegExp(`\\b${object}\\b(\\??\\.(\\w+))?`, "g"))) {
        assert.ok(allowed.includes(property), `${use} is not on the list`);
      }
    }
  });
}

test("the scan notices each way of sending something", () => {
  const ways = ["fetch(x)", "new RTCPeerConnection()", "open(x)", "a.href = x", "navigator.sendBeacon(x)"];
  for (const way of ways) assert.match(way, FORBIDDEN);
});

test("the page has no scripts of its own, only the files that are scanned", () => {
  const page = read("index.html");
  const loaded = [...page.matchAll(/<script src="([^"]+)"><\/script>/g)].map((match) => match[1]);
  assert.deepEqual([...loaded].sort(), [...scripts].sort());
  assert.equal(page.match(/<script/g).length, loaded.length);
  assert.doesNotMatch(page, /\son\w+=|javascript:/i);
});

test("the policy starts by blocking everything", () => {
  const policy = read("index.html").match(/Content-Security-Policy" content="([^"]+)"/)[1];
  assert.match(policy, /^default-src 'none';/);
  assert.doesNotMatch(policy, /https?:|\*|unsafe|data:|blob:|connect-src|frame-src/);
});

test("the part that works in the background asks only for the app's own files", () => {
  const code = withoutComments(read("sw.js"));
  assert.deepEqual(code.match(/\bfetch\([^)]*\)/g), ["fetch(address)"]);
  assert.deepEqual(code.match(/importScripts\([^)]*\)/g), ['importScripts("version.js")']);
  assert.doesNotMatch(
    code,
    /https?:|postMessage|XMLHttpRequest|WebSocket|"(message|push|sync|periodicsync)"/,
  );
});
