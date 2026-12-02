"use client";

import { useEffect, useRef } from "react";

import { createHeroTypography } from "./hero-typography";

import type P5 from "p5";

const loopDurationMs = 12_000;
const pointerReturnDurationMs = 600;
const fullTurn = Math.PI * 2;

export function HeroArt() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const hero = host?.parentElement;
    if (!host || !hero) return;

    let active = true;
    let sketch: P5 | undefined;
    let resizeObserver: ResizeObserver | undefined;
    let visibilityObserver: IntersectionObserver | undefined;
    let visible = true;
    let frame: number | undefined;
    let horizontal = 0;
    let vertical = 0;
    let returnStartedAt: number | undefined;
    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );
    const events = new AbortController();
    const options = { passive: true, signal: events.signal };

    function scheduleRedraw() {
      if (!visible || !motionPreference.matches || frame !== undefined) return;
      frame = requestAnimationFrame(() => {
        frame = undefined;
        void sketch?.redraw();
      });
    }

    function syncLoop() {
      if (visible && !motionPreference.matches) {
        sketch?.loop();
      } else {
        sketch?.noLoop();
      }
    }

    function resetPointer() {
      horizontal = 0;
      vertical = 0;
      returnStartedAt = undefined;
      scheduleRedraw();
    }

    function easePointerToRest() {
      if (motionPreference.matches) {
        resetPointer();
      } else {
        returnStartedAt ??= performance.now();
      }
    }

    const movePointer = (event: PointerEvent) => {
      if (!event.isPrimary) return;

      returnStartedAt = undefined;
      const bounds = hero.getBoundingClientRect();
      horizontal = Math.max(
        -1,
        Math.min(1, ((event.clientX - bounds.left) / bounds.width) * 2 - 1)
      );
      vertical = Math.max(
        -1,
        Math.min(1, ((event.clientY - bounds.top) / bounds.height) * 2 - 1)
      );
      scheduleRedraw();
    };

    hero.addEventListener("pointerdown", movePointer, options);
    hero.addEventListener("pointermove", movePointer, options);
    hero.addEventListener("pointerleave", easePointerToRest, options);
    hero.addEventListener("pointercancel", resetPointer, options);
    window.addEventListener("blur", easePointerToRest, options);
    hero.addEventListener(
      "pointerup",
      (event) => {
        if (event.isPrimary && event.pointerType !== "mouse") resetPointer();
      },
      options
    );
    motionPreference.addEventListener(
      "change",
      ({ matches }) => {
        syncLoop();
        if (matches) {
          if (returnStartedAt === undefined) {
            scheduleRedraw();
          } else {
            resetPointer();
          }
        }
      },
      { signal: events.signal }
    );

    void import("p5")
      .then(({ default: p5 }) => {
        if (!active) return;

        sketch = new p5((p) => {
          let typography: ReturnType<typeof createHeroTypography>;

          p.setup = () => {
            p.pixelDensity(Math.min(window.devicePixelRatio, 2));
            p.createCanvas(host.clientWidth, host.clientHeight);
            p.frameRate(30);
            if (motionPreference.matches) p.noLoop();
            const requestedEffect = new URLSearchParams(
              window.location.search
            ).get("art");
            typography = createHeroTypography(p, requestedEffect);
            host.dataset.artEffect = typography.effect;

            resizeObserver = new ResizeObserver(() => {
              if (
                p.width !== host.clientWidth ||
                p.height !== host.clientHeight
              ) {
                p.resizeCanvas(host.clientWidth, host.clientHeight);
              }
            });
            resizeObserver.observe(host);

            visibilityObserver = new IntersectionObserver(([entry]) => {
              visible = entry.isIntersecting;
              syncLoop();
              scheduleRedraw();
            });
            visibilityObserver.observe(host);
          };

          p.draw = () => {
            const phase = motionPreference.matches
              ? 0
              : ((p.millis() % loopDurationMs) / loopDurationMs) * fullTurn;
            const progress =
              returnStartedAt === undefined
                ? 0
                : Math.min(
                    (performance.now() - returnStartedAt) /
                      pointerReturnDurationMs,
                    1
                  );
            if (progress === 1) resetPointer();

            const influence = 1 - progress * progress * (3 - 2 * progress);
            typography.draw(
              phase,
              horizontal * influence,
              vertical * influence
            );
          };
        }, host);
      })
      .catch((error: unknown) => {
        if (active) console.error("Unable to start the hero artwork", error);
      });

    return () => {
      active = false;
      events.abort();
      if (frame !== undefined) cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      visibilityObserver?.disconnect();
      sketch?.remove();
    };
  }, []);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0"
    />
  );
}
