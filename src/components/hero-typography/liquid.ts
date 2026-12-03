import { createInkFeedback } from "./ink-feedback";
import { word, wordFont } from "./word-mask";

import type P5 from "p5";

const diffusionAfterMs = 850;

interface PointerSample {
  x: number;
  y: number;
  time: number;
}

type InkFeedback = ReturnType<typeof createInkFeedback>;

// Cursive "seheon" drags in x-height units (y up, h ascends to 1.9); each array is one drag.
// prettier-ignore
const signature = [
  [[0.78, 0.85], [0.45, 1], [0.12, 0.82], [0.22, 0.56], [0.62, 0.44], [0.78, 0.2], [0.45, 0], [0.04, 0.16]],
  [[1.15, 0.5], [1.9, 0.55], [1.82, 0.9], [1.5, 1], [1.16, 0.75], [1.12, 0.28], [1.42, 0], [1.92, 0.15]],
  [[2.32, 1.9], [2.3, 1], [2.3, 0]],
  [[2.31, 0.55], [2.6, 0.98], [2.94, 0.8], [2.96, 0]],
  [[3.25, 0.5], [4, 0.55], [3.92, 0.9], [3.6, 1], [3.26, 0.75], [3.22, 0.28], [3.52, 0], [4.02, 0.15]],
  [[4.86, 1], [4.46, 0.72], [4.5, 0.18], [4.86, 0], [5.24, 0.24], [5.24, 0.78], [4.86, 1], [4.7, 0.95]],
  [[5.66, 1.02], [5.66, 0]],
  [[5.67, 0.58], [5.96, 0.98], [6.3, 0.8], [6.32, 0]],
];
const frameMs = 1000 / 60;

function smear(
  feedback: InkFeedback,
  { from, to }: { from: PointerSample; to: PointerSample },
  delta: number,
  moving: boolean
) {
  const dx = moving ? to.x - from.x : 0;
  const dy = moving ? to.y - from.y : 0;
  const travel = Math.hypot(dx, dy);
  const seconds = Math.max(0.008, Math.min(0.1, (to.time - from.time) / 1000));
  const gain = travel ? Math.min(0.86 / seconds, 1700 / travel) : 0;
  feedback.step({
    delta,
    fromX: from.x,
    fromY: from.y,
    toX: to.x,
    toY: to.y,
    velocityX: dx * gain,
    velocityY: dy * gain,
    diffusion: moving ? 5 : 2,
  });
}

// Replays the signature as 60fps pointer drags so the trace is pure liquid displacement.
function writeSignature(feedback: InkFeedback, width: number, height: number) {
  // Tall, narrow handwriting so the trace towers over the repeated typography.
  const unitX = width / 7.2;
  const unitY = Math.min(unitX * 1.8, (height * 0.8) / 1.9);
  const left = (width - 6.4 * unitX) / 2;
  const bottom = (height - 1.9 * unitY) / 2;
  const speed = unitX * 4.5; // px per second, a brisk mouse signature
  feedback.setRadius(Math.max(12, Math.min(unitX, unitY) * 0.2));
  for (const drag of signature) {
    const points = drag.map(([x, y]) => ({
      x: left + x * unitX,
      y: bottom + y * unitY,
    }));
    let from: PointerSample = { ...points[0], time: 0 };
    for (let i = 0; i < points.length - 1; i++) {
      const [p0, p1, p2, p3] = [
        points[i - 1] ?? points[i],
        points[i],
        points[i + 1],
        points[i + 2] ?? points[i + 1],
      ];
      const frames = Math.ceil(
        Math.hypot(p2.x - p1.x, p2.y - p1.y) / ((speed * frameMs) / 1000)
      );
      for (let frame = 1; frame <= frames; frame++) {
        // Catmull-Rom keeps the drag curving through the control points.
        const t = frame / frames;
        const curve = (a: number, b: number, c: number, d: number) =>
          0.5 *
          (2 * b +
            (c - a) * t +
            (2 * a - 5 * b + 4 * c - d) * t * t +
            (3 * b - a - 3 * c + d) * t * t * t);
        const to = {
          x: curve(p0.x, p1.x, p2.x, p3.x),
          y: curve(p0.y, p1.y, p2.y, p3.y),
          time: from.time + frameMs,
        };
        smear(feedback, { from, to }, frameMs / 1000, true);
        from = to;
      }
    }
  }
  feedback.setViewport(width, height);
}

function paintOriginal(
  canvas: HTMLCanvasElement,
  width: number,
  height: number
) {
  const scale = Math.min(1, 1440 / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Unable to render the original ink typography");

  const columns = Math.max(1, Math.round(width / 730));
  const column = canvas.width / columns;
  const rows = Math.ceil(height / Math.min((width / columns) * 0.25, 176));
  const row = canvas.height / rows;
  context.font = wordFont;
  context.textAlign = "center";
  const {
    width: wordWidth,
    actualBoundingBoxAscent: ascent,
    actualBoundingBoxDescent: descent,
  } = context.measureText(word);
  const scaleX = (column * 0.96) / wordWidth;
  const scaleY = (row * 0.9) / (ascent + descent);
  context.fillStyle = "#11110d";
  context.scale(scaleX, scaleY);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      context.fillText(
        word,
        ((x + 0.5) * column) / scaleX,
        ((y + 0.5) * row) / scaleY + (ascent - descent) / 2
      );
    }
  }
}

export function liquid(
  p: P5,
  host: HTMLElement,
  signal: AbortSignal,
  onInput: () => void
) {
  const output = p.drawingContext as CanvasRenderingContext2D;
  const original = document.createElement("canvas");
  const simulationCanvas = document.createElement("canvas");
  const gl = simulationCanvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
  });

  let feedback: InkFeedback | undefined;
  let width = 0;
  let height = 0;
  let previous: PointerSample | undefined;
  let stroke: { from: PointerSample; to: PointerSample } | undefined;
  let lastStroke: typeof stroke;
  let lastFrame = performance.now();
  let diffuseUntil = 0;
  let edited = false;
  let frozen: HTMLCanvasElement | undefined;

  function sample(event: PointerEvent): PointerSample {
    const bounds = host.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(bounds.width, event.clientX - bounds.left)),
      y: Math.max(0, Math.min(bounds.height, bounds.bottom - event.clientY)),
      time: event.timeStamp,
    };
  }

  function endStroke() {
    previous = undefined;
  }

  host.addEventListener(
    "pointerdown",
    (event) => {
      if (!event.isPrimary) return;
      stroke = undefined;
      previous = sample(event);
    },
    { signal }
  );
  host.addEventListener(
    "pointermove",
    (event) => {
      if (!event.isPrimary || (event.pointerType !== "mouse" && !event.buttons))
        return;
      const point = sample(event);
      if (!previous) {
        stroke = undefined;
      } else if (point.x !== previous.x || point.y !== previous.y) {
        stroke = { from: stroke?.from ?? previous, to: point };
        onInput();
      }
      previous = point;
    },
    { signal }
  );
  host.addEventListener("pointerleave", endStroke, { signal });
  host.addEventListener("pointercancel", endStroke, { signal });
  host.addEventListener(
    "pointerup",
    (event) => {
      if (event.isPrimary && event.pointerType !== "mouse") endStroke();
    },
    { signal }
  );
  window.addEventListener("blur", endStroke, { signal });

  simulationCanvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      if (edited) {
        frozen = document.createElement("canvas");
        frozen.width = output.canvas.width;
        frozen.height = output.canvas.height;
        frozen.getContext("2d")?.drawImage(output.canvas, 0, 0);
      }
      feedback = undefined;
      width = 0;
      onInput();
    },
    { signal }
  );
  simulationCanvas.addEventListener(
    "webglcontextrestored",
    () => {
      width = 0;
      onInput();
    },
    { signal }
  );
  signal.addEventListener("abort", () => feedback?.dispose(), { once: true });

  return (_phase: number, reducedMotion: boolean) => {
    if (!p.width || !p.height) return;

    const viewportChanged = width !== p.width || height !== p.height;
    if (viewportChanged) {
      width = p.width;
      height = p.height;
      if (!frozen && !feedback) {
        paintOriginal(original, width, height);
      }
      if (!frozen && gl && !gl.isContextLost()) {
        try {
          if (!feedback) {
            simulationCanvas.width = original.width;
            simulationCanvas.height = original.height;
            feedback = createInkFeedback(gl);
            feedback.seed(original);
            feedback.setViewport(width, height);
            writeSignature(feedback, width, height);
            edited = true;
          }
          // Keep the existing texture and map it to the new viewport.
          feedback.setViewport(width, height);
        } catch (error) {
          feedback?.dispose();
          feedback = undefined;
          console.warn("Liquid WebGL feedback is unavailable", error);
        }
      }
      diffuseUntil = 0;
      previous = undefined;
      stroke = undefined;
    }

    const now = performance.now();
    const delta = Math.min(
      reducedMotion ? 1 / 30 : 0.25,
      (now - lastFrame) / 1000
    );
    lastFrame = now;
    const current = stroke;
    stroke = undefined;
    if (!feedback || (!edited && !current)) {
      if (viewportChanged) {
        output.fillStyle = "#f0f0ec";
        output.fillRect(0, 0, width, height);
        output.drawImage(frozen ?? original, 0, 0, width, height);
      }
      return;
    }

    if (current) {
      lastStroke = current;
      diffuseUntil = now + diffusionAfterMs;
      edited = true;
    }
    const spread = !reducedMotion && now < diffuseUntil;
    if (lastStroke && (current || spread)) {
      smear(feedback, lastStroke, delta, !!current);
    } else if (!viewportChanged) {
      return;
    }
    feedback.present();
    output.drawImage(simulationCanvas, 0, 0, width, height);
  };
}
