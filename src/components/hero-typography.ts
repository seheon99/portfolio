import { letters } from "./hero-typography/letters";
import { liquid } from "./hero-typography/liquid";
import { organic } from "./hero-typography/organic";
import { particle } from "./hero-typography/particle";
import { pop } from "./hero-typography/pop";
import { ribbon } from "./hero-typography/ribbon";
import { textmode } from "./hero-typography/textmode";
import { wordFont } from "./hero-typography/word-mask";

import type P5 from "p5";

const effects = {
  organic,
  particle,
  liquid,
  pop,
  textmode,
  ribbon,
  letters,
};
export type HeroEffect = keyof typeof effects;
export const heroEffects = Object.keys(effects) as HeroEffect[];
export const heroEffectLabels: Record<HeroEffect, string> = {
  organic: "Organic",
  particle: "Particle",
  liquid: "Liquid",
  pop: "Pop",
  textmode: "Textmode",
  ribbon: "Ribbon",
  letters: "Letters",
};

export function isHeroEffect(value: string | null): value is HeroEffect {
  return heroEffects.some((name) => name === value);
}

const openingEffects = ["organic", "liquid", "pop"] as const;
const tileWidth = 520;
const tileHeight = 208;
const tileDensity = 2;

export function selectHeroEffect(requestedEffect: string | null) {
  return (
    heroEffects.find((name) => name === requestedEffect) ?? openingEffects[Math.floor(Math.random() * openingEffects.length)]
  );
}

export function createHeroTypography(
  p: P5,
  effect: HeroEffect,
  host: HTMLElement,
  signal: AbortSignal,
  onInput: () => void
) {
  if (effect === "liquid") {
    return { effect, draw: liquid(p, host, signal, onInput) };
  }
  if (effect === "pop") return { effect, draw: pop(p, signal) };
  if (effect === "ribbon") return { effect, draw: ribbon(p, signal) };
  if (effect === "textmode") return { effect, draw: textmode(p, signal) };
  if (effect === "letters") return { effect, draw: letters(p, signal) };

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
  const render = effects[effect](context, p);

  return {
    effect,
    draw(phase: number) {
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
      const driftX = Math.sin(phase) * columnStep * 0.07;
      const driftY = Math.cos(phase) * rowStep * 0.06;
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
