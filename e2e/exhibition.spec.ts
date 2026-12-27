import { expect, test, type Page } from "@playwright/test";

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
const prompt = (page: Page) =>
  page.getByRole("link", { name: "스톡스푼 보기" });

/** The entrance, the doorway and the front of the Work are in one line. */
async function walkToWork(page: Page) {
  await expect(async () => {
    await page.keyboard.down("d");
    await expect(prompt(page)).toBeVisible({ timeout: 100 });
  }).toPass({ timeout: 15_000 });
  await page.keyboard.up("d");
}

async function expectWorkPage(page: Page) {
  await expect(page).toHaveURL("/works/stockspoon");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "스톡스푼"
  );
}

test.describe("entering the exhibition", () => {
  test.beforeEach(async ({ page }) => {
    // Organic is the lightest Artwork, so slow CI runners reach the entrance in time.
    await page.goto("/?effect=organic");
  });

  async function expectFloorPlan(page: Page) {
    await expect(page).toHaveURL("/exhibition");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("평면도");
    await expect(currentRoom(page)).toHaveText("입구");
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
    await expect(currentRoom(page)).toHaveText("입구");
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
      await expect(currentRoom(page)).toHaveText("입구");

      // Sliding south along that wall leads to the doorway.
      await walkUntilIn(page, "스톡스푼 전시실", east, south);

      // Once clear of the doorway and south of it, the same wall is in the way back.
      await walkFor(page, 800, east);
      await walkFor(page, 1500, south);
      await walkFor(page, 2500, west);
      await expect(currentRoom(page)).toHaveText("스톡스푼 전시실");
      await walkUntilIn(page, "입구", west, north);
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
      await expect(currentRoom(page)).toHaveText("스톡스푼 전시실", {
        timeout: 100,
      });
    }).toPass({ timeout: 15_000 });
  });
});

/** The floor plan itself, without the title block. */
const floor = (page: Page) => page.getByRole("application", { name: "전시장" });

/** The Work's drawing on the floor plan. */
const workDrawing = (page: Page) => page.getByRole("img", { name: /스톡스푼/ });

test.describe("teleporting on the floor plan", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/exhibition");
    await expect(currentRoom(page)).toHaveText("입구");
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

    await expect(currentRoom(page)).toHaveText("스톡스푼 전시실");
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
    await expect(currentRoom(page)).toHaveText("스톡스푼 전시실");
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
    await expect(currentRoom(page)).toHaveText("스톡스푼 전시실");
  });

  test("a click outside the building puts the visitor on the nearest floor, free to walk on", async ({
    page,
  }) => {
    const plan = (await floor(page).boundingBox())!;
    const drawing = (await workDrawing(page).boundingBox())!;
    // Below the Work's Gallery
    await page.mouse.click(
      drawing.x + drawing.width / 2,
      plan.y + plan.height - 4
    );
    await expect(currentRoom(page)).toHaveText("스톡스푼 전시실");

    // Straight up from there is the front of the Work.
    await expect(async () => {
      await page.keyboard.down("w");
      await expect(prompt(page)).toBeVisible({ timeout: 100 });
    }).toPass();
    await page.keyboard.up("w");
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
    await expect(currentRoom(page)).toHaveText("스톡스푼 전시실");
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

    await expect(currentRoom(page)).toHaveText("스톡스푼 전시실");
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

    /** The view ends just inside the next Gallery, in line with the doorway. */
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
      await expect(currentRoom(page)).toHaveText("스톡스푼 전시실");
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
      await expect(currentRoom(page)).toHaveText("입구");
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
      await expect(currentRoom(page)).toHaveText("입구");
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
      await expect(currentRoom(page)).toHaveText("스톡스푼 전시실");
      await expect(prompt(page)).toBeVisible();
    });
  }

  test("a shared link leads to the front of the Work, even after a visit", async ({
    page,
  }) => {
    await page.goto("/exhibition");
    await expect(currentRoom(page)).toHaveText("입구");
    await page.goto("/works/stockspoon");

    await returnControl(page).click();

    await expect(page).toHaveURL("/exhibition");
    await expect(currentRoom(page)).toHaveText("스톡스푼 전시실");
    await expect(prompt(page)).toBeVisible();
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
      await page.mouse.wheel(0, 5000);
      await expect(lastHeading).toBeInViewport();
    });
  });
});

test.describe("addresses", () => {
  // Without scripts, only what was prerendered is there.
  test.use({ javaScriptEnabled: false });

  for (const { path, title, description, text } of [
    {
      path: "/exhibition",
      title: "전시장 평면도 | Seheon Yu Portfolio",
      description: "평면도 위를 걸으며 유세헌의 작품을 만나는 전시장입니다.",
      text: "평면도",
    },
    {
      path: "/works/stockspoon",
      title: "스톡스푼 | Seheon Yu Portfolio",
      description: "유세헌 포트폴리오 전시의 작품, 스톡스푼(Stockspoon) 페이지",
      text: "견본: 이 페이지의 글과 그림은 실제 내용이 아닙니다.",
    },
  ]) {
    test(`${path} is prerendered with its own title and description`, async ({
      page,
    }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page).toHaveTitle(title);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        "content",
        description
      );
      await expect(page.getByText(text, { exact: true })).toBeVisible();
    });
  }
});
