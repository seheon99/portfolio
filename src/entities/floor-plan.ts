import type { Exhibit, Work } from "./work";

export interface Point {
  x: number;
  y: number;
}

export interface Rect extends Point {
  width: number;
  height: number;
}

export interface Room extends Rect {
  name: string;
}

/** A Work's place in its Gallery. */
export interface WorkPlace {
  workId: Work["id"];
  /** The main drawing, which stands in the room and cannot be walked through. */
  drawing: Rect;
  /** Where a visitor stands to look at it. */
  front: Point;
}

/** An Exhibit's place in a room. */
export interface ExhibitPlace {
  exhibitId: Exhibit["id"];
  /** The panel, which stands in the room and cannot be walked through. */
  drawing: Rect;
}

export interface FloorPlan extends Pick<Rect, "width" | "height"> {
  entrance: Point;
  /** Rooms do not overlap, and neighbours meet in the middle of their wall. */
  rooms: readonly Room[];
  walls: readonly Rect[];
  workPlaces: readonly WorkPlace[];
  exhibitPlaces: readonly ExhibitPlace[];
}

/** Plan units in one metre. */
export const METRE = 50;

/** Half a wall's thickness, so walls sit centred on the edges of rooms. */
const HALF_WALL = 7;

export const floorPlan: FloorPlan = {
  width: 1000,
  height: 500,
  entrance: { x: 80, y: 290 },
  rooms: [
    { name: "입구", x: 0, y: 0, width: 400, height: 500 },
    { name: "스톡스푼 전시실", x: 400, y: 0, width: 600, height: 500 },
  ],
  walls: [
    // Outer walls
    {
      x: -HALF_WALL,
      y: -HALF_WALL,
      width: 1000 + 2 * HALF_WALL,
      height: 2 * HALF_WALL,
    },
    {
      x: -HALF_WALL,
      y: 500 - HALF_WALL,
      width: 1000 + 2 * HALF_WALL,
      height: 2 * HALF_WALL,
    },
    { x: -HALF_WALL, y: 0, width: 2 * HALF_WALL, height: 500 },
    { x: 1000 - HALF_WALL, y: 0, width: 2 * HALF_WALL, height: 500 },
    // Between the entrance and the 스톡스푼 Gallery, with a doorway in line with the entrance
    { x: 400 - HALF_WALL, y: 0, width: 2 * HALF_WALL, height: 230 },
    { x: 400 - HALF_WALL, y: 350, width: 2 * HALF_WALL, height: 150 },
  ],
  workPlaces: [
    {
      workId: "stockspoon",
      drawing: { x: 600, y: 90, width: 200, height: 110 },
      front: { x: 700, y: 270 },
    },
  ],
  exhibitPlaces: [
    // Two panels in a row, too close together for a visitor to get caught between them
    {
      exhibitId: "stockspoon-team",
      drawing: { x: 520, y: 440, width: 110, height: 44 },
    },
    {
      exhibitId: "stockspoon-role",
      drawing: { x: 660, y: 440, width: 110, height: 44 },
    },
    {
      exhibitId: "stockspoon-technology",
      drawing: { x: 850, y: 30, width: 70, height: 196 },
    },
  ],
};
