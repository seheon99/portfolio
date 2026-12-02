import { blue, ink, paper, violet, word } from "./word-mask";

export function contour(context: CanvasRenderingContext2D) {
  return (phase: number) => {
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
}
