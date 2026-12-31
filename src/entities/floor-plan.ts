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

interface Size {
  width: number;
  height: number;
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
  const sorted = [...doorways].sort((a, b) => a.at - b.at);
  const ends = sorted.flatMap(({ at, width }) => [
    at - width / 2,
    at + width / 2,
  ]);
  const starts = [from, ...ends.filter((_, i) => i % 2 === 1)];
  const stops = [...ends.filter((_, i) => i % 2 === 0), to];
  return starts.map((start, i) => [start, stops[i]]);
}

const range = (count: number) => Array.from({ length: count }, (_, i) => i);

/*
 * The route goes east along the north aisle, through the north rooms in order, turns down the east side and comes
 * back west along the south aisle, through the south rooms and the Sub Works' gallery, to the way out:
 *
 *   entrance   Main Work 1   Main Work 2   Main Work 3
 *   Machine Room +
 *   way out    Sub Works     Main Work 5   Main Work 4
 *
 * Every room is one column of the grid, 600 units wide, and the entrance column is 400 wide. The north row takes the
 * first columns in order, the south row takes the last ones in reverse, and the Sub Works' gallery takes the columns
 * left over. The sizes of the rows and the aisles follow from what is in the rooms; nothing here names a Work.
 */

/** A room's column, from the west edge of the grid. */
const COLUMN = 600;
const ENTRANCE = 400;

/** The north aisle, at least this far below the top wall. It moves down when a north room needs more space. */
const NORTH_AISLE = 290;
/** Between the north aisle and the wall between the rows. */
const NORTH_TO_MIDDLE = 210;
/** The south aisle, at least this far above the bottom wall. It moves up when a south room needs more space. */
const SOUTH_MARGIN = 260;

/** The Exhibit cards of a room. The east column stands along the east wall; the west column stands along the route. */
const EAST_CARD = { x: 466, top: 40, pitch: 70, width: 124, height: 50 };
const WEST_CARD = { x: 20, gap: 140, pitch: 90, width: 124, height: 46 };
/** The room's name is written in its top-left corner, so the west column keeps clear of it. */
const ROOM_NAME_CLEARANCE = 60;
/** Between a card and the bottom wall of a south room. */
const FRONT_MARGIN = 20;
/** How far the turn of the route stands from the east wall. */
const TURN_INSET = 300;
/** Where a room's summary and key figure start, from the room's west wall. */
const TEXT_INSET = 60;
/** A south room's summary stands this far below the machine room's south wall, the row line that runs across the whole plan. */
const SOUTH_SUMMARY_BELOW_RULE = 30;
/** How far a card stands from the route, so that walking the route never opens it. */
const CARD_CLEARANCE = 60;
/** Between a card and the front where the visitor stands to look at it. */
const FRONT_OFFSET = 26;

/** The Sub Works: three to a row, which stands on the south side of the route or on the north side. */
const SUB_PER_ROW = 3;
const SUB_PITCH = 190;
const SUB_ROW_PITCH = 360;
/** A row of Sub Works, from the south aisle: the nearest row above it, and the row below it. */
const SUB_ABOVE_AISLE = 240;
const SUB_BELOW_AISLE = 120;
/** From the wall between the rows down to the south aisle, when there is one row of Sub Works above it. */
const MIDDLE_TO_SOUTH_AISLE = 340;
const SUB_SIZE = { width: 140, height: 77 };

/** The Machine Room's wall to the way out, above the south aisle. */
const MACHINE_ROOM_GAP = 70;
/** The Machine Room's Exhibit cards: one column down the west side, from the wall between the rows, above the wall to the way out. */
const MACHINE_CARD = {
  x: 20,
  width: 124,
  height: 50,
  pitch: 70,
  clearance: 40,
};
const MACHINE_CARDS_FROM_MIDDLE = 160;

/** On the route. */
const DOOR = 120;
/** Beside the route, from the north row straight to the south row. */
const SIDE_DOOR = 80;
/** The way into the Machine Room. */
const SMALL_DOOR = 60;

/** Estimated width of a line of plan text, in plan units. Hangul and Hanja are wider than Latin letters. */
const characterWidth = (character: string) =>
  /[\u1100-\u11ff\u3000-\u9fff\uac00-\ud7af]/.test(character) ? 18 : 10;
export const textWidth = (text: string) =>
  Array.from(text).reduce(
    (width, character) => width + characterWidth(character),
    0
  );

/** The rows and aisles, worked out from the counts. */
function geometryOf(
  mainWorks: Content["mainWorks"],
  subCount: number,
  machineCount: number
) {
  // The north row has at least two columns, so the turn at the east end is clear of the Sub Works' gallery.
  const columns = Math.max(2, Math.ceil((mainWorks.length + 1) / 2));
  const southMains = Math.max(0, mainWorks.length - columns);
  const galleryColumns = columns - southMains;

  const exhibitsIn = (works: Content["mainWorks"]) => ({
    east: Math.max(
      0,
      ...works.map(({ exhibits }) => Math.ceil(exhibits.length / 2))
    ),
    west: Math.max(
      0,
      ...works.map(({ exhibits }) => Math.floor(exhibits.length / 2))
    ),
  });
  const north = exhibitsIn(mainWorks.slice(0, columns));
  const south = exhibitsIn(mainWorks.slice(columns));

  // A north room's east column stands above the aisle, clear of it; its west column stands above the aisle too,
  // and must not reach the room's name.
  const northAisle = Math.max(
    NORTH_AISLE,
    north.east
      ? EAST_CARD.top +
          EAST_CARD.pitch * (north.east - 1) +
          EAST_CARD.height +
          CARD_CLEARANCE
      : 0,
    north.west
      ? WEST_CARD.gap + WEST_CARD.pitch * (north.west - 1) + ROOM_NAME_CLEARANCE
      : 0
  );
  const middle = northAisle + NORTH_TO_MIDDLE;

  // A south room's east column stands below the aisle, up from the bottom wall; its west column stands below the
  // aisle, down from it.
  const southMargin = Math.max(
    SOUTH_MARGIN,
    south.east
      ? EAST_CARD.top +
          EAST_CARD.height +
          EAST_CARD.pitch * (south.east - 1) +
          CARD_CLEARANCE
      : 0,
    south.west
      ? WEST_CARD.gap +
          WEST_CARD.pitch * (south.west - 1) +
          WEST_CARD.height +
          FRONT_MARGIN
      : 0
  );

  const subRows = Math.ceil(Math.max(0, subCount - SUB_PER_ROW) / SUB_PER_ROW);
  // The Machine Room's Exhibits stand above the wall to the way out, and clear of the wall between the rows.
  const southAisle = Math.max(
    middle + MIDDLE_TO_SOUTH_AISLE + SUB_ROW_PITCH * Math.max(0, subRows - 1),
    machineCount
      ? middle +
          MACHINE_CARDS_FROM_MIDDLE +
          MACHINE_CARD.pitch * (machineCount - 1) +
          MACHINE_ROOM_GAP +
          MACHINE_CARD.clearance +
          MACHINE_CARD.height
      : 0
  );

  return {
    columns,
    southMains,
    galleryColumns,
    northAisle,
    middle,
    southAisle,
    height: southAisle + southMargin,
    width: ENTRANCE + COLUMN * columns,
    north,
    south,
  };
}

/** A card stands at (x, y). A visitor stands at its middle, at the given x, to look at it. */
const cardPlace = (
  x: number,
  y: number,
  card: Size,
  frontX: number
): Place => ({
  drawing: { x, y, width: card.width, height: card.height },
  front: { x: frontX, y: y + card.height / 2 },
});

/** The place of the Exhibits of a room: the east column first, then the west, each in order of its file. */
function exhibitSpotsOf(
  room: Rect,
  count: number,
  north: boolean,
  aisle: number,
  height: number
): Place[] {
  const east = Math.ceil(count / 2);
  const west = Math.floor(count / 2);
  const x = room.x + EAST_CARD.x;
  const eastCards = range(east).map((i) => {
    const y = north
      ? room.y + EAST_CARD.top + EAST_CARD.pitch * i
      : height -
        EAST_CARD.top -
        EAST_CARD.height -
        EAST_CARD.pitch * (east - 1 - i);
    return cardPlace(x, y, EAST_CARD, x - 20);
  });
  const westCards = range(west).map((j) => {
    const y = north
      ? aisle - WEST_CARD.gap - WEST_CARD.pitch * j
      : aisle + WEST_CARD.gap + WEST_CARD.pitch * j;
    const x = room.x + WEST_CARD.x;
    // Stood to the right of the card, where the next card in the column is not nearer.
    return cardPlace(x, y, WEST_CARD, x + WEST_CARD.width + FRONT_OFFSET);
  });
  return [...eastCards, ...westCards];
}

/** A Main Work's summary and key figure, from its room's west wall, and how far they reach. */
const FIGURE_SCALE = 56 / 18;
const FIGURE_LINES_INSET = 200;
const TEXT_CLEARANCE = 20;
/** How far a summary or key figure reaches from its room's west wall. A room's text must stay inside the room. */
export const reachOf = ({
  summary,
  keyFigure,
}: Pick<Content["mainWorks"][number], "summary" | "keyFigure">) =>
  Math.max(
    0,
    ...(summary ? [TEXT_INSET + textWidth(summary)] : []),
    ...(keyFigure
      ? [
          TEXT_INSET + textWidth(keyFigure.value) * FIGURE_SCALE,
          ...keyFigure.lines.map(
            (line) => TEXT_INSET + FIGURE_LINES_INSET + textWidth(line)
          ),
        ]
      : [])
  );

/** The widest a summary or key figure may reach from its room's west wall: the room less a margin at its east wall. */
export const MAX_TEXT_REACH = COLUMN - TEXT_CLEARANCE;

/**
 * The turn of the route, which goes down the last column. It stands 300 from the east wall, as today, past every
 * drawing and front in the column. Text in the column's rooms that reaches further pushes the turn east of itself,
 * so the route never crosses it.
 */
function turnOf(
  mainWorks: Content["mainWorks"],
  columns: number,
  width: number
) {
  const lastColumn = ENTRANCE + COLUMN * (columns - 1);
  const reach = Math.max(
    0,
    ...mainWorks
      .filter((_, i) => i === columns - 1 || i === columns)
      .map(reachOf)
  );
  return Math.max(width - TURN_INSET, lastColumn + reach + TEXT_CLEARANCE);
}

/** The Machine Room's Exhibits: one column down its west side, above the wall to the way out, in file order from the top. */
function machineSpotsOf(room: Rect, count: number, wall: number): Place[] {
  const x = room.x + MACHINE_CARD.x;
  return range(count).map((i) => {
    const y =
      wall -
      MACHINE_CARD.clearance -
      MACHINE_CARD.height -
      MACHINE_CARD.pitch * (count - 1 - i);
    return cardPlace(x, y, MACHINE_CARD, x + MACHINE_CARD.width + FRONT_OFFSET);
  });
}

/**
 * The floor plan, from the content. The rooms, walls, doors, route and places follow from the number of Main Works,
 * the Exhibits in each room and the number of Sub Works. A room with more Exhibits grows the aisle beside it.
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
  const geo = geometryOf(
    mainWorks,
    subWorks.length,
    machineRoom.exhibits.length
  );
  const { columns, galleryColumns, northAisle: NA, middle: MIDDLE } = geo;
  const { southAisle: SA, width, height } = geo;
  const column = (index: number) => ENTRANCE + COLUMN * index;
  const machineRoomSouth = SA - MACHINE_ROOM_GAP;
  const turn = turnOf(mainWorks, columns, width);
  const machineRoomRect: Room = {
    name: machineRoom.title.ko,
    x: 0,
    y: MIDDLE,
    width: ENTRANCE,
    height: machineRoomSouth - MIDDLE,
  };

  // Each Main Work's room, in the order of the route
  const mainRooms = mainWorks.map((work, i) => {
    const north = i < columns;
    const x = column(north ? i : 2 * columns - 1 - i);
    const room: Room = north
      ? { name: work.room, x, y: 0, width: COLUMN, height: MIDDLE }
      : {
          name: work.room,
          x,
          y: MIDDLE,
          width: COLUMN,
          height: height - MIDDLE,
        };
    return { work, room, north };
  });

  // The Sub Works, three to a row, from the top row down. The top row takes the rest; the bottom row is full.
  const belowCount = Math.min(SUB_PER_ROW, subWorks.length);
  const aboveCounts: number[] = [];
  for (let left = subWorks.length - belowCount; left > 0; left -= SUB_PER_ROW)
    aboveCounts.unshift(Math.min(SUB_PER_ROW, left));
  const galleryX = column(0);
  const subRows = [
    ...aboveCounts.map((count, t) => ({
      count,
      y: SA - SUB_ABOVE_AISLE - SUB_ROW_PITCH * (aboveCounts.length - 1 - t),
    })),
    ...(belowCount ? [{ count: belowCount, y: SA + SUB_BELOW_AISLE }] : []),
  ];
  const subPlaces: Place[] = subRows.flatMap(({ count, y }) =>
    range(count).map((i) => {
      const x = galleryX + 40 + SUB_PITCH * i;
      return {
        drawing: { x, y, ...SUB_SIZE },
        front: { x: x + 70, y: y < SA ? y + 120 : y - 70 },
      };
    })
  );

  const sideDoors = range(columns - 1).map((c) => ({
    at: column(c + 1) - 100,
    width: SIDE_DOOR,
  }));

  return {
    name,
    width,
    height,
    entrance: { x: 80, y: NA },
    rooms: [
      { name: names.entrance, x: 0, y: 0, width: ENTRANCE, height: MIDDLE },
      ...mainRooms.map(({ room }) => room),
      // A gallery with no Sub Works has no name on the plan
      ...(subWorks.length
        ? [
            {
              name: names.subWorks,
              x: galleryX,
              y: MIDDLE,
              width: COLUMN * galleryColumns,
              height: height - MIDDLE,
            },
          ]
        : []),
      machineRoomRect,
      {
        name: names.exit,
        x: 0,
        y: machineRoomSouth,
        width: ENTRANCE,
        height: height - machineRoomSouth,
      },
    ],
    walls: [
      // Outer walls
      ...horizontalWall(0, -HALF_WALL, width + HALF_WALL),
      ...horizontalWall(height, -HALF_WALL, width + HALF_WALL),
      // The west wall has the opening at the end of the route
      ...verticalWall(0, 0, height, { at: SA, width: DOOR }),
      ...verticalWall(width, 0, height),
      // Between the rows: side doors to skip ahead, then the turn of the route
      ...horizontalWall(MIDDLE, 0, width, ...sideDoors, {
        at: turn,
        width: DOOR,
      }),
      // North rooms, with a door on the north aisle
      ...range(columns).flatMap((c) =>
        verticalWall(column(c), 0, MIDDLE, { at: NA, width: DOOR })
      ),
      // South: the entrance column's wall (with the way into the Machine Room), then the wall of each south room
      ...range(columns)
        .filter((c) => c === 0 || c >= galleryColumns)
        .flatMap((c) =>
          verticalWall(
            column(c),
            MIDDLE,
            height,
            ...(c === 0 ? [{ at: MIDDLE + 220, width: SMALL_DOOR }] : []),
            { at: SA, width: DOOR }
          )
        ),
      ...horizontalWall(machineRoomSouth, 0, ENTRANCE),
    ],
    workPlaces: [
      ...mainRooms.map(({ work, room, north }) => ({
        workId: work.id,
        drawing: north
          ? { x: room.x + 200, y: NA - 200, width: 200, height: 110 }
          : { x: room.x + 200, y: SA + 85, width: 200, height: 110 },
        front: north
          ? { x: room.x + 300, y: NA - 20 }
          : { x: room.x + 300, y: SA - 5 },
      })),
      ...subWorks.map(({ id }, i) => ({ workId: id, ...subPlaces[i] })),
      {
        workId: machineRoom.id,
        drawing: { x: 110, y: MIDDLE + 70, width: 140, height: 77 },
        front: { x: 180, y: MIDDLE + 200 },
      },
    ],
    exhibitPlaces: [
      ...mainRooms.flatMap(({ work, room, north }) => {
        const spots = exhibitSpotsOf(
          room,
          work.exhibits.length,
          north,
          north ? NA : SA,
          height
        );
        return work.exhibits.map((exhibit, i) => ({
          exhibitId: exhibit.id,
          ...spots[i],
        }));
      }),
      ...machineSpotsOf(
        machineRoomRect,
        machineRoom.exhibits.length,
        machineRoomSouth
      ).map((spot, i) => ({
        exhibitId: machineRoom.exhibits[i].id,
        ...spot,
      })),
    ],
    summaries: mainRooms.map(({ work, room, north }) => ({
      workId: work.id,
      at: {
        x: room.x + TEXT_INSET,
        y: north ? NA + 184 : machineRoomSouth + SOUTH_SUMMARY_BELOW_RULE,
      },
    })),
    keyFigures: mainRooms.map(({ work, room, north }) => ({
      workId: work.id,
      at: { x: room.x + TEXT_INSET, y: north ? NA + 106 : SA - 148 },
    })),
    exit: {
      at: { x: 0, y: SA },
      width: DOOR,
      front: { x: 60, y: SA },
    },
    route: [
      { x: 80, y: NA },
      { x: turn, y: NA },
      { x: turn, y: SA },
      { x: 0, y: SA },
    ],
  };
}
