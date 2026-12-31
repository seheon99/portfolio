import { expect, type Locator, type Page } from "@playwright/test";

import { firstWork, workTitleOf } from "./content";
import { Exhibit, topicPath } from "../../src/entities/work";

/** Holds the keys down. Like a real keyboard, a held key keeps repeating. */
export async function walkFor(
  page: Page,
  milliseconds: number,
  ...keys: string[]
) {
  const end = Date.now() + milliseconds;
  while (Date.now() < end) {
    for (const key of keys) await page.keyboard.down(key);
    await page.waitForTimeout(50);
  }
  for (const key of keys) await page.keyboard.up(key);
}

/** Holds the keys down until the visitor is in the room. */
export async function walkUntilIn(page: Page, room: string, ...keys: string[]) {
  await expect(async () => {
    for (const key of keys) await page.keyboard.down(key);
    await expect(page.getByRole("status")).toHaveText(room, { timeout: 100 });
  }).toPass({ timeout: 15_000 });
  for (const key of keys) await page.keyboard.up(key);
}

/** Holds the keys down until the target shows. */
export async function walkUntilVisible(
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

/** The invitation that appears near a Work. */
export const prompt = (page: Page, name = firstWork.title.ko) =>
  page.getByRole("link", { name: `${name} 보기` });

/**
 * The card of an Exhibit: named by its heading, and told apart from a card of another Work with the same heading
 * by the Work's title, which the card shows at its top.
 */
export const card = (page: Page, exhibit: Exhibit) =>
  page.getByRole("dialog", { name: exhibit.title.ko }).filter({
    has: page.getByText(workTitleOf(exhibit), { exact: true }),
  });

/** An Exhibit's panel on the floor plan. The plan marks each panel with its Exhibit's id, which is unique. */
export const panel = (page: Page, exhibit: Exhibit) =>
  page.locator(`g[data-place="${exhibit.id}"]`);

/** Teleports in front of the first Main Work first, so that the panels around it are in view. */
export async function standAtWork(page: Page) {
  await page.goto(topicPath(firstWork));
  await page.getByRole("link", { name: "전시장으로 돌아가기" }).click();
  await expect(prompt(page)).toBeVisible();
}
