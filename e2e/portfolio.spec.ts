import { expect, test } from "@playwright/test";

import { content } from "./support/content";
import { worksOf } from "../src/content/vault";

// The artworks' own font files, grouped by the artwork that loads them.
const artworkFonts = [
  { effect: "organic", fonts: ["cormorant-garamond-light-seheon.woff2"] },
  {
    effect: "pop",
    fonts: ["bagel-fat-one-seheon.ttf", "dynapuff-bold-seheon.ttf"],
  },
  { effect: "letters", fonts: ["bagel-fat-one-seheon.ttf"] },
];

test.describe("static portfolio", () => {
  test("the first screen shows the seven artworks and the way into the exhibition", async ({
    page,
  }) => {
    await page.goto("/?effect=organic");

    await expect(
      page.getByRole("heading", { name: "Seheon Yu" })
    ).toBeAttached();
    await expect(page.getByRole("tab")).toHaveCount(7);
    await expect(page.getByRole("link", { name: "전시장 입장" })).toBeVisible();
  });

  test("the old project strip and its dialogs are gone from the first screen", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.getByRole("tab")).toHaveCount(7);
    await expect(page.getByText(/Scroll down/)).toHaveCount(0);
    for (const work of worksOf(content))
      await expect(
        page.getByRole("button", { name: work.title.ko, exact: true })
      ).toHaveCount(0);
    await expect(page.getByRole("img", { name: /^image of / })).toHaveCount(0);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("same-origin assets and all three artwork fonts load from the static output", async ({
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
      // Third-party resources (for example analytics) are outside this check.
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

    expect(failures).toEqual([]);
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
