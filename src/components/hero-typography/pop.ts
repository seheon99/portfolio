import { word } from "./word-mask";

import type P5 from "p5";

const cream = "#fff7e8";
const outline = "#5d4f8c";
// Back to front: the last layer is the cream face.
const stacks = [
  ["#c9b8f2", "#a9d4f5", "#f7b8d2", "#ffe39a"],
  ["#f7b8d2", "#ffe39a", "#a9d4f5", "#c9b8f2"],
  ["#a9d4f5", "#c9b8f2", "#ffe39a", "#f7b8d2"],
];

export async function loadPopFonts() {
  const faces = [
    new FontFace("Bagel Fat One", 'url("/fonts/bagel-fat-one-seheon.ttf")'),
    new FontFace("DynaPuff", 'url("/fonts/dynapuff-bold-seheon.ttf")', {
      weight: "700",
    }),
  ];
  await Promise.all(faces.map((face) => face.load()));
  faces.forEach((face) => document.fonts.add(face));
}

// Deterministic per-instance variation so every load composes the same poster.
function hash(n: number) {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

export function pop(p: P5, signal: AbortSignal) {
  const pointer = { x: 0, y: 0 };
  const lean = { x: 0, y: 0, vx: 0, vy: 0 };
  window.addEventListener(
    "pointermove",
    (event) => {
      pointer.x = event.clientX / window.innerWidth - 0.5;
      pointer.y = event.clientY / window.innerHeight - 0.5;
    },
    { signal, passive: true }
  );

  return (phase: number, still = false) => {
    if (!p.width || !p.height) return;

    // Underdamped spring toward the pointer gives a soft overshoot.
    if (!still) {
      lean.vx = (lean.vx + (pointer.x - lean.x) * 0.06) * 0.86;
      lean.vy = (lean.vy + (pointer.y - lean.y) * 0.06) * 0.86;
      lean.x += lean.vx;
      lean.y += lean.vy;
    }

    p.background(cream);
    p.textAlign(p.CENTER, p.CENTER);
    p.strokeJoin(p.ROUND);

    const size = Math.min(Math.max(p.width * 0.3, p.height * 0.2), 300);
    const rowStep = size * 0.82;
    const rows = Math.ceil(p.height / rowStep) + 2;

    for (let row = -1; row < rows; row++) {
      const r = hash(row + 3);
      const alt = row % 3 === 1;
      p.textFont(alt ? "DynaPuff" : "Bagel Fat One");
      p.textStyle(alt ? p.BOLD : p.NORMAL);
      const rowSize = size * (alt ? 0.78 : 0.92 + r * 0.2);
      p.textSize(rowSize);
      const wordWidth = p.textWidth(word);
      const gap = rowSize * (0.18 + hash(row + 11) * 0.22);
      const step = wordWidth + gap;
      const start = -hash(row + 7) * step;
      const tilt = (r - 0.5) * 0.12;

      for (let x = start, col = 0; x < p.width + step; x += step, col++) {
        const seed = row * 17 + col;
        const stack = stacks[(row + col + 3) % stacks.length];
        const cx = x + wordWidth / 2;
        const cy = row * rowStep + (hash(seed) - 0.5) * rowSize * 0.12;
        // Integer frequencies keep the 12s loop seamless.
        const breathe = 0.5 - 0.5 * Math.cos(phase * 2 + seed * 0.9);
        const spread = rowSize * (0.03 + breathe * 0.055);
        const angle = -0.9 + Math.sin(phase + seed * 0.6) * 0.35;
        const dirX = Math.cos(angle) + lean.x * 1.6;
        const dirY = -Math.sin(angle) + lean.y * 1.6;

        p.push();
        p.translate(cx, cy);
        p.rotate(tilt + (hash(seed + 5) - 0.5) * 0.08 + lean.x * 0.03);
        p.scale(1 + Math.sin(phase + seed) * 0.015);
        p.stroke(outline);
        p.strokeWeight(rowSize * 0.035);
        for (let layer = stack.length; layer >= 0; layer--) {
          // Later layers in the fan lag slightly behind, so the stack unfolds instead of sliding.
          const lag = Math.sin(phase * 2 + seed * 0.9 - layer * 0.35) * 0.18;
          const k = layer * (1 + lag);
          p.fill(layer === 0 ? cream : stack[stack.length - layer]);
          p.text(word, dirX * spread * k, dirY * spread * k);
        }
        p.pop();
      }
    }
  };
}
