import { devices } from "@playwright/test";
import { expect, test } from "./support/app.js";

test("the example can be followed step by step", async ({ app }) => {
  await app.open("Help");
  await app.button("Show me an example").click();
  await app.button("Make the code").click();
  await app.button("They are crossed out. Show the code").click();
  await app.read(await app.code.textContent(), "PRACTICEKEYLETTERSONLY");
  await expect(app.message).toHaveText("MEET AT 7:45 PM");
});

test("the team example can be followed step by step", async ({ app, page }) => {
  await app.open("Help");
  await page.locator("summary", { hasText: "From one person to a whole group" }).click();
  const keys = await page.locator("#groups .long").allTextContents();
  await app.button("Show me a team example").click();
  await app.button("Make the code").click();
  await app.button("They are crossed out. Show the code").click();
  await app.takeTurn(await app.code.textContent(), keys[0]);
  await app.takeTurn(await page.locator("#passOn").textContent(), keys[1]);
  await expect(app.message).toHaveText("MEET AT 7:45 PM");
});

test.describe("more examples", () => {
  const EXAMPLES = [
    ["Show words and spaces", "MEET ME BY THE OLD OAK TREE", 40],
    ["Show numbers and symbols", "BUS 52 AT 9:30 BRING $8", 40],
    ["Show a real X", "FIX THE TAXI BY SIX", 40],
    [
      "Show a longer message",
      "THE LIBRARY CLOSES EARLY TODAY SO PLEASE BRING THE BOOKS BACK BEFORE LUNCH",
      80,
    ],
  ];
  for (const [name, message, boxes] of EXAMPLES) {
    test(`${name}: it can be coded and read back`, async ({ app, page }) => {
      await app.open("Help");
      await page.getByText("More examples to try").click();
      await app.button(name).click();
      const key = await page.locator("#writeKey").inputValue();
      await app.button("Make the code").click();
      await app.button("They are crossed out. Show the code").click();
      const code = await app.code.textContent();
      expect(code.replace(/\s/g, "")).toHaveLength(boxes);
      await app.read(code, key);
      await expect(app.message).toHaveText(message);
    });
  }

  test("Read a code made by hand: the letters are shown", async ({ app, page }) => {
    await app.open("Help");
    await page.getByText("More examples to try").click();
    await app.button("Read a code made by hand").click();
    await expect(app.message).toHaveText("THEKETTLEISREADY");
    await expect(app.readStatus).toHaveText(/If the letters below make sense/);
  });
});

test("the slider's rows are shown one above the other", async ({ app, page }) => {
  await app.open("Help");
  await page.getByText("The rules this app follows").click();
  await expect(page.locator("#rows")).toHaveText(
    "ABCDEFGHIJKLM\n1@2$3&?4+-5/6\n\nNOPQRSTUVWXYZ\n;7()=89!#0%:.",
  );
});

test("the author's page can be reached from every page", async ({ app, page }) => {
  for (const name of ["Write", "Read", "Help"]) {
    await app.open(name);
    await page.getByRole("contentinfo").getByRole("button", { name: "About the author" }).click();
    await expect(page.getByRole("heading", { name: "About the author" })).toBeVisible();
  }
});

test("the longer pages are reached from Help", async ({ app, page }) => {
  for (const [button, heading] of [
    ["Why no AI can break it", "Why a smarter AI does not help"],
    ["Test your own letters", "For the citizen scientist"],
  ]) {
    await app.open("Help");
    await page.locator("#further").getByRole("button", { name: button }).click();
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
  }
});

test.describe("on an iPhone", () => {
  const { userAgent } = devices["iPhone 15"];
  test.use({ userAgent });

  test("the first thing shown in Safari is how to install the app", async ({ app, page }) => {
    await expect(page.getByRole("heading", { name: "Put this app on your iPhone" })).toBeVisible();
    await app.open("Write");
    await expect(page.getByLabel("Message", { exact: true })).toBeVisible();
  });

  test("the installed app opens on the Write page", async ({ page, server }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
    await page.goto(server.url);
    await expect(page.getByLabel("Message", { exact: true })).toBeVisible();
    await expect(page.locator("#install")).toBeHidden();
  });
});

test.describe("on a Mac", () => {
  test.use({
    userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
    hasTouch: false,
    isMobile: false,
  });

  test("there are steps for a Mac and not only for an iPhone", async ({ app, page }) => {
    await app.open("Help");
    await expect(page.locator("#install")).toBeHidden();
    await page.getByText("Install it on any phone or computer").click();
    await expect(page.getByText("Add to Dock")).toBeVisible();
  });
});
