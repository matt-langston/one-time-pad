import { fileURLToPath } from "node:url";
import { expect, KEY, test } from "./support/app.js";

const FOOTER = "#offline";

/* Raises the version, the way a release does. */
async function release(server, version) {
  server.replace("version.js", `globalThis.APP_VERSION = "${version}";`);
  server.replace("style.css", `${await server.read("style.css")}\n/* ${version} */`);
}
const lookForUpdate = (page) => page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));

test("the app opens and works with the server gone", async ({ app, page, server }) => {
  await expect(page.locator(FOOTER)).toHaveText("Works offline.");
  await server.stop();
  await page.reload();
  await app.read(await app.write("Meet at 7:45 PM", KEY), KEY);
  await expect(app.message).toHaveText("MEET AT 7:45 PM");
  for (const link of ["pdf/blank-sheets.pdf", "pdf/worked-example.pdf", "pdf/qr-code.pdf"]) {
    expect(await page.evaluate(async (url) => (await caches.match(url))?.status, link)).toBe(200);
  }
});

test("a new version is offered, and nothing changes until it is accepted", async ({ app, page, server }) => {
  await expect(page.locator(FOOTER)).toHaveText("Works offline.");
  await page.reload();
  await app.startWriting("Do not lose this");
  await release(server, "99.0.0");
  await lookForUpdate(page);
  await expect(page.getByText("A new version is ready.")).toBeVisible();
  await expect(page.getByLabel("Message", { exact: true })).toHaveValue("Do not lose this");

  await app.button("Update now").click();
  await expect(page.locator("#version")).toHaveText("Version 99.0.0.");
  await expect.poll(() => page.evaluate(() => caches.keys())).toEqual(["one-time-pad-99.0.0"]);

  await server.stop();
  await page.reload();
  await expect(page.locator("#version")).toHaveText("Version 99.0.0.");
});

test("a new version that cannot be saved completely leaves the old one alone", async ({
  app,
  page,
  server,
}) => {
  await expect(page.locator(FOOTER)).toHaveText("Works offline.");
  const before = await page.locator("#version").textContent();
  await release(server, "99.0.0");
  server.replace("sw.js", (await server.read("sw.js")).replace('"js/read.js"', '"js/missing.js"'));
  await lookForUpdate(page);
  await page.waitForTimeout(1000);
  await server.stop();
  await page.reload();
  await expect(page.locator("#version")).toHaveText(before);
  expect(await app.write("Hi", "ABCDEFG")).toMatch(/^[A-Z]{5} /);
});

test("the page says so when it could not be saved", async ({ page, server }) => {
  server.replace("sw.js", "throw new Error('broken');");
  await page.goto(server.url);
  await expect(page.locator(FOOTER)).toHaveText(/^Not saved for offline use yet/);
});

test("an address without a secure connection is called a test copy", async ({ page, server }) => {
  await page.addInitScript(() => delete Navigator.prototype.serviceWorker);
  await page.goto(server.url);
  await expect(page.locator(FOOTER)).toHaveText(/^Test copy/);
});

test("the app works when opened from a file", async ({ page }) => {
  await page.goto(`file://${fileURLToPath(new URL("../index.html", import.meta.url))}`);
  await expect(page.locator(FOOTER)).toHaveText("Opened from a file.");
  await page.getByRole("navigation").getByRole("button", { name: "Help" }).click();
  await page.getByRole("button", { name: "Show me an example" }).click();
  await expect(page.getByRole("button", { name: "Make the code" })).toBeEnabled();
});
