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
