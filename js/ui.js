/* Small helpers shared by every screen. */
"use strict";
(() => {
  const byId = (id) => document.getElementById(id);

  function show(id, visible) {
    byId(id).hidden = !visible;
  }

  /* kind is a class name: "note", "good" or "warn". */
  function say(id, text, kind = "note") {
    byId(id).textContent = text;
    byId(id).className = kind;
  }

  /* Shows one page and marks its button in the menu. */
  function showPage(name) {
    for (const page of document.querySelectorAll("[data-page]")) {
      page.hidden = page.dataset.page !== name;
    }
    for (const button of document.querySelectorAll("[data-view]")) {
      if (button.dataset.view === name) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    }
    scrollTo(0, 0);
  }

  const countKeyLetters = (n) => (n === 1 ? "1 key letter" : `${n} key letters`);

  /* One table row that starts with a heading. */
  function addRow(table, heading, cells) {
    const row = table.insertRow();
    const head = row.appendChild(document.createElement("th"));
    head.scope = "row";
    head.textContent = heading;
    for (const cell of cells) row.insertCell().textContent = cell;
    return row;
  }

  /* Draws rows of letters the way the paper sheet does, ten boxes to a line.
     rows is a list of [heading, letters]. The heading is also the row's class name. */
  function drawBoxes(id, rows) {
    const PER_LINE = 10;
    const tables = [];
    for (let start = 0; start < rows[0][1].length; start += PER_LINE) {
      const table = document.createElement("table");
      for (const [heading, letters] of rows) {
        const cells = [...letters.slice(start, start + PER_LINE).padEnd(PER_LINE)];
        addRow(table, heading, cells).className = heading.toLowerCase();
      }
      tables.push(table);
    }
    byId(id).replaceChildren(...tables);
  }

  /* ---- Copying ---- */

  const textOf = (box) => ("value" in box ? box.value : box.textContent);

  async function copyFrom(box) {
    try {
      await navigator.clipboard.writeText(textOf(box));
      return true;
    } catch {
      // Some browsers have no clipboard for a page opened from a file. Selecting the text still works.
      if ("value" in box) box.select();
      else getSelection().selectAllChildren(box);
      return document.execCommand("copy");
    }
  }

  const ICONS = { copy: "M9 9h11v11H9z M5 15H4V4h11v1", done: "M5 13l4 4L19 7" };

  function drawIcon(button, name) {
    const make = (tag) => document.createElementNS("http://www.w3.org/2000/svg", tag);
    const svg = make("svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.appendChild(make("path")).setAttribute("d", ICONS[name]);
    button.replaceChildren(svg);
  }

  /* Puts a copy icon in the corner of a box. The struck-through key letters have none,
     so that nobody takes them for the code. */
  function addCopyIcon(id, what) {
    const box = byId(id);
    const frame = document.createElement("div");
    const button = document.createElement("button");
    frame.className = "copybox";
    box.replaceWith(frame);
    frame.append(box, button);

    function reset() {
      drawIcon(button, "copy");
      button.classList.remove("done");
      button.setAttribute("aria-label", `Copy ${what}`);
    }
    button.type = "button";
    button.className = "copyicon";
    button.title = `Copy ${what}`;
    reset();
    button.addEventListener("click", async () => {
      if (!textOf(box).trim() || !(await copyFrom(box))) return;
      drawIcon(button, "done");
      button.classList.add("done");
      button.setAttribute("aria-label", "Copied");
      setTimeout(reset, 1500);
    });
  }

  globalThis.Ui = { byId, show, say, showPage, countKeyLetters, addRow, drawBoxes, copyFrom, addCopyIcon };
})();
