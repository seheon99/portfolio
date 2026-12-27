import type {
  ExhibitPlace,
  FloorPlan,
  Point,
  Rect,
  WorkPlace,
} from "@/entities/floor-plan";

/** Half the visitor's width: the closest they come to a wall. */
const VISITOR_RADIUS = 16;

/** How close the visitor comes before a Work or an Exhibit invites them in. */
const NEARBY = 110;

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
  return to;
}

export function canStand(plan: FloorPlan, at: Point) {
  const inside =
    at.x > 0 && at.y > 0 && at.x < plan.width && at.y < plan.height;
  return (
    inside &&
    [...plan.walls, ...places(plan).map((p) => p.drawing)].every(
      (solid) => distanceTo(solid, at) >= VISITOR_RADIUS
    )
  );
}

export const roomAt = (plan: FloorPlan, at: Point) =>
  plan.rooms.find((room) => distanceTo(room, at) === 0) ?? plan.rooms[0];

const places = (plan: FloorPlan): (WorkPlace | ExhibitPlace)[] => [
  ...plan.workPlaces,
  ...plan.exhibitPlaces,
];

/** The Work or Exhibit the visitor stands nearest to, in the same room and close enough to open it. */
export const placeNear = (plan: FloorPlan, at: Point) =>
  places(plan)
    .filter(
      ({ drawing }) =>
        distanceTo(drawing, at) < NEARBY &&
        roomAt(plan, drawing) === roomAt(plan, at)
    )
    .sort((a, b) => distanceTo(a.drawing, at) - distanceTo(b.drawing, at))[0];

function distanceTo(rect: Rect, { x, y }: Point) {
  return Math.hypot(
    Math.max(rect.x - x, 0, x - rect.x - rect.width),
    Math.max(rect.y - y, 0, y - rect.y - rect.height)
  );
}
