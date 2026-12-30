import { expect, test, type Locator, type Page } from "@playwright/test";

import {
  content,
  firstWork,
  machineRoom,
  pages,
  pathOf,
  rooms,
} from "./support/content";
import { worksOf } from "../src/content/vault";

import type { Exhibit } from "../src/entities/work";

const entryRoom = rooms.entrance;
/** A second Main Work, which a shared link opens. */
const sharedWork = content.mainWorks[1];
const subWorksRoom = rooms.subWorks;
const exitRoom = rooms.exit;

const phone = { viewport: { width: 390, height: 844 }, hasTouch: true };

const entrance = (page: Page) =>
  page.getByRole("link", { name: "전시장 입장" });

/** The title block names the room the visitor is standing in. */
const currentRoom = (page: Page) => page.getByRole("status");

/** Holds the keys down. Like a real keyboard, a held key keeps repeating. */
async function walkFor(page: Page, milliseconds: number, ...keys: string[]) {
  const end = Date.now() + milliseconds;
  while (Date.now() < end) {
    for (const key of keys) await page.keyboard.down(key);
    await page.waitForTimeout(50);
  }
  for (const key of keys) await page.keyboard.up(key);
}

async function walkUntilIn(page: Page, room: string, ...keys: string[]) {
  await expect(async () => {
    for (const key of keys) await page.keyboard.down(key);
    await expect(currentRoom(page)).toHaveText(room, { timeout: 100 });
  }).toPass({ timeout: 15_000 });
  for (const key of keys) await page.keyboard.up(key);
}

/** The invitation that appears near a Work. */
const prompt = (page: Page, name = firstWork.title.ko) =>
  page.getByRole("link", { name: `${name} 보기` });

/** The entrance, the doorway and the front of the Work are in one line. */
async function walkToWork(page: Page) {
  await expect(async () => {
    await page.keyboard.down("d");
    await expect(prompt(page)).toBeVisible({ timeout: 100 });
  }).toPass({ timeout: 15_000 });
  await page.keyboard.up("d");
}

async function expectWorkPage(page: Page) {
  await expect(page).toHaveURL(pathOf(firstWork));
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    firstWork.title.ko
  );
}

test.describe("entering the exhibition", () => {
  test.beforeEach(async ({ page }) => {
    // Organic is the lightest Artwork, so slow CI runners reach the entrance in time.
    await page.goto("/?effect=organic");
  });

  async function expectFloorPlan(page: Page) {
    // The entrance scrolls the floor plan into view on the home page.
    await expect(page).toHaveURL(/#exhibition$/);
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
    await expect(currentRoom(page)).toHaveText(entryRoom);
  }

  test("by click", async ({ page }) => {
    await entrance(page).click();
    await expectFloorPlan(page);
  });

  test("by keyboard", async ({ page }) => {
    await entrance(page).focus();
    await page.keyboard.press("Enter");
    await expectFloorPlan(page);
  });

  test.describe("on a phone", () => {
    test.use(phone);

    test("by tap", async ({ page }) => {
      await entrance(page).tap();
      await expectFloorPlan(page);
    });
  });
});

test.describe("walking the floor plan", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/exhibition");
    await expect(currentRoom(page)).toHaveText(entryRoom);
  });

  for (const { name, east, south, west, north } of [
    { name: "WASD", east: "d", south: "s", west: "a", north: "w" },
    {
      name: "the arrow keys",
      east: "ArrowRight",
      south: "ArrowDown",
      west: "ArrowLeft",
      north: "ArrowUp",
    },
  ]) {
    test(`${name} walk in four directions and walls stop the visitor`, async ({
      page,
    }) => {
      // North of the doorway, the wall between the rooms is in the way.
      await walkFor(page, 1500, north);
      await walkFor(page, 2500, east);
      await expect(currentRoom(page)).toHaveText(entryRoom);

      // Sliding south along that wall leads to the doorway.
      await walkUntilIn(page, firstWork.room, east, south);

      // Once clear of the doorway and south of it, the same wall is in the way back.
      await walkFor(page, 800, east);
      await walkFor(page, 1500, south);
      await walkFor(page, 2500, west);
      await expect(currentRoom(page)).toHaveText(firstWork.room);
      await walkUntilIn(page, entryRoom, west, north);
    });
  }

  test("the letter keys walk with a Korean keyboard layout", async ({
    page,
  }) => {
    // With 두벌식 active, the physical D key types ㅇ.
    const keyboard = await page.context().newCDPSession(page);
    await expect(async () => {
      await keyboard.send("Input.dispatchKeyEvent", {
        type: "keyDown",
        code: "KeyD",
        key: "ㅇ",
        text: "ㅇ",
      });
      await expect(currentRoom(page)).toHaveText(firstWork.room, {
        timeout: 100,
      });
    }).toPass({ timeout: 15_000 });
  });
});

/** The floor plan itself, without the title block. */
const floor = (page: Page) => page.getByRole("application", { name: "전시장" });

/** The Work's drawing on the floor plan. */
const workDrawing = (page: Page) =>
  page.getByRole("img", { name: new RegExp(firstWork.title.ko) });

test.describe("teleporting on the floor plan", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/exhibition");
    await expect(currentRoom(page)).toHaveText(entryRoom);
    // Until the scripts run, the view holds the whole plan, and places move when it goes in.
    await expect
      .poll(async () => (await workDrawing(page).boundingBox())!.width)
      .toBeGreaterThan(100);
  });

  /** Far below the Work's drawing, so the visitor is in its Gallery but not near it. */
  async function clickGalleryFloor(page: Page) {
    const drawing = (await workDrawing(page).boundingBox())!;
    await page.mouse.click(
      drawing.x + drawing.width / 2,
      drawing.y + drawing.height * 3
    );
  }

  test("a click on the floor puts the visitor there", async ({ page }) => {
    await clickGalleryFloor(page);

    await expect(currentRoom(page)).toHaveText(firstWork.room);
    await expect(prompt(page)).toHaveCount(0);
  });

  test("a click on the wall behind the Work puts the visitor between the two", async ({
    page,
  }) => {
    const drawing = (await workDrawing(page).boundingBox())!;
    await page.mouse.click(
      drawing.x + drawing.width / 2,
      drawing.y - drawing.height * 0.82
    );
    await expect(currentRoom(page)).toHaveText(firstWork.room);
    await expect(prompt(page)).toBeVisible();

    await walkFor(page, 1500, "d");
    await expect(prompt(page)).toHaveCount(0);
  });

  test("a click that slips still puts the visitor there", async ({ page }) => {
    const drawing = (await workDrawing(page).boundingBox())!;
    const at = {
      x: drawing.x + drawing.width / 2,
      y: drawing.y + drawing.height * 3,
    };
    await page.mouse.move(at.x - 30, at.y);
    await page.mouse.down();
    await page.mouse.move(at.x, at.y, { steps: 3 });
    await page.mouse.up();
    await expect(currentRoom(page)).toHaveText(firstWork.room);
  });

  test("a click outside the building puts the visitor on the nearest floor, free to walk on", async ({
    page,
  }) => {
    const plan = (await floor(page).boundingBox())!;
    const drawing = (await workDrawing(page).boundingBox())!;
    // Above the Work's Gallery, to the west of the Work
    await page.mouse.click(drawing.x - drawing.width * 0.75, plan.y + 4);
    await expect(currentRoom(page)).toHaveText(firstWork.room);
    await expect(prompt(page)).toHaveCount(0);

    // The Work is straight ahead from there.
    await expect(async () => {
      await page.keyboard.down("d");
      await expect(prompt(page)).toBeVisible({ timeout: 100 });
    }).toPass();
    await page.keyboard.up("d");
  });

  /** The sizes at which the visitor is seen in the moments after a teleport. */
  async function sizesAfterTeleport(page: Page) {
    const sizes = page
      .getByRole("img", { name: "관람객" })
      .evaluate(async (visitor) => {
        const seen = new Set<number>();
        const end = performance.now() + 1000;
        while (performance.now() < end) {
          seen.add(Math.round(visitor.getBoundingClientRect().width));
          await new Promise(requestAnimationFrame);
        }
        return seen.size;
      });
    await clickGalleryFloor(page);
    await expect(currentRoom(page)).toHaveText(firstWork.room);
    return sizes;
  }

  test("the visitor pops up at the new place", async ({ page }) => {
    expect(await sizesAfterTeleport(page)).toBeGreaterThan(1);
  });

  test("with reduced motion the visitor is there without the pop", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await sizesAfterTeleport(page)).toBe(1);
  });

  test("a click on a Work puts the visitor in front of it, where Enter opens it", async ({
    page,
  }) => {
    const drawing = (await workDrawing(page).boundingBox())!;
    // Its top edge is closer to the floor behind the Work than to its front.
    await page.mouse.click(drawing.x + drawing.width / 2, drawing.y + 2);

    await expect(currentRoom(page)).toHaveText(firstWork.room);
    await expect(prompt(page)).toBeVisible();
    // In front of the Work, the prompt is below its drawing.
    await expect(async () => {
      const seen = (await workDrawing(page).boundingBox())!;
      const invitation = (await prompt(page).boundingBox())!;
      expect(invitation.y).toBeGreaterThan(seen.y + seen.height);
    }).toPass();

    await page.keyboard.press("Enter");
    await expectWorkPage(page);
  });

  test.describe("on a phone", () => {
    test.use(phone);

    /** The view ends just inside the next Gallery. */
    async function tapNextGallery(page: Page) {
      const plan = (await floor(page).boundingBox())!;
      await page.touchscreen.tap(
        plan.x + plan.width - 4,
        plan.y + plan.height / 2
      );
    }

    test("a tap puts the visitor there, and a tap on the Work in front of it", async ({
      page,
    }) => {
      await tapNextGallery(page);
      await expect(currentRoom(page)).toHaveText(firstWork.room);
      await expect(prompt(page)).toHaveCount(0);

      // The view follows the visitor, which brings the Work's near side into sight.
      await expect(async () => {
        const drawing = (await workDrawing(page).boundingBox())!;
        await page.touchscreen.tap(drawing.x + 10, drawing.y + 10);
        await expect(prompt(page)).toBeVisible({ timeout: 500 });
      }).toPass();
      await prompt(page).tap();
      await expectWorkPage(page);
    });

    type Finger = { x: number; y: number };

    /** Slides a finger from a place, or the middle of the floor plan, and holds it there. */
    async function drag(page: Page, right: number, start?: Finger) {
      const plan = (await floor(page).boundingBox())!;
      const from = start ?? {
        x: plan.x + plan.width / 2,
        y: plan.y + plan.height / 2,
      };
      const held = { x: from.x + right, y: from.y };
      const touch = await page.context().newCDPSession(page);
      const send = (
        type: "touchStart" | "touchMove" | "touchEnd",
        ...fingers: Finger[]
      ) =>
        touch.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: fingers.map((finger, id) => ({ ...finger, id })),
        });
      await send("touchStart", from);
      for (const part of [0.25, 0.5, 0.75, 1]) {
        await send("touchMove", { x: from.x + right * part, y: from.y });
      }
      return {
        addFinger: () => send("touchStart", held, { x: held.x, y: 40 }),
        lift: () => send("touchEnd"),
      };
    }

    test("a drag walks in its direction until the finger lifts", async ({
      page,
    }) => {
      const right = await drag(page, 80);
      await expect(prompt(page)).toBeVisible();
      await right.lift();
      // The visitor stays, instead of teleporting to where the finger lifted.
      await page.waitForTimeout(500);
      await expect(prompt(page)).toBeVisible();

      const left = await drag(page, -80);
      await expect(currentRoom(page)).toHaveText(entryRoom);
      await left.lift();
    });

    test("a drag can start on the prompt, without opening the Work", async ({
      page,
    }) => {
      await walkToWork(page);
      const invitation = (await prompt(page).boundingBox())!;
      const left = await drag(page, -80, {
        x: invitation.x + invitation.width / 2,
        y: invitation.y + invitation.height / 2,
      });
      await expect(currentRoom(page)).toHaveText(entryRoom);
      await left.lift();
      await expect(page).toHaveURL("/exhibition");
    });

    test("a second finger does not stop a drag", async ({ page }) => {
      const right = await drag(page, 80);
      await right.addFinger();
      await expect(prompt(page)).toBeVisible();
      await right.lift();
    });

    test.describe("in a mobile browser", () => {
      test.use({ isMobile: true });

      test("a swipe or pinch anywhere neither scrolls nor zooms the page", async ({
        page,
      }) => {
        const view = () =>
          page.evaluate(() => ({
            scale: visualViewport!.scale,
            left: visualViewport!.pageLeft,
            top: visualViewport!.pageTop,
          }));
        const touch = await page.context().newCDPSession(page);
        const { width, height } = page.viewportSize()!;

        for (const at of [
          { x: width / 2, y: height / 3 },
          // The title block
          { x: width / 2, y: height - 34 },
        ]) {
          await touch.send("Input.synthesizePinchGesture", {
            ...at,
            scaleFactor: 1.2,
            gestureSourceType: "touch",
          });
          await touch.send("Input.synthesizeScrollGesture", {
            ...at,
            yDistance: -200,
            gestureSourceType: "touch",
          });
          expect(await view()).toEqual({ scale: 1, left: 0, top: 0 });
        }
      });
    });
  });
});

test.describe("visiting a Work", () => {
  for (const key of ["Enter", "NumpadEnter", "e"]) {
    test(`${key} opens the page of the Work nearby`, async ({ page }) => {
      await page.goto("/exhibition");
      await expect(prompt(page)).toHaveCount(0);

      await walkToWork(page);
      await page.keyboard.press(key);

      await expectWorkPage(page);
    });
  }

  const returnControl = (page: Page) =>
    page.getByRole("link", { name: "전시장으로 돌아가기" });

  for (const { name, goBack } of [
    {
      name: "the page's return control",
      goBack: (page: Page) => returnControl(page).click(),
    },
    { name: "browser Back", goBack: (page: Page) => page.goBack() },
  ]) {
    test(`${name} puts the visitor where they stood`, async ({ page }) => {
      await page.goto("/exhibition");
      await walkToWork(page);
      await page.keyboard.press("Enter");
      await expectWorkPage(page);
      // Reading, and even reloading, does not lose the place.
      await page.reload();

      await goBack(page);

      await expect(page).toHaveURL("/exhibition");
      await expect(currentRoom(page)).toHaveText(firstWork.room);
      await expect(prompt(page)).toBeVisible();
    });
  }

  test("a shared link leads to the front of the Work, even after a visit", async ({
    page,
  }) => {
    await page.goto("/exhibition");
    await expect(currentRoom(page)).toHaveText(entryRoom);
    await page.goto(pathOf(firstWork));

    await returnControl(page).click();

    await expect(page).toHaveURL("/exhibition");
    await expect(currentRoom(page)).toHaveText(firstWork.room);
    await expect(prompt(page)).toBeVisible();
  });

  test("headings keep Korean words whole on every page", async ({ page }) => {
    for (const { path } of pages) {
      await page.goto(path);
      const breaks = await page
        .locator("h1, h2")
        .evaluateAll((headings) =>
          headings.map((heading) => getComputedStyle(heading).wordBreak)
        );
      expect(breaks.length, path).toBeGreaterThan(0);
      expect(new Set(breaks), path).toEqual(new Set(["keep-all"]));
    }
  });

  test("Escape from a Work reached by walking puts the visitor where they stood", async ({
    page,
  }) => {
    await page.goto("/exhibition");
    await walkToWork(page);
    await page.keyboard.press("Enter");
    await expectWorkPage(page);

    await page.keyboard.press("Escape");

    await expect(page).toHaveURL("/exhibition");
    await expect(currentRoom(page)).toHaveText(firstWork.room);
    await expect(prompt(page)).toBeVisible();
  });

  test("Escape from a Work opened by its address enters in front of it", async ({
    page,
  }) => {
    await page.goto(pathOf(firstWork));
    // Escape is only listened for once the page has loaded, so it is pressed until the visitor leaves.
    await expect(async () => {
      await page.keyboard.press("Escape");
      await expect(page).toHaveURL("/exhibition", { timeout: 500 });
    }).toPass({ timeout: 15_000 });

    await expect(page).toHaveURL("/exhibition");
    await expect(currentRoom(page)).toHaveText(firstWork.room);
    await expect(prompt(page)).toBeVisible();
  });

  test("Escape with no card open leaves the floor plan as it is", async ({
    page,
  }) => {
    await page.goto("/exhibition");
    await walkToWork(page);

    await page.keyboard.press("Escape");

    await expect(page).toHaveURL("/exhibition");
    await expect(currentRoom(page)).toHaveText(firstWork.room);
    await expect(prompt(page)).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  /** How many times larger the Work's drawing gets on screen before its page opens. */
  async function growthOnApproach(page: Page) {
    // Waits until the measuring has begun, because the page can open at once.
    const measured = await workDrawing(page).evaluateHandle((drawing) => {
      const width = () => drawing.getBoundingClientRect().width;
      const start = width();
      let largest = start;
      return {
        growth: new Promise<number>((resolve) => {
          requestAnimationFrame(function measure() {
            if (!drawing.isConnected) return resolve(largest / start);
            largest = Math.max(largest, width());
            requestAnimationFrame(measure);
          });
        }),
      };
    });
    await page.keyboard.press("Enter");
    await expectWorkPage(page);
    return measured.evaluate(({ growth }) => growth);
  }

  test("the view moves towards the Work before its page opens", async ({
    page,
  }) => {
    await page.goto("/exhibition");
    await walkToWork(page);
    expect(await growthOnApproach(page)).toBeGreaterThan(1);
  });

  test("with reduced motion the page opens without the approach", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/exhibition");
    await walkToWork(page);
    expect(await growthOnApproach(page)).toBe(1);
  });

  test.describe("on a phone", () => {
    test.use(phone);

    test("a tap on the prompt opens the page, which scrolls", async ({
      page,
    }) => {
      await page.goto("/exhibition");
      await walkToWork(page);
      await prompt(page).tap();
      await expectWorkPage(page);

      const lastHeading = page.getByRole("heading", { level: 2 }).last();
      await expect(lastHeading).not.toBeInViewport();
      // The page is long, so scroll until its last heading shows.
      await expect(async () => {
        await page.mouse.wheel(0, 2000);
        await expect(lastHeading).toBeInViewport({ timeout: 100 });
      }).toPass({ timeout: 15_000 });
    });
  });
});

/** The first Main Work's Exhibits, by their place in its file: the short name on the plan and in the list, and the heading of the card. */
type ExhibitKey = "team" | "storage" | "subscription" | "reconnect" | "llm";
const [team, storage, subscription, reconnect, llm] = firstWork.exhibits;
/** Only the Exhibits the content has, so a test that names one the content lacks is the only one to fail. */
const exhibitsOf = Object.fromEntries(
  Object.entries({ team, storage, subscription, reconnect, llm }).filter(
    ([, exhibit]) => exhibit !== undefined
  )
) as Record<ExhibitKey, Exhibit>;

/** The first Sub Work, which the Machine Room's route passes. */
const [subWork] = content.subWorks;

const card = (page: Page, key: ExhibitKey) =>
  page.getByRole("dialog", { name: exhibitsOf[key].title.ko });

/** An Exhibit's panel on the floor plan. */
const panel = (page: Page, key: ExhibitKey) =>
  page.locator("svg text", {
    hasText: new RegExp(`^${exhibitsOf[key].name}$`),
  });

/** Teleports in front of the Work first, so that the panels around it are in view. */
async function standAtWork(page: Page) {
  await page.goto(pathOf(firstWork));
  await page.getByRole("link", { name: "전시장으로 돌아가기" }).click();
  await expect(prompt(page)).toBeVisible();
}

test.describe("looking at an Exhibit", () => {
  async function walkUntilVisible(
    page: Page,
    target: Locator,
    ...keys: string[]
  ) {
    await expect(async () => {
      for (const key of keys) await page.keyboard.down(key);
      await expect(target).toBeVisible({ timeout: 100 });
    }).toPass({ timeout: 15_000 });
    for (const key of keys) await page.keyboard.up(key);
  }

  /** From the front of the Work, north a little and then west until the reconnect card opens beside the visitor. */
  async function walkToReconnect(page: Page) {
    await standAtWork(page);
    await walkFor(page, 150, "w");
    await walkUntilVisible(page, card(page, "reconnect"), "a");
  }

  test("walking next to an Exhibit opens its card, and walking away closes it", async ({
    page,
  }) => {
    await page.goto("/exhibition");
    await walkToReconnect(page);

    // Opened by walking: the card does not take focus, and is announced politely.
    await expect(card(page, "reconnect")).not.toBeFocused();
    await expect(
      card(page, "reconnect").getByRole("button", { name: "닫기" })
    ).not.toBeFocused();
    await expect(card(page, "reconnect").getByRole("heading")).toHaveCSS(
      "word-break",
      "keep-all"
    );
    await expect(card(page, "reconnect")).toHaveAttribute(
      "aria-live",
      "polite"
    );
    await expect(card(page, "reconnect")).toContainText(
      reconnect.paragraphs![0]
    );

    // Away from the reconnect panel, back to the Work.
    await walkUntilVisible(page, prompt(page), "d");
    await expect(card(page, "reconnect")).toBeHidden();
  });

  test("walking from one Exhibit to its neighbour swaps the card", async ({
    page,
  }) => {
    await page.goto("/exhibition");
    await standAtWork(page);
    await panel(page, "team").click();
    await expect(card(page, "team")).toBeVisible();

    await walkUntilVisible(page, card(page, "storage"), "s");

    await expect(card(page, "team")).toBeHidden();
    await expect(page.locator("dialog[open]")).toHaveCount(1);
  });

  test("standing in front of a Work opens no card", async ({ page }) => {
    await page.goto("/exhibition");
    await standAtWork(page);
    await expect(page.locator("dialog[open]")).toHaveCount(0);
  });

  test("Escape closes the card, which stays closed until the visitor walks away and back", async ({
    page,
  }) => {
    await page.goto("/exhibition");
    await walkToReconnect(page);

    await page.keyboard.press("Escape");
    await expect(card(page, "reconnect")).toBeHidden();
    // Still next to the panel, so the card does not open again.
    await page.waitForTimeout(500);
    await expect(card(page, "reconnect")).toBeHidden();

    await walkUntilVisible(page, prompt(page), "d");
    await walkToReconnect(page);
  });

  test("a click on the panel opens the card again after it was closed", async ({
    page,
  }) => {
    await standAtWork(page);
    await panel(page, "reconnect").click();
    await expect(card(page, "reconnect")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(card(page, "reconnect")).toBeHidden();

    await panel(page, "reconnect").click();
    await expect(card(page, "reconnect")).toBeVisible();
  });

  test("the arrow keys scroll a card that is longer than the screen", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 320 });
    await page.goto("/exhibition");
    await page
      .getByRole("button", {
        name: `${firstWork.title.ko} ${exhibitsOf.team.name}`,
      })
      .press("Enter");
    const end = card(page, "team").getByRole("paragraph").last();
    await expect(end).not.toBeInViewport();

    await expect(async () => {
      await page.keyboard.press("ArrowDown");
      await expect(end).toBeInViewport({ timeout: 100 });
    }).toPass({ timeout: 15_000 });
  });

  for (const key of Object.keys(exhibitsOf) as ExhibitKey[]) {
    test(`the keyboard opens and closes the ${exhibitsOf[key].name} card from the list`, async ({
      page,
    }) => {
      await page.goto("/exhibition");
      const control = page.getByRole("button", {
        name: `${firstWork.title.ko} ${exhibitsOf[key].name}`,
        exact: true,
      });
      await expect(async () => {
        await page.keyboard.press("Tab");
        await expect(control).toBeFocused({ timeout: 100 });
      }).toPass();
      await page.keyboard.press("Enter");
      await expect(card(page, key)).toBeFocused();

      await page.keyboard.press("Escape");
      await expect(card(page, key)).toBeHidden();
      await expect(control).toBeFocused();

      await page.keyboard.press("Enter");
      await page.keyboard.press("Tab");
      await expect(
        card(page, key).getByRole("button", { name: "닫기" })
      ).toBeFocused();
      // A key held a little too long repeats, but does not open the card again.
      await page.keyboard.down("Enter");
      await page.keyboard.down("Enter");
      await page.keyboard.up("Enter");
      await expect(card(page, key)).toBeHidden();
      await expect(control).toBeFocused();
      await expect(currentRoom(page)).toHaveText(firstWork.room);
    });
  }

  for (const key of Object.keys(exhibitsOf) as ExhibitKey[]) {
    test(`a click on the ${exhibitsOf[key].name} panel opens its card`, async ({
      page,
    }) => {
      await standAtWork(page);
      await panel(page, key).click();
      await expect(card(page, key)).toBeVisible();
    });
  }

  test("teleporting away closes the card", async ({ page }) => {
    await standAtWork(page);
    await panel(page, "team").click();
    await expect(card(page, "team")).toBeVisible();

    // The floor of the Gallery to the east, which the card on the left does not cover
    await floor(page).click({ position: { x: 900, y: 420 } });

    await expect(card(page, "team")).toBeHidden();
    await expect(currentRoom(page)).toHaveText(content.mainWorks[1].room);
  });

  test.describe("on a phone", () => {
    test.use(phone);

    const listButton = (page: Page) =>
      page.getByRole("button", { name: "작품 목록" });

    test("a card and the direct list leave each other room", async ({
      page,
    }) => {
      for (const key of ["team", "llm"] as const) {
        await standAtWork(page);
        await panel(page, key).tap();
        await expect(card(page, key)).toBeVisible();
        // Playwright only taps what nothing covers.
        await listButton(page).tap();
        await expect(card(page, key)).toBeHidden();
        const list = page.getByRole("navigation", { name: "작품 목록" });
        await expect(list).toBeVisible();
        await list.getByText("작품 목록").tap();
        await listButton(page).tap();
        await expect(list).toBeHidden();
        // The card stays closed while the visitor stands there.
        await expect(card(page, key)).toBeHidden();
      }
    });

    test("a touch on an open card does not move the visitor", async ({
      page,
    }) => {
      await standAtWork(page);
      await panel(page, "team").tap();
      await card(page, "team").getByRole("paragraph").first().tap();
      await expect(card(page, "team")).toBeVisible();
      await card(page, "team").getByRole("button", { name: "닫기" }).tap();
      await expect(card(page, "team")).toBeHidden();
    });

    test("a tap on a panel opens a card that fits the screen, and closes it", async ({
      page,
    }) => {
      await standAtWork(page);
      await panel(page, "reconnect").tap();
      await expect(card(page, "reconnect")).toBeInViewport({ ratio: 1 });

      await card(page, "reconnect").getByRole("button", { name: "닫기" }).tap();
      await expect(card(page, "reconnect")).toBeHidden();

      await panel(page, "reconnect").tap();
      await expect(card(page, "reconnect")).toBeVisible();
    });
  });
});

test.describe("the whole route", () => {
  /** A shared link and the way back lead to the front of what the page is about. */
  async function standInFrontOf(page: Page, path: string, name: string) {
    await page.goto(path);
    await page.getByRole("link", { name: "전시장으로 돌아가기" }).click();
    await expect(prompt(page, name)).toBeVisible();
  }

  async function walkUntilPrompted(page: Page, name: string, key: string) {
    await page.keyboard.down(key);
    await expect(prompt(page, name)).toBeVisible({ timeout: 15_000 });
    await page.keyboard.up(key);
  }

  // The accents are the palette's blue, orange and lime.
  const blue = "rgb(47, 91, 255)";
  const orange = "rgb(255, 92, 53)";
  const lime = "rgb(212, 255, 58)";

  test("leads through the Main Work Galleries in order, each in its accent", async ({
    page,
  }) => {
    await page.goto("/exhibition");
    await walkToWork(page);
    await expect(prompt(page)).toHaveCSS("background-color", blue);

    for (const { from, key, to, accent } of [
      { from: pages[0], key: "d", to: pages[1], accent: orange },
      { from: pages[1], key: "d", to: pages[2], accent: lime },
      { from: pages[2], key: "s", to: pages[3], accent: blue },
      { from: pages[3], key: "a", to: pages[4], accent: orange },
    ]) {
      await standInFrontOf(page, from.path, from.ko);
      await walkUntilPrompted(page, to.ko, key);
      await expect(currentRoom(page)).toHaveText(`${to.ko} 전시실`);
      await expect(prompt(page, to.ko)).toHaveCSS("background-color", accent);
    }

    // From the last Main Work the route goes on past the Sub Works to the way out.
    await walkUntilIn(page, subWorksRoom, "a");
    await walkUntilIn(page, exitRoom, "a");
  });

  test("lets a visitor skip ahead through a side door", async ({ page }) => {
    await standInFrontOf(page, pathOf(firstWork), firstWork.title.ko);
    await walkUntilIn(page, subWorksRoom, "d", "s");
  });

  test("shows the Sub Works in one Gallery, each with its own page", async ({
    page,
  }) => {
    for (const { ko, path } of pages.slice(
      content.mainWorks.length,
      content.mainWorks.length + content.subWorks.length
    )) {
      await standInFrontOf(page, path, ko);
      await expect(currentRoom(page)).toHaveText(subWorksRoom);
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(path);
    }
  });

  test("leads through a small door to the Machine Room, which opens its page", async ({
    page,
  }) => {
    await standInFrontOf(page, pathOf(subWork), subWork.title.ko);
    await walkUntilPrompted(page, machineRoom.title.ko, "a");
    await expect(currentRoom(page)).toHaveText(machineRoom.title.ko);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(pathOf(machineRoom));
    await page.goBack();
    await expect(currentRoom(page)).toHaveText(machineRoom.title.ko);
  });
});

test.describe("leaving the exhibition", () => {
  const farewell = content.exit.farewell;
  const farewellHeading = (page: Page) =>
    page.getByRole("heading", { level: 1, name: farewell });
  const exitMark = (page: Page) => page.getByRole("img", { name: "출구" });
  const seenWorks = (page: Page) =>
    page.getByRole("list", { name: "관람한 작품" });
  const worksOnShow = (page: Page) =>
    page.getByRole("list", { name: "전시된 작품" });
  const startAgain = (page: Page) =>
    page.getByRole("link", { name: "처음부터 다시 보기" });

  /**
   * From the first Main Work to the room at the end of the route: teleports to its front, walks east and south through its
   * side door, teleports beside the Sub Works, then walks west through the doorway. Walking depends on
   * the frame rate, so a failed attempt starts again from the front of the first Work.
   */
  async function walkToExit(page: Page) {
    await expect(async () => {
      // Teleports to the front of the first Main Work, without opening it. Its top edge is closer
      // to the floor behind the Work than to its front. The camera may still be easing.
      const drawing = (await workDrawing(page).boundingBox())!;
      await page.mouse.click(drawing.x + drawing.width / 2, drawing.y + 2);
      await expect(prompt(page)).toBeVisible({ timeout: 2_000 });
      await walkFor(page, 650, "d");
      await holdUntil(page, "s", currentRoom(page), subWorksRoom);

      // A raw click, as the camera is still easing and a locator would wait for it to settle.
      const sub = (await page
        .getByRole("img", { name: new RegExp(`${subWork.title.ko} 도면`) })
        .boundingBox())!;
      await page.mouse.click(sub.x + sub.width / 2, sub.y + sub.height / 2);
      await expect(prompt(page, subWork.title.ko)).toBeVisible({
        timeout: 500,
      });
      await walkFor(page, 400, "s");

      await holdUntil(page, "a", currentRoom(page), exitRoom);
    }).toPass({ timeout: 40_000 });
  }

  /** Walks west into the opening from the room at the end of the route, until the credits open. */
  async function walkThroughExit(page: Page) {
    await expect(async () => {
      await page.keyboard.down("a");
      try {
        await expect(page).toHaveURL("/exhibition/exit", { timeout: 4_000 });
      } finally {
        await page.keyboard.up("a");
      }
    }).toPass({ timeout: 40_000 });
  }

  /** Holds a key until the check shows, then lets it go, even when the check fails. */
  async function holdUntil(
    page: Page,
    key: string,
    check: Locator,
    text?: string
  ) {
    await page.keyboard.down(key);
    try {
      if (text) await expect(check).toHaveText(text, { timeout: 4_000 });
      else await expect(check).toBeVisible({ timeout: 4_000 });
    } finally {
      await page.keyboard.up(key);
    }
  }

  /** Opens the first Main Work from the direct list, then returns; the visitor is still at the entrance. */
  async function visitFirstWorkFromList(page: Page) {
    await page
      .getByRole("navigation", { name: "작품 목록" })
      .getByRole("link", { name: firstWork.title.ko, exact: true })
      .click();
    await expect(page).toHaveURL(pathOf(firstWork));
    await page.getByRole("link", { name: "전시장으로 돌아가기" }).click();
    await expect(page).toHaveURL("/exhibition");
  }

  test("the exit is an opening in the outer wall, marked on the floor plan", async ({
    page,
  }) => {
    await page.goto("/exhibition");
    await walkToExit(page);

    await expect(exitMark(page)).toBeVisible();
  });

  test("walking through the opening leaves for the credits", async ({
    page,
  }) => {
    await page.goto("/exhibition");
    await walkToExit(page);
    await walkThroughExit(page);

    await expect(page).toHaveURL("/exhibition/exit");
    await expect(farewellHeading(page)).toBeAttached();
  });

  test("Back from the credits returns inside, clear of the opening", async ({
    page,
  }) => {
    await page.goto("/exhibition");
    await walkToExit(page);
    await walkThroughExit(page);

    await page.goBack();

    await expect(page).toHaveURL("/exhibition");
    await expect(currentRoom(page)).toHaveText(exitRoom);
    await page.waitForTimeout(1_000);
    await expect(page).toHaveURL("/exhibition");
  });

  test("the iris closes over the whole screen, the list and the title block too", async ({
    page,
  }) => {
    await page.goto("/exhibition");
    await walkToExit(page);
    const mark = (await exitMark(page).boundingBox())!;
    await page.mouse.click(mark.x + mark.width / 2, mark.y + mark.height / 2);

    // A point over the direct list and one over the title block are both covered by the iris.
    const covered = (x: number, y: number) =>
      page.evaluate(
        ([x, y]) =>
          document.elementFromPoint(x, y)?.closest("[data-iris]") !== null,
        [x, y]
      );
    await expect.poll(() => covered(1340, 200), { timeout: 3_000 }).toBe(true);
    await expect.poll(() => covered(700, 880), { timeout: 3_000 }).toBe(true);
    await expect(page).toHaveURL("/exhibition/exit", { timeout: 10_000 });
  });

  test("standing in the room does not leave", async ({ page }) => {
    await page.goto("/exhibition");
    await walkToExit(page);
    await page.waitForTimeout(1_000);

    await expect(page).toHaveURL("/exhibition");
  });

  test("pressing the opening walks the visitor out", async ({ page }) => {
    await page.goto("/exhibition");
    await walkToExit(page);
    const mark = (await exitMark(page).boundingBox())!;
    await page.mouse.click(mark.x + mark.width / 2, mark.y + mark.height / 2);

    await expect(page).toHaveURL("/exhibition/exit");
  });

  test("leaving before any Work was seen lists no Works seen", async ({
    page,
  }) => {
    await page.goto("/exhibition");
    await walkToExit(page);
    await walkThroughExit(page);

    await expect(seenWorks(page)).toHaveCount(0);
    await expect(worksOnShow(page)).toBeAttached();
  });

  test("leaving after one Work lists that Work and links out", async ({
    page,
  }) => {
    await page.goto("/exhibition");
    await visitFirstWorkFromList(page);
    await walkToExit(page);
    await walkThroughExit(page);

    await expect(seenWorks(page).getByRole("listitem")).toHaveCount(1);
    await expect(
      seenWorks(page).getByRole("link", { name: firstWork.title.ko })
    ).toBeAttached();
    for (const { label, href } of content.exit.contacts)
      await expect(
        page.getByRole("link", { name: label, exact: true })
      ).toHaveAttribute("href", href);
  });

  test("every Work on show is listed in the order of the exhibition", async ({
    page,
  }) => {
    await page.goto("/exhibition/exit");

    await expect(worksOnShow(page).getByRole("listitem")).toHaveText([
      ...worksOf(content).map((work) => work.title.ko),
    ]);
  });

  test("the credits name the maker, the tools and the typefaces", async ({
    page,
  }) => {
    await page.goto("/exhibition/exit");

    await expect(
      page.getByRole("heading", { name: content.exit.labels.design })
    ).toBeAttached();
    await expect(
      page.getByText(content.exit.designer, { exact: true })
    ).toBeAttached();
    await expect(page.getByText(content.exit.tools)).toBeAttached();
    await expect(page.getByText(content.exit.typefaces)).toBeAttached();
  });

  test("the credits roll up and stop on the farewell", async ({ page }) => {
    await page.goto("/exhibition/exit");

    await expect(farewellHeading(page)).not.toBeInViewport();
    await expect(farewellHeading(page)).toBeInViewport({ timeout: 30_000 });
  });

  test("a click goes to the farewell at once", async ({ page }) => {
    await page.goto("/exhibition/exit");
    await expect(farewellHeading(page)).not.toBeInViewport();

    await page.mouse.click(720, 450);

    await expect(farewellHeading(page)).toBeInViewport({ timeout: 1_000 });
  });

  test("Escape goes to the farewell at once", async ({ page }) => {
    await page.goto("/exhibition/exit");
    await expect(farewellHeading(page)).not.toBeInViewport();

    await page.keyboard.press("Escape");

    await expect(farewellHeading(page)).toBeInViewport({ timeout: 1_000 });
  });

  test("starting again returns to the entrance and clears the Works seen", async ({
    page,
  }) => {
    await page.goto("/exhibition");
    await visitFirstWorkFromList(page);
    await walkToExit(page);
    await walkThroughExit(page);
    await page.keyboard.press("Escape");

    await startAgain(page).click();

    await expect(page).toHaveURL("/exhibition");
    await expect(currentRoom(page)).toHaveText(entryRoom);
    await page.goto("/exhibition/exit");
    await expect(seenWorks(page)).toHaveCount(0);
  });

  test("a Work opened by a shared link is listed", async ({ page }) => {
    await page.goto(pathOf(sharedWork));
    // Leaving the Work page by its link proves the page is ready, so the Work is already recorded.
    await page.getByRole("link", { name: "전시장으로 돌아가기" }).click();
    await expect(page).toHaveURL("/exhibition");
    await page.goto("/exhibition/exit");

    await expect(
      seenWorks(page).getByRole("link", { name: sharedWork.title.ko })
    ).toBeAttached();
  });

  test("with reduced motion the credits show all at once", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/exhibition/exit");

    await expect(page.locator("main")).not.toHaveCSS("position", "fixed");
    await expect(farewellHeading(page)).toBeVisible();
    await expect(page.getByText(content.exit.labels.fonts)).toBeVisible();
  });

  test("opened by its address, the credits do not show static before they roll", async ({
    page,
  }) => {
    // Scripts are held back, so the page is only what the server sent until they run.
    await page.route(/\/_next\/static\/chunks\/.*\.js$/, (route) =>
      route.abort()
    );
    await page.goto("/exhibition/exit");

    await expect(farewellHeading(page)).toBeHidden();
    // Without its script the page shows its text after 1.5 s, unrolled, rather than staying blank.
    await expect(farewellHeading(page)).toBeVisible({ timeout: 4_000 });
  });

  test.describe("without scripts", () => {
    test.use({ javaScriptEnabled: false });

    test("the credits and the links stay readable", async ({ page }) => {
      await page.goto("/exhibition/exit");

      await expect(
        page.getByRole("heading", { name: "전시된 작품" })
      ).toBeVisible();
      await expect(farewellHeading(page)).toBeVisible();
      for (const { label, href } of content.exit.contacts)
        await expect(
          page.getByRole("link", { name: label, exact: true })
        ).toHaveAttribute("href", href);
    });
  });

  test.describe("on a phone", () => {
    test.use(phone);

    test("a tap on the opening leads out", async ({ page }) => {
      await page.goto("/exhibition");
      await expect(currentRoom(page)).toHaveText(entryRoom);

      // From the entrance the opening sits below the bottom sheet, so a tap on the floor of its room
      // comes first. There the opening's mark is in view.
      await expect(async () => {
        await page.touchscreen.tap(150, 690);
        await expect(currentRoom(page)).toHaveText(exitRoom, {
          timeout: 1_000,
        });
      }).toPass({ timeout: 15_000 });

      await expect(async () => {
        const mark = (await exitMark(page).boundingBox())!;
        await page.touchscreen.tap(
          mark.x + mark.width / 2,
          mark.y + mark.height / 2
        );
        await expect(page).toHaveURL("/exhibition/exit", { timeout: 1_000 });
      }).toPass({ timeout: 15_000 });

      await expect(farewellHeading(page)).toBeAttached();
    });
  });
});

test.describe("the direct list", () => {
  const list = (page: Page) =>
    page.getByRole("navigation", { name: "작품 목록" });
  const listButton = (page: Page) =>
    page.getByRole("button", { name: "작품 목록" });

  /** Opens every page from the floor plan and comes back each time. */
  async function openEach(
    page: Page,
    open: (link: Locator) => Promise<unknown>
  ) {
    await page.goto("/exhibition");
    for (const { ko, path } of pages) {
      await open(list(page).getByRole("link", { name: ko, exact: true }));
      await expect(page).toHaveURL(path);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(ko);
      await page.goBack();
      await expect(currentRoom(page)).toHaveText(entryRoom);
    }
  }

  test("leads to the credits through 출구", async ({ page }) => {
    await page.goto("/exhibition");
    await list(page).getByRole("link", { name: "출구", exact: true }).click();
    await expect(page).toHaveURL("/exhibition/exit");
  });

  test("opens every page by mouse", async ({ page }) => {
    await openEach(page, (link) => link.click());
  });

  test("opens every page by keyboard", async ({ page }) => {
    await openEach(page, async (link) => {
      await tabTo(page, link);
      await page.keyboard.press("Enter");
    });
  });

  test("lists every page in order", async ({ page }) => {
    await page.goto("/exhibition");
    await expect(list(page).getByRole("link")).toHaveText([
      ...pages.map(({ ko }) => ko),
      "출구",
    ]);
  });

  test.describe("on a phone", () => {
    test.use(phone);

    test("opens every page by touch", async ({ page }) => {
      await openEach(page, async (link) => {
        await expect(link).toBeHidden();
        await listButton(page).tap();
        await link.tap();
      });
    });

    test("opens every page by keyboard", async ({ page }) => {
      await openEach(page, async (link) => {
        await tabTo(page, listButton(page));
        await page.keyboard.press("Enter");
        await tabTo(page, link);
        await page.keyboard.press("Enter");
      });
    });

    test("a tap outside the open list only closes it, and the next tap teleports", async ({
      page,
    }) => {
      await page.goto("/exhibition");
      await walkToWork(page);
      // To the west of the visitor, clear of the list
      const westFloor = { position: { x: 20, y: 280 } };

      await listButton(page).tap();
      await expect(list(page)).toBeVisible();
      await floor(page).tap(westFloor);
      await expect(list(page)).toBeHidden();
      // Long enough for a teleport to show
      await page.waitForTimeout(500);
      await expect(prompt(page)).toBeVisible();

      await floor(page).tap(westFloor);
      await expect(prompt(page)).toHaveCount(0);
    });

    test("the open list stays whole when the screen turns wide", async ({
      page,
    }) => {
      await page.goto("/exhibition");
      await listButton(page).tap();
      await page.setViewportSize({ width: 844, height: 600 });
      for (const name of [firstWork.title.ko, machineRoom.title.ko]) {
        await expect(
          list(page).getByRole("link", { name, exact: true })
        ).toBeInViewport({ ratio: 1 });
      }
    });

    test("Enter on the list's button opens the list, not the Work nearby", async ({
      page,
    }) => {
      await page.goto("/exhibition");
      await walkToWork(page);
      await listButton(page).focus();
      await page.keyboard.press("Enter");
      await expect(list(page)).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(list(page)).toBeHidden();
      await expect(page).toHaveURL("/exhibition");
      await expect(prompt(page)).toBeVisible();
    });
  });

  for (const { name, options } of [
    { name: "desktop", options: {} },
    { name: "phone", options: phone },
  ]) {
    test.describe(`when the floor plan cannot run, at ${name} size`, () => {
      test.use(options);

      const expectEveryLink = async (page: Page) => {
        for (const { ko, path } of pages) {
          const link = list(page).getByRole("link", { name: ko, exact: true });
          await expect(link).toBeVisible();
          await expect(link).toHaveAttribute("href", path);
        }
      };

      test("links remain after an error", async ({ page }) => {
        // The floor plan needs this to know about reduced motion.
        await page.addInitScript(() => {
          Object.defineProperty(window, "matchMedia", { value: undefined });
        });
        await page.goto("/exhibition");
        await expect(
          page.getByText("평면도를 표시할 수 없습니다.")
        ).toBeVisible();
        await expectEveryLink(page);
      });

      test.describe("without scripts", () => {
        test.use({ javaScriptEnabled: false });

        test("links remain", async ({ page }) => {
          await page.goto("/exhibition");
          if (name === "phone") await listButton(page).tap();
          await expectEveryLink(page);
          await list(page)
            .getByRole("link", { name: machineRoom.title.ko })
            .click();
          await expect(page).toHaveURL(pathOf(machineRoom));
        });
      });
    });
  }
});

/** Presses Tab until the control has the focus, as a keyboard user would. */
async function tabTo(page: Page, control: Locator) {
  await expect(control).toBeVisible();
  for (let presses = 0; presses < 30; presses++) {
    if (await control.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error("The control cannot be reached with Tab.");
}

test.describe("addresses", () => {
  // Without scripts, only what was prerendered is there.
  test.use({ javaScriptEnabled: false });

  async function expectPrerendered(
    page: Page,
    path: string,
    title: string,
    description: string | RegExp
  ) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(`${title} | Seheon Yu Portfolio`);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      description
    );
  }

  test("/exhibition is prerendered with its own title and description", async ({
    page,
  }) => {
    await expectPrerendered(
      page,
      "/exhibition",
      content.floorPlan.title,
      content.floorPlan.description
    );
    await expect(
      page.getByText(content.floorPlan.name, { exact: true })
    ).toBeVisible();
  });

  for (const { ko, en, path } of pages) {
    test(`${path} is prerendered with its own title and description`, async ({
      page,
    }) => {
      // The first Main Work has its own one-liner; the other pages name themselves.
      await expectPrerendered(
        page,
        path,
        ko,
        path === pathOf(firstWork) ? firstWork.description : new RegExp(ko)
      );
      const heading = page.getByRole("heading", { level: 1 });
      await expect(heading).toContainText(ko);
      await expect(heading).toContainText(en);
      // Only the sample pages say they are samples.
      const sample = page.getByText(
        "견본: 이 페이지의 글과 그림은 실제 내용이 아닙니다.",
        { exact: true }
      );
      if (path === pathOf(firstWork)) {
        await expect(sample).toHaveCount(0);
      } else {
        await expect(sample).toBeVisible();
      }
    });
  }
});
