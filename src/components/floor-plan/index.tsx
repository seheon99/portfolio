"use client";

import { animate } from "motion/react";
import { useRouter } from "next/navigation";
import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";

import type {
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
import { PagePrompt } from "./prompt";
import { TitleBlock } from "./title-block";
import { recallPosition, rememberPosition } from "./visit";
import { Visitor } from "./visitor";
import {
  exhibitNear,
  headingOf,
  isWalkingKey,
  nearestFloor,
  placeNear,
  places,
  roomAt,
  shownAt,
  throughExit,
  walk,
} from "./walk";

export { Arrival } from "./arrival";
export { SeenWork } from "./seen";
export { EscapeReturn } from "./escape-return";

/** The brand's bold motion. */
const approachMotion = { duration: 0.36, ease: [0.7, 0, 0.2, 1] as const };

/** The iris closes on the visitor in about a second. */
const IRIS_SECONDS = 1;
/** Walking out through the opening takes about as long as the iris. */
const WALK_OUT_SECONDS = 0.8;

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
  // Ids cannot hold the colons that useId gives.
  const irisMask = `iris-${helpId.replace(/:/g, "")}`;
  const planRef = useRef<HTMLDivElement>(null);
  const drawingRef = useRef<SVGSVGElement>(null);
  const visitorRef = useRef<SVGGElement>(null);
  const burstRef = useRef<SVGGElement>(null);
  const promptRef = useRef<HTMLDivElement>(null);
  const irisRef = useRef<SVGSVGElement>(null);
  const irisCircleRef = useRef<SVGCircleElement>(null);
  const approachRef = useRef<() => void>(undefined);
  const exitRef = useRef<() => void>(undefined);
  const cardActionsRef = useRef<{
    open: (id: Exhibit["id"], walking?: boolean) => void;
    close: () => void;
    dismiss: () => void;
  }>(undefined);
  const router = useRouter();
  const [room, setRoom] = useState(() => roomAt(plan, plan.entrance));
  const [nearby, setNearby] = useState<WorkPlace>();
  const [card, setCard] = useState<{
    id: Exhibit["id"];
    side: CardSide;
    walking: boolean;
  }>();
  const exhibits = useMemo(() => topics.flatMap((t) => t.exhibits), [topics]);
  const topicNearby = nearby && topics.find(({ id }) => id === nearby.workId);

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
    // Once any of the plan has scrolled in, the plan owns the walking keys, so a key pressed mid-scroll never scrolls the page back.
    // At rest on the first screen the plan starts exactly one view below, so the tolerance only covers rounding.
    const scrolledIn = () => area.getBoundingClientRect().top < innerHeight - 2;
    let position = recallPosition(plan);
    let angle = 0;
    let camera: Camera | undefined;
    let approach: ReturnType<typeof animate> | undefined;
    // Walking out: the visitor is set down in front of the opening and walks through it. Input is ignored.
    let exiting = false;
    // Closing on the visitor: the view is frozen, and the credits follow once the screen is black.
    let leaving = false;
    let openCard: { id: Exhibit["id"]; openedAt: Point } | undefined;
    // An Exhibit whose card the visitor closed, which stays closed until the visitor walks away from it.
    let dismissed: Exhibit["id"] | undefined;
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
        // Keys held while the plan scrolls in wait for it; they are dropped once the page is back on the first screen.
        if (!scrolledIn()) heldKeys.clear();
        return;
      }

      const heading = exiting
        ? { x: 0, y: 0 }
        : (drag.heading() ?? headingOf(heldKeys));
      if (heading.x || heading.y) {
        position = walk(plan, position, heading, seconds);
        angle = angleTo(heading);
      }
      // Walking west into the opening is walking out of the building.
      if (heading.x < 0 && throughExit(plan, position)) return leaveNow();
      setRoom(roomAt(plan, position));
      setNearby(placeNear(plan, position));
      // Next to an Exhibit its card opens by itself. Only the nearest one is open, and a swap does not close first.
      const exhibit = exhibitNear(plan, position);
      if (!exhibit) dismissed = undefined;
      else if (
        exhibit.exhibitId !== openCard?.id &&
        exhibit.exhibitId !== dismissed
      )
        cardActionsRef.current!.open(exhibit.exhibitId, true);
      if (
        openCard &&
        openCard.id !== exhibit?.exhibitId &&
        position !== openCard.openedAt
      ) {
        // The card that was open is gone, so focus goes to the plan if it was in the card.
        if (document.activeElement?.closest("dialog"))
          planRef.current!.focus({ preventScroll: true });
        cardActionsRef.current!.close();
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
      if (!place || !("workId" in place) || !camera || leaving || exiting)
        return;
      leaving = true;
      const open = () =>
        router.push(topicPath(topics.find(({ id }) => id === place.workId)!));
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

    /** Closes the view on the visitor in a circle, until the screen is black, then opens the credits. */
    function closeIris(then: () => void) {
      const iris = irisRef.current!;
      const circle = irisCircleRef.current!;
      const view = viewSize();
      const at = toView(
        camera ?? cameraOn(plan, position, view),
        view,
        position
      );
      // The iris is fixed to the whole screen, so the visitor's place on the plan is offset by the plan's place on it.
      const { left, top } = planRef.current!.getBoundingClientRect();
      const x = left + at.x;
      const y = top + at.y;
      const screen = { width: innerWidth, height: innerHeight };
      // Far enough to cover every corner of the screen, so nothing is light when the circle starts.
      const radius = Math.hypot(
        Math.max(x, screen.width - x),
        Math.max(y, screen.height - y)
      );
      iris.setAttribute("viewBox", `0 0 ${screen.width} ${screen.height}`);
      circle.setAttribute("cx", String(x));
      circle.setAttribute("cy", String(y));
      circle.setAttribute("r", String(radius));
      iris.style.display = "block";
      animate(radius, 0, {
        duration: IRIS_SECONDS,
        ease: approachMotion.ease,
        onUpdate: (r) => circle.setAttribute("r", String(r)),
        onComplete: then,
      });
    }

    /** Leaves through the opening, once. Walking into it from the room is already the way out. */
    function leaveNow() {
      if (leaving) return;
      leaving = exiting = true;
      stop();
      cardActionsRef.current!.close();
      // Back from the credits returns to the plan just inside the opening, not in it.
      const credits = () => {
        position = plan.exit.front;
        router.push("/exhibition/exit");
      };
      if (reducedMotion.matches) return credits();
      closeIris(credits);
    }

    /** Pressing the opening sets the visitor down in front of it, then walks them out. */
    function walkOut() {
      if (leaving || exiting) return;
      exiting = true;
      stop();
      cardActionsRef.current!.close();
      position = plan.exit.front;
      angle = angleTo({ x: -1, y: 0 });
      if (reducedMotion.matches) return leaveNow();
      const { x: from } = plan.exit.front;
      const { x: to } = plan.exit.at;
      animate(from, to, {
        duration: WALK_OUT_SECONDS,
        ease: "linear",
        onUpdate: (x) => (position = { x, y: plan.exit.at.y }),
        onComplete: leaveNow,
      });
    }
    exitRef.current = walkOut;

    cardActionsRef.current = {
      open(id, walking = false) {
        if (leaving || exiting) return;
        // Walking next to an Exhibit does not stop the walk, and does not take focus.
        if (!walking) {
          stop();
          dismissed = undefined;
          // On a phone, the direct list opens over the plan, where the card goes.
          document.querySelector<HTMLElement>("[popover]")?.hidePopover?.();
          // Opening an Exhibit from the list brings the visitor next to it, as a tap on it does.
          const spot = plan.exhibitPlaces.find((p) => p.exhibitId === id);
          if (spot) position = spot.front;
        }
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
          walking,
          side: {
            // Left, unless the visitor is in the way of it: the Exhibits sit mostly on the right of the room.
            x:
              at.x > Math.min(384, view.width / 2 - 48) + 56 ? "left" : "right",
            y: at.y > view.height / 2 ? "top" : "bottom",
            // On a phone the card takes the height between the visitor, with room for the Exhibit beside them, and the edge.
            room:
              at.y > view.height / 2
                ? Math.max(0, at.y - 56 - 64)
                : Math.max(0, view.height - at.y - 56 - 8),
          },
        });
      },
      close() {
        openCard = undefined;
        setCard(undefined);
      },
      // Closed by the visitor: it stays closed while they stand next to this Exhibit.
      dismiss() {
        if (openCard) dismissed = openCard.id;
        cardActionsRef.current!.close();
      },
    };

    /** Opens the page of the Work or the card of the Exhibit nearby. */
    function openNearby() {
      if (openCard) return;
      if (placeNear(plan, position)) approachRef.current!();
    }

    // A click, not a pointerup: otherwise the prompt can appear under the finger in time to receive the click.
    function onClick(event: MouseEvent) {
      if (!camera || leaving || exiting) return;
      if ((event.target as Element).closest("[data-exit]"))
        return exitRef.current!();
      const pressed = (event.target as Element).closest<SVGElement>(
        "[data-place]"
      );
      const place = places(plan).find(
        (place) => shownAt(place) === pressed?.dataset.place
      );
      const from = position;
      if (place) {
        // Clicking an Exhibit opens its card again, even if the visitor closed it there.
        if ("exhibitId" in place) dismissed = undefined;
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
      // Keys belong to the first screen until the plan has scrolled in, so the page can still scroll.
      if (!scrolledIn()) return;
      // Once the visitor is leaving, keys no longer walk or open anything.
      if (leaving || exiting) return;
      const target = event.target as Element;
      const focusedCard = target.closest("dialog");
      // macOS sends no keyup while Command is held, so a shortcut also ends the walk.
      if (event.ctrlKey || event.metaKey || event.altKey) return stop();
      // Page Up and Home would scroll the page back to the first screen, so the plan keeps them for itself.
      if (event.code === "PageUp" || event.code === "Home") {
        if (!focusedCard) event.preventDefault();
        return;
      }
      if (!inView()) {
        // Walking keys wait for the plan to come into view, so the page does not scroll back while it scrolls in.
        if (isWalkingKey(event.code) && !focusedCard) {
          event.preventDefault();
          heldKeys.add(event.code);
          // The plan brings itself into view, so the page does not settle back on the first screen.
          if (!event.repeat)
            area.scrollIntoView({
              block: "start",
              behavior: reducedMotion.matches ? "auto" : "smooth",
            });
        }
        return;
      }
      const isEnter = event.code === "Enter" || event.code === "NumpadEnter";
      if (event.code === "KeyE" || isEnter) {
        // Enter on a focused link or button already works that control.
        const worksControl = isEnter && target.closest("a, button");
        // Focus moves when a card closes, so a key still held down would work the next control.
        if (event.repeat) event.preventDefault();
        if (!event.repeat && !worksControl) openNearby();
        return;
      }
      if (event.code === "Escape") {
        // A held key repeats, and an IME composition uses Escape to cancel itself; neither closes a card.
        if (openCard && !event.repeat && !event.isComposing)
          cardActionsRef.current!.dismiss();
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
      if (isElsewhere && !focusedCard)
        planRef.current!.focus({ preventScroll: true });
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
      leaving = exiting = false;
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
      if (listOpen && openCard) cardActionsRef.current!.dismiss();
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
          {topicNearby && (
            <PagePrompt
              topic={topicNearby}
              onOpen={() => approachRef.current?.()}
            />
          )}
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
            walking={card?.id === exhibit.id && card.walking}
            onClose={() => cardActionsRef.current?.dismiss()}
          />
        ))
      )}
      <TitleBlock name={plan.name} room={room.name} helpId={helpId} />
      {/* The iris: a black ground with a circle cut out, which closes on the visitor over the whole screen before the credits. */}
      <svg
        ref={irisRef}
        aria-hidden
        data-iris
        style={{ display: "none" }}
        className="pointer-events-none fixed inset-0 z-50 size-full"
      >
        <defs>
          <mask id={irisMask}>
            <rect width="100%" height="100%" fill="white" />
            <circle ref={irisCircleRef} fill="black" />
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          className="fill-credits"
          mask={`url(#${irisMask})`}
        />
      </svg>
    </div>
  );
}
