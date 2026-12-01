"use client";

import { useEffect, useRef } from "react";

import type P5 from "p5";

const ribbons = [
  { color: "#2449e8", angle: -0.65, offset: -0.14 },
  { color: "#ee4f35", angle: 0.65, offset: 0.14 },
  { color: "#8a39c9", angle: 1.57, offset: 0 },
];

function drawArtwork(p: P5, horizontal: number, vertical: number) {
  p.clear();
  p.noStroke();
  p.fill("#c9c3b8");
  for (let x = 20; x < p.width; x += 24) {
    for (let y = 20; y < p.height; y += 24) {
      p.circle(x, y, 2);
    }
  }

  const size = Math.min(p.width * 0.76, p.height * 0.62, 560);
  p.translate(p.width / 2 + horizontal * size * 0.05, p.height * 0.46);
  p.noFill();
  p.strokeWeight(Math.max(1, size / 340));

  for (const { color, angle, offset } of ribbons) {
    p.push();
    p.translate(size * offset, 0);
    p.rotate(angle + horizontal * (0.3 + offset));
    p.stroke(color);

    for (let strand = 0; strand < 16; strand++) {
      p.beginShape();
      for (let step = 0; step < 120; step++) {
        const t = (step / 120) * Math.PI * 2;
        const wave = Math.cos(t * 3 + strand * 0.18 + vertical * 1.2);
        const radius = size * (0.31 + strand * 0.008 + wave * 0.09);
        p.vertex(Math.cos(t) * radius, Math.sin(t) * radius * 0.58);
      }
      p.endShape(p.CLOSE);
    }

    p.pop();
  }
}

export function HeroArt() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const hero = host?.parentElement;
    if (!host || !hero) return;

    let active = true;
    let sketch: P5 | undefined;
    let observer: ResizeObserver | undefined;
    let frame: number | undefined;
    let horizontal = 0;
    let vertical = 0;
    const events = new AbortController();
    const options = { passive: true, signal: events.signal };

    function scheduleRedraw() {
      if (frame !== undefined) return;
      frame = requestAnimationFrame(() => {
        frame = undefined;
        void sketch?.redraw();
      });
    }

    function resetPointer() {
      horizontal = 0;
      vertical = 0;
      scheduleRedraw();
    }

    const movePointer = (event: PointerEvent) => {
      if (!event.isPrimary) return;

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
    hero.addEventListener("pointerleave", resetPointer, options);
    hero.addEventListener("pointercancel", resetPointer, options);
    hero.addEventListener(
      "pointerup",
      (event) => {
        if (event.isPrimary && event.pointerType !== "mouse") resetPointer();
      },
      options
    );

    void import("p5")
      .then(({ default: p5 }) => {
        if (!active) return;

        sketch = new p5((p) => {
          p.setup = () => {
            p.pixelDensity(Math.min(window.devicePixelRatio, 2));
            p.createCanvas(host.clientWidth, host.clientHeight);
            p.noLoop();

            observer = new ResizeObserver(() => {
              if (
                p.width !== host.clientWidth ||
                p.height !== host.clientHeight
              ) {
                p.resizeCanvas(host.clientWidth, host.clientHeight);
              }
            });
            observer.observe(host);
          };

          p.draw = () => drawArtwork(p, horizontal, vertical);
        }, host);
      })
      .catch((error: unknown) => {
        if (active) console.error("Unable to start the hero artwork", error);
      });

    return () => {
      active = false;
      events.abort();
      if (frame !== undefined) cancelAnimationFrame(frame);
      observer?.disconnect();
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
