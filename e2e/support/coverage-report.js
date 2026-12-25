/* Prints how much of each script the browser tests ran. First run: COVERAGE=1 npm run test:browser */
import { readdir, readFile } from "node:fs/promises";
import { COVERAGE_FOLDER } from "./app.js";

const scripts = new Map(); // name -> {source, ran}. ran has a true for every character that ran in some test.

for (const file of await readdir(COVERAGE_FOLDER)) {
  for (const { url, source, functions } of JSON.parse(await readFile(`${COVERAGE_FOLDER}/${file}`))) {
    const name = new URL(url).pathname.match(/js\/\w+\.js$/)?.[0];
    if (!name || !source) continue;
    if (!scripts.has(name)) scripts.set(name, { source, ran: Array(source.length).fill(false) });

    // The ranges of one function are nested, so a later one is more precise than those before it.
    const counts = Array(source.length).fill(0);
    for (const { ranges } of functions) {
      for (const { startOffset, endOffset, count } of ranges) counts.fill(count, startOffset, endOffset);
    }
    const { ran } = scripts.get(name);
    counts.forEach((count, i) => {
      if (count) ran[i] = true;
    });
  }
}

for (const [name, { source, ran }] of [...scripts].sort()) {
  const missed = [];
  let total = 0;
  let start = 0;
  source.split("\n").forEach((line, i) => {
    const isCode = /\w/.test(line) && !/^\s*(\/\*|\/\/)/.test(line);
    if (isCode) {
      total++;
      const missesSome = [...line].some((c, j) => /\S/.test(c) && !ran[start + j]);
      if (missesSome) missed.push(i + 1);
    }
    start += line.length + 1;
  });
  const percent = ((100 * (total - missed.length)) / total).toFixed(1);
  console.log(
    `${name.padEnd(18)} ${percent.padStart(5)}% of lines  ${missed.length ? `not all run: ${missed}` : ""}`,
  );
}
