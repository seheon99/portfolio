import { blue, ink, paper, word } from "./word-mask";

import type P5 from "p5";

export async function loadOrganicFont() {
  const face = new FontFace(
    "Cormorant Garamond",
    'url("/fonts/cormorant-garamond-light-seheon.woff2")',
    { weight: "300" }
  );
  await face.load();
  document.fonts.add(face);
}

export function organic(context: CanvasRenderingContext2D, p: P5) {
  context.font = '300 104px "Cormorant Garamond", Georgia, serif';
  const letters = word.split("").map((character) => ({
    character,
    width: context.measureText(character).width,
  }));
  const wordWidth = letters.reduce((width, letter) => width + letter.width, 0);

  return (phase: number) => {
    let x = -wordWidth / 2;
    const noiseX = 3 + Math.cos(phase) * 0.65;
    const noiseY = 3 + Math.sin(phase) * 0.65;
    context.strokeStyle = paper;
    context.lineWidth = 8;

    letters.forEach(({ character, width }, index) => {
      const drift = p.noise(noiseX, noiseY, index * 0.43) - 0.5;
      const wave = phase - index * 0.48;
      const lift = Math.sin(wave);
      context.save();
      context.translate(x + width / 2, lift * 11 + drift * 12);
      context.rotate(Math.cos(wave) * 0.08 + drift * 0.12);
      context.scale(1, 1 + lift * 0.09);
      context.fillStyle = index % 3 === 1 ? blue : ink;
      context.strokeText(character, 0, 0);
      context.fillText(character, 0, 0);
      context.restore();
      x += width;
    });
  };
}
