import { word } from "./word-mask";

import type P5 from "p5";

const fontSize = 16;
const font = `500 ${fontSize}px ui-monospace, "SF Mono", Menlo, monospace`;
const fieldGlyphs = " .,:-~=+*/%#";
const letterGlyphs = "sehon";
const background = "#e7e5e4";
const fieldInk = "#57534e";
const letterInk = "#1c1917";
const alphaSteps = 6;

interface Ripple {
  x: number;
  y: number;
  start: number;
}

// Sorts glyphs by measured ink coverage so density maps to visual weight, not to an arbitrary order.
function byCoverage(glyphs: string, cellWidth: number, cellHeight: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(cellWidth);
  canvas.height = Math.ceil(cellHeight);
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.font = font;
  context.textBaseline = "middle";
  return glyphs
    .split("")
    .map((glyph) => {
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.fillText(glyph, 0, cellHeight / 2);
      const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
      let ink = 0;
      for (let i = 3; i < data.length; i += 4) ink += data[i];
      return { glyph, ink };
    })
    .sort((a, b) => a.ink - b.ink)
    .map(({ glyph }) => glyph);
}

// One row per colour, one column per glyph; each cell is a pre-rendered sprite blitted with drawImage.
function glyphAtlas(
  glyphs: string[],
  cellWidth: number,
  cellHeight: number,
  density: number
) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(glyphs.length * cellWidth * density);
  canvas.height = Math.ceil(2 * cellHeight * density);
  const context = canvas.getContext("2d")!;
  context.scale(density, density);
  context.font = font;
  context.textBaseline = "middle";
  context.textAlign = "center";
  [fieldInk, letterInk].forEach((color, row) => {
    context.fillStyle = color;
    glyphs.forEach((glyph, column) =>
      context.fillText(
        glyph,
        (column + 0.5) * cellWidth,
        (row + 0.5) * cellHeight
      )
    );
  });
  return canvas;
}

// Signed distance in cells from the oversized word: negative inside, positive outside.
// Two-pass chamfer transform on the cell grid; cheap enough to rebuild on resize.
function wordDistance(columns: number, rows: number, cellAspect: number) {
  const scale = 4;
  const canvas = document.createElement("canvas");
  canvas.width = columns * scale;
  canvas.height = rows * scale;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  const lines =
    columns * cellAspect < rows ? [word.slice(0, 3), word.slice(3)] : [word];
  context.font = "900 100px system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  const widest = Math.max(...lines.map((l) => context.measureText(l).width));
  // Cells are taller than wide, so squash the word vertically to keep its true proportions on screen.
  const sizeX = (canvas.width * 0.92) / widest;
  const sizeY = Math.min(
    sizeX / cellAspect,
    (canvas.height * 0.8) / (lines.length * 78)
  );
  context.save();
  context.translate(canvas.width / 2, canvas.height / 2);
  context.scale(sizeX, sizeY);
  lines.forEach((line, index) =>
    context.fillText(line, 0, (index - (lines.length - 1) / 2) * 92)
  );
  context.restore();

  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  const inside = new Uint8Array(columns * rows);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const sample =
        data[
          ((y * scale + scale / 2) * canvas.width + x * scale + scale / 2) * 4 +
            3
        ];
      inside[y * columns + x] = sample > 127 ? 1 : 0;
    }
  }

  const distanceTo = (target: number) => {
    const d = new Float32Array(columns * rows).fill(1e6);
    for (let i = 0; i < d.length; i++) if (inside[i] === target) d[i] = 0;
    const relax = (i: number, j: number, cost: number) => {
      if (d[j] + cost < d[i]) d[i] = d[j] + cost;
    };
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const i = y * columns + x;
        if (x > 0) relax(i, i - 1, 1);
        if (y > 0) relax(i, i - columns, cellAspect);
        if (x > 0 && y > 0)
          relax(i, i - columns - 1, Math.hypot(1, cellAspect));
        if (x < columns - 1 && y > 0)
          relax(i, i - columns + 1, Math.hypot(1, cellAspect));
      }
    }
    for (let y = rows - 1; y >= 0; y--) {
      for (let x = columns - 1; x >= 0; x--) {
        const i = y * columns + x;
        if (x < columns - 1) relax(i, i + 1, 1);
        if (y < rows - 1) relax(i, i + columns, cellAspect);
        if (x < columns - 1 && y < rows - 1)
          relax(i, i + columns + 1, Math.hypot(1, cellAspect));
        if (x > 0 && y < rows - 1)
          relax(i, i + columns - 1, Math.hypot(1, cellAspect));
      }
    }
    return d;
  };
  const toInside = distanceTo(1);
  const toOutside = distanceTo(0);
  return toInside.map((d, i) => (inside[i] ? -toOutside[i] : d));
}

export function textmode(p: P5, signal: AbortSignal) {
  const output = p.drawingContext as CanvasRenderingContext2D;
  output.font = font;
  const cellWidth = output.measureText("M").width;
  const cellHeight = Math.round(fontSize * 1.3);
  const cellAspect = cellHeight / cellWidth;
  const field = byCoverage(fieldGlyphs, cellWidth, cellHeight);
  const letters = byCoverage(letterGlyphs, cellWidth, cellHeight);
  const glyphs = [...field, ...letters];
  const atlas = glyphAtlas(
    glyphs,
    cellWidth,
    cellHeight,
    Math.min(window.devicePixelRatio, 2)
  );
  const sx = atlas.width / glyphs.length;
  const sy = atlas.height / 2;

  let grid:
    | { columns: number; rows: number; distance: Float32Array }
    | undefined;
  const ripples: Ripple[] = [];
  let last = { x: -1e3, y: -1e3 };

  window.addEventListener(
    "pointermove",
    (event) => {
      const rect = (
        p as unknown as { canvas: HTMLCanvasElement }
      ).canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) / cellWidth;
      const y = (event.clientY - rect.top) / cellHeight;
      // Drop a new ripple only after the pointer travels a few cells, so motion leaves a trail, not noise.
      if (Math.hypot(x - last.x, (y - last.y) * cellAspect) < 4) return;
      last = { x, y };
      ripples.push({ x, y, start: p.millis() });
      if (ripples.length > 10) ripples.shift();
    },
    { signal, passive: true }
  );

  return (phase: number, still = false) => {
    if (!p.width || !p.height) return;
    const columns = Math.ceil(p.width / cellWidth);
    const rows = Math.ceil(p.height / cellHeight);
    if (!grid || grid.columns !== columns || grid.rows !== rows) {
      grid = {
        columns,
        rows,
        distance: wordDistance(columns, rows, cellAspect),
      };
    }

    const now = p.millis();
    // The word fully formed at phase 0, so the reduced-motion still frame shows it.
    const emerge = 0.5 + 0.5 * Math.cos(phase);
    const live = still ? [] : ripples.filter((r) => now - r.start < 2400);

    output.save();
    output.fillStyle = background;
    output.fillRect(0, 0, p.width, p.height);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const d = grid.distance[y * columns + x];
        const n = p.noise(x * 0.045, y * 0.09, Math.cos(phase) * 0.6 + 2);
        const m = p.noise(x * 0.12 + 40, y * 0.2, Math.sin(phase) * 0.8 + 5);

        // The boundary breathes: noise staggers where each part of the word dissolves first.
        const edge = -3 + emerge * 6 + (n - 0.5) * 4;
        const letterness = Math.min(Math.max((edge - d) / 2, 0), 1);

        // Rings travelling outward from the letter outlines, fading with distance.
        const ring =
          Math.max(0, Math.sin(d * 0.7 - phase * 4)) *
          Math.exp(-Math.max(d, 0) / 9);
        let fieldDensity = 0.12 + 0.38 * n * n + 0.45 * ring + (m - 0.5) * 0.18;

        for (const r of live) {
          const age = (now - r.start) / 1000;
          const dist = Math.hypot(x - r.x, (y - r.y) * cellAspect);
          fieldDensity +=
            0.6 *
            Math.exp(-age * 1.6) *
            Math.exp(-dist / 10) *
            Math.max(0, Math.sin(dist * 0.6 - age * 9));
        }
        fieldDensity = Math.min(Math.max(fieldDensity, 0), 1);

        let glyph: number;
        let row: number;
        let alpha: number;
        if (letterness > 0.5) {
          // Inside the word, build it from its own letters, cycling with a slow wave.
          const pick =
            0.55 + 0.45 * Math.sin(x * 0.35 - y * 0.5 + phase * 2 + m * 3);
          glyph = field.length + Math.round(pick * (letters.length - 1));
          row = 1;
          alpha = letterness;
        } else {
          glyph = Math.round(fieldDensity * (field.length - 1));
          if (glyph === 0) continue;
          row = 0;
          alpha = 0.45 + 0.55 * fieldDensity;
        }
        output.globalAlpha = Math.ceil(alpha * alphaSteps) / alphaSteps;
        output.drawImage(
          atlas,
          glyph * sx,
          row * sy,
          sx,
          sy,
          x * cellWidth,
          y * cellHeight,
          cellWidth,
          cellHeight
        );
      }
    }
    output.restore();
  };
}
