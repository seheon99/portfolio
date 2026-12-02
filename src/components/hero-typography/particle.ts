import { blue, createLetterPoints } from "./word-mask";

export function particle(context: CanvasRenderingContext2D) {
  const points = createLetterPoints(4);

  return (phase: number) => {
    const spread = Math.pow((1 - Math.cos(phase)) / 2, 2);
    context.beginPath();
    for (const { x, y } of points) {
      const direction = Math.sin(x * 53.17 + y * 19.39) * 81;
      const px = x + spread * Math.cos(direction + phase) * (25 + Math.abs(y));
      const py = y + spread * Math.sin(direction + phase) * 42;
      context.moveTo(px + 1.55, py);
      context.arc(px, py, 1.55, 0, Math.PI * 2);
    }
    context.fillStyle = blue;
    context.fill();
  };
}
