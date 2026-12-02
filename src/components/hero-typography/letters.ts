import { word } from "./word-mask";

import type P5 from "p5";

// Real extruded letter geometry from textToModel, twisted along its length and bent around a cylinder
// in the vertex hook. Both are rotations, so the same rotations carry the normals and lighting stays right.
const vertexDeclarations = `
uniform float uTime;
uniform float uTwist;
uniform float uBend;

vec3 twistX(vec3 v, float a) {
  return vec3(v.x, v.y * cos(a) - v.z * sin(a), v.y * sin(a) + v.z * cos(a));
}
vec3 rotateY(vec3 v, float a) {
  return vec3(v.x * cos(a) + v.z * sin(a), v.y, -v.x * sin(a) + v.z * cos(a));
}
`;

const getObjectInputs = `(Vertex inputs) {
  vec3 p = inputs.position;
  float a = p.x * uTwist + sin(uTime + p.x * 0.004) * 0.9;
  p = twistX(p, a);
  float theta = p.x / uBend;
  inputs.position = vec3(sin(theta) * (uBend + p.z), p.y, cos(theta) * (uBend + p.z) - uBend);
  inputs.normal = rotateY(twistX(inputs.normal, a), theta);
  return inputs;
}`;

export function letters(p: P5, signal: AbortSignal) {
  let mesh: ReturnType<P5["buildGeometry"]> | undefined;
  let wordWidth = 1;
  const material = p.baseMaterialShader().modify({
    vertexDeclarations,
    "Vertex getObjectInputs": getObjectInputs,
  });
  const pointer = { x: 0, y: 0 };
  const lean = { x: 0, y: 0 };
  window.addEventListener(
    "pointermove",
    (event) => {
      pointer.x = event.clientX / window.innerWidth - 0.5;
      pointer.y = event.clientY / window.innerHeight - 0.5;
    },
    { signal, passive: true }
  );

  void p
    .loadFont("/fonts/bagel-fat-one-seheon.ttf")
    .then((font) => {
      if (signal.aborted) return;
      // High sampleFactor gives dense contours, so the bend has vertices to work with.
      // Glyph contours scale with textSize, so set it before extruding.
      p.textSize(240);
      // The types demand width/height, but omitting them (no wrap box) is the documented call.
      mesh = font.textToModel(
        word,
        0,
        0,
        undefined as unknown as number,
        undefined as unknown as number,
        {
          sampleFactor: 3,
          extrude: 70,
        }
      );
      mesh.clearColors();
      const { min, max } = mesh.calculateBoundingBox();
      wordWidth = max.x - min.x;
      // Centre the word on the origin so the twist and bend are symmetric.
      const cx = (min.x + max.x) / 2;
      const cy = (min.y + max.y) / 2;
      const cz = (min.z + max.z) / 2;
      for (const v of mesh.vertices) {
        v.x -= cx;
        v.y -= cy;
        v.z -= cz;
      }
      p.redraw();
    })
    .catch((error: unknown) =>
      console.error("Unable to load letter font", error)
    );

  return (phase: number, still = false) => {
    if (!p.width || !p.height) return;
    p.background("#e7e5e4");
    if (!mesh) return;
    if (!still) {
      lean.x += (pointer.x - lean.x) * 0.04;
      lean.y += (pointer.y - lean.y) * 0.04;
    }

    p.noStroke();
    p.ambientLight(105);
    p.directionalLight(255, 255, 255, -0.4, 0.5, -1);
    p.directionalLight(80, 80, 80, 0.7, -0.3, -0.4);

    p.push();
    // Oversized: the word runs past both edges of the viewport.
    const s = (p.width * 1.15) / wordWidth;
    p.translate(0, 0, -p.width * 0.35);
    p.rotateX(0.25 + lean.y * 0.3);
    p.rotateY(-0.15 + lean.x * 0.4 + Math.sin(phase) * 0.12);
    p.rotateZ(-0.12);
    p.scale(s);
    p.shader(material);
    material.setUniform("uTime", phase);
    material.setUniform("uTwist", (Math.PI * 1.2) / wordWidth);
    material.setUniform("uBend", wordWidth * 0.55);
    p.fill("#d6d3d1");
    p.specularMaterial(70);
    p.shininess(30);
    p.model(mesh);
    p.pop();
  };
}
