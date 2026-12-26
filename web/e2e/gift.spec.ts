import { expect, test, type Browser, type Page } from "@playwright/test";

/** Every person gets their own browser profile, and so their own account. */
async function person(browser: Browser): Promise<Page> {
  const context = await browser.newContext({ permissions: ["clipboard-read", "clipboard-write"] });
  return context.newPage();
}

const people = (browser: Browser, count: number) =>
  Promise.all(Array.from({ length: count }, () => person(browser)));

/** Reads the link from the clipboard of the page that just copied it. */
async function copied(page: Page, button: string): Promise<string> {
  await page.bringToFront();
  await page.getByRole("button", { name: button }).click();
  return page.evaluate(() => navigator.clipboard.readText());
}

async function wrap(page: Page, stock: string, to: string, handle = false) {
  await page.goto("/create");
  await page.getByRole("radio", { name: stock }).check();
  if (handle) await page.getByRole("radio", { name: "Send to a handle" }).check();
  await page.getByLabel(handle ? "Their handle" : "Their name").fill(to);
  await page.getByLabel("Card").fill("Happy birthday!");
  await page.getByRole("button", { name: "Wrap it" }).click();
  await expect(page.getByRole("heading", { name: /is wrapped/ })).toBeVisible();
}

async function chipIn(page: Page, link: string, amount: string) {
  await page.goto(link);
  await page.getByLabel("Your part").fill(amount);
  await page.getByRole("button", { name: "Add to the gift" }).click();
  await expect(page.getByText(`$${amount} is in.`)).toBeVisible();
}

async function dollars(page: Page): Promise<string> {
  await page.goto("/me");
  await page.getByRole("button", { name: "Show my balances" }).click();
  const row = page.getByRole("listitem").filter({ hasText: "Demo dollars" });
  await expect(row).toBeVisible();
  return row.locator("b").innerText();
}

test("three friends chip in, and the recipient opens the gift by link", async ({ browser }) => {
  const [ani, budi, citra, maya, eve] = await people(browser, 5);
  await wrap(ani, "Nvidia", "Maya");
  const friends = await copied(ani, "Copy link for friends");
  const gift = await copied(ani, "Copy the gift link");
  expect(friends).not.toContain("k=");

  await chipIn(ani, friends, "50");
  await chipIn(budi, friends, "30");
  await chipIn(citra, friends, "20.5");
  expect(await dollars(budi)).toBe("$470");

  await budi.goto(friends.replace("/g/", "/proof/"));
  await budi.getByRole("button", { name: "Decrypt what I can read" }).click();
  await expect(budi.getByRole("cell", { name: "$30", exact: true })).toBeVisible();
  await expect(budi.getByRole("cell", { name: "Hidden from you" })).toBeVisible();

  await maya.goto(gift);
  await expect(maya.getByText("Happy birthday!")).toBeVisible();
  await maya.getByRole("button", { name: "Unwrap" }).click();
  await expect(maya.getByRole("heading", { name: "It is yours" })).toBeVisible();
  await expect(maya.getByText("0.5025 mock shares of Nvidia, worth $100.5")).toBeVisible();

  // The answer to the claim got lost: the same browser can still look inside.
  await maya.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => k.startsWith("hushare.opened."))!;
    localStorage.setItem(key, "asked");
  });
  await maya.reload();
  await maya.getByRole("button", { name: "Look inside again" }).click();
  await expect(maya.getByText("0.5025 mock shares of Nvidia, worth $100.5")).toBeVisible();

  await eve.goto(gift);
  await expect(eve.getByText("already been opened")).toBeVisible();
});

test("a gift to a handle opens only for that handle", async ({ browser }) => {
  const [ani, maya, eve] = await people(browser, 3);
  const handle = `maya_${Date.now().toString(36)}`;
  await maya.goto("/me");
  await maya.getByLabel("Handle").fill(`@${handle}`);
  await maya.getByRole("button", { name: "Take this handle" }).click();
  await expect(maya.getByRole("heading", { name: `Hi, @${handle}` })).toBeVisible();

  await wrap(ani, "Tesla", handle, true);
  const friends = await copied(ani, "Copy link for friends");
  await chipIn(ani, friends, "40");
  await expect(ani.getByText(`Checked: only @${handle} can open this gift.`)).toBeVisible();

  const id = new URL(friends).pathname.split("/").pop();
  await ani.goto(`/open/${id}`);
  await expect(ani.getByRole("heading", { name: "This gift needs its own key" })).toBeVisible();
  await eve.goto(friends.replace(handle, "someone_else"));
  await expect(eve.getByText("This gift is not locked to @someone_else")).toBeVisible();
  await expect(eve.getByRole("button", { name: "Add to the gift" })).toBeDisabled();

  await maya.goto("/me");
  await maya.getByRole("link", { name: "Open", exact: true }).click();
  await maya.getByRole("button", { name: "Unwrap" }).click();
  await expect(maya.getByText("0.1 mock shares of Tesla")).toBeVisible();
});

test("cancelling gives everyone their exact money back", async ({ browser }) => {
  const [ani, budi] = await people(browser, 2);
  await wrap(ani, "Apple", "Maya");
  const friends = await copied(ani, "Copy link for friends");
  await chipIn(budi, friends, "12.34");
  await ani.goto("/me");
  await ani.getByRole("button", { name: "Cancel gift" }).click();
  await expect(ani.getByText("Cancelled, 1 chipped in")).toBeVisible();

  await budi.goto("/me");
  await budi.getByRole("button", { name: "Take my money back" }).click();
  await expect(budi.getByText("$12.34 is back in your balance.")).toBeVisible();
  expect(await dollars(budi)).toBe("$500");
});

test("nobody can add more than they have", async ({ browser }) => {
  const [ani] = await people(browser, 1);
  await wrap(ani, "Apple", "Maya");
  await ani.getByRole("link", { name: "Add your part" }).click();
  await ani.getByLabel("Your part").fill("501");
  await ani.getByRole("button", { name: "Add to the gift" }).click();
  await expect(ani.getByText("You have $500 of demo dollars left.")).toBeVisible();
});
