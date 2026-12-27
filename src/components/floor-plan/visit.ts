import type { FloorPlan, Point } from "@/entities/floor-plan";

import { canStand } from "./walk";

const KEY = "exhibition:position";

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
