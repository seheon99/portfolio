"use client";

import { animate } from "motion/react";
import { useRouter } from "next/navigation";
import { useId, useLayoutEffect, useRef, useState } from "react";

import type { FloorPlan as Plan, Point } from "@/entities/floor-plan";
import { workPath, type Work } from "@/entities/work";

import {
  cameraCloseTo,
  cameraOn,
  clamp,
  interpolate,
  toPlan,
  toView,
  viewBoxOf,
  type Camera,
} from "./camera";
import { PlanDrawing, SHEET_MARGIN } from "./plan-drawing";
import { Burst, pop } from "./pop";
import { Prompt } from "./prompt";
import { TitleBlock } from "./title-block";
import { recallPosition, rememberPosition } from "./visit";
import { Visitor } from "./visitor";
import {
  headingOf,
  isWalkingKey,
  nearestFloor,
  roomAt,
  walk,
  workPlaceNear,
} from "./walk";

export { Arrival } from "./arrival";

/** The brand's bold motion. */
const approachMotion = { duration: 0.36, ease: [0.7, 0, 0.2, 1] as const };

/** How far, in pixels, a finger moves before a tap becomes a drag. */
const DRAG_START = 10;

/** How far, in pixels, the drag's centre stays behind the finger, so turning around takes little movement. */
const DRAG_REACH = 48;

const angleTo = ({ x, y }: Point) => (Math.atan2(y, x) * 180) / Math.PI;

/** Walking, walls, the view and what is near the visitor. Pages only hand it the plan and the Works. */
export function FloorPlan({
  plan,
  works,
}: {
  plan: Plan;
  works: readonly Work[];
}) {
  const helpId = useId();
  const drawingRef = useRef<SVGSVGElement>(null);
  const visitorRef = useRef<SVGGElement>(null);
  const burstRef = useRef<SVGGElement>(null);
  const promptRef = useRef<HTMLDivElement>(null);
  const approachRef = useRef<() => void>(undefined);
  const router = useRouter();
  const [room, setRoom] = useState(() => roomAt(plan, plan.entrance));
  const [nearbyId, setNearbyId] = useState<Work["id"]>();
  const nearby = works.find((work) => work.id === nearbyId);

  // A layout effect, so a returning visitor never sees the plan from the entrance first.
  useLayoutEffect(() => {
    const drawing = drawingRef.current!;
    const promptBox = promptRef.current!;
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const heldKeys = new Set<string>();
    let position = recallPosition(plan);
    let angle = 0;
    let camera: Camera | undefined;
    let approach: ReturnType<typeof animate> | undefined;
    let leaving = false;
    /** The finger on the plan. It walks once it has a heading, until it lifts. */
    let drag: { pointerId: number; centre: Point; heading?: Point } | undefined;
    /** Whether the last press became a drag, which must not end as a click. */
    let dragged = false;
    let lastTime = performance.now();
    let frame = requestAnimationFrame(tick);

    const viewSize = () => ({
      width: drawing.clientWidth,
      height: drawing.clientHeight,
    });

    function tick(time: number) {
      frame = requestAnimationFrame(tick);
      // A slow frame must not carry the visitor through a wall.
      const seconds = Math.min((time - lastTime) / 1000, 0.05);
      lastTime = time;
      if (leaving) return;

      const heading = drag?.heading ?? headingOf(heldKeys);
      if (heading.x || heading.y) {
        position = walk(plan, position, heading, seconds);
        angle = angleTo(heading);
      }
      setRoom(roomAt(plan, position));
      setNearbyId(workPlaceNear(plan, position)?.workId);
      visitorRef.current!.setAttribute(
        "transform",
        `translate(${position.x} ${position.y}) rotate(${angle})`
      );

      const view = viewSize();
      const target = cameraOn(plan, position, view);
      camera =
        camera && !reducedMotion.matches
          ? interpolate(camera, target, 1 - Math.exp(-seconds * 9))
          : target;
      drawing.setAttribute("viewBox", viewBoxOf(camera, view));

      // The prompt stays just below the visitor and inside the view.
      const { offsetWidth: width, offsetHeight: height } = promptBox;
      const at = toView(camera, view, position);
      const left = clamp(at.x - width / 2, 8, view.width - width - 8);
      const top = clamp(at.y + 32, 8, view.height - height - 8);
      promptBox.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    }

    /** Moves the view towards the Work nearby, then opens its page. */
    approachRef.current = () => {
      const place = workPlaceNear(plan, position);
      if (!place || !camera || leaving) return;
      leaving = true;
      const open = () => router.push(workPath(place.workId));
      if (reducedMotion.matches) return open();
      setNearbyId(undefined);
      const from = camera;
      const view = viewSize();
      const to = cameraCloseTo(place.drawing, view);
      approach = animate(0, 1, {
        ...approachMotion,
        onUpdate: (part) =>
          drawing.setAttribute(
            "viewBox",
            viewBoxOf(interpolate(from, to, part), view)
          ),
        onComplete: open,
      });
    };

    // A click, not a pointerup: otherwise the prompt can appear under the finger in time to receive the click.
    function onClick(event: MouseEvent) {
      // A mouse also clicks at the end of a drag.
      if (!camera || leaving || dragged) return;
      const pressedWork = (event.target as Element).closest<SVGElement>(
        "[data-work]"
      );
      const place = plan.workPlaces.find(
        ({ workId }) => workId === pressedWork?.dataset.work
      );
      const from = position;
      if (place) {
        position = place.front;
        angle = angleTo({
          x: place.drawing.x + place.drawing.width / 2 - position.x,
          y: place.drawing.y + place.drawing.height / 2 - position.y,
        });
      } else {
        const { left, top } = drawing.getBoundingClientRect();
        const pressed = { x: event.clientX - left, y: event.clientY - top };
        position = nearestFloor(plan, toPlan(camera, viewSize(), pressed));
      }
      if (reducedMotion.matches) return;
      pop(
        burstRef.current!,
        visitorRef.current!.firstElementChild as SVGGElement,
        from
      );
    }

    function onPointerDown(event: PointerEvent) {
      // A second finger is a pinch, not a drag.
      if (!event.isPrimary) return endDrag();
      dragged = false;
      if (event.button !== 0) return;
      drag = {
        pointerId: event.pointerId,
        centre: { x: event.clientX, y: event.clientY },
      };
    }

    function onPointerMove(event: PointerEvent) {
      if (drag?.pointerId !== event.pointerId) return;
      // Released outside the plan before the drag started.
      if (!event.buttons) return endDrag();
      const { centre } = drag;
      const x = event.clientX - centre.x;
      const y = event.clientY - centre.y;
      const distance = Math.hypot(x, y);
      if (!drag.heading) {
        if (distance < DRAG_START) return;
        drawing.setPointerCapture(event.pointerId);
        dragged = true;
      }
      if (distance > 0) drag.heading = { x: x / distance, y: y / distance };
      if (distance > DRAG_REACH) {
        const excess = 1 - DRAG_REACH / distance;
        drag.centre = { x: centre.x + x * excess, y: centre.y + y * excess };
      }
    }

    function endDrag() {
      drag = undefined;
    }

    function onKeyDown(event: KeyboardEvent) {
      // macOS sends no keyup while Command is held, so a shortcut also ends the walk.
      if (event.ctrlKey || event.metaKey || event.altKey) return stop();
      const isEnter = event.code === "Enter" || event.code === "NumpadEnter";
      if (event.code === "KeyE" || isEnter) {
        // Enter on a focused link already follows that link.
        const followsLink = isEnter && (event.target as Element).closest("a");
        if (!event.repeat && !followsLink) approachRef.current?.();
        return;
      }
      if (!isWalkingKey(event.code)) return;
      event.preventDefault();
      heldKeys.add(event.code);
    }
    const onKeyUp = (event: KeyboardEvent) => heldKeys.delete(event.code);
    const stop = () => {
      heldKeys.clear();
      endDrag();
    };
    // The browser can bring this page back as it was left, in the middle of an approach.
    const resume = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      approach?.stop();
      leaving = false;
      stop();
    };
    const remember = () => rememberPosition(position);

    drawing.addEventListener("click", onClick);
    drawing.addEventListener("pointerdown", onPointerDown);
    drawing.addEventListener("pointermove", onPointerMove);
    drawing.addEventListener("pointerup", endDrag);
    drawing.addEventListener("pointercancel", endDrag);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", stop);
    window.addEventListener("pagehide", remember);
    window.addEventListener("pageshow", resume);
    return () => {
      cancelAnimationFrame(frame);
      approach?.stop();
      drawing.removeEventListener("click", onClick);
      drawing.removeEventListener("pointerdown", onPointerDown);
      drawing.removeEventListener("pointermove", onPointerMove);
      drawing.removeEventListener("pointerup", endDrag);
      drawing.removeEventListener("pointercancel", endDrag);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", stop);
      window.removeEventListener("pagehide", remember);
      window.removeEventListener("pageshow", resume);
      remember();
    };
  }, [plan, router]);

  // No scrolling or zooming by touch, also from the title block: a zoomed page could not be zoomed out on the plan.
  return (
    <div className="grid h-dvh touch-none grid-rows-[minmax(0,1fr)_auto] overflow-clip bg-sheet">
      <div
        tabIndex={0}
        role="application"
        aria-label="전시장"
        aria-describedby={helpId}
        className="relative min-h-0 overflow-clip focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent"
      >
        {/* Until the visitor moves in, the view holds the whole plan. */}
        <svg
          ref={drawingRef}
          viewBox={`${-SHEET_MARGIN} ${-SHEET_MARGIN} ${plan.width + 2 * SHEET_MARGIN} ${plan.height + 2 * SHEET_MARGIN}`}
          className="absolute size-full cursor-crosshair select-none"
        >
          <PlanDrawing plan={plan} works={works} />
          <Burst ref={burstRef} />
          <g
            ref={visitorRef}
            transform={`translate(${plan.entrance.x} ${plan.entrance.y})`}
          >
            <Visitor />
          </g>
        </svg>
        {/* Always present, so it is already in place when a prompt appears. */}
        <div ref={promptRef} className="absolute top-0 left-0">
          {nearby && (
            <Prompt work={nearby} onOpen={() => approachRef.current?.()} />
          )}
        </div>
      </div>
      <TitleBlock room={room.name} helpId={helpId} />
    </div>
  );
}
