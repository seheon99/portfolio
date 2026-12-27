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

/** The prompt follows the visitor, so its resting place on screen shows where they stand. */
async function settledPlace(page: Page) {
  let last = await prompt(page).boundingBox();
  await expect(async () => {
    const previous = last;
    await page.waitForTimeout(200);
    last = await prompt(page).boundingBox();
    expect(last).not.toBeNull();
    expect(last).toEqual(previous);
  }).toPass();
  return last!;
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

test.describe("visiting a Work", () => {
  for (const key of ["Enter", "e"]) {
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
      const before = await settledPlace(page);
      await page.keyboard.press("Enter");
      await expectWorkPage(page);
      // Reading, and even reloading, does not lose the place.
      await page.reload();

      await goBack(page);

      await expect(page).toHaveURL("/exhibition");
      await expect(currentRoom(page)).toHaveText("스톡스푼 전시실");
      const after = await settledPlace(page);
      expect(Math.abs(after.x - before.x)).toBeLessThan(3);
      expect(Math.abs(after.y - before.y)).toBeLessThan(3);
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
    const growth = page
      .getByRole("img", { name: /스톡스푼/ })
      .evaluate((drawing) => {
        const width = () => drawing.getBoundingClientRect().width;
        const start = width();
        let largest = start;
        return new Promise<number>((resolve) => {
          requestAnimationFrame(function measure() {
            if (!drawing.isConnected) return resolve(largest / start);
            largest = Math.max(largest, width());
            requestAnimationFrame(measure);
          });
        });
      });
    await page.keyboard.press("Enter");
    await expectWorkPage(page);
    return growth;
  }

  test("the view moves towards the Work before its page opens", async ({
    page,
  }) => {
    await page.goto("/exhibition");
    await walkToWork(page);
    await settledPlace(page);
    expect(await growthOnApproach(page)).toBeGreaterThan(1.5);
  });

  test("with reduced motion the page opens without the approach", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/exhibition");
    await walkToWork(page);
    await settledPlace(page);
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
