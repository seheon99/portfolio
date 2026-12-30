import { expect, test, type Page } from "@playwright/test";

import { content, machineRoom, pages, pathOf, rooms } from "./support/content";
import { worksOf } from "../src/content/vault";

/*
 * Runs only with FIXTURE=1, against the made-up exhibition in e2e/fixture-vault, which has other numbers of
 * Works and Exhibits than the real one, a Machine Room with Exhibits, and a key figure in the turning room.
 */

const currentRoom = (page: Page) => page.getByRole("status");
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
      await page.goto(pathOf(work));
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        work.title.ko
      );
    }
    expect(content.subWorks.every((work) => work.exhibits.length === 0)).toBe(
      true
    );
  });

  test("no card opens while the visitor stands along the route", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    // The whole plan is in view, so every point of the route can be clicked where it is drawn.
    await page.setViewportSize({ width: 1440, height: 1400 });
    await page.goto("/exhibition");
    await expect(currentRoom(page)).toHaveText(rooms.entrance);

    const steps = 24;
    for (let i = 0; i <= steps; i++) {
      const at = await page.evaluate(
        ([i, steps]) => {
          const path = document.querySelector<SVGPathElement>(
            'svg path[stroke-dasharray="2 10"]'
          )!;
          const point = path.getPointAtLength(
            (path.getTotalLength() * i) / steps
          );
          const matrix = path.getScreenCTM()!;
          return {
            x: matrix.a * point.x + matrix.c * point.y + matrix.e,
            y: matrix.b * point.x + matrix.d * point.y + matrix.f,
          };
        },
        [i, steps] as const
      );
      await page.mouse.click(at.x, at.y);
      await page.waitForTimeout(150);
      await expect(dialogs(page)).toHaveCount(0);
    }
  });

  test("the route ends at the Exit, and the credits open through it", async ({
    page,
  }) => {
    // Without motion, the camera stays put, so the plan can be read and clicked where it is.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/exhibition");
    await expect(currentRoom(page)).toHaveText(rooms.entrance);

    // The Exit room is at the foot of the plan, so the view is made tall enough to reach its floor.
    const name = page.getByText(rooms.exit, { exact: true });
    const low = (await name.boundingBox())!;
    await page.setViewportSize({ width: 1440, height: Math.ceil(low.y + 300) });
    const label = (await name.boundingBox())!;

    // A click on the floor of the Exit room, under its name, puts the visitor in the room.
    await page.mouse.click(label.x + 30, label.y + 70);
    await expect(currentRoom(page)).toHaveText(rooms.exit);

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
