import type { Point } from "@/entities/floor-plan";

/** How far, in pixels, a finger moves before a tap becomes a drag. */
const DRAG_START = 10;

/** How far, in pixels, the drag's centre stays behind the finger, so turning around takes little movement. */
const DRAG_REACH = 48;

/** Follows a finger or pen anywhere on the area. A mouse only clicks, so a click that slips is still a click. */
export function trackDrag(area: HTMLElement) {
  let press: { pointerId: number; centre: Point } | undefined;
  let heading: Point | undefined;
  /** Whether the last press became a drag, which must not end as a tap. */
  let dragged = false;

  function end() {
    press = undefined;
    heading = undefined;
  }

  function onPointerDown(event: PointerEvent) {
    if (!event.isPrimary) {
      // Two fingers from the start are a pinch, but a stray one does not stop a drag.
      if (!heading) end();
      return;
    }
    end();
    dragged = false;
    if (event.pointerType === "mouse" || event.button !== 0) return;
    press = {
      pointerId: event.pointerId,
      centre: { x: event.clientX, y: event.clientY },
    };
  }

  function onPointerMove(event: PointerEvent) {
    if (press?.pointerId !== event.pointerId) return;
    const { centre } = press;
    const x = event.clientX - centre.x;
    const y = event.clientY - centre.y;
    const distance = Math.hypot(x, y);
    if (!heading) {
      if (distance < DRAG_START) return;
      // The prompt under the finger can disappear during the walk.
      area.setPointerCapture(event.pointerId);
      dragged = true;
    }
    if (distance > 0) heading = { x: x / distance, y: y / distance };
    if (distance > DRAG_REACH) {
      const excess = 1 - DRAG_REACH / distance;
      press.centre = { x: centre.x + x * excess, y: centre.y + y * excess };
    }
  }

  function onPointerEnd(event: PointerEvent) {
    if (press?.pointerId === event.pointerId) end();
  }

  /** Some browsers still send a click after a short drag. A click by keyboard has no detail. */
  function onClickCapture(event: MouseEvent) {
    if (!dragged || event.detail === 0) return;
    event.preventDefault();
    event.stopPropagation();
  }

  area.addEventListener("pointerdown", onPointerDown);
  area.addEventListener("pointermove", onPointerMove);
  area.addEventListener("pointerup", onPointerEnd);
  area.addEventListener("pointercancel", onPointerEnd);
  area.addEventListener("click", onClickCapture, true);

  return {
    /** The direction to walk in, until the finger lifts. */
    heading: () => heading,
    end,
    dispose() {
      area.removeEventListener("pointerdown", onPointerDown);
      area.removeEventListener("pointermove", onPointerMove);
      area.removeEventListener("pointerup", onPointerEnd);
      area.removeEventListener("pointercancel", onPointerEnd);
      area.removeEventListener("click", onClickCapture, true);
    },
  };
}
