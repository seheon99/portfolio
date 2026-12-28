import type { FloorPlan, Point } from "@/entities/floor-plan";

import { canStand } from "./walk";

const KEY = "exhibition:position";
const SEEN_KEY = "exhibition:seen";

// The browser clears session storage with the tab, so a later visit starts at the entrance.
// Storage can be blocked; the visit then works, but without a memory.

export function rememberPosition({ x, y }: Point) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ x, y }));
  } catch {
    // Not remembered.
  }
}

export function hasRememberedPosition() {
  try {
    return sessionStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}

/** Where the visitor last stood, or the entrance if that is unknown or no longer a place to stand. */
export function recallPosition(plan: FloorPlan): Point {
  try {
    const at = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    if (at && canStand(plan, at)) return at;
  } catch {
    // Not remembered.
  }
  return plan.entrance;
}

/** Records that the page of a Work has been opened in this tab. */
export function markSeen(workId: string) {
  const seen = seenWorks();
  if (seen.includes(workId)) return;
  try {
    sessionStorage.setItem(SEEN_KEY, JSON.stringify([...seen, workId]));
  } catch {
    // Not remembered.
  }
}

/** The ids of the Works whose pages have been opened in this tab. */
export function seenWorks(): string[] {
  try {
    const ids = JSON.parse(sessionStorage.getItem(SEEN_KEY) ?? "[]");
    return Array.isArray(ids) ? ids.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

/** Starting again: the next visit starts at the entrance with no Work seen. */
export function forgetVisit() {
  try {
    sessionStorage.removeItem(KEY);
    sessionStorage.removeItem(SEEN_KEY);
  } catch {
    // Nothing to forget.
  }
}
