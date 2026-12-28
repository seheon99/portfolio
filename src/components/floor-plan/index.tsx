"use client";

import { animate } from "motion/react";
import { useRouter } from "next/navigation";
import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";

import type {
  ExhibitPlace,
  Point,
  FloorPlan as Plan,
  WorkPlace,
} from "@/entities/floor-plan";
import { topicPath, type Exhibit, type Topic } from "@/entities/work";
import { twcn } from "@/utilities";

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
import { trackDrag } from "./drag";
import { ExhibitCard, type CardSide } from "./exhibit-card";
import { ExhibitList } from "./exhibit-list";
import { PlanDrawing, SHEET_MARGIN } from "./plan-drawing";
import { Burst, pop } from "./pop";
import { ExhibitPrompt, ExitPrompt, PagePrompt } from "./prompt";
import { TitleBlock } from "./title-block";
import { recallPosition, rememberPosition } from "./visit";
import { Visitor } from "./visitor";
import {
  exitNear,
  headingOf,
  isWalkingKey,
  nearestFloor,
  placeNear,
  places,
  roomAt,
  shownAt,
  walk,
} from "./walk";

export { Arrival } from "./arrival";
export { SeenWork } from "./seen";

/** The brand's bold motion. */
const approachMotion = { duration: 0.36, ease: [0.7, 0, 0.2, 1] as const };

const angleTo = ({ x, y }: Point) => (Math.atan2(y, x) * 180) / Math.PI;

/** Walking, walls, the view and what is near the visitor. Pages only hand it the plan and what is on show. */
export function FloorPlan({
  plan,
  topics,
}: {
  plan: Plan;
  topics: readonly Topic[];
}) {
  const helpId = useId();
  const planRef = useRef<HTMLDivElement>(null);
  const drawingRef = useRef<SVGSVGElement>(null);
  const visitorRef = useRef<SVGGElement>(null);
  const burstRef = useRef<SVGGElement>(null);
  const promptRef = useRef<HTMLDivElement>(null);
  const approachRef = useRef<() => void>(undefined);
  const leaveRef = useRef<() => void>(undefined);
  const cardActionsRef = useRef<{
    open: (id: Exhibit["id"]) => void;
    close: () => void;
  }>(undefined);
  const router = useRouter();
  const [room, setRoom] = useState(() => roomAt(plan, plan.entrance));
  const [nearby, setNearby] = useState<WorkPlace | ExhibitPlace>();
  const [atExit, setAtExit] = useState(false);
  const [card, setCard] = useState<{ id: Exhibit["id"]; side: CardSide }>();
  const exhibits = useMemo(() => topics.flatMap((t) => t.exhibits), [topics]);
  const topicNearby =
    nearby &&
    topics.find(({ id, exhibits }) =>
      "workId" in nearby
        ? id === nearby.workId
        : exhibits.some((exhibit) => exhibit.id === nearby.exhibitId)
    );
  const exhibitNearby =
    nearby && "exhibitId" in nearby
      ? exhibits.find((exhibit) => exhibit.id === nearby.exhibitId)
      : undefined;

  // A layout effect, so a returning visitor never sees the plan from the entrance first.
  useLayoutEffect(() => {
    const area = planRef.current!;
    const drawing = drawingRef.current!;
    const promptBox = promptRef.current!;
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const heldKeys = new Set<string>();
    const drag = trackDrag(area);
    // On the home page the plan is one section of the scroll; only the section in view takes keys and walks.
    const inView = () => {
      const { top, bottom } = area.getBoundingClientRect();
      return top < innerHeight / 2 && bottom > innerHeight / 2;
    };
    let position = recallPosition(plan);
    let angle = 0;
    let camera: Camera | undefined;
    let approach: ReturnType<typeof animate> | undefined;
    let leaving = false;
    let openCard: { id: Exhibit["id"]; openedAt: Point } | undefined;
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
      if (!inView()) {
        heldKeys.clear();
        return;
      }

      const heading = drag.heading() ?? headingOf(heldKeys);
      if (heading.x || heading.y) {
        position = walk(plan, position, heading, seconds);
        angle = angleTo(heading);
      }
      setRoom(roomAt(plan, position));
      const place = placeNear(plan, position);
      setNearby(place);
      setAtExit(exitNear(plan, position));
      if (openCard && position !== openCard.openedAt) {
        const isNearCard =
          place && "exhibitId" in place && place.exhibitId === openCard.id;
        if (!isNearCard) {
          // The prompt that opened the card is gone, so focus goes to the plan instead.
          if (document.activeElement?.closest("dialog"))
            planRef.current!.focus();
          cardActionsRef.current!.close();
        }
      }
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
      const place = placeNear(plan, position);
      if (!place || !("workId" in place) || !camera || leaving) return;
      leaving = true;
      const open = () => router.push(topicPath(place.workId));
      if (reducedMotion.matches) return open();
      setNearby(undefined);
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

    /** Leaves the exhibition for the page that ends the visit. */
    leaveRef.current = () => {
      if (leaving || openCard) return;
      leaving = true;
      router.push("/exhibition/exit");
    };

    cardActionsRef.current = {
      open(id) {
        if (leaving) return;
        stop();
        // On a phone, the direct list opens over the plan, where the card goes.
        document.querySelector<HTMLElement>("[popover]")?.hidePopover?.();
        openCard = { id, openedAt: position };
        // Away from the visitor, who stays in sight.
        const view = viewSize();
        const at = toView(
          camera ?? cameraOn(plan, position, view),
          view,
          position
        );
        setCard({
          id,
          side: {
            x: at.x > view.width / 2 ? "left" : "right",
            y: at.y > view.height / 2 ? "top" : "bottom",
          },
        });
      },
      close() {
        openCard = undefined;
        setCard(undefined);
      },
    };

    /** Opens the page of the Work or the card of the Exhibit nearby. */
    function openNearby() {
      if (openCard) return;
      if (exitNear(plan, position)) return leaveRef.current!();
      const place = placeNear(plan, position);
      if (!place) return;
      if ("workId" in place) approachRef.current!();
      else cardActionsRef.current!.open(place.exhibitId);
    }

    // A click, not a pointerup: otherwise the prompt can appear under the finger in time to receive the click.
    function onClick(event: MouseEvent) {
      if (!camera || leaving) return;
      const pressed = (event.target as Element).closest<SVGElement>(
        "[data-place]"
      );
      const place = places(plan).find(
        (place) => shownAt(place) === pressed?.dataset.place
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
        const point = { x: event.clientX - left, y: event.clientY - top };
        position = nearestFloor(plan, toPlan(camera, viewSize(), point));
      }
      if (reducedMotion.matches) return;
      pop(
        burstRef.current!,
        visitorRef.current!.firstElementChild as SVGGElement,
        from
      );
    }

    function onKeyDown(event: KeyboardEvent) {
      // Keys belong to the first screen while the plan is not in view, so the page can still scroll.
      if (!inView()) return;
      const target = event.target as Element;
      const focusedCard = target.closest("dialog");
      // macOS sends no keyup while Command is held, so a shortcut also ends the walk.
      if (event.ctrlKey || event.metaKey || event.altKey) return stop();
      const isEnter = event.code === "Enter" || event.code === "NumpadEnter";
      if (event.code === "KeyE" || isEnter) {
        // Enter on a focused link or button already works that control.
        const worksControl = isEnter && target.closest("a, button");
        // Focus moves when a card closes, so a key still held down would work the next control.
        if (event.repeat) event.preventDefault();
        if (!event.repeat && !worksControl) openNearby();
        return;
      }
      if (event.code === "Escape") return cardActionsRef.current!.close();
      // Page Up and Home would scroll the page back to the first screen, so the plan keeps them for itself.
      if (event.code === "PageUp" || event.code === "Home") {
        if (!focusedCard) event.preventDefault();
        return;
      }
      if (!isWalkingKey(event.code)) return;
      // In a card too long for the screen, the up and down arrows read on.
      const scrollsCard =
        (event.code === "ArrowUp" || event.code === "ArrowDown") &&
        focusedCard &&
        focusedCard.scrollHeight > focusedCard.clientHeight;
      if (scrollsCard) return;
      event.preventDefault();
      // A visitor who walks is done with the list of Exhibits, and Enter is for what they walk to.
      const isElsewhere =
        target !== document.body && !planRef.current!.contains(target);
      if (isElsewhere && !focusedCard) planRef.current!.focus();
      heldKeys.add(event.code);
    }
    const onKeyUp = (event: KeyboardEvent) => heldKeys.delete(event.code);
    const stop = () => {
      heldKeys.clear();
      drag.end();
    };
    // The browser can bring this page back as it was left, in the middle of an approach.
    const resume = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      approach?.stop();
      leaving = false;
      stop();
    };
    const remember = () => rememberPosition(position);
    /** Whether a phone shows the direct list over the plan, and whether it did when the last press began. */
    let listOpen = false;
    let pressedWithList = false;
    const onListToggle = (event: Event) => {
      if (!(event.target as Element).matches("[popover]")) return;
      listOpen = (event as ToggleEvent).newState === "open";
      // The list takes the place of an open card.
      if (listOpen && openCard) cardActionsRef.current!.close();
    };
    const onPress = () => {
      pressedWithList = listOpen;
    };
    // The browser closes the list when the press ends, and the click that follows must do nothing more.
    const onClickCapture = (event: MouseEvent) => {
      // A click by keyboard has no detail.
      if (!pressedWithList || event.detail === 0) return;
      event.preventDefault();
      event.stopPropagation();
    };

    area.addEventListener("pointerdown", onPress);
    area.addEventListener("click", onClickCapture, true);
    drawing.addEventListener("click", onClick);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", stop);
    // The event does not bubble.
    window.addEventListener("beforetoggle", onListToggle, true);
    window.addEventListener("pagehide", remember);
    window.addEventListener("pageshow", resume);
    return () => {
      cancelAnimationFrame(frame);
      approach?.stop();
      drag.dispose();
      area.removeEventListener("pointerdown", onPress);
      area.removeEventListener("click", onClickCapture, true);
      drawing.removeEventListener("click", onClick);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", stop);
      window.removeEventListener("beforetoggle", onListToggle, true);
      window.removeEventListener("pagehide", remember);
      window.removeEventListener("pageshow", resume);
      remember();
    };
  }, [plan, router]);

  // No scrolling or zooming by touch, also from the title block: a zoomed page could not be zoomed out on the plan.
  return (
    <div className="relative grid h-full min-w-0 touch-none grid-rows-[minmax(0,1fr)_auto] overflow-clip bg-sheet">
      <div
        ref={planRef}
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
          <PlanDrawing plan={plan} topics={topics} exhibits={exhibits} />
          <Burst ref={burstRef} />
          <g
            ref={visitorRef}
            transform={`translate(${plan.entrance.x} ${plan.entrance.y})`}
          >
            <Visitor />
          </g>
        </svg>
        {/* Always present, so it is already in place when a prompt appears. */}
        <div
          ref={promptRef}
          data-accent={topicNearby?.accent}
          className={twcn("absolute top-0 left-0", card && "invisible")}
        >
          {topicNearby && !exhibitNearby && (
            <PagePrompt
              topic={topicNearby}
              onOpen={() => approachRef.current?.()}
            />
          )}
          {exhibitNearby && (
            <ExhibitPrompt
              exhibit={exhibitNearby}
              onOpen={() => cardActionsRef.current?.open(exhibitNearby.id)}
            />
          )}
          {atExit && <ExitPrompt onOpen={() => leaveRef.current?.()} />}
        </div>
      </div>
      <ExhibitList
        topics={topics}
        onOpen={(id) => cardActionsRef.current?.open(id)}
      />
      {topics.map((topic) =>
        topic.exhibits.map((exhibit) => (
          <ExhibitCard
            key={exhibit.id}
            exhibit={exhibit}
            topicTitle={topic.title.ko}
            side={card?.id === exhibit.id ? card.side : undefined}
            onClose={() => cardActionsRef.current?.close()}
          />
        ))
      )}
      <TitleBlock room={room.name} helpId={helpId} />
    </div>
  );
}
