/* The Read page: a code and key letters go in, and a message or the next reader's letters come out. */
"use strict";
(() => {
  const pad = globalThis.OneTimePad;
  const { byId, show, say, showPage, countKeyLetters, drawBoxes, addCopyIcon } = globalThis.Ui;
  const RESULTS = ["plain", "readCross", "readCrossKey", "passOn", "passCrossKey"];

  function changed() {
    const code = pad.onlyCode(byId("got").value);
    const key = pad.onlyLetters(byId("readKey").value);
    const isKey = code !== "" && (code === key || globalThis.WritePage.justUsed(code));
    const isPartial = code.length % 40 !== 0 && code.length % 50 !== 0;
    describeCode(code, isKey, isPartial);

    for (const id of RESULTS) byId(id).textContent = "";
    for (const id of ["readDone", "readPass", "readDetails"]) show(id, false);
    say("readStatus", "");
    if (!code || !key || isKey) return;
    if (byId("how").value === "team") takeTurn(code, key);
    else readAlone(code, key, isPartial);
  }

  function describeCode(code, isKey, isPartial) {
    if (isKey) {
      say(
        "gotCount",
        "These are the key letters, not the code. On the Write page, press “They are crossed out. Show the code” and copy the letters that appear.",
        "warn",
      );
    } else if (isPartial) {
      say(
        "gotCount",
        `${code.length} boxes. A code made with this app has 40 or 50 for each sheet. A shorter one may have been made by hand, or some letters may be missing.`,
      );
    } else {
      say("gotCount", code ? `${code.length} boxes.` : "");
    }
  }

  /* One reader. The message appears box by box, and stops at the end signal.
     A short message made by hand may have no end signal. Then only the reader can tell whether the letters make sense. */
  function readAlone(code, key, isPartial) {
    const { row, text, ended, used } = pad.decode(code, key);
    drawBoxes("readBoxes", [
      ["KEY", key.slice(0, used)],
      ["CODE", code.slice(0, used)],
      ["MESSAGE", row],
    ]);
    show("readDetails", true);

    if (ended) {
      const extra = key.length - used;
      const warning = `You typed ${countKeyLetters(extra)} more than it needed. Do not cross ${extra === 1 ? "that one" : "those"} out.`;
      say("readStatus", `Stop. That is the end of the message.${extra ? ` ${warning}` : ""}`, "good");
      byId("readCross").textContent =
        `Now cross out these ${countKeyLetters(used)} on your key page. Never use them again.`;
      showMessage(text, key.slice(0, used));
    } else if (key.length >= code.length && !isPartial) {
      say(
        "readStatus",
        "No end signal found. Check that you started at the first letter not crossed out, that you have the right key page, and that every letter is typed correctly. Do not cross anything out yet.",
        "warn",
      );
    } else if (key.length >= code.length) {
      say(
        "readStatus",
        "There is no end signal. If the letters below make sense, you have read the whole message. If they do not, check that the whole code is in the box above, that you started at the first key letter not crossed out, that you have the right key page, and that every letter is typed correctly.",
      );
      byId("readCross").textContent =
        `Only if it makes sense, cross out these ${countKeyLetters(used)} on your key page. Never use them again.`;
      showMessage(row, key.slice(0, used));
    } else {
      say("readStatus", `${key.length} typed. Keep going.`);
    }
  }

  /* One turn in a team message. Nothing is shown until the whole sheet is done,
     because only the last reader can see where the message ends. */
  function takeTurn(code, key) {
    const need = code.length;
    if (key.length > need) {
      return say("readStatus", `That is ${key.length - need} too many. Type only ${need}.`, "warn");
    }
    if (key.length < need) {
      return say(
        "readStatus",
        `${key.length} of ${need} typed. In a team message you use a whole sheet of key letters.`,
      );
    }
    const { out, text, ended } = pad.takeTurn(code, key);
    drawBoxes("readBoxes", [
      ["KEY", key],
      ["GIVEN", code],
      [ended ? "MESSAGE" : "PASS ON", out],
    ]);
    show("readDetails", true);

    if (ended) {
      say("readStatus", "You are the last reader. The message is below.", "good");
      byId("readCross").textContent =
        `Read it to your team. Then cross out all ${countKeyLetters(need)} on your key page. Never use them again.`;
      showMessage(text, key);
    } else {
      say("readStatus", "Your turn is done.", "good");
      byId("passOn").textContent = pad.layout(out);
      byId("passCount").textContent = need;
      byId("passCrossKey").textContent = pad.layout(key);
      show("readPass", true);
    }
  }

  function showMessage(text, usedKey) {
    byId("plain").textContent = text || "(an empty message)";
    byId("readCrossKey").textContent = pad.layout(usedKey);
    show("readDone", true);
  }

  function clear() {
    byId("how").value = "one";
    byId("got").value = "";
    byId("readKey").value = "";
    byId("readBoxes").replaceChildren();
    changed();
  }

  /* Opens the page with a practice code for one reader. */
  function fillExample(code, key) {
    clear();
    byId("got").value = pad.layout(code);
    byId("readKey").value = key;
    changed();
    showPage("read");
  }

  addCopyIcon("got", "the code");
  addCopyIcon("readKey", "the key letters");
  addCopyIcon("plain", "the message");
  addCopyIcon("passOn", "the letters to pass on");
  byId("how").addEventListener("change", changed);
  byId("got").addEventListener("input", changed);
  byId("readKey").addEventListener("input", changed);
  byId("readClear").addEventListener("click", clear);
  clear();

  globalThis.ReadPage = { fillExample };
})();
