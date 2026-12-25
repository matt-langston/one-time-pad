/* Draws the letter counts on the citizen scientist page. */
"use strict";
(() => {
  const { LETTERS } = globalThis.OneTimePad;

  /* All sizes are in the drawing's own units. It is scaled to fit the page. */
  const WIDTH = 340;
  const HEIGHT = 190;
  const LEFT = 24;
  const TOP = 12;
  const BOTTOM = 168;
  const SLOT = (WIDTH - LEFT) / LETTERS.length;
  const GAP = 3;
  const CORNER = 3;
  const GRID_STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];

  function svg(tag, attributes, text = "") {
    const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
    element.textContent = text;
    return element;
  }
  const level = (y, className) => svg("line", { x1: LEFT, x2: WIDTH, y1: y, y2: y, class: className });

  /* A bar with rounded top corners. */
  function barPath(x, top) {
    const width = SLOT - GAP;
    const r = Math.min(CORNER, (BOTTOM - top) / 2);
    return [
      `M${x + GAP / 2} ${BOTTOM}`,
      `V${top + r}`,
      `q0 ${-r} ${r} ${-r}`,
      `h${width - 2 * r}`,
      `q${r} 0 ${r} ${r}`,
      `V${BOTTOM}z`,
    ].join("");
  }

  /* One bar for each letter, a dashed line at the expected count,
     and a band of one standard deviation around it. */
  function draw({ counts, expected, spread }) {
    const most = Math.max(...counts, expected + spread) * 1.12;
    const yOf = (count) => BOTTOM - (count / most) * (BOTTOM - TOP);
    const step = GRID_STEPS.find((s) => most / s <= 5) ?? GRID_STEPS.at(-1);
    const chart = svg("svg", {
      viewBox: `0 0 ${WIDTH} ${HEIGHT}`,
      role: "img",
      "aria-label": `Counts of each letter. Expected ${expected.toFixed(1)} each.`,
    });

    for (let count = 0; count <= most; count += step) {
      const y = yOf(count);
      chart.append(
        level(y, "grid"),
        svg("text", { x: LEFT - 5, y: y + 3.5, "text-anchor": "end" }, String(count)),
      );
    }

    const bandTop = yOf(expected + spread);
    const bandBottom = yOf(Math.max(0, expected - spread));
    chart.append(
      svg("rect", { x: LEFT, y: bandTop, width: WIDTH - LEFT, height: bandBottom - bandTop, class: "band" }),
    );

    counts.forEach((count, i) => {
      const x = LEFT + i * SLOT;
      const bar = svg("g", { class: "bar" });
      bar.append(svg("rect", { x, y: 8, width: SLOT, height: BOTTOM - 8, class: "hit" }));
      if (count) bar.append(svg("path", { d: barPath(x, yOf(count)), class: "mark" }));
      bar.append(
        svg("text", { x: x + SLOT / 2, y: HEIGHT - 8, "text-anchor": "middle" }, LETTERS[i]),
        svg("title", {}, `${LETTERS[i]}: ${count}, expected ${expected.toFixed(1)}`),
      );
      chart.append(bar);
    });

    chart.append(level(yOf(expected), "expected"));
    return chart;
  }

  globalThis.Histogram = { draw };
})();
