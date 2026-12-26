import { expect, test, type Locator, type Page } from "@playwright/test";

const projectNames = [
  "Ping Pong",
  "Dr. Trash",
  "GiftHub",
  "F-IT",
  "Time to Go",
];

// Every custom font file in public/fonts, grouped by the artwork that loads it.
const artworkFonts = [
  { effect: "organic", fonts: ["cormorant-garamond-light-seheon.woff2"] },
  {
    effect: "pop",
    fonts: ["bagel-fat-one-seheon.ttf", "dynapuff-bold-seheon.ttf"],
  },
  { effect: "letters", fonts: ["bagel-fat-one-seheon.ttf"] },
];

async function scrollUntilFullyVisible(page: Page, target: Locator) {
  const viewport = page.viewportSize();
  if (!viewport) throw new Error("The test page has no viewport");

  // The horizontal scroll only moves after hydration, which also selects the opening artwork.
  await expect(page.getByRole("tab", { selected: true })).toHaveCount(1);

  for (let step = 0; step < 300; step++) {
    const box = await target.boundingBox();
    if (box && box.x >= 0 && box.x + box.width <= viewport.width) return;
    await page.mouse.wheel(0, 100);
  }
  throw new Error("The target never scrolled into the exhibition view");
}

test.describe("static portfolio", () => {
  test("hero and all five projects render", async ({ page }) => {
    // Organic is the lightest artwork, so slow CI runners can scroll and load all five cards in time.
    await page.goto("/?effect=organic");

    await expect(
      page.getByRole("heading", { name: "Seheon Yu" })
    ).toBeAttached();
    await expect(page.getByRole("tab")).toHaveCount(7);

    for (const name of projectNames) {
      // Project images are lazy-loaded, so each one is scrolled into view before it is checked.
      const image = page.getByRole("img", { name: `image of ${name}` });
      await scrollUntilFullyVisible(page, image);
      await expect
        .poll(
          () =>
            image.evaluate((el: HTMLImageElement) =>
              el.complete ? el.naturalWidth : 0
            ),
          { timeout: 15_000 }
        )
        .toBeGreaterThan(0);
    }
  });

  test("same-origin assets, all three fonts and the project data file load from the static output", async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL!).origin;
    const failures: string[] = [];
    let fontResponses: { path: string; status: number }[] = [];

    page.on("response", (response) => {
      const url = new URL(response.url());
      if (url.origin !== origin) return;
      if (url.pathname.startsWith("/fonts/")) {
        fontResponses.push({ path: url.pathname, status: response.status() });
      }
      if (response.status() >= 400) {
        failures.push(`${response.status()} ${response.url()}`);
      }
    });
    page.on("requestfailed", (request) => {
      if (new URL(request.url()).origin === origin) {
        failures.push(`failed ${request.url()}`);
      }
    });
    page.on("pageerror", (error) =>
      failures.push(`page error: ${error.message}`)
    );
    page.on("console", (message) => {
      if (message.type() !== "error") return;
      const source = message.location().url;
      // Third-party resources (for example the Pretendard CSS CDN) are outside this check.
      if (!source || new URL(source, origin).origin === origin) {
        failures.push(`console error: ${message.text()}`);
      }
    });

    // Each artwork loads its own fonts, so every artwork that uses a custom font is visited.
    for (const { effect, fonts } of artworkFonts) {
      fontResponses = [];
      await page.goto(`/?effect=${effect}`);
      await page.waitForLoadState("networkidle");

      for (const font of fonts) {
        expect(
          fontResponses,
          `${effect} artwork should load /fonts/${font}`
        ).toContainEqual({ path: `/fonts/${font}`, status: 200 });
      }
    }

    const data = await page.request.get("/raw.json");
    expect(data.status()).toBe(200);
    expect(await data.json()).toHaveLength(projectNames.length);

    expect(failures).toEqual([]);
  });

  test("a project's detail dialog opens and closes", async ({ page }) => {
    await page.goto("/");

    await scrollUntilFullyVisible(
      page,
      page.getByRole("button", { name: /핑퐁/ })
    );
    await page.getByRole("button", { name: /핑퐁/ }).click();

    const dialog = page.getByRole("dialog");
    await expect(
      dialog.getByRole("heading", { name: "핑퐁", exact: true })
    ).toBeVisible();

    await page.keyboard.press("Escape");
    // The dialog is removed from the DOM when closed. A hidden-but-present dialog would not count as closed.
    await expect(dialog).toHaveCount(0);
  });

  test("a valid ?effect= link selects that artwork", async ({ page }) => {
    // Letters is not one of the random opening artworks, so this proves the URL chose it.
    await page.goto("/?effect=letters");

    await expect(
      page.getByRole("tab", { name: "Letters", exact: true })
    ).toHaveAttribute("aria-selected", "true");
    await expect(
      page.getByText("Letters typography artwork", { exact: true })
    ).toHaveCount(1);
  });

  test("an invalid ?effect= value falls back to one opening artwork", async ({
    page,
  }) => {
    await page.goto("/?effect=not-an-artwork");

    const selected = page.getByRole("tab", { selected: true });
    await expect(selected).toHaveCount(1);
    await expect(selected).toHaveText(/^(Organic|Liquid|Pop)$/);
    await expect(
      page.getByText(/^(Organic|Liquid|Pop) typography artwork$/)
    ).toHaveCount(1);
  });
});
