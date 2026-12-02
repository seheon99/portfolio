import { createLetterPoints, ink, violet, word } from "./word-mask";

export function ascii(context: CanvasRenderingContext2D) {
  const points = createLetterPoints(8);

  return (phase: number) => {
    context.font = "bold 9px monospace";
    for (const { x, y } of points) {
      const wave = Math.sin(phase + x * 0.04 + y * 0.08);
      const character = word[Math.round(((wave + 1) / 2) * (word.length - 1))];
      context.fillStyle = wave > 0.4 ? violet : ink;
      context.fillText(character, x, y + wave * 2.5);
    }
  };
}
