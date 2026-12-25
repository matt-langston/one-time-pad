/* What the app sends, seen from the other end: a server that writes down every request. */
import { chromium, webkit } from "@playwright/test";
import { createServer } from "node:http";
import { App, expect, KEY, TEAM, test } from "./support/app.js";

const SAVED = "Works offline.";
const PAGES = ["Write", "Read", "Help"];

async function useEverything(app, page) {
  await app.read(await app.write("Meet at 7:45 PM", KEY), KEY);
  await expect(app.message).toHaveText("MEET AT 7:45 PM");
  await app.open("Write");
  await app.button("Clear and start a new message").click();
  await app.takeTurn(await app.write("Bring rope", ...TEAM), TEAM[0]);
  for (const name of PAGES) await app.open(name);
  await app.button("Test your own letters").click();
  await page.locator("#sample").fill(KEY.repeat(9));
  await app.button("About the author").click();
}

const UPDATE_CHECK = ["/one-time-pad/sw.js", "/one-time-pad/version.js"];

test("once installed, using every page asks for nothing but a look for updates", async ({
  app,
  page,
  server,
  context,
}) => {
  await expect(page.locator("#offline")).toHaveText(SAVED);
  await page.reload();
  await expect(page.locator("#offline")).toHaveText(SAVED);
  server.requests.length = 0;
  const elsewhere = [];
  context.on("request", (request) => {
    if (!request.url().startsWith(server.url)) elsewhere.push(request.url());
  });
  context.on("page", (opened) => elsewhere.push(opened.url()));
  await useEverything(app, page);
  // The browser looks for an update by itself a moment after the page opens.
  expect(server.requests.map(({ url }) => url).filter((url) => !UPDATE_CHECK.includes(url))).toEqual([]);
  expect(elsewhere).toEqual([]);
});

test("looking for an update sends the names of the app's own files and nothing else", async ({
  app,
  page,
  server,
}) => {
  await expect(page.locator("#offline")).toHaveText(SAVED);
  await page.reload();
  await expect(page.locator("#offline")).toHaveText(SAVED);
  const code = await app.write("Meet at 7:45 PM", KEY);
  await page.waitForTimeout(500);
  server.requests.length = 0;
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect.poll(() => server.requests.length).toBeGreaterThan(0);
  await page.waitForTimeout(500);
  for (const { method, url, headers, body } of server.requests) {
    expect(UPDATE_CHECK).toContain(url);
    expect([method, body]).toEqual(["GET", ""]);
    expect(headers.cookie).toBeUndefined();
    const everything = JSON.stringify(headers).toUpperCase();
    for (const secret of ["MEET", KEY, code.slice(0, 5)]) expect(everything).not.toContain(secret);
  }
});

test("the saved copy opens after the browser is closed, with no connection", async ({ server }, testInfo) => {
  const { browserName, ...options } = testInfo.project.use;
  const { defaultBrowserType } = options;
  const type = (browserName ?? defaultBrowserType) === "webkit" ? webkit : chromium;
  const folder = testInfo.outputPath("profile");
  let context = await type.launchPersistentContext(folder);
  let page = await context.newPage();
  await page.goto(server.url);
  await expect(page.locator("#offline")).toHaveText(SAVED);
  await context.close();
  await server.stop();

  context = await type.launchPersistentContext(folder);
  page = await context.newPage();
  await page.goto(server.url);
  await useEverything(new App(page), page);
  await context.close();
});

test("the policy stops every kind of request that it can stop", async ({ app, page }) => {
  await expect(app.button("Write")).toBeVisible();
  const arrived = [];
  const elsewhere = createServer((request, response) => {
    arrived.push(request.url);
    response.writeHead(200, { "access-control-allow-origin": "*" }).end();
  });
  elsewhere.on("upgrade", (request, socket) => {
    arrived.push(request.url);
    socket.destroy();
  });
  await new Promise((resolve) => elsewhere.listen(0, "127.0.0.1", resolve));

  await page.evaluate(async (address) => {
    const add = (tag, attributes) =>
      document.body.append(Object.assign(document.createElement(tag), attributes));
    const attempts = [
      () => fetch(`${address}/fetch`),
      () => fetch(`${address}/no-cors`, { mode: "no-cors" }),
      () => navigator.sendBeacon(`${address}/beacon`, "x"),
      () => new WebSocket(`${address.replace("http", "ws")}/socket`),
      () => new EventSource(`${address}/events`),
      () => new FontFace("x", `url(${address}/font)`).load(),
      () => import(`${address}/import`),
      () => {
        const request = new XMLHttpRequest();
        request.open("GET", `${address}/xhr`);
        request.send();
      },
      () => {
        add("form", { action: `${address}/form`, method: "post" });
        document.querySelector("form").submit();
      },
      () => (document.body.style.backgroundImage = `url(${address}/background)`),
      () => add("object", { data: `${address}/object` }),
      ...["img", "iframe", "script", "video", "audio", "embed"].map(
        (tag) => () => add(tag, { src: `${address}/${tag}` }),
      ),
      ...["stylesheet", "prefetch", "preload", "icon"].map(
        (rel) => () => add("link", { rel, as: "script", href: `${address}/${rel}` }),
      ),
    ];
    for (const attempt of attempts) {
      try {
        await Promise.race([attempt(), new Promise((resolve) => setTimeout(resolve, 200))]);
      } catch {
        // Being refused is the point.
      }
    }
  }, `http://127.0.0.1:${elsewhere.address().port}`);
  await page.waitForTimeout(500);
  elsewhere.closeAllConnections();
  elsewhere.close();
  expect(arrived).toEqual([]);
});

test("nothing can be hidden in the address of a file", async ({ app, page, server }) => {
  await expect(page.locator("#offline")).toHaveText(SAVED);
  await page.reload();
  await expect(app.button("Write")).toBeVisible();
  server.requests.length = 0;
  await page.evaluate(async () => {
    for (const src of ["icons/icon-180.png?SECRET", "SECRET.png"]) {
      await new Promise((done) => Object.assign(new Image(), { onload: done, onerror: done, src }));
    }
  });
  expect(server.requests.filter(({ url }) => url.includes("SECRET"))).toEqual([]);
});
