import { expect, test, type Page } from "@playwright/test";

const stored = (page: Page) => page.evaluate(() => Object.keys(localStorage));

const enter = async (page: Page) => {
  await page.goto("/app");
  await page.getByRole("button", { name: "Skip" }).click();
  await page.getByRole("button", { name: "Try it without logging in" }).click();
};

test("the landing page is separate and leaves nothing behind", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Gift stocks together");
  await expect(page.getByRole("link", { name: "Wallet", exact: true })).toHaveCount(0);
  expect(await stored(page)).toEqual([]);
  await page.getByRole("link", { name: "Open the app" }).first().click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page.getByRole("heading", { name: "Welcome to Hushare" })).toBeVisible();
  await expect(page.getByRole("navigation")).toHaveCount(0);
  expect(await stored(page)).toEqual([]);
  // Someone with an account still gets the landing page here, not the app.
  await page.getByRole("button", { name: "Try it without logging in" }).click();
  await expect(page.getByRole("heading", { name: "Hi there" })).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Gift stocks together");
});

test("the menu of the landing page opens its lists", async ({ page, isMobile }) => {
  await page.goto("/");
  const contract = page.getByRole("link", { name: "Gift contract Read it on BscScan" });
  await expect(contract).toBeHidden();
  if (isMobile) await page.getByRole("button", { name: "Menu" }).click();
  else await page.getByRole("button", { name: "Developers" }).hover();
  await expect(contract).toBeVisible();
  await expect(page.getByRole("link", { name: /^X \(Twitter\)/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(contract).toBeHidden();
  if (isMobile) {
    // The menu is a page of its own, and the page behind it comes back at the right place.
    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("link", { name: "How it works Wrap" }).click();
    await expect(contract).toBeHidden();
    await expect(page.getByRole("heading", { name: "A whole new way to give." })).toBeInViewport();
    return;
  }
  await page.mouse.move(0, 0);
  await page.getByRole("button", { name: "Resources" }).press("Enter");
  await page.getByRole("link", { name: "Help Every question answered" }).click();
  await expect(page).toHaveURL(/app\/help/);
});

test("headings rise as they come into view, and stand still without motion", async ({ page }) => {
  const heading = page.getByRole("heading", { name: "Details that matter." });
  await page.goto("/");
  await expect(heading).toHaveClass(/waits/);
  await heading.scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 300);
  await expect(heading).not.toHaveClass(/waits/);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  expect(await page.locator(".waits .word > span").evaluateAll((all) => all.filter((e) => getComputedStyle(e).transform !== "none").length)).toBe(0);
});

test("every page of the docs opens, fits, and has no dead links", async ({ page, isMobile }) => {
  await page.goto("/");
  if (isMobile) await page.getByRole("button", { name: "Menu" }).click();
  else await page.getByRole("button", { name: "Resources" }).click();
  await page.getByRole("navigation", { name: "Main menu" }).getByRole("link", { name: /^Docs/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "What is Hushare?" })).toBeVisible();
  const paths = await page.locator(".docs-side a").evaluateAll((all) => all.map((a) => a.getAttribute("href")!));
  expect(paths.length).toBeGreaterThan(10);
  const ids = new Map<string, string[]>();
  const links = new Set<string>();
  for (const path of paths) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const found = await page.locator("[id]").evaluateAll((all) => all.map((e) => e.id));
    expect(new Set(found).size).toBe(found.length);
    ids.set(path, found);
    for (const href of await page.locator("main a, .doc-toc a").evaluateAll((all) => all.map((a) => (a as HTMLAnchorElement).href))) links.add(href);
  }
  for (const link of links) {
    const { origin, pathname, hash } = new URL(link);
    if (origin !== new URL(page.url()).origin) continue;
    if (ids.has(pathname)) expect(!hash || ids.get(pathname)!.includes(hash.slice(1)), link).toBe(true);
    else expect((await page.request.get(pathname)).ok(), link).toBe(true);
  }
  // Reading them leaves nothing behind, like the landing page.
  expect(await stored(page)).toEqual([]);
  expect((await page.request.get("/docs/nothing-here")).status()).toBe(404);
});

test("the app keeps its phone layout on every screen", async ({ page }) => {
  await enter(page);
  for (const path of ["/app", "/app/gifts", "/app/wallet", "/app/account"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const main = (await page.getByRole("main").boundingBox())!;
    const menu = (await page.getByRole("navigation", { name: "Main menu" }).boundingBox())!;
    expect(main.width).toBeLessThanOrEqual(520);
    // One above the other, and the menu within reach of a thumb.
    expect(Math.abs(main.x + main.width / 2 - menu.x - menu.width / 2)).toBeLessThanOrEqual(1);
    expect(menu.y).toBeGreaterThan(page.viewportSize()!.height - 100);
  }
});

test("what lies beside the app keeps one colour", async ({ page, isMobile }) => {
  test.skip(isMobile, "A phone shows nothing beside the app");
  const beside = () => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
  await page.goto("/app");
  const colour = await beside();
  for (let slide = 0; slide < 4; slide++) {
    expect((await page.getByRole("region", { name: "How Hushare works" }).boundingBox())!.width).toBeLessThanOrEqual(520);
    expect(await beside()).toBe(colour);
    await page.getByRole("button", { name: slide < 3 ? "Next" : "Get started" }).click();
  }
  await page.getByRole("button", { name: "Try it without logging in" }).click();
  await expect(page.getByRole("heading", { name: "Hi there" })).toBeVisible();
  expect(await beside()).toBe(colour);
});

test("the tour leads to the welcome screen and shows once in a tab", async ({ page }) => {
  await page.goto("/app");
  await expect(page.getByRole("button", { name: "Skip" })).toBeVisible();
  for (const step of [1, 2, 3]) {
    await expect(page.getByRole("img", { name: `Step ${step} of 4` })).toBeVisible();
    await page.getByRole("button", { name: "Next" }).click();
  }
  await page.getByRole("button", { name: "Get started" }).click();
  await expect(page.getByRole("heading", { name: "Welcome to Hushare" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Welcome to Hushare" })).toBeVisible();
});

test("pictures move in once and then stand still", async ({ page }) => {
  await page.addInitScript(() => {
    const starts: string[] = [];
    Object.assign(window, { starts });
    window.addEventListener("animationstart", (event) => starts.push(event.animationName), true);
  });
  const isStill = async () => {
    await page.waitForTimeout(1500);
    await page.evaluate(() => ((window as unknown as { starts: string[] }).starts.length = 0));
    await page.waitForTimeout(1800);
    expect(await page.evaluate(() => (window as unknown as { starts: string[] }).starts)).toEqual([]);
  };
  await page.goto("/app");
  await isStill();
  await page.getByRole("button", { name: "Skip" }).click();
  await isStill();
  await page.getByRole("button", { name: "Try it without logging in" }).click();
  await page.goto("/app/create");
  await isStill();
});

test("every page of the app asks for an account first, while gift creation opens directly", async ({ page }) => {
  for (const path of ["", "/gifts", "/wallet", "/account", "/account/recovery", "/account/logout", "/handle", "/gift/1", "/help"]) {
    await page.goto(`/app${path}`);
    if (!path) await page.getByRole("button", { name: "Skip" }).click();
    await expect(page.getByRole("heading", { name: "Welcome to Hushare" })).toBeVisible();
  }
  await page.goto("/app/create");
  await expect(page.getByRole("heading", { name: "Who is it for?" })).toBeVisible();
  expect(await stored(page)).toEqual([]);
});

test("pressing Escape dismisses the app tour without blocking", async ({ page }) => {
  await page.goto("/app");
  await expect(page.getByRole("button", { name: "Skip" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "Welcome to Hushare" })).toBeVisible();
  await page.getByRole("link", { name: "Wrap a gift right away" }).click();
  await expect(page.getByRole("heading", { name: "Who is it for?" })).toBeVisible();
});

test("the menu leads to every part of the app", async ({ page }) => {
  await enter(page);
  const menu = page.getByRole("navigation", { name: "Main menu" });
  for (const name of ["Gifts", "Wallet", "Account"]) {
    await menu.getByRole("link", { name, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(menu.getByRole("link", { name, exact: true })).toHaveAttribute("aria-current", "page");
  }
  await menu.getByRole("link", { name: "Home" }).click();
  await expect(page.getByRole("heading", { name: "Hi there" })).toBeVisible();
  await menu.getByRole("link", { name: "Wrap a new gift" }).click();
  await expect(page.getByRole("heading", { name: "Who is it for?" })).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByRole("link", { name: "Help" }).click();
  await page.getByText("Do I need a crypto wallet?").click();
  await expect(page.getByText("Hushare makes one for you")).toBeVisible();
});

test("the menu follows a finger that slides over it", async ({ page }) => {
  await enter(page);
  const menu = page.getByRole("navigation", { name: "Main menu" });
  const tab = (name: string) => menu.getByRole("link", { name, exact: true });
  const middle = async (name: string) => {
    const box = (await tab(name).boundingBox())!;
    return [box.x + box.width / 2, box.y + box.height / 2] as const;
  };
  const bubble = async () => (await menu.locator(".bubble").boundingBox())!;
  const capsule = (await menu.locator(".capsule").boundingBox())!;

  // Pressed, the bubble grows out of the capsule. Halfway, nothing has opened yet.
  await page.mouse.move(...(await middle("Home")));
  await page.mouse.down();
  await expect.poll(async () => (await bubble()).height).toBeGreaterThan(capsule.height + 4);
  await page.mouse.move(...(await middle("Gifts")), { steps: 6 });
  await expect(page).toHaveURL("/app");
  await page.mouse.move(...(await middle("Account")), { steps: 6 });
  await page.mouse.up();
  await expect(page.getByRole("heading", { level: 1, name: "Account" })).toBeVisible();
  await expect(tab("Account")).toHaveAttribute("aria-current", "page");
  await expect.poll(async () => (await bubble()).height).toBeLessThan(capsule.height);

  // Letting go far above the menu changes nothing, and the keyboard still works.
  await page.mouse.move(...(await middle("Account")));
  await page.mouse.down();
  await page.mouse.move((await middle("Home"))[0], capsule.y - 200, { steps: 6 });
  await page.mouse.up();
  await expect(tab("Account")).toHaveClass("on");
  await expect(page).toHaveURL("/app/account");
  await tab("Wallet").press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: "Wallet" })).toBeVisible();
});

test("the bubble of the menu never jumps back when it is let go", async ({ page }) => {
  await enter(page);
  const menu = page.getByRole("navigation", { name: "Main menu" });
  const middle = async (name: string) => {
    const box = (await menu.getByRole("link", { name, exact: true }).boundingBox())!;
    return [box.x + box.width / 2, box.y + box.height / 2] as const;
  };
  const places = () => page.evaluate(() => (window as unknown as { places: number[] }).places.splice(0));
  await page.evaluate(() => {
    const list: number[] = ((window as unknown as { places: number[] }).places = []);
    const bubble = document.querySelector(".bubble")!;
    const look = () => {
      const { left, width } = bubble.getBoundingClientRect();
      list.push(left + width / 2);
      requestAnimationFrame(look);
    };
    look();
  });

  const slide = async (from: string, to: string) => {
    const end = await middle(to);
    await page.mouse.move(...(await middle(from)));
    await page.mouse.down();
    await page.mouse.move(...end, { steps: 8 });
    await page.waitForTimeout(400);
    await places();
    await page.mouse.up();
    await expect(page.getByRole("heading", { level: 1, name: to })).toBeVisible();
    await page.waitForTimeout(600);
    // It was already there, so it only settles, a few pixels at most.
    for (const place of await places()) expect(Math.abs(place - end[0])).toBeLessThan(12);
  };
  await slide("Home", "Account");
  await slide("Account", "Gifts");

  // Pressed again while it is still on its way, it goes on from where it is.
  const start = (await middle("Gifts"))[0];
  await places();
  await page.mouse.click(...(await middle("Account")));
  await page.mouse.move(...(await middle("Wallet")));
  await page.mouse.down();
  await page.mouse.up();
  await expect(page.getByRole("heading", { level: 1, name: "Wallet" })).toBeVisible();
  await page.waitForTimeout(600);
  const seen = await places();
  const far = seen.findIndex((place) => place > start + 30);
  expect(Math.min(...seen.slice(far))).toBeGreaterThan(start);
});

test("the gift list keeps its filter in the address", async ({ page }) => {
  await enter(page);
  await page.goto("/app/gifts");
  await page.getByRole("link", { name: "Opened" }).click();
  await expect(page.getByText("You have not opened a gift yet.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("You have not opened a gift yet.")).toBeVisible();
});

test("logging out removes the account and asks first", async ({ page }) => {
  await enter(page);
  await page.goto("/app/account");
  await page.getByRole("link", { name: /^Log out/ }).click();
  const button = page.getByRole("button", { name: "Log out" });
  await expect(button).toBeDisabled();
  await page.getByRole("checkbox").check();
  await button.click();
  await expect(page.getByRole("heading", { name: "Save your recovery code first" })).toBeVisible();
  await page.getByRole("button", { name: "Log out anyway" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Gift stocks together");
  expect(await stored(page)).toEqual([]);
  await page.goto("/app");
  await expect(page.getByRole("heading", { name: "Welcome to Hushare" })).toBeVisible();
});

test("a login started from a gift never has the gift key in its address", async ({ page }) => {
  test.skip(!process.env.NEXT_PUBLIC_PRIVY_APP_ID, "The login is turned off in this build.");
  await enter(page);
  await page.goto("/app/account/password");
  await page.getByLabel("New password").fill("correct horse");
  await page.getByLabel("Type it again").fill("correct horse");
  await page.getByRole("button", { name: "Save the password" }).click();
  await expect(page.getByRole("link", { name: /^Password/ })).toContainText("On");
  await page.goto("/open/1#k=0xsecret");
  await page.getByRole("button", { name: "Continue with Google or email" }).click();
  await page.waitForURL("**/app/login");
  expect(page.url()).not.toContain("secret");
});

test("old addresses lead to their new place", async ({ page }) => {
  await enter(page);
  for (const [from, to] of [["/me", "/app"], ["/create", "/app/create"], ["/handle", "/app/handle"], ["/account", "/app/account"], ["/gift/7", "/app/gift/7"]]) {
    await page.goto(from);
    expect(new URL(page.url()).pathname).toBe(to);
  }
  const back = await page.request.get("/account?privy_oauth_code=x&privy_oauth_state=y", { maxRedirects: 0 });
  expect(back.headers().location).toContain("/app/login?privy_oauth_code=x&privy_oauth_state=y");
});

test("the offer to install explains itself, closes for good, and stays in Account", async ({ page }) => {
  await enter(page);
  const offer = page.getByRole("complementary", { name: "Install the app" });
  await offer.getByRole("button", { name: "Install app" }).click();
  const steps = page.getByRole("dialog", { name: /Put Hushare on your/ });
  await expect(steps.getByRole("listitem").first()).toBeVisible();
  await steps.getByRole("button", { name: "Got it" }).click();
  await expect(steps).toBeHidden();
  await offer.getByRole("button", { name: "Close" }).click();
  await expect(offer).toBeHidden();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Hi there" })).toBeVisible();
  await expect(offer).toBeHidden();
  await page.goto("/app/account");
  await page.getByRole("button", { name: /^Install app/ }).click();
  await expect(steps).toBeVisible();
});

test("the browser's own install window is used when it has one, even if it was offered on the landing page", async ({ page }) => {
  await page.goto("/");
  const offer = () =>
    page.evaluate(() => {
      const event = new Event("beforeinstallprompt", { cancelable: true });
      Object.assign(event, { prompt: async () => (Object.assign(window, { asked: true }), { outcome: "accepted" }) });
      return !window.dispatchEvent(event);
    });
  // The browser waits longer than this page needs to start listening. The test does not.
  await expect.poll(offer).toBe(true);
  await page.getByRole("link", { name: "Open the app" }).first().click();
  await page.getByRole("button", { name: "Skip" }).click();
  await page.getByRole("button", { name: "Try it without logging in" }).click();
  await page.getByRole("button", { name: "Install app" }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { asked?: boolean }).asked)).toBe(true);
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));
  await expect(page.getByRole("button", { name: "Install app" })).toHaveCount(0);
});

test("the manifest has the icons that browsers ask for", async ({ page }) => {
  const { icons } = await (await page.request.get("/manifest.webmanifest")).json();
  expect(icons.map((icon: { sizes: string }) => icon.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  for (const { src } of icons) expect((await page.request.get(src)).ok()).toBe(true);
});
