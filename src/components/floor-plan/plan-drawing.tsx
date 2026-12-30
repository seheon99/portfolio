import { memo } from "react";

import {
  METRE,
  textWidth,
  type FloorPlan,
  type Point,
} from "@/entities/floor-plan";
import type { Exhibit, Topic } from "@/entities/work";

import { DrawingView } from "../drawing";
import { SampleDrawing } from "../sample-drawing";

/** Space around the building for grid bubbles and dimensions. */
export const SHEET_MARGIN = 100;

/** The room each line of text may take: a Work's title under its drawing, and an Exhibit's name on its card. */
const TITLE_SPACE = 180;
const EXHIBIT_NAME_SPACE = 112;

/** A line wider than its space is squeezed to fit, so it does not run into the next thing. */
const fitted = (text: string, space: number) =>
  textWidth(text) > space
    ? { textLength: space, lengthAdjust: "spacingAndGlyphs" as const }
    : {};

/** The still part of the floor plan. It never changes while the visitor walks. */
export const PlanDrawing = memo(function PlanDrawing({
  plan,
  topics,
  exhibits,
}: {
  plan: FloorPlan;
  topics: readonly Topic[];
  exhibits: readonly Exhibit[];
}) {
  const { width, height, entrance, rooms, walls, route } = plan;
  const { workPlaces, exhibitPlaces, exit, summaries, keyFigures } = plan;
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

        <Route points={route} />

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
            <g
              key={exhibitId}
              data-place={exhibitId}
              pointerEvents="all"
              className="cursor-pointer"
            >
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
                {...fitted(exhibit.name, EXHIBIT_NAME_SPACE)}
                className="fill-content stroke-none font-display text-[18px] font-extrabold"
              >
                {exhibit.name}
              </text>
            </g>
          );
        })}
      </g>

      {/* A Main Work's summary and key figure, which the room shows to every visitor. */}
      {summaries.map(({ workId, at }) => {
        const topic = topics.find((t) => t.id === workId);
        if (!topic?.summary) return null;
        return (
          <text
            key={workId}
            x={at.x}
            y={at.y}
            className="fill-content stroke-none text-[18px]"
          >
            {topic.summary}
          </text>
        );
      })}
      {keyFigures.map(({ workId, at }) => {
        const topic = topics.find((t) => t.id === workId);
        if (!topic?.keyFigure) return null;
        const { value, lines } = topic.keyFigure;
        return (
          <g
            key={workId}
            role="img"
            aria-label={[value, ...lines].join(" ")}
            className="fill-content stroke-none"
          >
            <text
              x={at.x}
              y={at.y + 40}
              className="font-display text-[56px] font-black"
            >
              {value}
            </text>
            {lines.map((line, i) => (
              <text
                key={line}
                x={at.x + 200}
                y={at.y + 14 + i * 26}
                className="text-[18px]"
              >
                {line}
              </text>
            ))}
          </g>
        );
      })}

      {workPlaces.map(({ workId, drawing, front }) => {
        const topic = topics.find((t) => t.id === workId);
        if (!topic) return null;
        return (
          <g
            key={workId}
            data-accent={topic.accent}
            data-place={workId}
            pointerEvents="all"
            className="cursor-pointer"
          >
            {topic.accent && (
              <rect
                x={drawing.x - 14}
                y={drawing.y - 14}
                width={drawing.width + 28}
                height={drawing.height + 28}
                className="fill-accent stroke-none"
              />
            )}
            <svg {...drawing}>
              {topic.mainDrawing ? (
                <DrawingView
                  drawing={topic.mainDrawing}
                  label={`${topic.title.ko} 도면`}
                  fill
                />
              ) : (
                <SampleDrawing title={topic.title.ko} />
              )}
            </svg>
            <rect {...drawing} strokeWidth="2.4" />
            <text
              aria-hidden
              x={drawing.x + drawing.width / 2}
              {...fitted(topic.title.ko, TITLE_SPACE)}
              y={
                // On the side away from the visitor, who would stand on it.
                front.y > drawing.y
                  ? drawing.y - 24
                  : drawing.y + drawing.height + 38
              }
              textAnchor="middle"
              className="fill-content stroke-none font-display text-[18px] font-extrabold"
            >
              {topic.title.ko}
            </text>
          </g>
        );
      })}

      {/* The opening in the outer wall, marked with its name. Pressing it walks the visitor out. */}
      <g role="img" aria-label="출구" data-exit className="cursor-pointer">
        <rect
          x={-60}
          y={exit.at.y - exit.width / 2}
          width={84}
          height={exit.width}
          pointerEvents="all"
          fill="transparent"
          stroke="none"
        />
        <text
          x={-42}
          y={exit.at.y + 6}
          textAnchor="middle"
          className="fill-content stroke-none font-display text-[18px] font-extrabold"
        >
          출구
        </text>
      </g>
    </g>
  );
});

/** The suggested way through the exhibition, with an arrow halfway along each part. */
function Route({ points }: { points: readonly Point[] }) {
  return (
    <>
      <path
        d={`M${points.map(({ x, y }) => `${x} ${y}`).join("L")}`}
        className="stroke-content-soft"
        strokeDasharray="2 10"
        strokeWidth="2"
      />
      {points.slice(1).map((to, i) => {
        const from = points[i];
        const angle =
          (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
        return (
          <path
            key={i}
            d="M-7-8l14 8-14 8z"
            transform={`translate(${(from.x + to.x) / 2} ${(from.y + to.y) / 2}) rotate(${angle})`}
            className="fill-line stroke-none"
          />
        );
      })}
    </>
  );
}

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
