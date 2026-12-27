import { expect, test, type Locator, type Page } from "@playwright/test";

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
    // Waits until measuring has begun: without an approach, the drawing is gone right after the key press.
    const measurement = await page
      .getByRole("img", { name: /스톡스푼/ })
      .evaluateHandle((drawing) => {
        const width = () => drawing.getBoundingClientRect().width;
        const start = width();
        let largest = start;
        const growth = new Promise<number>((resolve) => {
          requestAnimationFrame(function measure() {
            if (!drawing.isConnected) return resolve(largest / start);
            largest = Math.max(largest, width());
            requestAnimationFrame(measure);
          });
        });
        return { growth };
      });
    await page.keyboard.press("Enter");
    await expectWorkPage(page);
    return measurement.evaluate(({ growth }) => growth);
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

/** The invitation that appears near an Exhibit. */
const exhibitPrompt = (page: Page, exhibit: string) =>
  page.getByRole("button", { name: `${exhibit} 보기`, exact: true });

const card = (page: Page, exhibit: string) =>
  page.getByRole("dialog", { name: exhibit });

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

  /** The team stands south-west of the Work. */
  async function walkToTeam(page: Page) {
    await walkToWork(page);
    await walkUntilVisible(page, exhibitPrompt(page, "팀"), "s", "a");
  }

  for (const key of ["Enter", "NumpadEnter", "e"]) {
    test(`${key} opens the card of the Exhibit nearby and Escape closes it`, async ({
      page,
    }) => {
      await page.goto("/exhibition");
      await walkToTeam(page);
      await page.keyboard.press(key);

      await expect(card(page, "팀")).toBeVisible();
      await expect(card(page, "팀")).toContainText("견본");
      await expect(page).toHaveURL("/exhibition");

      await page.keyboard.press("Escape");

      await expect(card(page, "팀")).toBeHidden();
      await expect(currentRoom(page)).toHaveText("스톡스푼 전시실");
      await expect(exhibitPrompt(page, "팀")).toBeVisible();
    });
  }

  test("walking away closes the card", async ({ page }) => {
    await page.goto("/exhibition");
    await walkToTeam(page);
    await page.keyboard.press("Enter");
    await expect(card(page, "팀")).toBeVisible();

    // Away from the team, back to the Work.
    await walkUntilVisible(page, prompt(page), "w");

    await expect(card(page, "팀")).toBeHidden();
    await expect(page.getByRole("application")).toBeFocused();
  });

  test("after a card opened without walking, Enter opens what the visitor walks to", async ({
    page,
  }) => {
    await page.goto("/exhibition");
    await page.getByRole("button", { name: "스톡스푼 기술" }).press("Enter");
    await expect(card(page, "기술")).toBeVisible();
    await page.keyboard.press("Escape");

    await walkToTeam(page);
    await page.keyboard.press("Enter");

    await expect(card(page, "팀")).toBeVisible();
    await expect(card(page, "기술")).toBeHidden();
  });

  test("the arrow keys scroll a card that is longer than the screen", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 320 });
    await page.goto("/exhibition");
    await page.getByRole("button", { name: "스톡스푼 기술" }).press("Enter");
    const end = card(page, "기술").getByRole("paragraph").last();
    await expect(end).not.toBeInViewport();

    await expect(async () => {
      await page.keyboard.press("ArrowDown");
      await expect(end).toBeInViewport({ timeout: 100 });
    }).toPass({ timeout: 15_000 });
  });

  test("the nearest gets the prompt when a Work and an Exhibit are both near", async ({
    page,
  }) => {
    await page.goto("/exhibition");
    await walkToWork(page);

    // Along the Work, which stays near, up to the technology panel beside it.
    await walkUntilVisible(page, exhibitPrompt(page, "기술"), "w", "d");
    await expect(prompt(page)).toHaveCount(0);
  });

  for (const exhibit of ["팀", "역할", "기술"]) {
    test(`the keyboard opens and closes the ${exhibit} card without walking`, async ({
      page,
    }) => {
      await page.goto("/exhibition");
      const control = page.getByRole("button", { name: `스톡스푼 ${exhibit}` });
      await expect(async () => {
        await page.keyboard.press("Tab");
        await expect(control).toBeFocused({ timeout: 100 });
      }).toPass();
      await page.keyboard.press("Enter");
      await expect(card(page, exhibit)).toBeFocused();

      await page.keyboard.press("Escape");
      await expect(card(page, exhibit)).toBeHidden();
      await expect(control).toBeFocused();

      await page.keyboard.press("Enter");
      await page.keyboard.press("Tab");
      await expect(
        card(page, exhibit).getByRole("button", { name: "닫기" })
      ).toBeFocused();
      // A key held a little too long repeats, but does not open the card again.
      await page.keyboard.down("Enter");
      await page.keyboard.down("Enter");
      await page.keyboard.up("Enter");
      await expect(card(page, exhibit)).toBeHidden();
      await expect(control).toBeFocused();
      await expect(currentRoom(page)).toHaveText("입구");
    });
  }

  test.describe("on a phone", () => {
    test.use(phone);

    test("taps open and close a card that fits the screen", async ({
      page,
    }) => {
      await page.goto("/exhibition");
      await walkToTeam(page);
      await exhibitPrompt(page, "팀").tap();
      await expect(card(page, "팀")).toBeInViewport({ ratio: 1 });

      await card(page, "팀").getByRole("button", { name: "닫기" }).tap();

      await expect(card(page, "팀")).toBeHidden();
      await expect(exhibitPrompt(page, "팀")).toBeVisible();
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
