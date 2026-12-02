import type P5 from "p5";

const effects = [
  "organic",
  "particle",
  "liquid",
  "contour",
  "ascii",
  "3d",
] as const;
const openingEffects = ["organic", "liquid", "contour"] as const;
const word = "seheon";
const maskWidth = 460;
const maskHeight = 144;
const tileWidth = 520;
const tileHeight = 208;
const tileDensity = 2;
const wordFont = "900 104px system-ui";
const paper = "#e7e5e4";
const ink = "#26211f";
const blue = "#2449e8";
const violet = "#8a39c9";
const coral = "#d8402a";

function createWordMask() {
  const canvas = document.createElement("canvas");
  canvas.width = maskWidth;
  canvas.height = maskHeight;
  const context = canvas.getContext("2d");
  if (!context) return;

  const gradient = context.createLinearGradient(0, 16, 0, maskHeight - 16);
  gradient.addColorStop(0, blue);
  gradient.addColorStop(0.55, ink);
  gradient.addColorStop(1, violet);
  context.font = wordFont;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.lineJoin = "round";
  context.lineWidth = 9;
  context.strokeStyle = paper;
  context.fillStyle = gradient;
  context.strokeText(word, maskWidth / 2, maskHeight / 2);
  context.fillText(word, maskWidth / 2, maskHeight / 2);
  return { canvas, context };
}

function sampleLetters(context: CanvasRenderingContext2D, spacing: number) {
  context.clearRect(0, 0, maskWidth, maskHeight);
  context.fillText(word, maskWidth / 2, maskHeight / 2);
  const { data } = context.getImageData(0, 0, maskWidth, maskHeight);
  const points = [];

  for (let y = spacing / 2; y < maskHeight; y += spacing) {
    for (let x = spacing / 2; x < maskWidth; x += spacing) {
      const alpha = data[(Math.floor(y) * maskWidth + Math.floor(x)) * 4 + 3];
      if (alpha > 145)
        points.push({ x: x - maskWidth / 2, y: y - maskHeight / 2 });
    }
  }

  return points;
}

export function createHeroTypography(p: P5, requestedEffect: string | null) {
  const effect =
    effects.find((name) => name === requestedEffect) ??
    openingEffects[Math.floor(Math.random() * openingEffects.length)];
  const output = p.drawingContext as CanvasRenderingContext2D;
  const tile = document.createElement("canvas");
  tile.width = tileWidth * tileDensity;
  tile.height = tileHeight * tileDensity;
  const context = tile.getContext("2d");
  if (!context) throw new Error("Unable to create the typography canvas");

  context.scale(tileDensity, tileDensity);
  context.font = wordFont;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.lineJoin = "round";
  let render: (phase: number) => void;

  switch (effect) {
    case "organic": {
      const letters = word.split("").map((character) => ({
        character,
        width: context.measureText(character).width,
      }));
      const wordWidth = letters.reduce(
        (width, letter) => width + letter.width,
        0
      );
      render = (phase) => {
        let x = -wordWidth / 2;
        const noiseX = 3 + Math.cos(phase) * 0.65;
        const noiseY = 3 + Math.sin(phase) * 0.65;
        context.strokeStyle = paper;
        context.lineWidth = 8;
        letters.forEach(({ character, width }, index) => {
          const drift = p.noise(noiseX, noiseY, index * 0.43) - 0.5;
          context.save();
          context.translate(x + width / 2, drift * 46);
          context.rotate(drift * 0.37);
          context.scale(1 + drift * 0.12, 1 + drift * 0.3);
          context.fillStyle = index % 3 === 1 ? blue : ink;
          context.strokeText(character, 0, 0);
          context.fillText(character, 0, 0);
          context.restore();
          x += width;
        });
      };
      break;
    }
    case "particle":
    case "ascii": {
      const mask = createWordMask();
      const points = mask
        ? sampleLetters(mask.context, effect === "particle" ? 4 : 8)
        : [];
      if (effect === "particle") {
        render = (phase) => {
          const spread = Math.pow((1 - Math.cos(phase)) / 2, 2);
          context.beginPath();
          for (const { x, y } of points) {
            const direction = Math.sin(x * 53.17 + y * 19.39) * 81;
            const px =
              x + spread * Math.cos(direction + phase) * (25 + Math.abs(y));
            const py = y + spread * Math.sin(direction + phase) * 42;
            context.moveTo(px + 1.55, py);
            context.arc(px, py, 1.55, 0, Math.PI * 2);
          }
          context.fillStyle = blue;
          context.fill();
        };
      } else {
        const characters = "+*ox#";
        render = (phase) => {
          context.font = "bold 9px monospace";
          for (const { x, y } of points) {
            const wave = Math.sin(phase + x * 0.04 + y * 0.08);
            const character = characters[Math.floor((wave + 1) * 2)];
            context.fillStyle = wave > 0.4 ? violet : ink;
            context.fillText(character, x, y + wave * 2.5);
          }
        };
      }
      break;
    }
    case "liquid": {
      const mask = createWordMask();
      render = (phase) => {
        if (!mask) return;

        for (let y = 0; y < maskHeight; y += 2) {
          const shift =
            Math.sin(y * 0.076 - phase) * 13 +
            Math.sin(y * 0.04 + phase * 2) * 5;
          context.drawImage(
            mask.canvas,
            0,
            y,
            maskWidth,
            2,
            shift - maskWidth / 2,
            y - maskHeight / 2,
            maskWidth,
            2
          );
        }
      };
      break;
    }
    case "contour":
      render = (phase) => {
        context.lineWidth = 1.7;
        for (let layer = 4; layer > 0; layer--) {
          const angle = phase + layer * 0.16;
          context.strokeStyle = layer % 2 ? violet : blue;
          context.strokeText(
            word,
            Math.cos(angle) * layer * 5,
            Math.sin(angle) * layer * 3.5
          );
        }
        context.lineWidth = 8;
        context.strokeStyle = paper;
        context.strokeText(word, 0, 0);
        context.fillStyle = paper;
        context.fillText(word, 0, 0);
        context.lineWidth = 2.6;
        context.strokeStyle = ink;
        context.strokeText(word, 0, 0);
      };
      break;
    case "3d":
      render = (phase) => {
        const yaw = Math.sin(phase + 0.55) * 0.7;
        const pitch = 0.27 + Math.sin(phase * 2) * 0.18;
        context.transform(Math.cos(yaw), Math.sin(yaw) * 0.15, 0, 1, 0, 0);
        context.fillStyle = coral;
        for (let layer = 18; layer > 0; layer--) {
          context.fillText(word, layer * Math.sin(yaw), layer * pitch);
        }
        context.lineWidth = 2.5;
        context.strokeStyle = paper;
        context.strokeText(word, 0, 0);
        context.fillStyle = ink;
        context.fillText(word, 0, 0);
      };
      break;
  }

  return {
    effect,
    draw(phase: number, horizontal: number, vertical: number) {
      if (!p.width || !p.height) return;
      p.clear();

      // Render the chosen effect once and use the same image for every repeat.
      context.clearRect(0, 0, tileWidth, tileHeight);
      context.save();
      context.translate(tileWidth / 2, tileHeight / 2);
      render(phase);
      context.restore();

      const width = Math.min(
        Math.max(p.width * 0.83, p.height * 0.56),
        p.height * 1.25
      );
      const height = (width * tileHeight) / tileWidth;
      const columnStep = width * 0.76;
      const rowStep = height * 0.47;
      const driftX = (horizontal * 0.14 + Math.sin(phase) * 0.07) * columnStep;
      const driftY = (vertical * 0.15 + Math.cos(phase) * 0.06) * rowStep;
      output.save();
      for (let row = -2; row <= Math.ceil(p.height / rowStep) + 1; row++) {
        const y = row * rowStep + driftY - height / 2;
        const offset = (row % 2 === 0 ? 0 : columnStep * 0.5) + driftX;
        output.globalAlpha = row % 2 === 0 ? 0.76 : 0.46;
        for (let x = offset - columnStep * 2; x < p.width; x += columnStep) {
          output.drawImage(
            tile,
            x - (width - columnStep) / 2,
            y,
            width,
            height
          );
        }
      }
      output.restore();
    },
  };
}
