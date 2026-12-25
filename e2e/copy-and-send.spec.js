import { expect, KEY, test } from "./support/app.js";

/* Stands in for the clipboard and the share sheet, which no browser lets a test use freely. */
async function pretend(page, { clipboardWorks = true, shareWorks = true } = {}) {
  await page.addInitScript(
    ([clipboard, share]) => {
      globalThis.copied = [];
      globalThis.shared = [];
      const refuse = () => Promise.reject(new Error("refused"));
      const writeText = async (text) => void globalThis.copied.push(text);
      const send = async ({ text }) => void globalThis.shared.push(text);
      Object.defineProperty(navigator, "clipboard", { value: { writeText: clipboard ? writeText : refuse } });
      Object.defineProperty(navigator, "share", { value: share ? send : refuse });
    },
    [clipboardWorks, shareWorks],
  );
  await page.reload();
}

test("Copy it copies the code and nothing else", async ({ app, page }) => {
  await pretend(page);
  const code = await app.write("Meet at 7:45 PM", KEY);
  await app.button("Copy it").click();
  await expect(app.button("Copied").first()).toBeVisible();
  expect(await page.evaluate(() => globalThis.copied)).toEqual([code]);
  await expect(app.button("Copy it")).toBeVisible();
});

test("Send it shares the code and nothing else", async ({ app, page }) => {
  await pretend(page);
  const code = await app.write("Meet at 7:45 PM", KEY);
  await app.button("Send it").click();
  await expect.poll(() => page.evaluate(() => globalThis.shared)).toEqual([code]);
});

test("closing the share sheet does no harm", async ({ app, page }) => {
  await pretend(page, { shareWorks: false });
  const code = await app.write("Meet at 7:45 PM", KEY);
  await app.button("Send it").click();
  await expect(app.code).toHaveText(code);
});

test("each copy icon copies its own box", async ({ app, page }) => {
  await pretend(page);
  const code = await app.write("Meet at 7:45 PM", KEY);
  await app.button("Copy the code").click();
  await app.read(code, KEY);
  for (const name of ["Copy the code", "Copy the key letters", "Copy the message"]) {
    await app.button(name).click();
  }
  expect(await page.evaluate(() => globalThis.copied)).toEqual([code, code, KEY, "MEET AT 7:45 PM"]);
  await expect(app.button("Copy the message")).toBeVisible();
});

test("an empty box copies nothing", async ({ app, page }) => {
  await pretend(page);
  await app.open("Write");
  await app.button("Copy the message").click();
  expect(await page.evaluate(() => globalThis.copied)).toEqual([]);
});

test("without a clipboard, the text is selected so that it can be copied by hand", async ({ app, page }) => {
  await pretend(page, { clipboardWorks: false });
  await page.evaluate(() => {
    document.execCommand = () => false;
  });
  const code = await app.write("Meet at 7:45 PM", KEY);
  await app.button("Copy it").click();
  await expect(app.button("Select the code and copy it")).toBeVisible();
  expect(await page.evaluate(() => String(getSelection()))).toBe(code);

  await app.read(code, KEY);
  await app.button("Copy the key letters").click();
  const selected = await page.locator("#readKey").evaluate((box) => box.selectionEnd - box.selectionStart);
  expect(selected).toBe(KEY.length);
});

test("the key letters to cross out have no copy icon", async ({ app, page }) => {
  await app.startWriting("Meet at 7:45 PM", KEY);
  await app.button("Make the code").click();
  await expect(page.locator("#writeCross").getByRole("button")).toHaveCount(1);
});
