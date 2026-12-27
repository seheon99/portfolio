import type { Ref } from "react";

import type { Point } from "@/entities/floor-plan";

/** The lines that burst from the spot a teleporting visitor leaves. Unseen until `pop` plays it. */
export function Burst({ ref }: { ref: Ref<SVGGElement> }) {
  return (
    <g ref={ref} aria-hidden>
      <path
        d={rays}
        opacity="0"
        className="pointer-events-none stroke-line"
        strokeWidth="2.5"
        vectorEffect="non-scaling-stroke"
      />
    </g>
  );
}

/** Eight lines around the middle, every other one shorter. */
const rays = Array.from({ length: 8 }, (_, i) => {
  const angle = (i / 8) * 2 * Math.PI;
  const at = (radius: number) =>
    `${(radius * Math.cos(angle)).toFixed(1)} ${(radius * Math.sin(angle)).toFixed(1)}`;
  return `M${at(18)}L${at(i % 2 ? 26 : 32)}`;
}).join("");

/** 뿅: the visitor is gone from one spot in a burst of lines and springs up at another. */
export function pop(burst: SVGGElement, visitor: SVGGElement, from: Point) {
  burst.setAttribute("transform", `translate(${from.x} ${from.y})`);
  // The brand's bold motion for leaving, and its quick motion for arriving.
  burst.firstElementChild!.animate(
    [
      { transform: "scale(0.4)", opacity: 1 },
      { transform: "scale(1.2)", opacity: 1, offset: 0.6 },
      { transform: "scale(1.4)", opacity: 0 },
    ],
    { duration: 320, easing: "cubic-bezier(.7,0,.2,1)" }
  );
  visitor.animate(
    [
      { transform: "scale(0.3)" },
      { transform: "scale(1.35)", offset: 0.55 },
      { transform: "scale(1)" },
    ],
    { duration: 200, easing: "ease-out" }
  );
}
