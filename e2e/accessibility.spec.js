import AxeBuilder from "@axe-core/playwright";
import { expect, KEY, test } from "./support/app.js";

/* Opens every page and every step, with all the hidden parts unfolded. */
const SCREENS = {
  "Write, with nothing typed": (app) => app.open("Write"),
  "Write, with a message": (app) => app.startWriting("Meet at 7:45 PM", KEY),
  "Write, with the code": (app) => app.write("Meet at 7:45 PM", KEY),
  "Read, with a message": async (app) => app.read(await app.write("Meet at 7:45 PM", KEY), KEY),
  Help: (app) => app.open("Help"),
  "Why no AI can break it": (app) => app.page.locator(".tease button").click(),
  "Test your own letters": async (app) => {
    await app.open("Help");
    await app.page.locator("#further [data-view=science]").click();
    await app.button("Plain English").click();
  },
  "About the author": (app) => app.page.locator("footer button").click(),
};

for (const [name, open] of Object.entries(SCREENS)) {
  test(`${name}: no accessibility problems, and no sideways scrolling`, async ({ app, page }) => {
    await app.open("Write");
    await open(app);
    await page.evaluate(() => document.querySelectorAll("details").forEach((part) => (part.open = true)));
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0].html}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
      0,
    );
  });
}
