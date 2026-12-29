import { expect, test, type Browser, type Page } from "@playwright/test";
import { toFunctionSelector, zeroHash } from "viem";

/** Someone who has never been here. Every visitor gets their own browser profile. */
async function visitor(browser: Browser): Promise<Page> {
  const context = await browser.newContext({ permissions: ["clipboard-read", "clipboard-write"] });
  return context.newPage();
}

/** Someone with an account of their own, without a login. */
async function person(browser: Browser): Promise<Page> {
  const page = await visitor(browser);
  await page.goto("/app");
  await page.getByRole("button", { name: "Skip" }).click();
  await page.getByRole("button", { name: "Try it without logging in" }).click();
  await expect(page.getByRole("heading", { name: "Hi there" })).toBeVisible();
  return page;
}

const many = (who: typeof person, browser: Browser, count: number) => Promise.all(Array.from({ length: count }, () => who(browser)));
const people = (browser: Browser, count: number) => many(person, browser, count);
const visitors = (browser: Browser, count: number) => many(visitor, browser, count);

/** Reads the link from the clipboard of the page that just copied it. */
async function copied(page: Page, button: string): Promise<string> {
  await page.bringToFront();
  await page.getByRole("button", { name: button }).click();
  return page.evaluate(() => navigator.clipboard.readText());
}

const next = (page: Page) => page.getByRole("button", { name: "Next" }).click();

/** Walks through the five steps. `to` is a name for a gift by link, or an @handle. */
async function wrap(page: Page, stock: string, to: string, part?: string) {
  await page.goto("/app/create");
  await page.getByLabel("Their name or @handle").fill(to);
  await next(page);
  await page.getByLabel("Search stocks").fill(stock);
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

/** Friends who chip in for a gift by link have to say they trust its creator. */
async function chipIn(page: Page, link: string, amount: string, isByLink = true) {
  await page.goto(link);
  if (isByLink) await page.getByRole("button", { name: "I trust them, chip in" }).click();
  await page.getByLabel("Your part").fill(amount);
  await page.getByRole("button", { name: "Add to the gift" }).click();
  await expect(page.getByRole("heading", { name: `$${amount} is in` })).toBeVisible();
}

/** Opens the page of the only gift this person has. */
async function manage(page: Page) {
  await page.goto("/app/gifts");
  await page.getByRole("link", { name: /^For / }).click();
}

async function dollars(page: Page): Promise<string> {
  await page.goto("/app/wallet");
  await page.getByRole("button", { name: "Show my balance" }).click();
  const row = page.getByRole("listitem").filter({ hasText: "Demo dollars" });
  await expect(row).toBeVisible();
  await expect(row).toContainText("$");
  return row.locator("b").last().innerText();
}

test("three friends chip in, and the recipient opens the gift by link", async ({ browser }) => {
  const [ani] = await people(browser, 1);
  // Links from friends work without an account.
  const [budi, citra, maya, eve] = await visitors(browser, 4);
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
  // The app turns violet here, but on a wide window what lies beside it does not.
  const beside = (page: Page) => page.evaluate(() => (innerWidth > 520 ? getComputedStyle(document.documentElement).backgroundColor : ""));
  expect(await beside(maya)).toBe(await beside(ani));
  await maya.getByRole("button", { name: "Unwrap" }).click();
  await expect(maya.getByRole("heading", { name: "It is yours" })).toBeVisible();
  await expect(maya.getByText("0.728472 mock shares of NVIDIA, worth $100.5")).toBeVisible();

  // The answer to the claim got lost: the same browser can still look inside.
  await maya.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => k.startsWith("hushare.opened."))!;
    localStorage.setItem(key, "asked");
  });
  await maya.reload();
  await maya.getByRole("button", { name: "Look inside again" }).click();
  await expect(maya.getByText("0.728472 mock shares of NVIDIA, worth $100.5")).toBeVisible();

  await eve.goto(gift);
  await expect(eve.getByText("already been opened")).toBeVisible();
});

test("a stock from far down the list arrives in the wallet", async ({ browser }) => {
  const [ani, maya] = await people(browser, 2);
  await wrap(ani, "BMW", "Maya", "25");
  await ani.getByRole("link", { name: "Done" }).click();
  await maya.goto(await copied(ani, "Copy the gift link"));
  await maya.getByRole("button", { name: "Unwrap" }).click();
  await expect(maya.getByText("0.377586 mock shares of Bayerische Motoren Werke, worth $25")).toBeVisible();

  await maya.goto("/app/wallet");
  await maya.getByRole("button", { name: "Show my balance" }).click();
  await expect(maya.getByRole("listitem").filter({ hasText: "Bayerische Motoren Werke" })).toContainText("$25");
});

test("nobody can find a gift by counting or by changing its code", async ({ browser }) => {
  const [ani] = await people(browser, 1);
  const [eve] = await visitors(browser, 1);
  await wrap(ani, "Apple", "Maya");
  const { pathname } = new URL(await copied(ani, "Copy link for friends"));
  const code = pathname.split("/").pop()!;
  expect(code).toMatch(/^[0-9a-v]{32}$/);
  await eve.goto(`/proof/${code}`);
  await expect(eve.getByRole("heading", { name: "What the public sees" })).toBeVisible();

  const changed = [code.slice(0, -1) + (code.endsWith("0") ? "1" : "0"), (code.startsWith("0") ? "1" : "0") + code.slice(1)];
  for (const guess of ["1", "2", ...changed]) {
    for (const page of ["proof", "g", "open"]) {
      await eve.goto(`/${page}/${guess}`);
      await expect(eve.getByRole("heading", { name: "No gift here" })).toBeVisible();
    }
  }
});

test("the search says when no stock fits", async ({ browser }) => {
  const [ani] = await people(browser, 1);
  await ani.goto("/app/create");
  await ani.getByLabel("Their name or @handle").fill("Maya");
  await next(ani);
  await ani.getByLabel("Search stocks").fill("zzzz");
  await expect(ani.getByText("No stock by that name yet.")).toBeVisible();
  await ani.getByLabel("Search stocks").fill("rolls");
  await ani.getByRole("radio", { name: "Rolls-Royce" }).first().check();
  await expect(ani.getByText("Others can only see that it is one of these four")).toBeVisible();
  await expect(ani.getByRole("button", { name: "Next" })).toBeEnabled();
});

test("someone who opened a gift first can still wrap one of their own", async ({ browser }) => {
  const [ani, maya] = await people(browser, 2);
  await wrap(ani, "Apple", "Maya", "50");
  await ani.getByRole("link", { name: "Done" }).click();
  await maya.goto(await copied(ani, "Copy the gift link"));
  await maya.getByRole("button", { name: "Unwrap" }).click();
  await expect(maya.getByRole("heading", { name: "It is yours" })).toBeVisible();
  // Opening a gift leaves an encrypted zero in the dollar balance, which must not count as the demo dollars.
  await wrap(maya, "Tesla", "Ani", "25");
  await expect(maya.getByText("Your part is in.")).toBeVisible();
  expect(await dollars(maya)).toBe("$475");
});

test("a refused opening leaves the gift wrapped", async ({ browser }) => {
  const [ani] = await people(browser, 1);
  const [maya] = await visitors(browser, 1);
  await wrap(ani, "Apple", "Maya", "50");
  await ani.getByRole("link", { name: "Done" }).click();
  await maya.route("**/api/claim", (route) => route.fulfill({ status: 429, json: { error: "Daily limit reached here." } }));
  await maya.goto(await copied(ani, "Copy the gift link"));
  await maya.getByRole("button", { name: "Unwrap" }).click();
  await expect(maya.getByText("Daily limit reached here.")).toBeVisible();
  await maya.reload();
  await expect(maya.getByRole("button", { name: "Unwrap" })).toBeVisible();
  await maya.unroute("**/api/claim");
  await maya.getByRole("button", { name: "Unwrap" }).click();
  await expect(maya.getByRole("heading", { name: "It is yours" })).toBeVisible();
});

test("a node that lags behind never says that a contribution got lost", async ({ browser }) => {
  const [ani] = await people(browser, 1);
  const [budi] = await visitors(browser, 1);
  await wrap(ani, "Apple", "Maya");
  const link = await copied(ani, "Copy link for friends");
  const paidBy = toFunctionSelector("paidBy(uint256,address)");
  let [stale, served] = [0, 0];
  await budi.route("http://127.0.0.1:8545/", async (route) => {
    const call = route.request().postDataJSON();
    if (call.method === "eth_sendRawTransaction") stale = 3;
    const isLate = call.method === "eth_call" && call.params[0].data.startsWith(paidBy) && stale-- > 0;
    if (isLate) served++;
    if (isLate) await route.fulfill({ json: { jsonrpc: "2.0", id: call.id, result: zeroHash } });
    else await route.continue();
  });
  await chipIn(budi, link, "30");
  expect(served).toBe(3);
});

async function takeHandle(page: Page): Promise<string> {
  const handle = `maya_${Date.now().toString(36)}`;
  await page.goto("/app/handle");
  await page.getByLabel("Handle").fill(`@${handle}`);
  await page.getByRole("button", { name: "Take this handle" }).click();
  await expect(page.getByRole("heading", { name: `You are @${handle}` })).toBeVisible();
  return handle;
}

/** Sends a gift with one contribution to a handle and returns its number. */
async function wrapForHandle(page: Page, handle: string): Promise<string> {
  await wrap(page, "Tesla", `@${handle}`, "40");
  return new URL(await copied(page, "Copy link for friends")).pathname.split("/").pop()!;
}

test("a gift to a handle opens only for that handle", async ({ browser }) => {
  const [ani, maya, eve] = await people(browser, 3);
  const handle = await takeHandle(maya);
  await wrap(ani, "Tesla", `@${handle}`);
  const friends = await copied(ani, "Copy link for friends");
  await ani.goto(friends);
  await expect(ani.getByText(`Checked: only @${handle} can open this gift.`)).toBeVisible();
  await chipIn(ani, friends, "40", false);

  const id = new URL(friends).pathname.split("/").pop();
  await ani.goto(`/open/${id}`);
  await expect(ani.getByRole("heading", { name: "This gift needs its own key" })).toBeVisible();
  await eve.goto(friends.replace(handle, "someone_else"));
  await expect(eve.getByText("This gift is not locked to @someone_else")).toBeVisible();
  await expect(eve.getByRole("button", { name: "Add to the gift" })).toBeDisabled();

  await maya.goto("/app");
  await expect(maya.getByText("You got a gift")).toBeVisible();
  await maya.getByRole("link", { name: "Open", exact: true }).click();
  await maya.getByRole("button", { name: "Unwrap" }).click();
  await expect(maya.getByText("0.103871 mock shares of Tesla")).toBeVisible();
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

  await budi.goto("/app/gifts");
  await expect(budi.getByText("Refunded")).toBeVisible();
  await manage(budi);
  await expect(budi.getByText("Your money is back in your balance.")).toBeVisible();
  await expect(budi.getByRole("button", { name: "Take my money back" })).toBeHidden();
  expect(await dollars(budi)).toBe("$500");
});

test("a recovery code brings the account and its gifts to another browser", async ({ browser }) => {
  const [ani] = await people(browser, 1);
  const [laptop] = await visitors(browser, 1);
  await wrap(ani, "Apple", "Maya", "20");
  await ani.goto("/app");
  await ani.getByRole("link", { name: /^Save your account/ }).click();
  const code = await copied(ani, "Copy my recovery code");

  await laptop.goto("/app");
  await laptop.getByRole("button", { name: "Skip" }).click();
  await laptop.getByRole("button", { name: "I have a recovery code" }).click();
  await laptop.getByLabel("Recovery code").fill(code.slice(0, -40));
  await laptop.getByRole("button", { name: "Restore this account" }).click();
  await expect(laptop.getByText("That is not a complete recovery code.")).toBeVisible();
  await laptop.getByLabel("Recovery code").fill(code);
  await laptop.getByRole("button", { name: "Restore this account" }).click();
  await expect(laptop.getByRole("link", { name: /^For Maya/ })).toBeVisible();
  expect(await dollars(laptop)).toBe("$480");
});

test("a password locks the account and its recovery code", async ({ browser }) => {
  const [ani] = await people(browser, 1);
  const [laptop] = await visitors(browser, 1);
  await wrap(ani, "Apple", "Maya", "20");
  await ani.goto("/app/account");
  await ani.getByRole("link", { name: /^Password/ }).click();
  await ani.getByLabel("New password").fill("correct horse");
  await ani.getByLabel("Type it again").fill("correct horse");
  await ani.getByRole("button", { name: "Save the password" }).click();
  await expect(ani.getByRole("link", { name: /^Password/ })).toContainText("On");
  await ani.getByRole("link", { name: /^Recovery code/ }).click();
  const code = await copied(ani, "Copy my recovery code");
  const onDisk = await ani.evaluate(() => JSON.stringify(localStorage));
  expect(onDisk).not.toContain("walletKey");

  await ani.goto("/app/wallet");
  await ani.getByLabel("Password").fill("wrong horse");
  await ani.getByRole("button", { name: "Unlock" }).click();
  await expect(ani.getByText("That password does not match.")).toBeVisible();
  await ani.getByLabel("Password").fill("correct horse");
  await ani.getByRole("button", { name: "Unlock" }).click();
  // Changes are still written to disk, encrypted.
  await ani.getByRole("button", { name: "Show my balance" }).click();
  await expect(ani.getByRole("listitem").filter({ hasText: "Demo dollars" }).locator("b").last()).toHaveText("$480");

  await laptop.goto("/app");
  await laptop.getByRole("button", { name: "Skip" }).click();
  await laptop.getByRole("button", { name: "I have a recovery code" }).click();
  await laptop.getByLabel("Recovery code").fill(code);
  await laptop.getByLabel("Password of that account").fill("correct horse");
  await laptop.getByRole("button", { name: "Restore this account" }).click();
  await laptop.getByLabel("Password", { exact: true }).fill("correct horse");
  await laptop.getByRole("button", { name: "Unlock" }).click();
  await expect(laptop.getByRole("link", { name: /^For Maya/ })).toBeVisible();
});

test("a new handle key shuts out an old recovery code", async ({ browser }) => {
  const [ani, maya, thief] = await people(browser, 3);
  const handle = await takeHandle(maya);
  await maya.goto("/app/account/recovery");
  const code = await copied(maya, "Copy my recovery code");
  const before = await wrapForHandle(ani, handle);

  await maya.goto("/app/account");
  await maya.getByRole("link", { name: /^New handle key/ }).click();
  await maya.getByRole("button", { name: "Change the key" }).click();
  await expect(maya.getByRole("heading", { name: `@${handle} has a new key` })).toBeVisible();
  const after = await wrapForHandle(ani, handle);

  await thief.goto("/app/account");
  await thief.getByRole("link", { name: /^Use another account/ }).click();
  await thief.getByLabel("Recovery code").fill(code);
  await thief.getByRole("button", { name: "Restore this account" }).click();
  await expect(thief.getByText("You got a gift")).toHaveCount(1);
  await thief.goto(`/open/${after}`);
  await expect(thief.getByRole("heading", { name: "This gift needs its own key" })).toBeVisible();

  for (const id of [before, after]) {
    await maya.goto(`/open/${id}`);
    await expect(maya.getByRole("button", { name: "Unwrap" })).toBeVisible();
  }
});

test("nobody can add more than they have", async ({ browser }) => {
  const [ani] = await people(browser, 1);
  await wrap(ani, "Apple", "Maya");
  await ani.getByRole("link", { name: "Add your part" }).click();
  await ani.getByLabel("Your part").fill("501");
  await expect(ani.getByText("Too much, you have $500")).toBeVisible();
  await expect(ani.getByRole("button", { name: "Add to the gift" })).toBeDisabled();
  await ani.getByLabel("Your part").fill("500");
  await expect(ani.getByRole("button", { name: "Add to the gift" })).toBeEnabled();
});

test("wrapping stops at the amount when it is more than the balance", async ({ browser }) => {
  const [ani] = await people(browser, 1);
  await ani.goto("/app/create");
  await ani.getByLabel("Their name or @handle").fill("Maya");
  await next(ani);
  await ani.getByRole("radio", { name: "Apple" }).check();
  await next(ani);
  await ani.getByLabel("Your note").fill("Congratulations!");
  await next(ani);
  await expect(ani.getByText("You have $500")).toBeVisible();
  await ani.getByLabel("Your part").fill("888");
  await expect(ani.getByText("Too much, you have $500")).toBeVisible();
  await expect(ani.getByRole("button", { name: "Next" })).toBeDisabled();
  await ani.getByRole("button", { name: "$100" }).click();
  await next(ani);
  await expect(ani.getByRole("heading", { name: "Ready to wrap?" })).toBeVisible();

  // The dropdown works with a mouse and with a keyboard.
  const within = ani.getByRole("combobox", { name: "Open within" });
  await within.click();
  await ani.getByRole("option", { name: "3 days" }).click();
  await expect(within).toHaveText("3 days");
  await within.press("ArrowDown");
  await within.press("End");
  await within.press("Enter");
  await expect(within).toHaveText("4 weeks");
  await expect(ani.getByRole("listbox")).toBeHidden();
});

test("the back button goes one step back, and a reload starts over", async ({ browser }) => {
  const [ani] = await people(browser, 1);
  const recipient = ani.getByLabel("Their name or @handle");
  await ani.goto("/app/create");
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
