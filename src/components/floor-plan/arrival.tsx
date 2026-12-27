"use client";

import { useEffect } from "react";

import type { FloorPlan } from "@/entities/floor-plan";
import type { Work } from "@/entities/work";

import { rememberPosition } from "./visit";

// Set once per document: only the page a link opened counts as an arrival, not pages visited after it.
let handled = false;

/** On a Work's page: puts a visitor who arrived by a link, not from the floor plan, in front of that Work. */
export function Arrival({
  plan,
  workId,
}: {
  plan: FloorPlan;
  workId: Work["id"];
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
    const place = plan.workPlaces.find((p) => p.workId === workId);
    if (openedHere && place) rememberPosition(place.front);
  }, [plan, workId]);

  return null;
}
