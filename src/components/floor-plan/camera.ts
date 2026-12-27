import type { FloorPlan, Point, Rect } from "@/entities/floor-plan";

import { SHEET_MARGIN } from "./plan-drawing";

/** The point in the middle of the view, and the pixels per plan unit. */
export interface Camera extends Point {
  zoom: number;
}

export type ViewSize = Pick<Rect, "width" | "height">;

/** Keeps the visitor in view without showing more than the sheet's margin. */
export function cameraOn(
  plan: FloorPlan,
  visitor: Point,
  view: ViewSize
): Camera {
  const zoom = clamp(Math.min(view.width / 540, view.height / 620), 0.5, 1.1);
  return {
    x: along(visitor.x, plan.width, view.width / zoom),
    y: along(visitor.y, plan.height, view.height / zoom),
    zoom,
  };
}

/** Fills most of the view with one drawing. */
export const cameraCloseTo = (drawing: Rect, view: ViewSize): Camera => ({
  x: drawing.x + drawing.width / 2,
  y: drawing.y + drawing.height / 2,
  zoom: Math.min(
    (view.width * 0.8) / drawing.width,
    (view.height * 0.75) / drawing.height
  ),
});

function along(position: number, length: number, visible: number) {
  const low = visible / 2 - SHEET_MARGIN;
  const high = length + SHEET_MARGIN - visible / 2;
  return low > high ? length / 2 : clamp(position, low, high);
}

/** The camera part of the way from one to the other, where 0 is `from` and 1 is `to`. */
export const interpolate = (
  from: Camera,
  to: Camera,
  part: number
): Camera => ({
  x: from.x + (to.x - from.x) * part,
  y: from.y + (to.y - from.y) * part,
  zoom: from.zoom + (to.zoom - from.zoom) * part,
});

export function viewBoxOf({ x, y, zoom }: Camera, view: ViewSize) {
  const width = view.width / zoom;
  const height = view.height / zoom;
  return `${x - width / 2} ${y - height / 2} ${width} ${height}`;
}

/** Where a point of the plan appears in the view, in pixels. */
export const toView = (
  { x, y, zoom }: Camera,
  view: ViewSize,
  point: Point
): Point => ({
  x: (point.x - x) * zoom + view.width / 2,
  y: (point.y - y) * zoom + view.height / 2,
});

/** The point of the plan that appears at a point in the view, given in pixels. */
export const toPlan = (
  { x, y, zoom }: Camera,
  view: ViewSize,
  point: Point
): Point => ({
  x: (point.x - view.width / 2) / zoom + x,
  y: (point.y - view.height / 2) / zoom + y,
});

export const clamp = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(high, value));
