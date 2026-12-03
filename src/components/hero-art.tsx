"use client";

import { useEffect, useRef } from "react";

import { createHeroTypography, type HeroEffect } from "./hero-typography";
import { loadOrganicFont } from "./hero-typography/organic";
import { loadPopFonts } from "./hero-typography/pop";

import type P5 from "p5";

const loopDurationMs = 12_000;
const fullTurn = Math.PI * 2;

export function HeroArt({ effect }: { effect: HeroEffect }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let active = true;
    let sketch: P5 | undefined;
    let resizeObserver: ResizeObserver | undefined;
    let visibilityObserver: IntersectionObserver | undefined;
    let visible = true;
    let frame: number | undefined;
    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );
    const events = new AbortController();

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

    motionPreference.addEventListener(
      "change",
      () => {
        syncLoop();
        scheduleRedraw();
      },
      { signal: events.signal }
    );

    void import("p5")
      .then(async ({ default: p5 }) => {
        if (!active) return;

        if (effect === "organic") {
          await loadOrganicFont().catch(() => {
            // The canvas can still measure and render the fallback serif.
          });
        }
        if (effect === "pop") {
          await loadPopFonts().catch(() => {
            // Falls back to the system font if the display faces fail.
          });
        }
        if (!active) return;

        host.replaceChildren();
        sketch = new p5((p) => {
          let typography: ReturnType<typeof createHeroTypography>;

          p.setup = () => {
            p.pixelDensity(Math.min(window.devicePixelRatio, 2));
            const canvas = p.createCanvas(
              host.clientWidth,
              host.clientHeight,
              effect === "ribbon" || effect === "letters" ? p.WEBGL : p.P2D
            );
            // p5 disables touch scrolling on its canvas. Let the host handle gestures.
            if (effect === "liquid") canvas.elt.style.pointerEvents = "none";
            p.frameRate(30);
            if (motionPreference.matches) p.noLoop();
            typography = createHeroTypography(
              p,
              effect,
              host,
              events.signal,
              scheduleRedraw
            );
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
            typography.draw(phase, motionPreference.matches);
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
      sketch = undefined;
      delete host.dataset.artEffect;
    };
  }, [effect]);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 data-[art-effect=liquid]:pointer-events-auto data-[art-effect=liquid]:touch-pan-y data-[art-effect=liquid]:touch-pinch-zoom"
    />
  );
}
