/* The Write page: message, key letters, crossing out, code. */
"use strict";
(() => {
  const pad = globalThis.OneTimePad;
  const { byId, show, say, showPage, drawBoxes, copyFrom, addCopyIcon } = globalThis.Ui;
  const MOST_READERS = 6;

  let row = ""; // the MESSAGE row for what is typed now
  let result = null; // {keys, code, steps} once the code is made. steps is only set for a team message.

  const readers = () => Number(byId("readers").value);
  const sheet = () => Number(byId("sheet").value);
  const isTeam = () => readers() > 1;
  const lettersNeeded = () => (isTeam() ? pad.wholeSheets(row.length, sheet()) : row.length);

  /* The first reader's elements are writeKey, writeCount and so on. The second reader's are writeKey2, writeCount2. */
  const numbered = (name, i) => (i ? `${name}${i + 1}` : name);
  const typedKeys = () =>
    Array.from({ length: readers() }, (_, i) => pad.onlyLetters(byId(numbered("writeKey", i)).value));

  /* The page has one key box. The boxes for the other readers are copies of it. */
  function addKeyBox(i) {
    const label = byId("writeKeyLabel").cloneNode();
    const box = byId("writeKey").cloneNode();
    const count = byId("writeCount").cloneNode();
    label.id = numbered("writeKeyLabel", i);
    box.id = numbered("writeKey", i);
    count.id = numbered("writeCount", i);
    label.htmlFor = box.id;
    label.textContent = `Reader ${i + 1}’s key letters`;

    const part = document.createElement("div");
    part.id = numbered("writeKeyPart", i);
    part.append(label, box, count);
    byId("encode").before(part);
  }

  function messageChanged() {
    const { row: prepared, readsAs, problems } = pad.prepare(byId("message").value);
    row = prepared;
    byId("messageBad").textContent = problems.length ? `${problems.join(". ")}.` : "";
    byId("readsAs").textContent = row ? `They will read: ${readsAs}` : "";

    show("writeKeyCard", row);
    show("oneKeyHelp", !isTeam());
    show("teamKeyHelp", isTeam());
    byId("need").textContent = lettersNeeded();
    byId("needTeam").textContent = lettersNeeded();
    byId("readersCount").textContent = readers();
    byId("writeKeyLabel").textContent = isTeam() ? "Reader 1’s key letters" : "Key letters";
    for (let i = 1; i < MOST_READERS; i++) show(numbered("writeKeyPart", i), i < readers());
    keysChanged();
  }

  /* Reports on each key box, and allows the next step only when every one is right. */
  function keysChanged() {
    const need = lettersNeeded();
    const keys = typedKeys();
    let ready = Boolean(row);
    keys.forEach((key, i) => {
      const extra = key.length - need;
      const sameAs = keys.indexOf(key);
      const status = numbered("writeCount", i);
      if (extra > 0) {
        say(status, `That is ${extra} too many. Type only ${need}.`, "warn");
      } else if (extra < 0) {
        say(status, `${key.length} of ${need} typed.`);
      } else if (need && sameAs < i) {
        say(
          status,
          `These are the same letters as reader ${sameAs + 1}’s. Everyone needs a different key page.`,
          "warn",
        );
      } else {
        say(status, `${key.length} of ${need} typed.`, "good");
        return;
      }
      ready = false;
    });
    byId("encode").disabled = !ready;
  }

  /* From here the message cannot be edited, because a second version would use the same key letters twice. */
  function makeCode() {
    const keys = typedKeys();
    if (isTeam()) {
      const steps = pad.encodeTeam(row, keys, sheet());
      result = { keys, steps, code: steps.at(-1) };
    } else {
      result = { keys, steps: null, code: pad.encode(row, keys[0], sheet()) };
    }
    byId("crossCount").textContent = keys.join("").length;
    byId("crossWhere").textContent = isTeam() ? "key pages, one for each reader," : "key page";
    byId("crossKey").textContent = isTeam()
      ? keys.map((key, i) => `Reader ${i + 1}\n${pad.layout(key)}`).join("\n\n")
      : pad.layout(keys[0]);
    show("writeSteps", false);
    show("writeCross", true);
    scrollTo(0, 0);
  }

  /* The rows for "See how each box was made", from the message down to the code. */
  function workedRows({ keys, steps, code }) {
    if (!steps) {
      return [
        ["KEY", keys[0]],
        ["MESSAGE", row],
        ["CODE", code],
      ];
    }
    const rows = [["MESSAGE", steps[0]]];
    for (let reader = keys.length, step = 1; reader >= 1; reader--, step++) {
      rows.push([`KEY ${reader}`, keys[reader - 1]], [reader === 1 ? "CODE" : `STEP ${step}`, steps[step]]);
    }
    return rows;
  }

  function describeFiller(count) {
    if (!count) return "";
    return result.steps
      ? `The last ${count} boxes of the message row are random letters to fill the sheet.`
      : `The last ${count} boxes are random letters to fill the sheet. They used no key letters.`;
  }

  function showCode() {
    byId("code").textContent = pad.layout(result.code);
    byId("filler").textContent = describeFiller(result.code.length - row.length);
    drawBoxes("writeBoxes", workedRows(result));
    show("teamSend", result.steps);
    show("writeCross", false);
    show("writeDone", true);
    scrollTo(0, 0);
  }

  async function copyCode() {
    byId("copy").textContent = (await copyFrom(byId("code"))) ? "Copied" : "Select the code and copy it";
    setTimeout(() => {
      byId("copy").textContent = "Copy it";
    }, 2000);
  }

  function shareCode() {
    // Closing the share sheet without choosing anything counts as an error. There is nothing to do about it.
    navigator.share({ text: pad.layout(result.code) }).catch(() => {});
  }

  function clear() {
    result = null;
    byId("message").value = "";
    byId("readers").value = "1";
    for (let i = 0; i < MOST_READERS; i++) byId(numbered("writeKey", i)).value = "";
    for (const id of ["crossKey", "code", "filler", "writeBoxes"]) byId(id).replaceChildren();
    show("writeSteps", true);
    show("writeCross", false);
    show("writeDone", false);
    messageChanged();
  }

  /* Opens the page with a practice message. One key makes an ordinary message, more make a team message. */
  function fillExample(message, keys) {
    clear();
    byId("message").value = message;
    byId("readers").value = String(keys.length);
    byId("sheet").value = "40";
    keys.forEach((key, i) => {
      byId(numbered("writeKey", i)).value = key;
    });
    messageChanged();
    showPage("write");
  }

  /* True for the key letters just used, so the Read page can say so if they are pasted as the code. */
  const justUsed = (letters) => Boolean(result?.keys.includes(letters));

  for (let i = 1; i < MOST_READERS; i++) addKeyBox(i);
  for (let i = 0; i < MOST_READERS; i++) {
    addCopyIcon(numbered("writeKey", i), "the key letters");
    byId(numbered("writeKey", i)).addEventListener("input", keysChanged);
  }
  addCopyIcon("message", "the message");
  addCopyIcon("code", "the code");
  byId("message").addEventListener("input", messageChanged);
  byId("readers").addEventListener("change", messageChanged);
  byId("sheet").addEventListener("change", messageChanged);
  byId("encode").addEventListener("click", makeCode);
  byId("crossed").addEventListener("click", showCode);
  byId("copy").addEventListener("click", copyCode);
  byId("share").addEventListener("click", shareCode);
  byId("share").hidden = !navigator.share;
  byId("writeClear").addEventListener("click", clear);
  clear();

  globalThis.WritePage = { fillExample, justUsed };
})();
