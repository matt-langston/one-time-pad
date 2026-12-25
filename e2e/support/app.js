/* What the browser tests share: a served copy of the app, and the steps a person takes. */
import { test as base, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { startServer } from "./server.js";

export { expect };
export const KEY = "PRACTICEKEYLETTERSONLY";
export const TEAM = ["PRACTICEKEYFORPERSONONEDONOTUSEITFORREAL", "THISISAPRETENDKEYFORPERSONTWOONLYFORPLAY"];
export const COVERAGE_FOLDER = "coverage/browser";
const MEASURE = process.env.COVERAGE === "1";

export const test = base.extend({
  /* A script error in the page fails the test. */
  page: async ({ page }, use, testInfo) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const measured = MEASURE && testInfo.project.name.startsWith("chromium");
    if (measured) await page.coverage.startJSCoverage({ resetOnNavigation: false });
    await use(page);
    if (measured) await saveCoverage(await page.coverage.stopJSCoverage(), testInfo.testId);
    expect(errors).toEqual([]);
  },

  // Playwright finds out what a fixture needs from this pattern, even when it needs nothing.
  // eslint-disable-next-line no-empty-pattern
  server: async ({}, use) => {
    const server = await startServer();
    await use(server);
    await server.stop();
  },

  /* The app, freshly opened. */
  app: async ({ page, server }, use) => {
    await page.goto(server.url);
    await use(new App(page));
  },
});

async function saveCoverage(entries, name) {
  await mkdir(COVERAGE_FOLDER, { recursive: true });
  await writeFile(`${COVERAGE_FOLDER}/${name}.json`, JSON.stringify(entries));
}

export class App {
  constructor(page) {
    this.page = page;
    this.code = page.locator("#code");
    this.message = page.locator("#plain");
    this.readStatus = page.locator("#readStatus");
  }

  button(name) {
    return this.page.getByRole("button", { name, exact: true });
  }

  open(name) {
    return this.page.getByRole("navigation").getByRole("button", { name }).click();
  }

  async startWriting(message, ...keys) {
    await this.open("Write");
    if (keys.length > 1) await this.page.getByLabel("Who will read it?").selectOption(String(keys.length));
    await this.page.getByLabel("Message", { exact: true }).fill(message);
    for (const [i, key] of keys.entries()) {
      const label = keys.length > 1 ? `Reader ${i + 1}’s key letters` : "Key letters";
      await this.page.locator("#writeKeyCard").getByLabel(label, { exact: true }).fill(key);
    }
  }

  /* Writes a message and returns the code. */
  async write(message, ...keys) {
    await this.startWriting(message, ...keys);
    await this.button("Make the code").click();
    await this.button("They are crossed out. Show the code").click();
    return this.code.textContent();
  }

  async read(code, key) {
    await this.open("Read");
    await this.page.locator("#got").fill(code);
    await this.page.locator("#readKey").fill(key);
  }

  async takeTurn(given, key) {
    await this.open("Read");
    await this.page.getByLabel("Who is reading?").selectOption("team");
    await this.read(given, key);
  }
}
