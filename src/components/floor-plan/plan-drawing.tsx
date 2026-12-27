import { memo } from "react";

import { METRE, type FloorPlan } from "@/entities/floor-plan";
import type { Exhibit, Work } from "@/entities/work";

import { SampleDrawing } from "../sample-drawing";

/** Space around the building for grid bubbles and dimensions. */
export const SHEET_MARGIN = 100;

/** The still part of the floor plan. It never changes while the visitor walks. */
export const PlanDrawing = memo(function PlanDrawing({
  plan,
  works,
  exhibits,
}: {
  plan: FloorPlan;
  works: readonly Work[];
  exhibits: readonly Exhibit[];
}) {
  const { width, height, entrance, rooms, walls, workPlaces, exhibitPlaces } =
    plan;
  const columns = edges(rooms.flatMap((r) => [r.x, r.x + r.width]));
  const rows = edges(rooms.flatMap((r) => [r.y, r.y + r.height]));

  return (
    <g className="fill-none stroke-line">
      <g aria-hidden>
        <path
          d={[
            ...lines(width, (x) => `M${x} 0V${height}`),
            ...lines(height, (y) => `M0 ${y}H${width}`),
          ].join("")}
          className="stroke-line-faint"
          strokeWidth="0.6"
        />

        {/* Grid lines with their bubbles, and the size of each bay in millimetres */}
        {columns.map((x, i) => (
          <g key={x}>
            <path d={`M${x} -56V${height + 40}`} {...gridLine} />
            <circle cx={x} cy="-72" r="16" />
            <Label x={x} y={-67}>
              {i + 1}
            </Label>
            {i > 0 && <Dimension from={columns[i - 1]} to={x} />}
          </g>
        ))}
        {rows.map((y, i) => (
          <g key={y}>
            <path d={`M-56 ${y}H${width + 40}`} {...gridLine} />
            <circle cx="-72" cy={y} r="16" />
            <Label x={-72} y={y + 5}>
              {"ABCDEFGH"[i]}
            </Label>
          </g>
        ))}

        {walls.map((wall, i) => (
          <rect key={i} {...wall} className="fill-line stroke-none" />
        ))}

        <path
          d={`M20 ${entrance.y - 9}l16 9-16 9z`}
          className="fill-line stroke-none"
        />

        {rooms.map((room) => (
          <text
            key={room.name}
            x={room.x + 28}
            y={room.y + 44}
            className="fill-content-soft stroke-none text-[15px]"
          >
            {room.name}
          </text>
        ))}

        {/* A panel, drawn as an outline with its face inside */}
        {exhibitPlaces.map(({ exhibitId, drawing }) => {
          const exhibit = exhibits.find((e) => e.id === exhibitId);
          if (!exhibit) return null;
          const { x, y, width, height } = drawing;
          return (
            <g key={exhibitId}>
              <rect {...drawing} className="fill-sheet" strokeWidth="1.6" />
              <rect
                x={x + 5}
                y={y + 5}
                width={width - 10}
                height={height - 10}
                strokeWidth="0.6"
              />
              <text
                x={x + width / 2}
                y={y + height / 2 + 5}
                textAnchor="middle"
                className="fill-content stroke-none text-[15px] font-bold"
              >
                {exhibit.name.ko}
              </text>
            </g>
          );
        })}
      </g>

      {workPlaces.map(({ workId, drawing }) => {
        const work = works.find((w) => w.id === workId);
        if (!work) return null;
        return (
          <g key={workId}>
            <svg {...drawing}>
              <SampleDrawing title={work.title.ko} />
            </svg>
            <rect {...drawing} strokeWidth="2.4" />
            <text
              aria-hidden
              x={drawing.x + drawing.width / 2}
              y={drawing.y - 14}
              textAnchor="middle"
              className="fill-content stroke-none text-[18px] font-extrabold"
            >
              {work.title.ko}
            </text>
          </g>
        );
      })}
    </g>
  );
});

const gridLine = {
  className: "stroke-content-soft",
  strokeDasharray: "12 5 2 5",
  strokeWidth: 0.8,
};

/** The distinct positions in order. */
const edges = (positions: number[]) =>
  Array.from(new Set(positions)).sort((a, b) => a - b);

/** One line per metre, without the outer edges. */
function lines(length: number, draw: (at: number) => string) {
  const count = Math.ceil(length / METRE) - 1;
  return Array.from({ length: count }, (_, i) => draw((i + 1) * METRE));
}

function Label({
  x,
  y,
  children,
}: {
  x: number;
  y: number;
  children: React.ReactNode;
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      className="fill-content stroke-none font-mono text-[13px]"
    >
      {children}
    </text>
  );
}

function Dimension({ from, to }: { from: number; to: number }) {
  const millimetres = ((to - from) / METRE) * 1000;
  return (
    <>
      <path
        d={`M${from} -30H${to}M${from - 6} -24l12-12M${to - 6} -24l12-12`}
        strokeWidth="0.8"
      />
      <Label x={(from + to) / 2} y={-38}>
        {millimetres.toLocaleString("en")}
      </Label>
    </>
  );
}
