"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { twcn } from "@/utilities";

const BEZEL = 18; // px band along the rim where refraction happens
const SCALE = 36; // max displacement in px

// Encodes the rounded shape's surface normals into R/G so feDisplacementMap bends the rim and leaves the centre clear.
function shapeMap(w: number, h: number, radius: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(w, h);
  const r = Math.max(Math.min(radius, w / 2, h / 2), 1);
  const band = Math.min(BEZEL, r);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x + 0.5 - Math.min(Math.max(x + 0.5, r), w - r);
      const dy = y + 0.5 - Math.min(Math.max(y + 0.5, r), h - r);
      const dist = Math.hypot(dx, dy) || 1;
      const t = Math.min(Math.max(1 - (r - dist) / band, 0), 1);
      // Circular bevel profile: slope rises steeply toward the rim, like a lens edge.
      const mag = 1 - Math.sqrt(1 - t * t);
      const i = (y * w + x) * 4;
      img.data[i] = 128 - (dx / dist) * mag * 127;
      img.data[i + 1] = 128 - (dy / dist) * mag * 127;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

export function LiquidGlass({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const id = useId().replace(/:/g, "");
  const ref = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<{ w: number; h: number; href: string }>();

  useEffect(() => {
    // shortcut: only Chromium renders SVG filters in backdrop-filter; others keep the CSS fallback. Switch to @supports once one exists.
    if (!/Chrome\//.test(navigator.userAgent)) return;
    const el = ref.current!;
    const ro = new ResizeObserver(() => {
      const w = Math.round(el.offsetWidth);
      const h = Math.round(el.offsetHeight);
      if (w && h)
        setMap({
          w,
          h,
          href: shapeMap(
            w,
            h,
            parseFloat(getComputedStyle(el).borderTopLeftRadius)
          ),
        });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={twcn(
        "pointer-events-none relative isolate rounded-3xl",
        className
      )}
    >
      <span
        aria-hidden
        className="absolute inset-0 -z-10 rounded-[inherit] bg-white/55 shadow-[inset_1.5px_1.5px_0.5px_-0.5px_rgb(255_255_255/0.9),inset_-1px_-1px_0.5px_-0.5px_rgb(255_255_255/0.45),inset_0_0_6px_rgb(255_255_255/0.25),0_2px_10px_rgb(0_0_0/0.06)] ring-1 ring-white/30"
        style={{
          backdropFilter: map ? `url(#${id})` : "blur(8px) saturate(1.2)",
        }}
      />
      {map && (
        <svg aria-hidden className="absolute size-0">
          <filter
            id={id}
            x="0"
            y="0"
            width={map.w}
            height={map.h}
            filterUnits="userSpaceOnUse"
            primitiveUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur
              in="SourceGraphic"
              stdDeviation="2.5"
              result="soft"
            />
            <feImage
              href={map.href}
              x="0"
              y="0"
              width={map.w}
              height={map.h}
              result="map"
            />
            <feDisplacementMap
              in="soft"
              in2="map"
              scale={SCALE}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </svg>
      )}
      {children}
    </div>
  );
}
