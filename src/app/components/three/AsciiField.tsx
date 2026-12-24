"use client";

import { useEffect, useRef } from "react";

interface Props {
  className?: string;
  /** Draw one still frame instead of animating. */
  still: boolean;
  onFailure?: () => void;
}

/** Sixteen glyphs, lightest to heaviest. */
const GLYPHS = " .·:-~=+<*{x%#&@";
const CELL_WIDTH = 10;
const CELL_HEIGHT = 18;
const FRAME_MS = 1000 / 30;

/** A tap sends out one of these outlines, drawn by `outline` in the shader. */
const SHAPES = ["heart", "paw", "spark", "ring"] as const;
const MAX_TAPS = 4;
const TAP_SECONDS = 2.2;

const VERTEX = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

const FRAGMENT = `
precision highp float;
uniform vec2 uSize;
uniform vec2 uCell;
uniform float uRatio;
uniform float uTime;
uniform vec3 uPointer;
uniform vec4 uCalm;
uniform sampler2D uGlyphs;
uniform vec4 uTaps[${MAX_TAPS}];

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float layered(vec2 p) {
  return noise(p) * 0.55 + noise(p * 2.1 + 7.3) * 0.3 + noise(p * 4.3 + 1.7) * 0.15;
}

float squared(vec2 v) { return dot(v, v); }

// Distance to the edge of a shape about one unit across, y pointing up.
float outline(vec2 q, float shape) {
  if (shape < 0.5) {
    q = vec2(abs(q.x), q.y + 0.55);
    if (q.x + q.y > 1.0) return length(q - vec2(0.25, 0.75)) - 0.3536;
    return sqrt(min(squared(q - vec2(0.0, 1.0)), squared(q - 0.5 * max(q.x + q.y, 0.0))))
      * sign(q.x - q.y);
  }
  if (shape < 1.5) {
    q.x = abs(q.x);
    float pad = length((q - vec2(0.0, -0.36)) * vec2(0.82, 1.0)) - 0.32;
    float inner = length(q - vec2(0.24, 0.42)) - 0.17;
    float outer = length(q - vec2(0.68, 0.08)) - 0.17;
    return min(pad, min(inner, outer));
  }
  if (shape < 2.5) {
    float reach = sqrt(abs(q.x)) + sqrt(abs(q.y));
    return (reach * reach - 0.8) * 0.4;
  }
  return length(q) - 0.55;
}

// x: how bright the outlines are here. y: how much of the field they clear.
vec2 taps(vec2 center) {
  vec2 result = vec2(0.0);
  for (int i = 0; i < ${MAX_TAPS}; i++) {
    vec4 tap = uTaps[i];
    if (tap.z < 0.0) continue;
    vec2 offset = (center - tap.xy) * vec2(1.0, -1.0);
    float life = tap.z / ${TAP_SECONDS.toFixed(1)};
    float size = 90.0 + 290.0 * (1.0 - (1.0 - life) * (1.0 - life));
    float fade = 1.0 - smoothstep(0.3, 1.0, life);
    float edge = outline(offset / size, tap.w) * size;
    float echo = outline(offset / (size * 0.5), tap.w) * size * 0.5;
    result.x += exp(-edge * edge / 130.0) * fade;
    result.x += exp(-echo * echo / 90.0) * fade * (tap.w == 1.0 ? 0.0 : 0.3);
    result.y = max(result.y, (1.0 - smoothstep(0.0, 45.0, edge)) * fade);
  }
  return result;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uSize.y * uRatio - gl_FragCoord.y) / uRatio;
  vec2 cell = floor(px / uCell);
  vec2 inCell = fract(px / uCell);
  vec2 center = (cell + 0.5) * uCell;
  vec2 p = center / 260.0;

  float drift = uTime * 0.035;
  vec2 bend = vec2(layered(p + drift), layered(p + 5.2 - drift));
  float field = smoothstep(0.3, 0.8, layered(p * 1.1 + bend * 1.4 + vec2(drift, 0.0)));

  float gust = noise(vec2(p.x * 0.7 - uTime * 0.15 + bend.y * 1.6, p.y * 1.9 + bend.x));
  float wind = smoothstep(0.62, 0.92, gust);

  float reach = distance(center, uPointer.xy);
  float touch = uPointer.z * exp(-reach * reach / 16000.0);

  float level = field * 0.5 + wind * 0.4 + touch * 0.16;
  level += (hash(cell + floor(uTime * 0.8 + hash(cell) * 9.0)) - 0.5) * 0.12 * level;

  float fromText = length((center - uCalm.xy) / uCalm.zw);
  float clear = smoothstep(0.75, 1.5, fromText);
  vec2 tapped = taps(center);
  level *= mix(0.06, 1.0, clear) * (1.0 - 0.85 * tapped.y);
  level += tapped.x * mix(0.4, 0.85, clear);
  level *= mix(0.35, 1.0, smoothstep(50.0, 120.0, center.y));
  level *= 1.0 - smoothstep(0.78, 1.0, center.y / uSize.y);
  level = clamp(level, 0.0, 1.0);

  float index = floor(level * 15.99);
  float ink = texture2D(uGlyphs, vec2((index + inCell.x) / 16.0, inCell.y)).a;

  vec3 deep = vec3(0.16, 0.24, 0.62);
  vec3 bright = vec3(0.56, 0.67, 1.0);
  vec3 color = mix(deep, bright, smoothstep(0.1, 0.75, level));
  float alpha = ink * mix(0.35, 0.95, level);
  gl_FragColor = vec4(color * alpha, alpha);
}
`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

function drawGlyphs(ratio: number) {
  const sheet = document.createElement("canvas");
  const width = Math.round(CELL_WIDTH * ratio);
  const height = Math.round(CELL_HEIGHT * ratio);
  sheet.width = width * GLYPHS.length;
  sheet.height = height;
  const context = sheet.getContext("2d");
  if (!context) return null;
  context.fillStyle = "#fff";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = `${Math.round(14 * ratio)}px ui-monospace, Menlo, Consolas, monospace`;
  Array.from(GLYPHS).forEach((glyph, index) =>
    context.fillText(glyph, (index + 0.5) * width, height / 2),
  );
  return sheet;
}

export default function AsciiField({ className, still, onFailure }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      depth: false,
      powerPreference: "low-power",
    });
    const vertex = gl && compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fragment = gl && compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    const program = gl?.createProgram();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const glyphs = drawGlyphs(ratio);
    if (!gl || !vertex || !fragment || !program || !glyphs) {
      onFailure?.();
      return;
    }

    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      onFailure?.();
      return;
    }
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    const position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, glyphs);
    for (const [name, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ]) {
      gl.texParameteri(gl.TEXTURE_2D, name, value);
    }

    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const uTime = uniform("uTime");
    const uPointer = uniform("uPointer");
    const uSize = uniform("uSize");
    const uCalm = uniform("uCalm");
    const uTaps = uniform("uTaps");
    gl.uniform2f(uniform("uCell"), CELL_WIDTH, CELL_HEIGHT);
    gl.uniform1f(uniform("uRatio"), ratio);

    const pointer = { x: 0, y: 0, strength: 0, target: 0 };
    const taps = Array.from({ length: MAX_TAPS }, () => ({
      x: 0,
      y: 0,
      age: -1,
      shape: 0,
    }));
    let nextTap = 0;
    let shape = 0;
    let frame = 0;
    let drawnAt = 0;
    let elapsed = 12;
    let onScreen = true;

    const draw = () => {
      gl.uniform1f(uTime, elapsed);
      gl.uniform3f(uPointer, pointer.x, pointer.y, pointer.strength);
      gl.uniform4fv(
        uTaps,
        taps.flatMap((tap) => [tap.x, tap.y, tap.age, tap.shape]),
      );
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const measure = () => {
      const box = host.getBoundingClientRect();
      const text = host
        .querySelector("[data-calm-zone]")
        ?.getBoundingClientRect();
      canvas.width = Math.round(box.width * ratio);
      canvas.height = Math.round(box.height * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uSize, box.width, box.height);
      gl.uniform4f(
        uCalm,
        text ? text.left - box.left + text.width / 2 : box.width / 2,
        text ? text.top - box.top + text.height / 2 : box.height / 2,
        Math.min(box.width * 0.42, 560),
        text ? text.height * 0.62 : box.height * 0.3,
      );
      draw();
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const passed = now - drawnAt;
      if (passed < FRAME_MS) return;
      drawnAt = now;
      const seconds = Math.min(passed, 100) / 1000;
      elapsed += seconds;
      for (const tap of taps) {
        if (tap.age >= 0) tap.age += seconds;
        if (tap.age > TAP_SECONDS) tap.age = -1;
      }
      pointer.strength += (pointer.target - pointer.strength) * 0.08;
      draw();
    };

    const sync = () => {
      cancelAnimationFrame(frame);
      if (!still && onScreen && !document.hidden) {
        drawnAt = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    const movePointer = (event: PointerEvent) => {
      const box = host.getBoundingClientRect();
      pointer.x = event.clientX - box.left;
      pointer.y = event.clientY - box.top;
      pointer.target = 1;
    };
    const releasePointer = () => {
      pointer.target = 0;
    };
    const sendRipple = (event: MouseEvent) => {
      if ((event.target as Element).closest("a, button")) return;
      const box = host.getBoundingClientRect();
      taps[nextTap] = {
        x: event.clientX - box.left,
        y: event.clientY - box.top,
        age: 0,
        shape,
      };
      nextTap = (nextTap + 1) % MAX_TAPS;
      // Any shape but the one just sent.
      shape =
        (shape + 1 + Math.floor(Math.random() * (SHAPES.length - 1))) %
        SHAPES.length;
    };
    const handleLoss = (event: Event) => {
      event.preventDefault();
      cancelAnimationFrame(frame);
      onFailure?.();
    };

    const resize = new ResizeObserver(measure);
    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    resize.observe(host);
    visibility.observe(host);
    document.addEventListener("visibilitychange", sync);
    canvas.addEventListener("webglcontextlost", handleLoss);
    if (!still) {
      host.addEventListener("pointermove", movePointer);
      host.addEventListener("pointerleave", releasePointer);
      host.addEventListener("click", sendRipple);
    }
    measure();

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      visibility.disconnect();
      document.removeEventListener("visibilitychange", sync);
      canvas.removeEventListener("webglcontextlost", handleLoss);
      host.removeEventListener("pointermove", movePointer);
      host.removeEventListener("pointerleave", releasePointer);
      host.removeEventListener("click", sendRipple);
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    };
  }, [still, onFailure]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
