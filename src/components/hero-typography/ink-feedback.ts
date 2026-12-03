const vertexSource = `#version 300 es
out vec2 uv;
void main() {
  uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}`;

const densitySource = `
float density(vec2 point) {
  // Store 16 bits across R and G so small diffusion steps survive quantization.
  return dot(texture(previousInk, point).rg, vec2(65280.0, 255.0)) / 65535.0;
}
`;

const simulationSource = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform highp sampler2D previousInk;
uniform highp sampler2D originalInk;
uniform vec2 viewport;
uniform vec2 texel;
uniform vec4 stroke;
uniform vec2 velocity;
uniform float radius;
uniform float delta;
uniform float diffusion;
uniform bool initialize;
${densitySource}

void main() {
  float original = texture(originalInk, uv).a;
  float ink = original;
  if (!initialize) {
    vec2 point = uv * viewport;
    vec2 path = stroke.zw - stroke.xy;
    float along = clamp(dot(point - stroke.xy, path) / max(dot(path, path), 1.0), 0.0, 1.0);
    float distanceToStroke = length(point - stroke.xy - along * path);
    float brush = 1.0 - smoothstep(0.0, radius, distanceToStroke);
    vec2 displacement = velocity * delta;
    displacement *= min(1.0, 90.0 / max(length(displacement), 1.0));
    vec2 back = uv - displacement * brush * brush / viewport;

    float center = density(back);
    vec2 spread = texel * (1.0 + brush);
    float adjacent = (
      density(back + vec2(spread.x, 0.0)) +
      density(back - vec2(spread.x, 0.0)) +
      density(back + vec2(0.0, spread.y)) +
      density(back - vec2(0.0, spread.y))
    ) * 0.25;
    ink = mix(center, adjacent, 1.0 - exp(-diffusion * delta * brush));
  }

  float encoded = floor(clamp(ink, 0.0, 1.0) * 65535.0 + 0.5);
  color = vec4(floor(encoded / 256.0) / 255.0, mod(encoded, 256.0) / 255.0, 0.0, 1.0);
}
`;

const displaySource = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform highp sampler2D previousInk;
${densitySource}

void main() {
  vec3 paper = vec3(240.0, 240.0, 236.0) / 255.0;
  vec3 ink = vec3(17.0, 17.0, 13.0) / 255.0;
  color = vec4(mix(paper, ink, density(uv)), 1.0);
}
`;

interface InkStep {
  delta: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  velocityX: number;
  velocityY: number;
  diffusion: number;
}

function createProgram(gl: WebGL2RenderingContext, fragmentSource: string) {
  const program = gl.createProgram();
  if (!program) throw new Error("Unable to allocate an ink shader program");

  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertexSource],
    [gl.FRAGMENT_SHADER, fragmentSource],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("Unable to allocate an ink shader");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    const compiled = gl.getShaderParameter(shader, gl.COMPILE_STATUS);
    if (compiled) gl.attachShader(program, shader);
    const error = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    if (!compiled) throw new Error(error ?? "Unable to compile the ink shader");
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(
      gl.getProgramInfoLog(program) ?? "Unable to link the ink shader"
    );
  }
  return program;
}

export function createInkFeedback(gl: WebGL2RenderingContext) {
  const simulation = createProgram(gl, simulationSource);
  const display = createProgram(gl, displaySource);
  const uniforms = Object.fromEntries(
    [
      "viewport",
      "texel",
      "stroke",
      "velocity",
      "radius",
      "delta",
      "diffusion",
      "initialize",
    ].map((name) => [name, gl.getUniformLocation(simulation, name)])
  );

  function createTexture() {
    const texture = gl.createTexture();
    if (!texture) throw new Error("Unable to allocate an ink texture");
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  }

  const original = createTexture();
  const buffers = [0, 1].map(() => {
    const texture = createTexture();
    const framebuffer = gl.createFramebuffer();
    if (!framebuffer) throw new Error("Unable to allocate an ink framebuffer");
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      texture,
      0
    );
    return { framebuffer, texture };
  });
  function setRadius(radius: number) {
    gl.useProgram(simulation);
    gl.uniform1f(uniforms.radius, radius);
  }
  let front = 0;
  let initialize = true;
  gl.disable(gl.DITHER);
  gl.useProgram(simulation);
  gl.uniform1i(gl.getUniformLocation(simulation, "originalInk"), 1);

  return {
    seed(source: HTMLCanvasElement) {
      gl.viewport(0, 0, source.width, source.height);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, original);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA8,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        source
      );

      gl.activeTexture(gl.TEXTURE0);
      for (const { framebuffer, texture } of buffers) {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA8,
          source.width,
          source.height,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          null
        );
        gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
        if (
          gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE
        ) {
          throw new Error("Unable to render into the ink framebuffer");
        }
      }

      gl.useProgram(simulation);
      gl.uniform2f(uniforms.texel, 1 / source.width, 1 / source.height);
    },
    setViewport(width: number, height: number) {
      gl.useProgram(simulation);
      gl.uniform2f(uniforms.viewport, width, height);
      setRadius(Math.min(170, Math.max(28, Math.min(width, height) * 0.16)));
    },
    setRadius,
    step(step: InkStep) {
      gl.useProgram(simulation);
      gl.uniform4f(uniforms.stroke, step.fromX, step.fromY, step.toX, step.toY);
      gl.uniform2f(uniforms.velocity, step.velocityX, step.velocityY);
      gl.uniform1f(uniforms.delta, step.delta);
      gl.uniform1f(uniforms.diffusion, step.diffusion);

      function advance() {
        const next = 1 - front;
        gl.bindFramebuffer(gl.FRAMEBUFFER, buffers[next].framebuffer);
        gl.bindTexture(gl.TEXTURE_2D, buffers[front].texture);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        front = next;
      }

      if (initialize) {
        gl.uniform1i(uniforms.initialize, 1);
        advance();
        initialize = false;
        gl.uniform1i(uniforms.initialize, 0);
      }
      advance();
    },
    present() {
      gl.useProgram(display);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, buffers[front].texture);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      buffers.forEach(({ framebuffer, texture }) => {
        gl.deleteFramebuffer(framebuffer);
        gl.deleteTexture(texture);
      });
      gl.deleteTexture(original);
      gl.deleteProgram(simulation);
      gl.deleteProgram(display);
    },
  };
}
