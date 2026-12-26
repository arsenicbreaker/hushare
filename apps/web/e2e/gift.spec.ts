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

const next = (page: Page) => page.getByRole("button", { name: "Next" }).click();

/** Walks through the five steps. `to` is a name for a gift by link, or an @handle. */
async function wrap(page: Page, stock: string, to: string, part?: string) {
  await page.goto("/create");
  await page.getByLabel("Their name or @handle").fill(to);
  await next(page);
  await page.getByRole("radio", { name: stock }).check();
  await next(page);
  await page.getByRole("radio", { name: "Wedding" }).check();
  await page.getByLabel("Your note").fill("Congratulations!");
  await next(page);
  if (part) await page.getByLabel("Your part").fill(part);
  await page.getByRole("button", { name: part ? "Next" : "Skip for now" }).click();
  await page.getByRole("button", { name: "Wrap it" }).click();
  await expect(page.getByRole("heading", { name: /is wrapped/ })).toBeVisible();
}

async function chipIn(page: Page, link: string, amount: string) {
  await page.goto(link);
  await page.getByLabel("Your part").fill(amount);
  await page.getByRole("button", { name: "Add to the gift" }).click();
  await expect(page.getByRole("heading", { name: `$${amount} is in` })).toBeVisible();
}

/** Opens the page of the only gift this person has. */
async function manage(page: Page) {
  await page.goto("/");
  await page.getByRole("link", { name: /^For / }).click();
}

async function dollars(page: Page): Promise<string> {
  await page.goto("/");
  await page.getByRole("button", { name: "Show my balance" }).click();
  const row = page.getByRole("listitem").filter({ hasText: "Demo dollars" });
  await expect(row).toBeVisible();
  return row.locator("b").innerText();
}

test("three friends chip in, and the recipient opens the gift by link", async ({ browser }) => {
  const [ani, budi, citra, maya, eve] = await people(browser, 5);
  await wrap(ani, "Nvidia", "Maya", "50");
  await expect(ani.getByText("Your part is in.")).toBeVisible();
  const friends = await copied(ani, "Copy link for friends");
  expect(friends).not.toContain("k=");

  await chipIn(budi, friends, "30");
  await chipIn(citra, friends, "20.5");
  expect(await dollars(budi)).toBe("$470");

  await budi.goto(friends.replace("/g/", "/proof/"));
  await budi.getByRole("button", { name: "Decrypt what I can read" }).click();
  await expect(budi.getByRole("cell", { name: "$30", exact: true })).toBeVisible();
  await expect(budi.getByRole("cell", { name: "Hidden from you" })).toBeVisible();

  await manage(ani);
  await expect(ani.getByText("3 people chipped in.")).toBeVisible();
  const gift = await copied(ani, "Copy the gift link");
  await maya.goto(gift);
  await expect(maya.getByText("Congratulations!")).toBeVisible();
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
  await maya.goto("/handle");
  await maya.getByLabel("Handle").fill(`@${handle}`);
  await maya.getByRole("button", { name: "Take this handle" }).click();
  await expect(maya.getByRole("heading", { name: `You are @${handle}` })).toBeVisible();

  await wrap(ani, "Tesla", `@${handle}`);
  const friends = await copied(ani, "Copy link for friends");
  await ani.goto(friends);
  await expect(ani.getByText(`Checked: only @${handle} can open this gift.`)).toBeVisible();
  await chipIn(ani, friends, "40");

  const id = new URL(friends).pathname.split("/").pop();
  await ani.goto(`/open/${id}`);
  await expect(ani.getByRole("heading", { name: "This gift needs its own key" })).toBeVisible();
  await eve.goto(friends.replace(handle, "someone_else"));
  await expect(eve.getByText("This gift is not locked to @someone_else")).toBeVisible();
  await expect(eve.getByRole("button", { name: "Add to the gift" })).toBeDisabled();

  await maya.goto("/");
  await expect(maya.getByText("You got a gift")).toBeVisible();
  await maya.getByRole("link", { name: "Open", exact: true }).click();
  await maya.getByRole("button", { name: "Unwrap" }).click();
  await expect(maya.getByText("0.1 mock shares of Tesla")).toBeVisible();
});

test("cancelling gives everyone their exact money back", async ({ browser }) => {
  const [ani, budi] = await people(browser, 2);
  await wrap(ani, "Apple", "Maya");
  const friends = await copied(ani, "Copy link for friends");
  await chipIn(budi, friends, "12.34");
  await manage(ani);
  await ani.getByRole("button", { name: "Cancel gift" }).click();
  await ani.getByRole("button", { name: "Yes, cancel it" }).click();
  await expect(ani.getByText("1 person chipped in. It was cancelled.")).toBeVisible();

  await budi.goto("/");
  await expect(budi.getByText("Refunded")).toBeVisible();
  await manage(budi);
  await expect(budi.getByText("Your money is back in your balance.")).toBeVisible();
  await expect(budi.getByRole("button", { name: "Take my money back" })).toBeHidden();
  expect(await dollars(budi)).toBe("$500");
});

test("a recovery code brings the account and its gifts to another browser", async ({ browser }) => {
  const [ani, laptop] = await people(browser, 2);
  await wrap(ani, "Apple", "Maya", "20");
  await ani.goto("/");
  await ani.getByRole("link", { name: "Save your account" }).click();
  const code = await copied(ani, "Copy my recovery code");

  await laptop.goto("/account");
  await laptop.getByLabel("Have a code already?").fill(code.slice(0, -40));
  await laptop.getByRole("button", { name: "Restore this account" }).click();
  await expect(laptop.getByText("That is not a complete recovery code.")).toBeVisible();
  await laptop.getByLabel("Have a code already?").fill(code);
  await laptop.getByRole("button", { name: "Restore this account" }).click();
  await expect(laptop.getByRole("link", { name: /^For Maya/ })).toBeVisible();
  expect(await dollars(laptop)).toBe("$480");
});

test("nobody can add more than they have", async ({ browser }) => {
  const [ani] = await people(browser, 1);
  await wrap(ani, "Apple", "Maya");
  await ani.getByRole("link", { name: "Add your part" }).click();
  await ani.getByLabel("Your part").fill("501");
  await ani.getByRole("button", { name: "Add to the gift" }).click();
  await expect(ani.getByText("You have $500 of demo dollars left.")).toBeVisible();
});

test("the back button goes one step back, and a reload starts over", async ({ browser }) => {
  const [ani] = await people(browser, 1);
  const recipient = ani.getByLabel("Their name or @handle");
  await ani.goto("/create");
  await recipient.fill("@nobody_has_this");
  await next(ani);
  await expect(ani.getByText("Nobody uses @nobody_has_this yet.")).toBeVisible();
  await recipient.fill("Maya");
  await next(ani);
  await ani.getByRole("radio", { name: "Apple" }).check();
  await next(ani);
  await expect(ani.getByRole("heading", { name: "Add a card" })).toBeFocused();
  await ani.goBack();
  await expect(ani.getByRole("radio", { name: "Apple" })).toBeChecked();
  await ani.goBack();
  await expect(recipient).toHaveValue("Maya");
  await ani.goForward();
  await expect(ani.getByRole("heading", { name: "What goes inside?" })).toBeVisible();
  await ani.reload();
  await recipient.fill("M");
  await expect(ani.getByRole("heading", { name: "Who is it for?" })).toBeVisible();
});
