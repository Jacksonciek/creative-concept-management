/**
 * Draws the flowing light strands (owner points 9 and 13, frames garis/ and
 * ccm-background-line/): a bundle that grows down the page with the scroll (its tips sit a little above the bottom
 * of the screen), rushes in from the top right, pinches to a bright point
 * near the centre, fans out to the bottom right and then snakes down the whole page.
 *
 * The strands run on unchanged past the dark bands, which simply cover them (owner request of
 * 2026-12-18: no spreading). At the end they gather into one line that runs into a heading and
 * stops (`uStop`).
 *
 * One WebGL context serves every LineField on the page; each field gets its frame as
 * an ImageBitmap (handed over without a copy), so the bands of the page never run into the browser's WebGL context limit.
 * The bundle lives in page space (y in screens since the start), so neighbouring fields line up.
 */

const VERT = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec2 uRes;
uniform float uY;     // page position of the top edge, in screens
uniform float uTime;
uniform float uGrow;  // 0..1: how far the bundle has rushed in
uniform float uDark;  // 1 on dark bands, 0 on white
uniform float uLead;  // how far below the top edge the strands have grown, in screens
// Where the strands end by drawing a heading: (top, bottom, half width, strength), screen space.
uniform vec4 uStop;
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n = i.x + i.y * 57.0;
  return mix(mix(hash(n), hash(n + 1.0), f.x), mix(hash(n + 57.0), hash(n + 58.0), f.x), f.y);
}
const float PINCH = 0.56;
// Centre of the bundle across the screen (0..1) at page position y.
float centre(float y) {
  float d = y - PINCH;
  float first = 0.43 + 1.15 * pow(abs(d), 1.25);
  float snake = 0.5 + 0.46 * sin(d * 2.3 - 0.6) + 0.1 * sin(d * 0.9);
  return mix(first, snake, smoothstep(0.35, 1.5, abs(d)));
}
float halfWidth(float y) {
  float d = abs(y - PINCH);
  float w = mix(0.006, 0.17, smoothstep(0.0, 0.62, d));
  return w * mix(1.0, 0.62 + 0.38 * sin(y * 1.7), smoothstep(0.6, 1.6, d));
}
vec3 tint(float h, float dark) {
  if (dark > 0.5) return mix(mix(vec3(0.0, 0.3, 1.0), vec3(0.0, 0.64, 1.0), smoothstep(0.1, 0.55, h)), vec3(0.45, 0.95, 1.0), smoothstep(0.7, 1.0, h));
  return mix(vec3(0.0, 0.36, 1.0), vec3(0.0, 0.68, 1.0), h);
}
void main() {
  // The strands fill the first screen, then grow down the page with the scroll: their tips sit
  // uLead below the top edge.
  float front = mix(-0.15, max(uY + uLead, 1.0), uGrow);
  vec2 uv = vec2(gl_FragCoord.x / uRes.x, 1.0 - gl_FragCoord.y / uRes.y);
  float aspect = uRes.x / uRes.y;
  float y = uv.y + uY;
  // How much of the strands is still seen.
  float fade = 1.0;
  // The heading the strands run into (owner request of 2026-12-18): above it the whole bundle
  // gathers into one single line, which runs down to the middle of the heading and ends there;
  // the heading then forms out of that line (globals.css, .line-ink).
  float into = 0.0;
  if (uStop.z > 0.0) {
    float mid = mix(uStop.x, uStop.y, 0.5);
    into = smoothstep(uStop.x - 1.0, uStop.x - 0.2, uv.y);
    fade *= 1.0 - smoothstep(mid - 0.015, mid, uv.y);
    fade *= uStop.w;
  }
  float c = mix(centre(y), 0.5, into);
  float slope = (mix(centre(y + 0.01), 0.5, into) - c) / 0.01 * aspect;
  float w = mix(halfWidth(y), 0.0022, into);
  float dense = 1.0 + into * 1.2;
  float dk = uDark;
  // Distance across the bundle, measured square to its direction.
  float u = (uv.x - c) / (w * sqrt(1.0 + slope * slope * 0.35));
  vec3 col = vec3(0.0);
  float a = 0.0;
  for (int k = 0; k < 2; k++) {
    float fk = float(k);
    float bend = (noise(vec2(y * 1.1 + fk * 9.0, u * 0.6 + 4.0 * fk + uTime * 0.09)) - 0.5) * 0.7;
    float n = (u + bend) * (9.0 + fk * 7.0) * dense;
    float id = floor(n);
    float f = abs(fract(n) - 0.5);
    float aa = fwidth(n);
    float h = hash(id + fk * 31.0);
    float line = 1.0 - smoothstep(0.02 + 0.05 * h, 0.02 + 0.05 * h + max(aa * 1.4, 0.001), f);
    line = mix(line, 0.28, smoothstep(0.35, 0.9, aa));
    // Pulses of light run along each strand.
    float run = 0.2 + 0.8 * smoothstep(0.4, 0.85, noise(vec2(y * 1.4 - uTime * (0.16 + 0.24 * h), id * 3.7 + fk * 50.0)));
    // Each strand ends at its own tip near the front, which glows a little.
    float tip = front + (hash(id * 1.7 + fk * 13.0) - 0.5) * 0.22;
    float reach = tip - y;
    float grown = smoothstep(0.0, 0.05, reach);
    float head = exp(-reach * reach * 900.0) * step(0.0, reach) * 1.6;
    float e = line * run * exp(-u * u * 1.5) * (0.45 + 0.55 * h) * grown + line * head * exp(-u * u * 1.5);
    col += tint(h, dk) * e;
    a += e;
  }
  float body = smoothstep(-0.02, 0.18, front - y);
  float halo = exp(-u * u * 1.1) * body;
  float near = exp(-pow((y - PINCH) * 2.6, 2.0));
  vec2 pd = vec2((uv.x - centre(PINCH)) * aspect, y - PINCH);
  float flare = body * near * 0.02 / (dot(pd, pd) * 9.0 + 0.012);
  col += tint(0.45, dk) * halo * (0.16 + 0.35 * near) + vec3(0.55, 0.9, 1.0) * flare;
  a += halo * (0.16 + 0.35 * near) + flare;
  // Fine dust in the air near the bundle.
  vec2 g = floor(vec2(uv.x * aspect, y) * 46.0);
  vec2 gp = fract(vec2(uv.x * aspect, y) * 46.0) - 0.5;
  float dh = hash(g.x + g.y * 91.0);
  float dust = step(0.985, dh) * smoothstep(0.1, 0.0, length(gp)) * exp(-u * u * 0.12) * (0.5 + 0.5 * sin(uTime * 1.4 + dh * 900.0)) * body;
  col += tint(0.9, dk) * dust;
  a += dust * 0.8;
  // The gathered line burns brighter than the loose strands.
  col *= fade * (1.0 + into * 2.5);
  a *= fade * (1.0 + into * 2.5);
  if (uDark > 0.5) {
    col = min(col, vec3(1.0));
    float m = max(col.r, max(col.g, col.b));
    gl_FragColor = vec4(col, m);
  } else {
    a = min(a * 0.62, 0.8);
    vec3 light = min(col / max(0.001, max(col.r, max(col.g, col.b))), 1.0) * a;
    gl_FragColor = vec4(light, a);
  }
}`;

export type LineFrame = {
  width: number;
  height: number;
  y: number;
  time: number;
  grow: number;
  dark: boolean;
  lead: number;
  /** The heading the strands end in: [top, bottom, half width, strength], or null. */
  stop: number[] | null;
};

type Renderer = { draw(f: LineFrame): ImageBitmap | null };
let shared: Renderer | null | undefined;

/** The shared renderer, or null when WebGL is unavailable (the page then has no strands). */
export function lineRenderer(): Renderer | null {
  if (shared !== undefined) return shared;
  shared = null;
  if (typeof OffscreenCanvas === "undefined") return shared;
  const canvas = new OffscreenCanvas(1, 1);
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl || !gl.getExtension("OES_standard_derivatives")) return shared;
  const shader = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  // Where the browser compiles in parallel (KHR_parallel_shader_compile), wait for it instead of
  // blocking the page on the link status: until then draw() returns null and nothing is drawn.
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  let ready = false;
  let broken = false;
  const setup = () => {
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn("[lines]", gl.getProgramInfoLog(prog));
      broken = true;
      return;
    }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    at = { res: u("uRes"), y: u("uY"), time: u("uTime"), grow: u("uGrow"), dark: u("uDark"), lead: u("uLead"), stop: u("uStop") };
    ready = true;
    // One tiny draw now, so the GPU finishes the shader here rather than with a stall in the
    // middle of a scroll, where the strands are first seen.
    shared?.draw({ width: 2, height: 2, y: 0, time: 0, grow: 1, dark: false, lead: 1, stop: null })?.close();
  };
  let at: Record<"res" | "y" | "time" | "grow" | "dark" | "lead" | "stop", WebGLUniformLocation | null>;
  if (parallel) {
    const poll = () => {
      if (gl.getProgramParameter(prog, parallel.COMPLETION_STATUS_KHR)) setup();
      else setTimeout(poll, 50);
    };
    poll();
  } else setup();
  if (broken) return shared;
  shared = {
    draw(f) {
      if (!ready || broken) return null;
      if (canvas.width !== f.width || canvas.height !== f.height) {
        canvas.width = f.width;
        canvas.height = f.height;
      }
      gl.viewport(0, 0, f.width, f.height);
      gl.uniform2f(at.res, f.width, f.height);
      gl.uniform1f(at.y, f.y);
      gl.uniform1f(at.time, f.time);
      gl.uniform1f(at.grow, f.grow);
      gl.uniform1f(at.dark, f.dark ? 1 : 0);
      gl.uniform1f(at.lead, f.lead);
      gl.uniform4fv(at.stop, new Float32Array(f.stop ?? [0, 0, 0, 0]));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return canvas.transferToImageBitmap();
    },
  };
  return shared;
}
