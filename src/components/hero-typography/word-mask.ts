export const word = "seheon";
const maskWidth = 460;
const maskHeight = 144;
export const wordFont = "900 104px system-ui";
export const paper = "#e7e5e4";
export const ink = "#26211f";
export const blue = "#2449e8";
export const violet = "#8a39c9";
export const coral = "#d8402a";

export function createLetterPoints(spacing: number) {
  const canvas = document.createElement("canvas");
  canvas.width = maskWidth;
  canvas.height = maskHeight;
  const context = canvas.getContext("2d");
  if (!context) return [];

  context.font = wordFont;
  context.textAlign = "center";
  context.textBaseline = "middle";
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
