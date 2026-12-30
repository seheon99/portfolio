import type { Content } from "@/content/vault";

import type { Exhibit, Topic } from "./work";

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

/** Where something is shown, and where to look at it from. */
interface Place {
  /** The drawing or panel, which stands in the room and cannot be walked through. */
  drawing: Rect;
  /** Where a visitor stands to look at it. */
  front: Point;
}

/** A Work's place in its Gallery, or the place of the Machine Room's topic. */
export interface WorkPlace extends Place {
  workId: Topic["id"];
}

/** An Exhibit's place in a room. */
export interface ExhibitPlace extends Place {
  exhibitId: Exhibit["id"];
}

/** Where a Main Work's summary and key figure stand in its room. */
export interface RoomText {
  workId: Topic["id"];
  at: Point;
}

export interface FloorPlan extends Pick<Rect, "width" | "height"> {
  /** The name of the drawing in its title block. */
  name: string;
  entrance: Point;
  /** Rooms do not overlap, and neighbours meet in the middle of their wall. */
  rooms: readonly Room[];
  walls: readonly Rect[];
  workPlaces: readonly WorkPlace[];
  exhibitPlaces: readonly ExhibitPlace[];
  summaries: readonly RoomText[];
  keyFigures: readonly RoomText[];
  /** The opening in the outer wall that leads out. Walking through it ends the visit. */
  exit: {
    /** The middle of the opening, on the outer wall. */
    at: Point;
    /** The opening's width, along the wall. */
    width: number;
    /** Where a visitor is set down before walking out, when the opening is pressed. */
    front: Point;
  };
  /** The corners of the suggested way from the entrance to the way out. */
  route: readonly Point[];
}

/** Plan units in one metre. */
export const METRE = 50;

/** Half a wall's thickness, so walls sit centred on the edges of rooms. */
const HALF_WALL = 7;

interface Doorway {
  /** The middle of the opening, along the wall. */
  at: number;
  width: number;
}

const horizontalWall = (
  y: number,
  from: number,
  to: number,
  ...doorways: Doorway[]
): Rect[] =>
  stretches(from, to, doorways).map(([start, end]) => ({
    x: start,
    y: y - HALF_WALL,
    width: end - start,
    height: 2 * HALF_WALL,
  }));

const verticalWall = (
  x: number,
  from: number,
  to: number,
  ...doorways: Doorway[]
): Rect[] =>
  stretches(from, to, doorways).map(([start, end]) => ({
    x: x - HALF_WALL,
    y: start,
    width: 2 * HALF_WALL,
    height: end - start,
  }));

/** The parts of a wall between its doorways, given in order. */
function stretches(from: number, to: number, doorways: Doorway[]) {
  const ends = doorways.flatMap(({ at, width }) => [
    at - width / 2,
    at + width / 2,
  ]);
  const starts = [from, ...ends.filter((_, i) => i % 2 === 1)];
  const stops = [...ends.filter((_, i) => i % 2 === 0), to];
  return starts.map((start, i) => [start, stops[i]]);
}

/*
 * The route goes east through the north row and comes back west through the south row:
 *
 *   entrance   Main Work 1   Main Work 2   Main Work 3
 *   Machine Room +
 *   way out    Sub Works     Main Work 5   Main Work 4
 */
const WIDTH = 2200;
const HEIGHT = 1100;
/** The wall between the two rows. */
const MIDDLE = 500;
/** The line the route follows through each row. */
const NORTH_AISLE = 290;
const SOUTH_AISLE = 840;
/** The wall between the Machine Room and the way out. */
const MACHINE_ROOM_SOUTH = 770;

/** On the route. */
const DOOR = 120;
/** Beside the route, from the north row straight to the south row. */
const SIDE_DOOR = 80;
/** The way into the Machine Room. */
const SMALL_DOOR = 60;

/** The room of each Main Work and the place of its drawing, in the order of the route. */
const mainGalleries: readonly (Rect & Place)[] = [
  ...[400, 1000, 1600].map((x) => ({
    ...{ x, y: 0, width: 600, height: MIDDLE },
    drawing: { x: x + 200, y: 90, width: 200, height: 110 },
    front: { x: x + 300, y: 270 },
  })),
  ...[1600, 1000].map((x) => ({
    ...{ x, y: MIDDLE, width: 600, height: HEIGHT - MIDDLE },
    drawing: { x: x + 200, y: 925, width: 200, height: 110 },
    front: { x: x + 300, y: 835 },
  })),
];

/** The places in the Sub Works' Gallery, on both sides of the route. */
const subWorkPlaces: readonly Place[] = [
  ...[440, 640].map((x) => ({
    drawing: { x, y: 600, width: 140, height: 77 },
    front: { x: x + 70, y: 720 },
  })),
  ...[440, 630, 820].map((x) => ({
    drawing: { x, y: 960, width: 140, height: 77 },
    front: { x: x + 70, y: 890 },
  })),
];

/** The places of the Exhibits of the first Main Work, in the order of its file. */
const exhibitSpots: readonly Place[] = [
  // The corridor from the west door to the east door, at the height of the route, stays clear of Exhibits.
  {
    drawing: { x: 866, y: 40, width: 124, height: 50 },
    front: { x: 846, y: 65 },
  },
  {
    drawing: { x: 866, y: 110, width: 124, height: 50 },
    front: { x: 846, y: 135 },
  },
  {
    drawing: { x: 866, y: 180, width: 124, height: 50 },
    front: { x: 846, y: 205 },
  },
  {
    drawing: { x: 420, y: 150, width: 124, height: 46 },
    front: { x: 482, y: 222 },
  },
  {
    drawing: { x: 420, y: 60, width: 124, height: 46 },
    front: { x: 482, y: 30 },
  },
];

/**
 * The floor plan, from the content. The positions are hand-set for today's content: the plan has a place for
 * five Main Works, five Sub Works and five Exhibits in the first Main Work's Gallery.
 */
export function floorPlanOf({
  floorPlan: { name, rooms: names },
  mainWorks,
  subWorks,
  machineRoom,
}: Pick<
  Content,
  "floorPlan" | "mainWorks" | "subWorks" | "machineRoom"
>): FloorPlan {
  if (mainWorks.length > mainGalleries.length)
    throw new Error(
      `The floor plan has a place for ${mainGalleries.length} Main Works, but the vault lists ${mainWorks.length}.`
    );
  if (subWorks.length > subWorkPlaces.length)
    throw new Error(
      `The floor plan has a place for ${subWorkPlaces.length} Sub Works, but the vault lists ${subWorks.length}.`
    );
  const first = mainWorks[0];
  if (first && first.exhibits.length > exhibitSpots.length)
    throw new Error(
      `The floor plan has a place for ${exhibitSpots.length} Exhibits, but the vault lists ${first.exhibits.length}.`
    );

  return {
    name,
    width: WIDTH,
    height: HEIGHT,
    entrance: { x: 80, y: NORTH_AISLE },
    rooms: [
      { name: names.entrance, x: 0, y: 0, width: 400, height: MIDDLE },
      ...mainWorks.map((work, i) => {
        const { x, y, width, height } = mainGalleries[i];
        return { name: work.room, x, y, width, height };
      }),
      {
        name: names.subWorks,
        ...{ x: 400, y: MIDDLE, width: 600, height: HEIGHT - MIDDLE },
      },
      {
        name: machineRoom.title.ko,
        ...{ x: 0, y: MIDDLE, width: 400, height: MACHINE_ROOM_SOUTH - MIDDLE },
      },
      {
        name: names.exit,
        x: 0,
        y: MACHINE_ROOM_SOUTH,
        width: 400,
        height: HEIGHT - MACHINE_ROOM_SOUTH,
      },
    ],
    walls: [
      // Outer walls
      ...horizontalWall(0, -HALF_WALL, WIDTH + HALF_WALL),
      ...horizontalWall(HEIGHT, -HALF_WALL, WIDTH + HALF_WALL),
      // The west wall has the opening at the end of the route
      ...verticalWall(0, 0, HEIGHT, { at: SOUTH_AISLE, width: DOOR }),
      ...verticalWall(WIDTH, 0, HEIGHT),
      // Between the rows: two side doors to skip ahead, then the turn of the route
      ...horizontalWall(
        MIDDLE,
        0,
        WIDTH,
        { at: 900, width: SIDE_DOOR },
        { at: 1500, width: SIDE_DOOR },
        { at: 1900, width: DOOR }
      ),
      ...[400, 1000, 1600].flatMap((x) =>
        verticalWall(x, 0, MIDDLE, { at: NORTH_AISLE, width: DOOR })
      ),
      ...[1000, 1600].flatMap((x) =>
        verticalWall(x, MIDDLE, HEIGHT, { at: SOUTH_AISLE, width: DOOR })
      ),
      ...verticalWall(
        400,
        MIDDLE,
        HEIGHT,
        { at: 720, width: SMALL_DOOR },
        { at: SOUTH_AISLE, width: DOOR }
      ),
      ...horizontalWall(MACHINE_ROOM_SOUTH, 0, 400),
    ],
    workPlaces: [
      ...mainWorks.map(({ id }, i) => {
        const { drawing, front } = mainGalleries[i];
        return { workId: id, drawing, front };
      }),
      ...subWorks.map(({ id }, i) => ({ workId: id, ...subWorkPlaces[i] })),
      {
        workId: machineRoom.id,
        drawing: { x: 110, y: 570, width: 140, height: 77 },
        front: { x: 180, y: 700 },
      },
    ],
    exhibitPlaces: (first?.exhibits ?? []).map((exhibit, i) => ({
      exhibitId: exhibit.id,
      ...exhibitSpots[i],
    })),
    // The key figure stands in the west of the room, below the route and out of the way of the prompt; the summary is under it.
    summaries: first ? [{ workId: first.id, at: { x: 460, y: 474 } }] : [],
    keyFigures: first ? [{ workId: first.id, at: { x: 460, y: 396 } }] : [],
    exit: {
      at: { x: 0, y: SOUTH_AISLE },
      width: DOOR,
      front: { x: 60, y: SOUTH_AISLE },
    },
    route: [
      { x: 80, y: NORTH_AISLE },
      { x: 1900, y: NORTH_AISLE },
      { x: 1900, y: SOUTH_AISLE },
      { x: 0, y: SOUTH_AISLE },
    ],
  };
}
