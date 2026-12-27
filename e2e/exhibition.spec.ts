import { expect, test, type Locator, type Page } from "@playwright/test";

/** Every page of the exhibition, in the order of the direct list. */
const pages = [
  { ko: "스톡스푼", en: "StockSpoon", path: "/works/stockspoon" },
  { ko: "줍줍", en: "JoobJoob", path: "/works/joobjoob" },
  { ko: "언제나가", en: "Time to go", path: "/works/time-to-go" },
  { ko: "심장", en: "Simjang", path: "/works/simjang" },
  { ko: "Todok", en: "Todok", path: "/works/todok" },
  { ko: "DUSK", en: "DUSK", path: "/works/dusk" },
  { ko: "핑퐁", en: "Ping Pong", path: "/works/ping-pong" },
  { ko: "분리수거 박사님", en: "Dr. Trash", path: "/works/dr-trash" },
  { ko: "기프트허브", en: "GiftHub", path: "/works/gifthub" },
  { ko: "핏", en: "F-IT", path: "/works/f-it" },
  { ko: "기계실", en: "Machine Room", path: "/machine-room" },
];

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
const prompt = (page: Page, name = "스톡스푼") =>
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
    // The measuring starts before the key is pressed, as the page may open at once.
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
    await walkUntilIn(page, "서브 작품 전시실", "a");
    await walkUntilIn(page, "나가는 길", "a");
  });

  test("lets a visitor skip ahead through a side door", async ({ page }) => {
    await standInFrontOf(page, "/works/stockspoon", "스톡스푼");
    await walkUntilIn(page, "서브 작품 전시실", "d", "s");
  });

  test("shows the Sub Works in one Gallery, each with its own page", async ({
    page,
  }) => {
    for (const { ko, path } of pages.slice(5, 10)) {
      await standInFrontOf(page, path, ko);
      await expect(currentRoom(page)).toHaveText("서브 작품 전시실");
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(path);
    }
  });

  test("leads through a small door to the Machine Room, which opens its page", async ({
    page,
  }) => {
    await standInFrontOf(page, "/works/dusk", "DUSK");
    await walkUntilPrompted(page, "기계실", "a");
    await expect(currentRoom(page)).toHaveText("기계실");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/machine-room");
    await page.goBack();
    await expect(currentRoom(page)).toHaveText("기계실");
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
      await expect(currentRoom(page)).toHaveText("입구");
    }
  }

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
    await expect(list(page).getByRole("link")).toHaveText(
      pages.map(({ ko }) => ko)
    );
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

    test("the open list stays whole when the screen turns wide", async ({
      page,
    }) => {
      await page.goto("/exhibition");
      await listButton(page).tap();
      await page.setViewportSize({ width: 844, height: 600 });
      for (const name of ["스톡스푼", "기계실"]) {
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
          await list(page).getByRole("link", { name: "기계실" }).click();
          await expect(page).toHaveURL("/machine-room");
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
      "전시장 평면도",
      "평면도 위를 걸으며 유세헌의 작품을 만나는 전시장입니다."
    );
    await expect(page.getByText("평면도", { exact: true })).toBeVisible();
  });

  for (const { ko, en, path } of pages) {
    test(`${path} is prerendered with its own title and description`, async ({
      page,
    }) => {
      await expectPrerendered(page, path, ko, new RegExp(ko));
      const heading = page.getByRole("heading", { level: 1 });
      await expect(heading).toContainText(ko);
      await expect(heading).toContainText(en);
      await expect(
        page.getByText("견본: 이 페이지의 글과 그림은 실제 내용이 아닙니다.", {
          exact: true,
        })
      ).toBeVisible();
    });
  }
});
