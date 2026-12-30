import { expect, type Page } from "@playwright/test";

/** The title block names the room the visitor is standing in. */
export const currentRoom = (page: Page) => page.getByRole("status");

/** The floor plan's own area. It sits at the top of its section, so it is at 0 once the section fills the view. */
export const floorPlan = (page: Page) =>
  page.getByRole("application", { name: "전시장" });

/**
 * Puts the visitor in the Exit room by a click on its floor, under its name. The view is made tall enough to
 * reach the name. The name is scrolled into view and read again for each click: the camera moves after the resize.
 * Motion is reduced, so the camera does not move while the visitor is put there.
 */
export async function teleportToExit(page: Page, exitRoom: string) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  // The plan answers to the visitor only once it has scrolled in, so it is brought into view first.
  await floorPlan(page).scrollIntoViewIfNeeded();
  const { width } = page.viewportSize()!;
  const name = page.getByText(exitRoom, { exact: true });
  const low = (await name.boundingBox())!;
  await page.setViewportSize({ width, height: Math.ceil(low.y + 300) });

  await expect(async () => {
    await name.scrollIntoViewIfNeeded();
    const label = (await name.boundingBox())!;
    await page.mouse.click(label.x + 30, label.y + 70);
    await expect(currentRoom(page)).toHaveText(exitRoom, { timeout: 1_000 });
  }).toPass({ timeout: 10_000 });
}

/**
 * Clicks a point of the plan, given in plan coordinates. The route is drawn in those coordinates, so its matrix
 * maps them to the screen as the camera is now.
 */
export async function clickPlan(page: Page, at: { x: number; y: number }) {
  const screen = await page.evaluate(
    ([x, y]) => {
      const path = document.querySelector<SVGPathElement>(
        'svg path[stroke-dasharray="2 10"]'
      )!;
      const m = path.getScreenCTM()!;
      return { x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f };
    },
    [at.x, at.y]
  );
  await page.mouse.click(screen.x, screen.y);
}

/**
 * Puts the visitor at a point of the plan, and clicks again until the title block names `room`: a click that comes
 * before the plan has settled does not move the visitor.
 */
export async function teleportTo(
  page: Page,
  at: { x: number; y: number },
  room: string
) {
  await expect(async () => {
    await clickPlan(page, at);
    await expect(currentRoom(page)).toHaveText(room, { timeout: 1_000 });
  }).toPass({ timeout: 10_000 });
}

/** Whether a point of the plan, in plan coordinates, is on a drawing or on its link as the camera is now. */
export const onDrawing = (page: Page, at: { x: number; y: number }) =>
  page.evaluate(
    ([x, y]) => {
      const path = document.querySelector<SVGPathElement>(
        'svg path[stroke-dasharray="2 10"]'
      )!;
      const m = path.getScreenCTM()!;
      const hit = document.elementFromPoint(
        m.a * x + m.c * y + m.e,
        m.b * x + m.d * y + m.f
      );
      return !!hit?.closest("[data-place], a");
    },
    [at.x, at.y]
  );
