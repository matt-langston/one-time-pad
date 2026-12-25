import { expect, KEY, test } from "./support/app.js";

test("nothing that is typed is saved", async ({ app, page }) => {
  await expect(page.locator("#offline")).toHaveText("Works offline.");
  await app.read(await app.write("Meet at 7:45 PM", KEY), KEY);
  const saved = await page.evaluate(async () => ({
    local: localStorage.length,
    session: sessionStorage.length,
    cookies: document.cookie,
    databases: (await indexedDB.databases()).length,
    caches: (await caches.keys()).length,
  }));
  expect(saved).toEqual({ local: 0, session: 0, cookies: "", databases: 0, caches: 1 });

  await page.reload();
  await app.open("Write");
  await expect(page.getByLabel("Message", { exact: true })).toHaveValue("");
});

test("the app asks for its own files and nothing else", async ({ page, server }) => {
  const elsewhere = [];
  page.on("request", (request) => {
    if (!request.url().startsWith(server.url)) elsewhere.push(request.url());
  });
  await page.goto(server.url);
  await expect(page.locator("#offline")).toHaveText("Works offline.");
  expect(elsewhere).toEqual([]);
});

test("the browser is told to block any attempt to send something", async ({ app, page }) => {
  expect(await app.button("Make the code").count()).toBe(0); // the page has loaded, with no message yet
  const attempts = await page.evaluate(async (url) => {
    const blocked = (work) => work.then(() => "sent").catch(() => "blocked");
    const picture = (src) =>
      new Promise((resolve, reject) => Object.assign(new Image(), { onload: resolve, onerror: reject, src }));
    return [await blocked(fetch("version.js")), await blocked(picture("https://example.com/a.png")), url];
  });
  expect(attempts.slice(0, 2)).toEqual(["blocked", "blocked"]);
});
