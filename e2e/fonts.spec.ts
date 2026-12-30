import { expect, test, type Locator, type Page } from "@playwright/test";

import { firstWork } from "./support/content";
import { Block, topicPath } from "../src/entities/work";

const firstSection = firstWork.body.find(
  (block): block is Extract<Block, { kind: "section" }> =>
    block.kind === "section"
)!;

/** The fonts the browser really drew the text with, whatever the styles asked for. */
async function drawnFonts(page: Page, text: Locator) {
  const devtools = await page.context().newCDPSession(page);
  await devtools.send("DOM.enable");
  await devtools.send("CSS.enable");
  await text.evaluate((element) => element.setAttribute("data-drawn", ""));
  const { root } = await devtools.send("DOM.getDocument");
  const { nodeId } = await devtools.send("DOM.querySelector", {
    nodeId: root.nodeId,
    selector: "[data-drawn]",
  });
  const { fonts } = await devtools.send("CSS.getPlatformFontsForNode", {
    nodeId,
  });
  await text.evaluate((element) => element.removeAttribute("data-drawn"));
  await devtools.detach();
  return fonts.map((font) => font.familyName).sort();
}

async function expectFonts(
  page: Page,
  expected: { text: Locator; fonts: string[] }[]
) {
  for (const { text, fonts } of expected) {
    await expect.poll(() => drawnFonts(page, text)).toEqual(fonts);
  }
}

test.describe("brand fonts", () => {
  test("the floor plan is drawn with a font for each role", async ({
    page,
  }) => {
    await page.goto("/exhibition");
    await expectFonts(page, [
      { text: page.getByRole("status"), fonts: ["Exhibition Body"] },
      {
        text: page.locator("svg text", {
          hasText: new RegExp(`^${firstWork.title.ko}$`),
        }),
        fonts: ["Exhibition Korean Display"],
      },
      {
        text: page.getByText("A-101", { exact: true }),
        fonts: ["Exhibition Mono"],
      },
      {
        text: page.getByText("8,000", { exact: true }),
        fonts: ["Exhibition Mono"],
      },
    ]);
  });

  test("a Work's page is set with a font for each role", async ({ page }) => {
    await page.goto(topicPath(firstWork));
    await expectFonts(page, [
      {
        text: page.getByRole("heading", { level: 1 }),
        fonts: ["Exhibition Korean Display", "Exhibition Latin Display"],
      },
      {
        text: page.getByRole("heading", {
          name: firstSection.heading,
          exact: true,
        }),
        fonts: ["Exhibition Korean Display"],
      },
      {
        text: page.getByText(firstSection.paragraphs[0], { exact: false }),
        fonts: ["Exhibition Body"],
      },
      {
        text: page.getByRole("blockquote"),
        fonts: ["Exhibition Quotation"],
      },
    ]);
  });

  for (const { path, roles, notShown } of [
    {
      path: "/exhibition",
      roles: ["body", "korean-display", "mono"],
      notShown: ["quotation"],
    },
    {
      path: topicPath(firstWork),
      roles: ["body", "korean-display", "latin-display", "quotation"],
      notShown: ["mono"],
    },
  ]) {
    test(`${path} loads only the fonts it shows, from the site itself`, async ({
      page,
      baseURL,
    }) => {
      const files: string[] = [];
      const hosts = new Set<string>();
      page.on("requestfinished", (request) => {
        const url = new URL(request.url());
        if (["font", "stylesheet"].includes(request.resourceType())) {
          hosts.add(url.origin);
        }
        if (request.resourceType() === "font") files.push(url.pathname);
      });
      await page.goto(path);
      await page.waitForLoadState("networkidle");

      const loaded = (role: string) =>
        files.some((file) => file.startsWith(`/fonts/exhibition/${role}-`));
      expect(roles.filter(loaded)).toEqual(roles);
      expect(notShown.filter(loaded)).toEqual([]);
      expect(Array.from(hosts)).toEqual([new URL(baseURL!).origin]);
    });
  }

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    test(`text is readable before the fonts arrive and stays in place at ${viewport.width}px`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      let deliver = () => {};
      const delivery = new Promise<void>((resolve) => (deliver = resolve));
      await page.route("**/fonts/**", async (route) => {
        await delivery;
        await route.continue();
      });
      await page.goto(topicPath(firstWork), { waitUntil: "domcontentloaded" });
      const title = page.getByRole("heading", { level: 1 });

      // Playwright's own screenshots wait for fonts, so this asks the browser directly.
      const devtools = await page.context().newCDPSession(page);
      const picture = async () => {
        const clip = { ...(await title.boundingBox())!, scale: 1 };
        const { data } = await devtools.send("Page.captureScreenshot", {
          clip,
        });
        return data;
      };
      const beforeArrival = await picture();
      await title.evaluate((element) => (element.style.color = "transparent"));
      expect(beforeArrival === (await picture())).toBe(false);
      await title.evaluate((element) => (element.style.color = ""));

      await page.evaluate(() => {
        const state = window as unknown as { shift: number };
        state.shift = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            state.shift += (entry as unknown as { value: number }).value;
          }
        }).observe({ type: "layout-shift" });
      });
      deliver();
      await expect
        .poll(() => drawnFonts(page, title))
        .toContain("Exhibition Korean Display");
      await page.waitForLoadState("networkidle");

      // Web Vitals calls a shift up to 0.1 good.
      const shift = await page.evaluate(
        () => (window as unknown as { shift: number }).shift
      );
      expect(shift).toBeLessThan(0.1);
    });
  }
});
