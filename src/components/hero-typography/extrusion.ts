import { coral, ink, paper, word } from "./word-mask";

export function extrusion(context: CanvasRenderingContext2D) {
  return (phase: number) => {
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
}
