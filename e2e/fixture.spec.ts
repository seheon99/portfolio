import { expect, test, type Page } from "@playwright/test";

import { content, machineRoom, pages, rooms } from "./support/content";
import {
  clickPlan,
  currentRoom,
  onDrawing,
  teleportTo,
  teleportToExit,
} from "./support/page";
import {
  card,
  panel,
  prompt,
  standAtWork,
  walkFor,
  walkUntilIn,
  walkUntilVisible,
} from "./support/walk";
import { worksOf } from "../src/content/vault";
import { floorPlanOf } from "../src/entities/floor-plan";
import { topicPath } from "../src/entities/work";

/*
 * Runs only with FIXTURE=1, against the made-up exhibition in e2e/fixture-vault, which has other numbers of
 * Works and Exhibits than the real one, a Machine Room with Exhibits, and a key figure in the turning room.
 */

const list = (page: Page) =>
  page.getByRole("navigation", { name: "작품 목록" });
const dialogs = (page: Page) => page.locator("dialog[open]");

const allExhibits = [
  ...content.mainWorks.flatMap((work) => work.exhibits),
  ...machineRoom.exhibits,
];

test.describe("the made-up exhibition", () => {
  test("every Work and the Machine Room open from the direct list", async ({
    page,
  }) => {
    await page.goto("/exhibition");
    for (const { ko, path } of pages) {
      await page.goto("/exhibition");
      await expect(
        list(page).getByRole("link", { name: ko, exact: true })
      ).toHaveCount(1);
      await list(page).getByRole("link", { name: ko, exact: true }).click();
      await expect(page).toHaveURL(path);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(ko);
    }
  });

  test("the credits list the Works on show, in the order of the content", async ({
    page,
  }) => {
    await page.goto("/exhibition/exit");
    await expect(
      page
        .getByRole("list", { name: content.exit.labels.shown })
        .getByRole("listitem")
    ).toHaveText(worksOf(content).map((work) => work.title.ko));
  });

  test("the floor plan names the Sub Works' Gallery and draws every Exhibit", async ({
    page,
  }) => {
    await page.goto("/exhibition");
    await expect(
      page.locator("svg text", { hasText: rooms.subWorks })
    ).toHaveCount(1);
    // Each panel is found by its Exhibit's id, since two Exhibits may share a name.
    for (const exhibit of allExhibits) {
      const panelOf = page.locator(`g[data-place="${exhibit.id}"]`);
      await expect(panelOf).toHaveCount(1);
      await expect(panelOf.locator("text")).toHaveText(exhibit.name);
    }
  });

  test("the key figure of the turning room is drawn on the floor plan", async ({
    page,
  }) => {
    await page.goto("/exhibition");
    const figures = content.mainWorks.filter((work) => work.keyFigure);
    expect(figures.length).toBeGreaterThan(0);
    for (const work of figures)
      await expect(
        page.locator("svg text", { hasText: work.keyFigure!.value })
      ).toHaveCount(1);
  });

  test("a Sub Work has no Exhibits, and a Work's page opens from its Gallery", async ({
    page,
  }) => {
    for (const work of content.subWorks) {
      await page.goto(topicPath(work));
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        work.title.ko
      );
    }
    expect(content.subWorks.every((work) => work.exhibits.length === 0)).toBe(
      true
    );
  });

  test("the visitor moves along the route, through every Gallery in order, and no card opens", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    // The whole plan is in view, so every point of the route can be clicked where it is drawn.
    await page.setViewportSize({ width: 1440, height: 1400 });
    await page.goto("/exhibition");
    await expect(currentRoom(page)).toHaveText(rooms.entrance);

    // The Galleries in the order the route passes them: north to east, then south back to the way out.
    const plan = floorPlanOf(content);
    const roomNamed = (name: string) =>
      plan.rooms.find((room) => room.name === name)!;
    const mains = content.mainWorks.map((work) => roomNamed(work.room));
    const north = mains
      .filter((room) => room.y === 0)
      .sort((p, q) => p.x - q.x);
    const south = mains
      .filter((room) => room.y !== 0)
      .sort((p, q) => q.x - p.x);
    const expected = [
      rooms.entrance,
      ...north.map((room) => room.name),
      ...south.map((room) => room.name),
      ...(content.subWorks.length ? [rooms.subWorks] : []),
      rooms.exit,
    ];

    // Where the route passes the fraction `t` of its length, in the view as it is now (the camera moves).
    const routeAt = (t: number) =>
      page.evaluate((t) => {
        const path = document.querySelector<SVGPathElement>(
          'svg path[stroke-dasharray="2 10"]'
        )!;
        const point = path.getPointAtLength(path.getTotalLength() * t);
        const matrix = path.getScreenCTM()!;
        return {
          x: matrix.a * point.x + matrix.c * point.y + matrix.e,
          y: matrix.b * point.x + matrix.d * point.y + matrix.f,
        };
      }, t);

    // A click on a drawing (or on the link of a Work's drawing) opens its card or Work, so a point under one is passed by the next point.
    const clickableAt = async (t: number) => {
      for (let k = 0; k < 20; k++) {
        const at = await routeAt(Math.min(1, t + k * 0.002));
        const onDrawing = await page.evaluate(
          ([x, y]) =>
            !!document.elementFromPoint(x, y)?.closest("[data-place], a"),
          [at.x, at.y]
        );
        if (!onDrawing) return Math.min(1, t + k * 0.002);
      }
      throw new Error(`no point of the route free of drawings near ${t}`);
    };

    const seen: string[] = [];
    const steps = 60;
    // The route's last point is outside the Exit's opening, so the visitor leaves for the credits there; the
    // route test below covers that. The walk stops just short of it.
    for (let i = 0; i < steps; i++) {
      const t = await clickableAt(i / steps);
      const at = await routeAt(t);
      await page.mouse.click(at.x, at.y);

      // The visitor really went there: its picture is where the route is now.
      const visitor = page.getByRole("img", { name: "관람객" });
      await expect
        .poll(async () => {
          const box = (await visitor.boundingBox())!;
          const here = await routeAt(t);
          return Math.hypot(
            box.x + box.width / 2 - here.x,
            box.y + box.height / 2 - here.y
          );
        })
        .toBeLessThan(40);

      const room = (await currentRoom(page).textContent())!;
      if (seen.at(-1) !== room) seen.push(room);
      await expect(dialogs(page)).toHaveCount(0);
    }
    expect(seen).toEqual(expected);
  });

  test("the route ends at the Exit, and the credits open through it", async ({
    page,
  }) => {
    // Without motion, the camera stays put, so the plan can be read and clicked where it is.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/exhibition");
    await expect(currentRoom(page)).toHaveText(rooms.entrance);

    // The Exit room is at the foot of the plan, so the visitor is put in it by a click on its floor.
    await teleportToExit(page, rooms.exit);

    // Walking west through the opening in the outer wall leads to the credits.
    await expect(async () => {
      await page.keyboard.down("a");
      try {
        await expect(page).toHaveURL("/exhibition/exit", { timeout: 4_000 });
      } finally {
        await page.keyboard.up("a");
      }
    }).toPass({ timeout: 40_000 });
  });
});

test.describe("the made-up exhibition's Exhibits and Galleries", () => {
  // The first Main Work has three Exhibits; the walk to the north-west one passes the one to its south.
  const [, second, third] = content.mainWorks[0].exhibits;
  const harbor = content.mainWorks[1];
  const machine = machineRoom.title.ko;
  const exhibitFront = (exhibit: { id: string }) =>
    floorPlanOf(content).exhibitPlaces.find(
      (place) => place.exhibitId === exhibit.id
    )!.front;

  test("walking next to an Exhibit opens its card, and walking away closes it", async ({
    page,
  }) => {
    await page.goto("/exhibition");
    await standAtWork(page);
    await walkFor(page, 150, "w");
    await walkUntilVisible(page, card(page, third), "a");

    // Opened by walking: the card does not take focus.
    await expect(card(page, third)).not.toBeFocused();
    await walkUntilVisible(page, prompt(page), "d");
    await expect(card(page, third)).toBeHidden();
  });

  test("walking from one Exhibit to its neighbour swaps the card", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1440, height: 1400 });
    await page.goto("/exhibition");
    await expect(currentRoom(page)).toHaveText(rooms.entrance);
    await teleportTo(page, exhibitFront(third), content.mainWorks[0].room);
    await expect(card(page, third)).toBeVisible();

    // The Work's drawing is in the way, so the visitor goes round it: south and east, then north to the neighbour.
    await walkFor(page, 500, "s", "d");
    await walkUntilVisible(page, card(page, second), "d", "w");
    await expect(card(page, third)).toBeHidden();
    await expect(page.locator("dialog[open]")).toHaveCount(1);
  });

  test("Escape closes the card, which stays closed until the visitor walks away and back", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1440, height: 1400 });
    await page.goto("/exhibition");
    await expect(currentRoom(page)).toHaveText(rooms.entrance);
    await teleportTo(page, exhibitFront(third), content.mainWorks[0].room);
    await expect(card(page, third)).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(card(page, third)).toBeHidden();
    // Still next to the panel, so the card does not open again.
    await page.waitForTimeout(500);
    await expect(card(page, third)).toBeHidden();

    // Away round the drawing, and back to the panel.
    await walkFor(page, 500, "s", "d");
    await walkUntilVisible(page, card(page, third), "a", "w");
  });

  test("a click on a panel opens the card again after it was closed", async ({
    page,
  }) => {
    await page.goto("/exhibition");
    await standAtWork(page);
    await panel(page, second).click();
    await expect(card(page, second)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(card(page, second)).toBeHidden();

    await panel(page, second).click();
    await expect(card(page, second)).toBeVisible();
  });

  test("teleporting away closes the card", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1440, height: 1400 });
    await page.goto("/exhibition");
    await standAtWork(page);
    await panel(page, second).click();
    await expect(card(page, second)).toBeVisible();

    // The floor of the Gallery to the east, which the card does not cover.
    await clickPlan(page, { x: 1100, y: 420 });
    await expect(card(page, second)).toBeHidden();
    await expect(currentRoom(page)).toHaveText(harbor.room);
  });

  test("a visitor can skip ahead through a side door", async ({ page }) => {
    await page.goto("/exhibition");
    await standAtWork(page);
    await walkUntilIn(page, rooms.subWorks, "d", "s");
  });

  test("a small door leads to the Machine Room, which opens its page", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1440, height: 1400 });
    await page.goto("/exhibition");
    await expect(currentRoom(page)).toHaveText(rooms.entrance);

    // The floor of the Sub Works Gallery, in front of the small door in its west wall.
    await teleportTo(page, { x: 420, y: 720 }, rooms.subWorks);
    await walkUntilVisible(page, prompt(page, machine), "a");
    await expect(currentRoom(page)).toHaveText(machine);

    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(topicPath(machineRoom));
    await page.goBack();
    await expect(currentRoom(page)).toHaveText(machine);
  });

  test("each Main Work's Gallery has its own accent, in order", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1400 });
    await page.goto("/exhibition");
    await expect(currentRoom(page)).toHaveText(rooms.entrance);
    const plan = floorPlanOf(content);
    // Along the route, a click at each step brings the visitor on, the camera following, until `room` is reached.
    const walkRouteTo = async (room: string) => {
      const points = plan.route;
      const lengths = points
        .slice(1)
        .map((p, i) => Math.hypot(p.x - points[i].x, p.y - points[i].y));
      const total = lengths.reduce((sum, length) => sum + length, 0);
      for (let step = 1; step <= 120; step++) {
        if (!page.url().endsWith("/exhibition"))
          throw new Error(`left the plan at step ${step}: ${page.url()}`);
        if (
          (await currentRoom(page)
            .textContent({ timeout: 1_000 })
            .catch(() => "")) === room
        )
          return;
        let along = (step / 120) * total;
        let i = 0;
        while (along > lengths[i] && i < lengths.length - 1)
          along -= lengths[i++];
        const t = lengths[i] === 0 ? 0 : along / lengths[i];
        const from = points[i];
        const to = points[i + 1];
        const at = {
          x: from.x + (to.x - from.x) * t,
          y: from.y + (to.y - from.y) * t,
        };
        // A click on a drawing, or on the link of a Work's drawing, opens it, so such a point is passed over.
        if (await onDrawing(page, at)) continue;
        await clickPlan(page, at);
        await page.waitForTimeout(150);
      }
      throw new Error(`the route did not reach ${room}`);
    };
    // The accents are the palette's blue, orange and lime, in the order of the Main Works.
    const accents = [
      "rgb(47, 91, 255)",
      "rgb(255, 92, 53)",
      "rgb(212, 255, 58)",
    ];
    for (const [i, work] of Array.from(content.mainWorks.entries())) {
      const front = plan.workPlaces.find(
        (place) => place.workId === work.id
      )!.front;
      await walkRouteTo(work.room);
      await teleportTo(page, front, work.room);
      await expect(prompt(page, work.title.ko)).toHaveCSS(
        "background-color",
        accents[i]
      );
    }
  });
  test("two Exhibits with one name each open their own Work's card", async ({
    browser,
  }) => {
    // Found from the content, so the test names no Work or Exhibit: the Exhibits that share the first shared name.
    const placed = content.mainWorks.flatMap((work) =>
      work.exhibits.map((exhibit) => ({ work, exhibit }))
    );
    const shared = placed.find(({ work, exhibit }) =>
      placed.some(
        (other) => other.exhibit.name === exhibit.name && other.work !== work
      )
    );
    expect(
      shared,
      "the made-up exhibition has a name that two Works share"
    ).toBeDefined();
    const sameName = placed.filter(
      ({ exhibit }) => exhibit.name === shared!.exhibit.name
    );

    // Each Exhibit gets a session of its own: the visitor's place is kept for a session, so one Exhibit's walk
    // would otherwise start the next one. The viewport is wide enough that the plan's east-most Exhibit fronts
    // (past x 1440) are on screen for clickPlan.
    for (const { work, exhibit } of sameName) {
      const page = await browser.newPage({
        reducedMotion: "reduce",
        viewport: { width: 2400, height: 1400 },
      });
      await page.goto("/exhibition");
      // A new session starts at the entrance, which also shows the plan has loaded.
      await expect(currentRoom(page)).toHaveText(rooms.entrance);
      await teleportTo(page, exhibitFront(exhibit), work.room);
      await expect(card(page, exhibit)).toBeVisible();
      await expect(dialogs(page)).toHaveCount(1);

      await page.keyboard.press("Escape");
      await expect(card(page, exhibit)).toBeHidden();
      await panel(page, exhibit).click();
      await expect(card(page, exhibit)).toBeVisible();
      await expect(dialogs(page)).toHaveCount(1);
      await page.context().close();
    }
  });
});
