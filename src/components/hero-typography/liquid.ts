import { createInkFeedback } from "./ink-feedback";
import { word, wordFont } from "./word-mask";

import type P5 from "p5";

const diffusionAfterMs = 850;

interface PointerSample {
  x: number;
  y: number;
  time: number;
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

  let feedback: ReturnType<typeof createInkFeedback> | undefined;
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
      const { from, to } = lastStroke;
      const dx = current ? to.x - from.x : 0;
      const dy = current ? to.y - from.y : 0;
      const travel = Math.hypot(dx, dy);
      const seconds = Math.max(
        0.008,
        Math.min(0.1, (to.time - from.time) / 1000)
      );
      const gain = travel ? Math.min(0.86 / seconds, 1700 / travel) : 0;
      feedback.step({
        delta,
        fromX: from.x,
        fromY: from.y,
        toX: to.x,
        toY: to.y,
        velocityX: dx * gain,
        velocityY: dy * gain,
        diffusion: current ? 5 : 2,
      });
    } else if (!viewportChanged) {
      return;
    }
    feedback.present();
    output.drawImage(simulationCanvas, 0, 0, width, height);
  };
}
