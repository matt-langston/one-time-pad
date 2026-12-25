/* The Help page: the examples, the slider's rows and the iPhone steps. */
"use strict";
(() => {
  const { LETTERS, SYMBOLS, prepare } = globalThis.OneTimePad;
  const { byId, show } = globalThis.Ui;
  const { fillExample } = globalThis.WritePage;
  const { fillExample: fillReadExample } = globalThis.ReadPage;

  /* Pretend keys, made of words so that nobody mistakes them for real ones. */
  const MESSAGE = "Meet at 7:45 PM";
  const KEY =
    "PRACTICEKEYLETTERSONLYNEVERUSETHESELETTERSFORAREALMESSAGEBECAUSEEVERYONEWHOVISITSTHISPAGECANREADTHEM";
  const TEAM_KEYS = ["PRACTICEKEYFORPERSONONEDONOTUSEITFORREAL", "THISISAPRETENDKEYFORPERSONTWOONLYFORPLAY"];

  const MORE_MESSAGES = {
    words: "Meet me by the old oak tree",
    numbers: "Bus 52 at 9:30, bring $8",
    realX: "Fix the taxi by six",
    long: "The library closes early today, so please bring the books back before lunch",
  };
  const HANDMADE_CODE = "DPDHKKQGTDTFZGJT"; // THEKETTLEISREADY, with no spaces, end signal or padding

  /* An iPad says it is a Mac, but a Mac has no touch screen. */
  const isAppleTouchDevice =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const isInstalled = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  const needsInstalling = isAppleTouchDevice && !isInstalled;

  const practiceKeyFor = (message) => KEY.slice(0, prepare(message).row.length);
  byId("example").addEventListener("click", () => fillExample(MESSAGE, [practiceKeyFor(MESSAGE)]));
  for (const button of document.querySelectorAll("[data-example]")) {
    const message = MORE_MESSAGES[button.dataset.example];
    button.addEventListener("click", () => fillExample(message, [practiceKeyFor(message)]));
  }
  byId("handmadeExample").addEventListener("click", () =>
    fillReadExample(HANDMADE_CODE, KEY.slice(0, HANDMADE_CODE.length)),
  );
  byId("teamExample").addEventListener("click", () => fillExample(MESSAGE, TEAM_KEYS));
  const half = (from, to) => `${LETTERS.slice(from, to)}\n${SYMBOLS.slice(from, to)}`;
  byId("rows").textContent = `${half(0, 13)}\n\n${half(13, 26)}`;
  show("install", needsInstalling);

  globalThis.HelpPage = { needsInstalling };
})();
