import { word } from "./word-mask";

import type P5 from "p5";

const lengthSegments = 720;
const widthSegments = 8;
const tileRepeats = 12; // whole tiles around the loop keep the texture seam invisible
const twistTurns = 3; // whole turns so the closed ribbon meets itself

// The mesh stores only (u, v); the vertex hook turns them into a twisted ribbon around a (2,3) torus knot
// and derives normals from the analytic surface, so lighting stays correct while it moves.
const vertexDeclarations = `
uniform float uTime;
uniform float uScroll;
uniform float uRadius;
uniform float uWidth;

vec3 knot(float t) {
  float r = uRadius * (0.62 + 0.3 * cos(3.0 * t));
  return vec3(r * cos(2.0 * t), r * sin(2.0 * t), uRadius * 0.45 * sin(3.0 * t));
}

vec3 ribbon(float u, float v) {
  float t = u * 6.2831853;
  vec3 c = knot(t);
  vec3 tangent = normalize(knot(t + 0.001) - knot(t - 0.001));
  vec3 normal = normalize(cross(tangent, cross(normalize(c), tangent)));
  vec3 binormal = cross(tangent, normal);
  float twist = t * ${twistTurns}.0 + uTime;
  return c + (cos(twist) * normal + sin(twist) * binormal) * v * uWidth;
}
`;

const getObjectInputs = `(Vertex inputs) {
  float u = inputs.position.x;
  float v = inputs.position.y;
  vec3 p = ribbon(u, v);
  vec3 du = ribbon(u + 0.0005, v) - p;
  vec3 dv = ribbon(u, v + 0.01) - p;
  inputs.position = p;
  inputs.normal = normalize(cross(du, dv));
  inputs.texCoord = vec2(u * ${tileRepeats}.0 - uScroll, v + 0.5);
  return inputs;
}`;

function wordTile(p: P5) {
  const tile = p.createGraphics(1024, 256);
  const context = tile.drawingContext as CanvasRenderingContext2D;
  context.fillStyle = "#d6d3d1";
  context.fillRect(0, 0, 1024, 256);
  context.fillStyle = "#1c1917";
  context.font = "900 196px system-ui";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(word, 512, 136, 960);
  return tile;
}

function ribbonMesh(p: P5) {
  return p.buildGeometry(() => {
    p.beginShape(p.TRIANGLES);
    for (let i = 0; i < lengthSegments; i++) {
      for (let j = 0; j < widthSegments; j++) {
        const u0 = i / lengthSegments;
        const u1 = (i + 1) / lengthSegments;
        const v0 = j / widthSegments - 0.5;
        const v1 = (j + 1) / widthSegments - 0.5;
        for (const [u, v] of [
          [u0, v0],
          [u1, v0],
          [u1, v1],
          [u0, v0],
          [u1, v1],
          [u0, v1],
        ]) {
          p.vertex(u, v, 0);
        }
      }
    }
    p.endShape();
  });
}

export function ribbon(p: P5, signal: AbortSignal) {
  const tile = wordTile(p);
  // p5 does not always release offscreen graphics with the sketch; drop it when the effect is swapped out.
  signal.addEventListener("abort", () => tile.remove(), { once: true });
  const mesh = ribbonMesh(p);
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

  return (phase: number, still = false) => {
    if (!p.width || !p.height) return;
    if (!still) {
      lean.x += (pointer.x - lean.x) * 0.04;
      lean.y += (pointer.y - lean.y) * 0.04;
    }
    const radius = Math.max(p.width, p.height) * 0.62;

    p.background("#e7e5e4");
    p.noStroke();
    p.textureWrap(p.REPEAT, p.CLAMP);
    p.ambientLight(120);
    p.directionalLight(255, 255, 255, -0.35, 0.45, -1);
    p.directionalLight(70, 70, 70, 0.6, -0.4, -0.3);

    p.push();
    // Keep the nearest loops in front of the camera's near plane.
    p.translate(0, 0, -radius * 0.3);
    // Camera parallax: tilt the whole sculpture slightly against the pointer.
    p.rotateX(0.55 + lean.y * 0.25 + Math.sin(phase) * 0.08);
    p.rotateY(-0.2 + lean.x * 0.35);
    p.rotateZ(still ? 0.4 : p.millis() * 0.00004);
    p.shader(material);
    material.setUniform("uTime", phase);
    material.setUniform("uScroll", (phase / (Math.PI * 2)) * 2);
    material.setUniform("uRadius", radius);
    material.setUniform("uWidth", radius * 0.24);
    p.texture(tile);
    p.specularMaterial(60);
    p.shininess(24);
    p.model(mesh);
    p.pop();
  };
}
