import * as THREE from "three";
import { FLOW_GLSL } from "./flow-glsl";
import { DISSOLVE_SCATTER, DISSOLVE_SWEEP } from "./intro-corridor";

/**
 * Background of the upcoming-event screen (owner points 5 and 8, frames bg/001-055, ref.
 * propagande.studio) and its particles (frames intro/049-056).
 *
 * Background: large, soft, grainy shapes of light (flow-glsl.ts) that drift by themselves. The
 * pointer leaves a trail (a decaying texture, painted along the pointer's path) that swaps light
 * and dark under it, with a bright rim, and breaks up into grain as it fades, as on the reference.
 *
 * Particles: sampled from the logo card (intro-corridor.ts). `setProgress(k)` is scroll-driven
 * and reversible: at 0 they sit on the card, at 1 they sit on the cells of the booth card
 * (`setTarget`, matrix-card.ts, frames intro/049-054) and fade as that card shows.
 * Works in screen pixels (y down).
 */

// Enough to give every cell of the booth card a particle (matrix-card.ts, MAX_CELLS).
const COUNT = 5000;

const vertexQuad = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// Trail pass: previous trail, decayed, plus a soft stroke from the last pointer position to the
// current one.
const fragmentTrail = /* glsl */ `
precision highp float;
uniform sampler2D uPrev;
uniform vec2 uA;
uniform vec2 uB;
uniform float uAspect;
uniform float uStrength;
uniform float uDecay;
varying vec2 vUv;
float seg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}
void main() {
  vec2 s = vec2(uAspect, 1.0);
  float v = texture2D(uPrev, vUv).r * uDecay;
  float d = seg(vUv * s, uA * s, uB * s);
  v = max(v, exp(-d * d / 0.0034) * uStrength);
  gl_FragColor = vec4(v, 0.0, 0.0, 1.0);
}`;

const fragmentBg = /* glsl */ `
precision highp float;
uniform float uTime;
uniform float uAlpha;
uniform vec2 uRes;
uniform sampler2D uTrail;
uniform vec2 uTexel;
varying vec2 vUv;
${FLOW_GLSL}
void main() {
  // The trail's slope bends the light under it.
  float tr = texture2D(uTrail, vUv).r;
  vec2 grad = vec2(
    texture2D(uTrail, vUv + vec2(uTexel.x, 0.0)).r - texture2D(uTrail, vUv - vec2(uTexel.x, 0.0)).r,
    texture2D(uTrail, vUv + vec2(0.0, uTexel.y)).r - texture2D(uTrail, vUv - vec2(0.0, uTexel.y)).r);
  vec2 p = vec2(vUv.x * uRes.x / uRes.y, vUv.y) + grad * 0.9;
  float v = flowField(p, uTime * 0.035);
  // Keep the text side calm and let the light gather on the right, behind the booth.
  v *= mix(0.5, 0.95, smoothstep(0.2, 0.8, vUv.x));
  // Under the trail light turns dark and dark turns blue; the noise frays the older end.
  float fray = (flowFbm(vUv * uRes / 26.0) - 0.45) * 0.45 * (1.0 - tr) + (flowHash(vUv * uRes) - 0.5) * 0.3 * (1.0 - tr);
  float inside = smoothstep(0.16, 0.4, tr + fray * smoothstep(0.02, 0.2, tr));
  v = mix(v, 0.5 - 0.46 * smoothstep(0.1, 0.55, v), inside * 0.95);
  v += inside * (1.0 - inside) * 1.5 * smoothstep(0.1, 0.5, tr);
  vec3 col = flowGrain(flowRamp(clamp(v, 0.0, 0.94)), vUv * uRes, v, uTime);
  // The bottom settles into the plain dark base, where the next part of the page starts.
  col = mix(vec3(0.008, 0.047, 0.075), col, smoothstep(0.0, 0.3, vUv.y));
  gl_FragColor = vec4(col, uAlpha);
}`;

const vertexPts = /* glsl */ `
attribute vec3 aColor;
attribute float aAlpha;
attribute float aSize;
varying vec3 vColor;
varying float vAlpha;
varying float vSquare;
void main() {
  vColor = aColor;
  vAlpha = aAlpha;
  // Round grains in flight; square tiles once they have grown into the booth card's cells.
  vSquare = smoothstep(3.0, 6.0, aSize);
  gl_PointSize = aSize;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const fragmentPts = /* glsl */ `
precision mediump float;
varying vec3 vColor;
varying float vAlpha;
varying float vSquare;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float round_ = dot(c, c) - 0.25;
  float square = max(abs(c.x), abs(c.y)) - 0.46;
  if (mix(round_, square, vSquare) > 0.0) discard;
  gl_FragColor = vec4(vColor, vAlpha);
}`;

export type BrandField = {
  /** Card points (x, y) and colours (r, g, b) the particles start from. */
  setSource(points: Float32Array, colors: Float32Array): void;
  /** Cell points and colours the particles settle on at progress 1 (the matrix card). */
  setTarget(points: Float32Array, colors: Float32Array, cell: number): void;
  /** 0 = particles on the card, background hidden; 1 = settled on the booth card. */
  setProgress(k: number): void;
  dispose(): void;
};

/** How long (in dissolve progress) a particle takes from the card to its cell. */
const FLIGHT = 0.36;

const smooth = (a: number, b: number, t: number) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function createBrandField(canvas: HTMLCanvasElement, { animate }: { animate: boolean }): BrandField {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, premultipliedAlpha: false, powerPreference: "high-performance" });
  // The field is soft and grainy, so it renders at CSS-pixel resolution to stay cheap.
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);

  const quad = new THREE.PlaneGeometry(2, 2);
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // Pointer trail at quarter resolution, ping-ponged between two targets.
  const rtOpts = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  let rtA = new THREE.WebGLRenderTarget(1, 1, rtOpts);
  let rtB = new THREE.WebGLRenderTarget(1, 1, rtOpts);
  const trailMat = new THREE.ShaderMaterial({
    vertexShader: vertexQuad,
    fragmentShader: fragmentTrail,
    depthTest: false,
    uniforms: {
      uPrev: { value: rtA.texture },
      uA: { value: new THREE.Vector2(-9, -9) },
      uB: { value: new THREE.Vector2(-9, -9) },
      uAspect: { value: 1 },
      uStrength: { value: 0 },
      uDecay: { value: 0.982 },
    },
  });
  const trailScene = new THREE.Scene();
  const trailQuad = new THREE.Mesh(quad, trailMat);
  trailQuad.frustumCulled = false;
  trailScene.add(trailQuad);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 0, 1, -10, 10);
  const bgMat = new THREE.ShaderMaterial({
    vertexShader: vertexQuad,
    fragmentShader: fragmentBg,
    depthTest: false,
    transparent: true,
    blending: THREE.NoBlending,
    uniforms: {
      uTime: { value: 0 },
      uAlpha: { value: 0 },
      uRes: { value: new THREE.Vector2(1, 1) },
      uTrail: { value: rtB.texture },
      uTexel: { value: new THREE.Vector2(1, 1) },
    },
  });
  const bg = new THREE.Mesh(quad, bgMat);
  bg.frustumCulled = false;
  bg.renderOrder = -1;
  scene.add(bg);

  // Particles.
  const pos = new Float32Array(COUNT * 3);
  const src = new Float32Array(COUNT * 2);
  const leave = new Float32Array(COUNT); // the progress at which particle i leaves the card
  const srcCol = new Float32Array(COUNT * 3);
  const off = new Float32Array(COUNT * 2); // pointer push
  const seed = new Float32Array(COUNT * 5); // home offset (unit disc), phase, delay, arc
  const color = new Float32Array(COUNT * 3);
  const dst = new Float32Array(COUNT * 2);
  const dstCol = new Float32Array(COUNT * 3);
  const size = new Float32Array(COUNT).fill(2.2);
  let cell = 9;
  let hasTarget = false;
  const alpha = new Float32Array(COUNT);
  const baseAlpha = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const r = Math.sqrt(Math.random()) * (0.6 + Math.random() * 0.4);
    const a = Math.random() * Math.PI * 2;
    seed[i * 5] = Math.cos(a) * r;
    seed[i * 5 + 1] = Math.sin(a) * r;
    seed[i * 5 + 2] = Math.random() * Math.PI * 2;
    seed[i * 5 + 3] = Math.random();
    seed[i * 5 + 4] = 0.4 + Math.random() * 0.8;
    baseAlpha[i] = 0.35 + Math.random() * 0.6;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(color, 3));
  geo.setAttribute("aAlpha", new THREE.BufferAttribute(alpha, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  const ptsMat = new THREE.ShaderMaterial({
    vertexShader: vertexPts,
    fragmentShader: fragmentPts,
    transparent: true,
    depthTest: false,
  });
  const points = new THREE.Points(geo, ptsMat);
  points.frustumCulled = false;
  scene.add(points);

  let w = 1;
  let h = 1;
  const resize = () => {
    w = canvas.clientWidth || innerWidth;
    h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.right = w;
    camera.bottom = h;
    camera.updateProjectionMatrix();
    bgMat.uniforms.uRes.value.set(w, h);
    const tw = Math.max(1, Math.round(w / 4));
    const th = Math.max(1, Math.round(h / 4));
    rtA.setSize(tw, th);
    rtB.setSize(tw, th);
    bgMat.uniforms.uTexel.value.set(1.5 / tw, 1.5 / th);
    trailMat.uniforms.uAspect.value = w / h;
  };
  resize();

  // Home of particle i at time t: an elliptical cloud on the right (lower centre on phones).
  const home = (i: number, t: number, out: [number, number]) => {
    if (hasTarget) {
      out[0] = dst[i * 2];
      out[1] = dst[i * 2 + 1];
      return;
    }
    const narrow = w < 768;
    const cx = narrow ? w * 0.5 : w * 0.72;
    const cy = narrow ? h * 0.74 : h * 0.5;
    const rx = narrow ? w * 0.42 : w * 0.2;
    const ry = narrow ? h * 0.16 : h * 0.32;
    const ph = seed[i * 5 + 2];
    const sx = seed[i * 5];
    const sy = seed[i * 5 + 1];
    out[0] = cx + sx * rx + Math.sin(t * 0.5 + ph) * 14 + Math.sin(t * 0.21 + sy * 3) * rx * 0.12;
    out[1] = cy + sy * ry + Math.cos(t * 0.43 + ph) * 12;
  };

  const mouse = { x: -9999, y: -9999 };
  const last = { x: -9, y: -9 };
  let moved = false;
  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    moved = true;
    kick();
  };
  const onLeave = () => {
    mouse.x = mouse.y = -9999;
  };

  let progress = 0;
  let hasSource = false;
  const tmp: [number, number] = [0, 0];
  const start = performance.now();
  let raf = 0;
  let visible = true;

  const updateParticles = (t: number) => {
    const k = progress;
    for (let i = 0; i < COUNT; i++) {
      // Each particle leaves the card at the moment the card's dissolve front passes its grain
      // (left side first, intro-corridor.ts), and arcs over to the right. Until then the card
      // itself shows there, so the particle is not drawn.
      const delay = leave[i];
      const free = k > delay;
      // Every particle has landed by FLIGHT past the last departure, before the card shows.
      const e = easeInOut(Math.min(1, Math.max(0, (k - delay) / FLIGHT)));
      home(i, t, tmp);
      const arc = Math.sin(e * Math.PI) * seed[i * 5 + 4];
      let x = src[i * 2] + (tmp[0] - src[i * 2]) * e + arc * w * 0.04;
      let y = src[i * 2 + 1] + (tmp[1] - src[i * 2 + 1]) * e - arc * h * 0.22;
      // Once settled, the pointer pushes particles aside and they drift back.
      let ox = off[i * 2] * 0.9;
      let oy = off[i * 2 + 1] * 0.9;
      if (e > 0.95 && animate && !hasTarget) {
        const dx = x + ox - mouse.x;
        const dy = y + oy - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 14400) {
          const f = (1 - d2 / 14400) * 9;
          const d = Math.sqrt(d2) || 1;
          ox += (dx / d) * f;
          oy += (dy / d) * f;
        }
      }
      off[i * 2] = ox;
      off[i * 2 + 1] = oy;
      x += ox;
      y += oy;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      // Card colours at the start; the cell's colour (or pale blue in the cloud) at the end.
      for (let c = 0; c < 3; c++) {
        const to = hasTarget ? dstCol[i * 3 + c] : [0.75, 0.92, 1][c];
        color[i * 3 + c] = srcCol[i * 3 + c] + (to - srcCol[i * 3 + c]) * e;
      }
      // A freshly freed grain flares, then settles to its own brightness.
      alpha[i] = free ? baseAlpha[i] * (0.6 + 0.4 * e) + (1 - e) * 0.4 * smooth(0, 0.04, k - delay) : 0;
      if (hasTarget) {
        // Landing, the grains grow into the card's cells and turn solid, so together they build
        // the booth card as a mosaic; then the card itself takes over (globals.css,
        // .brand-what-card) and they fade.
        const land = smooth(0.7, 1, e);
        size[i] = 2.2 + (cell * 0.94 - 2.2) * land;
        alpha[i] = (alpha[i] + (1 - alpha[i]) * land) * (1 - smooth(0.93, 1, k));
      } else size[i] = 2.2;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.aColor.needsUpdate = true;
    geo.attributes.aAlpha.needsUpdate = true;
    geo.attributes.aSize.needsUpdate = true;
  };

  // Compile both scenes' shaders in the background (KHR_parallel_shader_compile where supported):
  // compiled on first use they stalled the page just as the logo card broke up.
  let compiled = false;
  Promise.all([renderer.compileAsync(scene, camera), renderer.compileAsync(trailScene, ortho)])
    .catch(() => {})
    .then(() => {
      compiled = true;
      kick();
    });

  const frame = () => {
    raf = 0;
    if (!compiled) return;
    const t = animate ? (performance.now() - start) / 1000 : 0;
    bgMat.uniforms.uTime.value = t;
    bgMat.uniforms.uAlpha.value = smooth(0.15, 0.65, progress);

    // Trail pass.
    const tu = trailMat.uniforms;
    const nx = mouse.x / w;
    const ny = 1 - mouse.y / h;
    tu.uA.value.set(last.x < -1 ? nx : last.x, last.x < -1 ? ny : last.y);
    tu.uB.value.set(nx, ny);
    tu.uStrength.value = moved && mouse.x > -9000 ? 1 : 0;
    last.x = mouse.x > -9000 ? nx : -9;
    last.y = ny;
    moved = false;
    tu.uPrev.value = rtA.texture;
    renderer.setRenderTarget(rtB);
    renderer.render(trailScene, ortho);
    renderer.setRenderTarget(null);
    bgMat.uniforms.uTrail.value = rtB.texture;
    [rtA, rtB] = [rtB, rtA];

    if (hasSource) updateParticles(t);
    renderer.render(scene, camera);
    if (animate && progress > 0 && visible && !document.hidden) raf = requestAnimationFrame(frame);
  };
  const kick = () => {
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
  };

  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    kick();
  });
  io.observe(canvas);
  const onResize = () => {
    resize();
    kick();
  };
  addEventListener("resize", onResize);
  document.addEventListener("visibilitychange", kick);
  if (animate) {
    addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
  }

  return {
    setSource(p, c) {
      const n = p.length / 2;
      if (!n) return;
      let minX = Infinity;
      let maxX = -Infinity;
      for (let j = 0; j < n; j++) {
        minX = Math.min(minX, p[j * 2]);
        maxX = Math.max(maxX, p[j * 2]);
      }
      for (let i = 0; i < COUNT; i++) {
        // Spread the particles evenly over the samples, so the whole card is covered.
        const j = Math.floor((i * n) / COUNT);
        src[i * 2] = p[j * 2];
        src[i * 2 + 1] = p[j * 2 + 1];
        srcCol[i * 3] = c[j * 3];
        srcCol[i * 3 + 1] = c[j * 3 + 1];
        srcCol[i * 3 + 2] = c[j * 3 + 2];
        leave[i] = ((p[j * 2] - minX) / Math.max(1, maxX - minX)) * DISSOLVE_SWEEP + seed[i * 5 + 3] * DISSOLVE_SCATTER;
      }
      hasSource = true;
      kick();
    },
    setTarget(p, c, cellSize) {
      cell = cellSize;
      const n = p.length / 2;
      if (!n) return;
      for (let i = 0; i < COUNT; i++) {
        const j = Math.floor((i * n) / COUNT);
        dst[i * 2] = p[j * 2];
        dst[i * 2 + 1] = p[j * 2 + 1];
        dstCol[i * 3] = c[j * 3];
        dstCol[i * 3 + 1] = c[j * 3 + 1];
        dstCol[i * 3 + 2] = c[j * 3 + 2];
      }
      hasTarget = true;
      kick();
    },
    setProgress(k) {
      if (k === progress) return;
      progress = k;
      kick();
    },
    dispose() {
      cancelAnimationFrame(raf);
      io.disconnect();
      removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", kick);
      removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      geo.dispose();
      ptsMat.dispose();
      bgMat.dispose();
      trailMat.dispose();
      quad.dispose();
      rtA.dispose();
      rtB.dispose();
      renderer.dispose();
    },
  };
}
