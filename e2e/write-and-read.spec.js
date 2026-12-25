import { expect, KEY, test } from "./support/app.js";

test("a message is written, and then read with the same key letters", async ({ app, page }) => {
  await app.startWriting("Meet at 7:45 PM", KEY.slice(0, 21));
  await expect(page.locator("#readsAs")).toHaveText("They will read: MEET AT 7:45 PM");
  await expect(page.locator("#writeCount")).toHaveText("21 of 22 typed.");
  await expect(app.button("Make the code")).toBeDisabled();

  await page.locator("#writeKey").fill(KEY);
  await app.button("Make the code").click();
  await expect(app.code).toBeHidden();
  await expect(page.locator("#crossCount")).toHaveText("22");
  await expect(page.locator("#crossKey")).toHaveText("PRACT ICEKE\nYLETT ERSON\nLY");
  await expect(page.locator("#message")).toBeHidden();

  await app.button("They are crossed out. Show the code").click();
  await expect(app.code).toHaveText(/^WMDQD RQSFE\nPMCQD KUEYZ\nBO[A-Z]{3} [A-Z]{5}\n[A-Z]{5} [A-Z]{5}$/);
  await expect(page.locator("#filler")).toHaveText(/last 18 boxes are random letters/);
  await page.locator("summary", { hasText: "See how each box was made" }).click();
  await expect(page.locator("#writeBoxes .code td").first()).toHaveText("W");

  await app.read(await app.code.textContent(), KEY.slice(0, 10));
  await expect(app.readStatus).toHaveText("10 typed. Keep going.");
  await expect(app.message).toBeHidden();
  await page.locator("#readKey").fill(KEY);
  await expect(app.message).toHaveText("MEET AT 7:45 PM");
  await expect(page.locator("#readCross")).toHaveText(/cross out these 22 key letters/);
  await page.getByText("See how each box was read").click();
  await expect(page.locator("#readBoxes .message td").first()).toHaveText("M");
});

test("a message that fills the sheet needs no padding", async ({ app, page }) => {
  await app.write("A".repeat(35), "B".repeat(40));
  await expect(page.locator("#filler")).toBeHidden();
  expect((await app.code.textContent()).replace(/\s/g, "")).toHaveLength(40);
});

test("the larger sheet has 50 boxes", async ({ app, page }) => {
  await app.open("Write");
  await page.getByLabel("Paper sheet to fill").selectOption("50");
  const code = await app.write("Hi", "ABCDEFG");
  expect(code.replace(/\s/g, "")).toHaveLength(50);
});

test("a message that cannot be sent is refused with a reason", async ({ app, page }) => {
  await app.startWriting("5 * 4 = 20");
  await expect(page.getByRole("alert")).toHaveText("The slider does not have *.");
  await expect(app.button("Make the code")).toBeHidden();
});

test("too many key letters are noticed before the code is made", async ({ app, page }) => {
  await app.startWriting("Meet at 7:45 PM", `${KEY}AB`);
  await expect(page.locator("#writeCount")).toHaveText("That is 2 too many. Type only 22.");
  await expect(app.button("Make the code")).toBeDisabled();
});

test("extra key letters are not to be crossed out", async ({ app }) => {
  const code = await app.write("Meet at 7:45 PM", KEY);
  await app.read(code, `${KEY}A`);
  await expect(app.readStatus).toHaveText(/1 key letter more than it needed\. Do not cross that one out/);
  await app.read(code, `${KEY}AB`);
  await expect(app.readStatus).toHaveText(/2 key letters more than it needed\. Do not cross those out/);
});

test("the wrong key letters give a warning and no message", async ({ app }) => {
  const code = await app.write("Meet at 7:45 PM", KEY);
  await app.read(code, "Z".repeat(40));
  await expect(app.readStatus).toHaveText(
    /No end signal found\. Check that you started.*Do not cross anything/,
  );
  await expect(app.message).toBeHidden();
});

test("a short message made by hand, with no end signal, can be read", async ({ app, page }) => {
  const code = "WMDQGKQCTJMRXGHDV"; // MEETATTHEOLDCABIN, made by hand with the first 17 letters of KEY
  await app.read(code, KEY.slice(0, 16));
  await expect(app.readStatus).toHaveText("16 typed. Keep going.");
  await app.read(code, KEY.slice(0, 17));
  await expect(app.message).toHaveText("MEETATTHEOLDCABIN");
  await expect(page.locator("#gotCount")).toHaveText(
    /^17 boxes\. .*made by hand, or some letters may be missing/,
  );
  await expect(app.readStatus).toHaveText(/If the letters below make sense, you have read the whole message/);
  await expect(page.locator("#readCross")).toHaveText(
    /Only if it makes sense, cross out these 17 key letters/,
  );
});

test("key letters pasted as the code are recognized", async ({ app, page }) => {
  await app.write("Meet at 7:45 PM", KEY);
  await app.read(KEY, "ABC");
  await expect(page.locator("#gotCount")).toHaveText(/These are the key letters, not the code/);
  await app.read("ABCDE", "ABCDE");
  await expect(page.locator("#gotCount")).toHaveText(/These are the key letters, not the code/);
});

test("an empty message says so", async ({ app }) => {
  // XNNNN coded with AAAAA. The app never writes this, but a person could.
  await app.read("WMMMM".padEnd(40, "A"), "AAAAA");
  await expect(app.message).toHaveText("(an empty message)");
});

test("Clear removes everything that was typed", async ({ app, page }) => {
  const code = await app.write("Meet at 7:45 PM", KEY);
  await app.read(code, KEY);
  await page.locator("#readClear").click();
  await expect(page.locator("#got")).toHaveValue("");
  await expect(page.locator("#readKey")).toHaveValue("");
  await expect(app.message).toBeHidden();

  await app.open("Write");
  await page.locator("#writeClear").click();
  await expect(page.getByLabel("Message", { exact: true })).toHaveValue("");
  await expect(app.code).toBeHidden();
  const left = await page.locator("[data-page=write], [data-page=read]").allTextContents();
  expect(left.join("")).not.toContain("WMDQD");
});
