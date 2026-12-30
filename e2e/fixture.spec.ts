import { expect, test, type Page } from "@playwright/test";

import { content, machineRoom, pages, rooms } from "./support/content";
import { currentRoom, teleportToExit } from "./support/page";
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
    for (const exhibit of allExhibits)
      await expect(
        page.locator("svg text", { hasText: new RegExp(`^${exhibit.name}$`) })
      ).toHaveCount(1);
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
