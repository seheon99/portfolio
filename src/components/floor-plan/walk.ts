import type {
  ExhibitPlace,
  FloorPlan,
  Point,
  Rect,
  WorkPlace,
} from "@/entities/floor-plan";

import { clamp } from "./camera";

/** Half the visitor's width: the closest they come to a wall. */
const VISITOR_RADIUS = 16;

/** How close the visitor comes before a Work invites them in. */
const NEARBY = 110;

/** How close the visitor comes to an Exhibit before its card opens: next to it, not in front of a Work or on the route. */
const EXHIBIT_NEAR = 40;

/** Plan units per second. */
const WALKING_SPEED = 300;

// Physical key codes, so the letters also work with a Korean keyboard layout.
const directions: Partial<Record<string, Point>> = {
  KeyW: { x: 0, y: -1 },
  KeyA: { x: -1, y: 0 },
  KeyS: { x: 0, y: 1 },
  KeyD: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowDown: { x: 0, y: 1 },
  ArrowRight: { x: 1, y: 0 },
};

export const isWalkingKey = (code: string) => code in directions;

/** The direction of all held keys together. Opposite keys cancel out. */
export function headingOf(codes: Iterable<string>): Point {
  let x = 0;
  let y = 0;
  Array.from(codes).forEach((code) => {
    x += directions[code]?.x ?? 0;
    y += directions[code]?.y ?? 0;
  });
  return { x: Math.sign(x), y: Math.sign(y) };
}

/** Moves along each axis on its own, so a visitor slides along a wall instead of sticking to it. */
export function walk(
  plan: FloorPlan,
  from: Point,
  heading: Point,
  seconds: number
): Point {
  if (!heading.x && !heading.y) return from;
  const distance = (WALKING_SPEED * seconds) / Math.hypot(heading.x, heading.y);
  const to = { ...from };
  const x = from.x + heading.x * distance;
  if (canStand(plan, { x, y: to.y })) to.x = x;
  const y = from.y + heading.y * distance;
  if (canStand(plan, { x: to.x, y })) to.y = y;
  // A diagonal walk can meet a corner head-on, where both axes are blocked. Then the visitor slides round the corner,
  // on the side of the heading that is free, instead of sticking to it.
  if (to.x === from.x && to.y === from.y && heading.x && heading.y) {
    const slides = [
      { x: -heading.x, y: heading.y },
      { x: heading.x, y: -heading.y },
    ];
    for (const slide of slides) {
      const at = {
        x: from.x + (slide.x * distance) / Math.SQRT2,
        y: from.y + (slide.y * distance) / Math.SQRT2,
      };
      if (canStand(plan, at)) return at;
    }
  }
  return to;
}

export function canStand(plan: FloorPlan, at: Point) {
  const inside =
    at.x > 0 && at.y > 0 && at.x < plan.width && at.y < plan.height;
  return (
    inside &&
    [
      ...plan.walls,
      plan.exit.drawing,
      ...places(plan).map((p) => p.drawing),
    ].every((solid) => distanceTo(solid, at) >= VISITOR_RADIUS)
  );
}

/** The closest place to stand: the point itself, or the nearest floor to a wall or a drawing. */
export function nearestFloor(plan: FloorPlan, to: Point): Point {
  const near = {
    x: clamp(to.x, 0, plan.width),
    y: clamp(to.y, 0, plan.height),
  };
  // Widening circles, one plan unit apart. Walls are thin, so this ends soon.
  for (let radius = 0; radius < Math.max(plan.width, plan.height); radius++) {
    for (let i = 0; i < 32; i++) {
      const angle = (i / 32) * 2 * Math.PI;
      const at = {
        x: near.x + radius * Math.cos(angle),
        y: near.y + radius * Math.sin(angle),
      };
      if (canStand(plan, at)) return at;
    }
  }
  return plan.entrance;
}

export const roomAt = (plan: FloorPlan, at: Point) =>
  plan.rooms.find((room) => distanceTo(room, at) === 0) ?? plan.rooms[0];

export const places = (plan: FloorPlan): (WorkPlace | ExhibitPlace)[] => [
  ...plan.workPlaces,
  ...plan.exhibitPlaces,
];

/** The id of what is shown at a place. */
export const shownAt = (place: WorkPlace | ExhibitPlace) =>
  "workId" in place ? place.workId : place.exhibitId;

/** The Work or Machine Room topic the visitor stands nearest to, in the same room and close enough to open it. */
export const placeNear = (plan: FloorPlan, at: Point) =>
  plan.workPlaces
    .filter(
      ({ drawing }) =>
        distanceTo(drawing, at) < NEARBY &&
        roomAt(plan, drawing) === roomAt(plan, at)
    )
    .sort((a, b) => distanceTo(a.drawing, at) - distanceTo(b.drawing, at))[0];

/** The Exhibit the visitor stands next to, in the same room, whose card opens. */
export const exhibitNear = (plan: FloorPlan, at: Point) =>
  plan.exhibitPlaces
    .filter(
      ({ drawing }) =>
        distanceTo(drawing, at) < EXHIBIT_NEAR &&
        roomAt(plan, drawing) === roomAt(plan, at)
    )
    .sort((a, b) => distanceTo(a.drawing, at) - distanceTo(b.drawing, at))[0];

/** Whether the visitor is close enough to the exit, in its room, to leave. */
export const exitNear = (plan: FloorPlan, at: Point) =>
  distanceTo(plan.exit.drawing, at) < NEARBY &&
  roomAt(plan, plan.exit.drawing) === roomAt(plan, at);

function distanceTo(rect: Rect, { x, y }: Point) {
  return Math.hypot(
    Math.max(rect.x - x, 0, x - rect.x - rect.width),
    Math.max(rect.y - y, 0, y - rect.y - rect.height)
  );
}
