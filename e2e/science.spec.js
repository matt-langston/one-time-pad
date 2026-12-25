import { expect, test } from "./support/app.js";

test.beforeEach(async ({ app, page }) => {
  await app.open("Help");
  await page.locator("#further").getByRole("button", { name: "Test your own letters" }).click();
});

test("results wait for enough letters", async ({ page }) => {
  const sample = page.getByLabel("Letters to test");
  await sample.fill("ABC");
  await expect(page.locator("#sampleCount")).toHaveText("3 letters. Type 127 more to see the results.");
  await expect(page.locator("#results")).toBeHidden();
  await sample.fill("ABCDEFGHIJ".repeat(13));
  await expect(page.locator("#results")).toBeVisible();
  await expect(page.locator("#doubleResult")).toHaveText(/^You have 0 doubles/);
  await sample.fill(`AA${"BCDEFGHIJK".repeat(13)}`);
  await expect(page.locator("#doubleResult")).toHaveText(/^You have 1 double,/);
});

test("fair letters are counted and drawn", async ({ app, page }) => {
  await app.button("200 random letters").click();
  await expect(page.locator("#sampleCount")).toHaveText("200 letters.");
  await expect(page.locator("#histogram .bar")).toHaveCount(26);
  await expect(page.locator("#chiResult")).toHaveText(/with 25 degrees of freedom/);
  await page.getByText("See the counts as a table").click();
  const cells = await page.locator("#countTable tr:nth-child(even) td").allTextContents();
  expect(cells.map(Number).reduce((a, b) => a + b)).toBe(200);
});

test("the repeated alphabet is too even, with too few doubles", async ({ app, page }) => {
  await app.button("The alphabet, 8 times").click();
  await expect(page.locator("#chiVerdict")).toHaveText(/^Odd: too even.*less than 1 time in 10,000/);
  await expect(page.locator("#doubleResult")).toHaveText(
    /^You have 0 doubles.*about 8\.0, give or take 2\.8/,
  );
  await expect(page.locator("#doubleVerdict")).toHaveText(/^Odd: too few.*about 1 time in [\d,]+\./);
});

test("one letter over and over is too uneven, with too many doubles", async ({ page }) => {
  await page.getByLabel("Letters to test").fill("E".repeat(200));
  await expect(page.locator("#chiVerdict")).toHaveText(/^Odd: too uneven/);
  await expect(page.locator("#doubleVerdict")).toHaveText(/^Odd: too many/);
});

test("letters with nothing odd about them are not called odd", async ({ page }) => {
  // The letters of pi, base 26, starting after the point: fixed, but with no pattern these tests can see.
  const letters =
    "DRSQLOLYRTRODNLHNQTGKUDQGTUIRXNEQBCKBSZIVQQVGDMELMUEXROIQIYALVUZVEBMIJPQQXLKPLRNCFWJPBYMGGOHJMMQISMSSCIEKHVDUTCXTJPSBWHUFOMQJAOSYGPOWUPYMLIFSFIIZRO";
  await page.getByLabel("Letters to test").fill(letters);
  await expect(page.locator("#chiVerdict")).toHaveText(/^Nothing odd found/);
  await expect(page.locator("#doubleVerdict")).toHaveText("Nothing odd found.");
});

test("English has a shape, and coding it takes the shape away", async ({ app, page }) => {
  const chiSquared = async () => {
    const text = await page.locator("#chiResult").textContent();
    return Number(text.match(/is ([\d.]+)/)[1]);
  };
  await app.button("Plain English").click();
  await expect(page.locator("#chiVerdict")).toHaveText(/^Odd: too uneven/);
  expect(await chiSquared()).toBeGreaterThan(100);
  await app.button("The same English, coded").click();
  // Luck goes past 80 about once in ten million tries.
  expect(await chiSquared()).toBeLessThan(80);

  await app.button("Clear").click();
  await expect(page.locator("#results")).toBeHidden();
  await expect(page.locator("#sampleCount")).toHaveText("");
});
