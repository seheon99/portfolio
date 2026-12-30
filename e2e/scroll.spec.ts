import { expect, test, type Page } from "@playwright/test";

import { rooms , firstWork, pathOf } from "./support/content";


/** The floor plan's own area. It sits at the top of its section, so it is at 0 once the section fills the view. */
const floorPlan = (page: Page) =>
  page.getByRole("application", { name: "전시장" });

const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

const viewHeight = (page: Page) => page.evaluate(() => window.innerHeight);

/** The floor plan fills the view, and the page rests there. */
async function expectFloorPlanInView(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() =>
        Math.round(
          document
            .querySelector('[role="application"]')!
            .getBoundingClientRect().top
        )
      )
    )
    .toBe(0);
  await expect.poll(() => scrollY(page)).toBe(await viewHeight(page));
}

/** The first screen fills the view. */
async function expectFirstScreenInView(page: Page) {
  await expect.poll(() => scrollY(page)).toBe(0);
}

/** Holds the keys down until the prompt for a Work appears. */
async function walkToWork(page: Page, name = firstWork.title.ko) {
  await expect(async () => {
    await page.keyboard.down("d");
    await expect(page.getByRole("link", { name: `${name} 보기` })).toBeVisible({
      timeout: 100,
    });
  }).toPass({ timeout: 15_000 });
  await page.keyboard.up("d");
}

test.describe("from the first screen into the floor plan", () => {
  test("a wheel scroll on the first screen brings the floor plan up and rests on it", async ({
    page,
  }) => {
    await page.goto("/?effect=organic");
    await expectFirstScreenInView(page);

    await page.mouse.move(640, 360);
    await page.mouse.wheel(0, 600);

    await expectFloorPlanInView(page);
  });

  test("the entrance brings the floor plan up with the same movement", async ({
    page,
  }) => {
    await page.goto("/?effect=organic");

    await page.getByRole("link", { name: "전시장 입장" }).click();

    await expect(page).toHaveURL(/#exhibition$/);
    await expectFloorPlanInView(page);
    await expect(page.getByRole("status")).toHaveText(rooms.entrance);
  });

  test("the keyboard scrolls from the first screen to the floor plan", async ({
    page,
  }) => {
    await page.goto("/?effect=organic");
    await expectFirstScreenInView(page);

    await page.keyboard.press("PageDown");

    await expectFloorPlanInView(page);
  });

  test("with reduced motion the section changes without an animated scroll", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/?effect=organic");

    const behaviour = await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior
    );
    expect(behaviour).toBe("auto");

    await page.getByRole("link", { name: "전시장 입장" }).click();
    await expectFloorPlanInView(page);
  });

  test("on the floor plan, Back from a Work returns to the floor plan", async ({
    page,
  }) => {
    await page.goto("/?effect=organic");
    await page.getByRole("link", { name: "전시장 입장" }).click();
    await expectFloorPlanInView(page);

    await walkToWork(page);
    await page
      .getByRole("link", { name: `${firstWork.title.ko} 보기` })
      .click();
    await expect(page).toHaveURL(pathOf(firstWork));

    await page.goBack();

    await expect(page).toHaveURL(/\?effect=organic(#exhibition)?$/);
    await expectFloorPlanInView(page);
  });

  test("keys act on the floor plan only while it is in view", async ({
    page,
  }) => {
    await page.goto("/?effect=organic");
    await expectFirstScreenInView(page);

    const plan = await floorPlan(page).evaluate(
      (el) => el.querySelector("svg")!.outerHTML
    );
    await page.keyboard.down("d");
    await page.waitForTimeout(800);
    await page.keyboard.up("d");
    // The first screen keeps its own keys, so the visitor has not moved.
    await expect
      .poll(() =>
        floorPlan(page).evaluate((el) => el.querySelector("svg")!.outerHTML)
      )
      .toBe(plan);
    await expectFirstScreenInView(page);

    await page.getByRole("link", { name: "전시장 입장" }).click();
    await expectFloorPlanInView(page);

    // Positive control: the same key moves the visitor once the plan is in view.
    const before = await floorPlan(page).evaluate(
      (el) => el.querySelector("svg")!.outerHTML
    );
    await page.keyboard.down("d");
    await page.waitForTimeout(800);
    await page.keyboard.up("d");
    await expect
      .poll(() =>
        floorPlan(page).evaluate((el) => el.querySelector("svg")!.outerHTML)
      )
      .not.toBe(before);
  });

  test("a wheel scroll up from the floor plan brings the first screen back", async ({
    page,
  }) => {
    await page.goto("/?effect=organic");
    await page.getByRole("link", { name: "전시장 입장" }).click();
    await expectFloorPlanInView(page);

    await page.mouse.move(640, 360);
    await page.mouse.wheel(0, -600);

    await expectFirstScreenInView(page);
  });

  test("an arrow key held on the floor plan walks and does not scroll the page", async ({
    page,
  }) => {
    await page.goto("/?effect=organic");
    await page.getByRole("link", { name: "전시장 입장" }).click();
    await expectFloorPlanInView(page);

    await page.keyboard.down("ArrowDown");
    await page.waitForTimeout(800);
    await page.keyboard.up("ArrowDown");

    await expectFloorPlanInView(page);
  });

  test("PageUp and Home do not take the visitor back to the first screen from the floor plan", async ({
    page,
  }) => {
    await page.goto("/?effect=organic");
    await page.getByRole("link", { name: "전시장 입장" }).click();
    await expectFloorPlanInView(page);

    // Wait for a smooth scroll to start before checking that the page stayed.
    await page.keyboard.press("PageUp");
    await page.waitForTimeout(1000);
    await expectFloorPlanInView(page);
    await page.keyboard.press("Home");
    await page.waitForTimeout(1000);
    await expectFloorPlanInView(page);
  });
});

test.describe("a phone visitor on the first screen", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("a swipe up brings the floor plan up, and the return link brings the first screen back", async ({
    page,
  }) => {
    await page.goto("/?effect=organic");
    await expectFirstScreenInView(page);

    const session = await page.context().newCDPSession(page);
    await session.send("Input.synthesizeScrollGesture", {
      x: 195,
      y: 520,
      yDistance: -520,
      gestureSourceType: "touch",
      speed: 1200,
    });
    await expectFloorPlanInView(page);

    await page.getByRole("link", { name: "첫 화면으로" }).tap();
    await expectFirstScreenInView(page);
  });
});

/** How much of the floor plan is in view, from 0 to 1. */
const planInView = (page: Page) =>
  page.evaluate(() => {
    const { top, height } = document
      .querySelector('[role="application"]')!
      .getBoundingClientRect();
    return Math.min(1, Math.max(0, (innerHeight - top) / height));
  });

/** Where the visitor is drawn, as the transform the plan gives it. */
const visitorAt = (page: Page) =>
  page.evaluate(() =>
    document
      .querySelector('[aria-label="관람객"]')!
      .parentElement!.getAttribute("transform")
  );

/** Wheels the page a little at a time until this much of the plan is in view. */
async function scrollInTo(page: Page, fraction: number) {
  await page.mouse.move(640, 360);
  for (let i = 0; i < 500 && (await planInView(page)) < fraction; i++) {
    await page.mouse.wheel(0, 10);
    await page.waitForTimeout(20);
  }
}

/** Holds ArrowUp until the page rests on the plan, repeating the key as a keyboard does, then keeps it a moment more. */
async function holdUpUntilPlanRests(page: Page) {
  const end = Date.now() + 15_000;
  for (;;) {
    await page.keyboard.down("ArrowUp");
    await page.waitForTimeout(50);
    const rested = await page.evaluate(
      () =>
        Math.round(
          document
            .querySelector('[role="application"]')!
            .getBoundingClientRect().top
        ) === 0 && Math.round(window.scrollY) === window.innerHeight
    );
    if (rested || Date.now() > end) break;
  }
  await page.waitForTimeout(300);
  await page.keyboard.up("ArrowUp");
}

test.describe("ArrowUp while the plan scrolls in", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  for (const fraction of [0.05, 0.3, 0.7, 0.95]) {
    test(`held at ${fraction * 100}% of the plan in view, it rests on the plan and walks`, async ({
      page,
    }) => {
      await page.goto("/?effect=organic");
      await expectFirstScreenInView(page);
      const before = await visitorAt(page);

      await scrollInTo(page, fraction);
      await holdUpUntilPlanRests(page);

      await expectFloorPlanInView(page);
      await expect.poll(() => visitorAt(page)).not.toBe(before);
    });
  }

  test("held after a click on a Work on the plan, then scrolling in again", async ({
    page,
  }) => {
    await page.goto("/?effect=organic");
    await page.mouse.move(640, 360);
    await page.mouse.wheel(0, 600);
    await expectFloorPlanInView(page);

    // A click on the floor below the Work moves the visitor there.
    const drawing = (await page
      .getByRole("img", { name: new RegExp(firstWork.title.ko) })
      .boundingBox())!;
    await page.mouse.click(
      drawing.x + drawing.width / 2,
      drawing.y + drawing.height + 60
    );
    await page.mouse.wheel(0, -600);
    await expect.poll(() => scrollY(page)).toBe(0);
    const before = await visitorAt(page);

    await scrollInTo(page, 0.5);
    await holdUpUntilPlanRests(page);

    await expectFloorPlanInView(page);
    await expect.poll(() => visitorAt(page)).not.toBe(before);
  });
});
