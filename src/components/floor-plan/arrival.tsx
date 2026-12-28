"use client";

import { useEffect } from "react";

import type { FloorPlan } from "@/entities/floor-plan";
import type { Topic } from "@/entities/work";

import { hasRememberedPosition, rememberPosition } from "./visit";

// Set once per document: only the page a link opened counts as an arrival, not pages visited after it.
let handled = false;

/** On the page of a Work or the Machine Room: puts a visitor who arrived by a link, not from the floor plan, in front of its drawing. */
export function Arrival({
  plan,
  workId,
}: {
  plan: FloorPlan;
  workId: Topic["id"];
}) {
  useEffect(() => {
    if (handled) return;
    handled = true;
    const [entry] = performance.getEntriesByType(
      "navigation"
    ) as PerformanceNavigationTiming[];
    const openedHere =
      entry?.type === "navigate" &&
      new URL(entry.name).pathname === window.location.pathname;
    // If the router cannot load a page itself, opening a Work becomes an ordinary navigation.
    // The floor plan is at /exhibition and, after the first screen, on the home page too.
    const fromFloorPlan =
      ["/exhibition", "/"].some(
        (path) =>
          document.referrer === new URL(path, window.location.href).href
      ) && hasRememberedPosition();
    const place = plan.workPlaces.find((p) => p.workId === workId);
    if (openedHere && !fromFloorPlan && place) rememberPosition(place.front);
  }, [plan, workId]);

  return null;
}
