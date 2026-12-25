import { expect, TEAM, test } from "./support/app.js";

test("two readers take a turn each, and the last one sees the message", async ({ app, page }) => {
  const code = await app.write("Meet at 7:45 PM", ...TEAM);
  await expect(page.getByText("Give this to reader 1.")).toBeVisible();
  await expect(page.locator("#filler")).toHaveText(/last 18 boxes of the message row/);
  await page.locator("summary", { hasText: "See how each box was made" }).click();
  const headings = await page.locator("#writeBoxes table").first().getByRole("rowheader").allTextContents();
  expect(headings).toEqual(["MESSAGE", "KEY 2", "STEP 1", "KEY 1", "CODE"]);

  await app.takeTurn(code, TEAM[0]);
  await expect(app.readStatus).toHaveText("Your turn is done.");
  await expect(app.message).toBeHidden();
  const passedOn = await page.locator("#passOn").textContent();

  await page.locator("#readClear").click();
  await app.takeTurn(passedOn, TEAM[1]);
  await expect(app.readStatus).toHaveText("You are the last reader. The message is below.");
  await expect(app.message).toHaveText("MEET AT 7:45 PM");
  await expect(page.locator("#readCross")).toHaveText(/cross out all 40 key letters/);
});

test("the key letters to cross out are shown for each reader", async ({ app, page }) => {
  await app.startWriting("Meet at 7:45 PM", ...TEAM);
  await app.button("Make the code").click();
  await expect(page.locator("#crossCount")).toHaveText("80");
  await expect(page.locator("#crossKey")).toHaveText(/^Reader 1\nPRACT[^]*\n\nReader 2\nTHISI/);
});

test("two readers cannot have the same key letters", async ({ app, page }) => {
  await app.startWriting("Meet at 7:45 PM", TEAM[0], TEAM[0]);
  await expect(page.locator("#writeCount2")).toHaveText(/the same letters as reader 1’s/);
  await expect(app.button("Make the code")).toBeDisabled();
});

test("a turn needs a whole sheet of key letters", async ({ app }) => {
  const code = await app.write("Meet at 7:45 PM", ...TEAM);
  await app.takeTurn(code, TEAM[0].slice(0, 39));
  await expect(app.readStatus).toHaveText(/39 of 40 typed\. In a team message/);
  await app.takeTurn(code, `${TEAM[0]}A`);
  await expect(app.readStatus).toHaveText("That is 1 too many. Type only 40.");
});

test("six readers get six boxes, and one reader gets one", async ({ page, app }) => {
  await app.startWriting("Hi");
  const boxes = page.locator("#writeKeyCard textarea:visible");
  await expect(boxes).toHaveCount(1);
  await page.getByLabel("Who will read it?").selectOption("6");
  await expect(boxes).toHaveCount(6);
  await page.getByLabel("Who will read it?").selectOption("1");
  await expect(boxes).toHaveCount(1);
});
