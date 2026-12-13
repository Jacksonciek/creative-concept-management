import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

/**
 * Home corridor (owner points 1 and 2026-12-14 follow-ups, frames intro/007-050, ref. the opening
 * of skhiladze.com): a long dark corridor whose walls are shelves packed with upright cards
 * facing the camera, lit from the far end and by a lamp over each hanging card. The light is
 * blue and white (owner decision 2026-12-14, instead of the reference's orange), with a faint
 * tint of the card in front. Small motes float in the air, and the pointer carries a small light
 * that brightens the wall cards near it. The pointer acts like a hover: the wall cards under it
 * lean out and wobble as it moves, and the hanging card swings from its top edge only while the
 * pointer moves over it; the rest of the view stays almost still.
 *
 * After `start()` the first card glides in from the far end while the lights come up. The
 * camera then rests in front of card 0 (the showreel, whose teaser slides change by themselves)
 * and `set` moves it to cards 1-4 (brand-intro.tsx glides it there card by card); a passed card
 * lifts out over the camera. Card 4 carries the CCM logo and is the one that breaks into
 * particles (brand-field.ts). The eye sits a little below the line it aims along, so the card
 * sits a little above the middle of the screen.
 */

export type Slide = { top: string; big: string; bottom: string };
export type Stop = { top: string; big: string; label: string; tag: string };
export type WallCard = { title: string; tag: string };
export type Rect = { x: number; y: number; w: number; h: number };

// Reference colours: page #090c12, text #f2f2ef, accent #fb5e28 (used in the card looks).
const BG = "#090c12";
// The corridor's light (linear): blue and white instead of the reference's orange (owner
// decision 2026-12-14).
const COOL = new THREE.Color(0.3, 0.52, 1.0);
const COOL_HOT = new THREE.Color(0.72, 0.84, 1.0);

const CARD_W = 4;
const CARD_H = 2.4;
const TEX_W = 1024;
const TEX_H = Math.round((TEX_W * CARD_H) / CARD_W);
const RADIUS = 34;
const SPACING = 15;
const CARD_Y = 0.35;
export const CARD_COUNT = 5;

// Card looks in the reference's card palette: background stops, small text, big text, accent,
// and the colour the card throws onto the walls.
type Look = { a: string; b: string; small: string; big: string; deco: string; light: string };
const LOOKS: Look[] = [
  { a: "#0d1322", b: "#161d31", small: "#f2f2ef", big: "#d4f53c", deco: "#2a3350", light: "#ff8a3d" },
  { a: "#fb5e28", b: "#ff7a3c", small: "#1a0d08", big: "#140a06", deco: "#ffb48c", light: "#ff6a2a" },
  { a: "#06202c", b: "#0b3a4a", small: "#cfeff5", big: "#4fe3f0", deco: "#13566a", light: "#3fd0e6" },
  { a: "#121725", b: "#1b2236", small: "#9aa6c2", big: "#f2f2ef", deco: "#2d3756", light: "#8ea6ff" },
  { a: "#1d0b2e", b: "#3a1460", small: "#e6d4ff", big: "#ffffff", deco: "#7b3cc4", light: "#b45cff" },
  { a: "#ecebe6", b: "#ffffff", small: "#3a3a3a", big: "#101010", deco: "#d2d0c8", light: "#fff1dc" },
];
const LOGO_LOOK: Look = { a: "#0b0f19", b: "#151b2a", small: "#f2f2ef", big: "#f2f2ef", deco: "#252d42", light: "#fb5e28" };

function canvas2d(w = TEX_W, h = TEX_H) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

function base(ctx: CanvasRenderingContext2D, look: Look) {
  const g = ctx.createLinearGradient(0, 0, TEX_W, TEX_H);
  g.addColorStop(0, look.a);
  g.addColorStop(1, look.b);
  ctx.beginPath();
  ctx.roundRect(2, 2, TEX_W - 4, TEX_H - 4, RADIUS);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ctx.clip();
}

function fit(ctx: CanvasRenderingContext2D, text: string, weight: number, size: number, max: number, font: string) {
  let s = size;
  do {
    ctx.font = `${weight} ${s}px ${font}`;
    s -= 4;
  } while (ctx.measureText(text).width > max && s > 20);
}

/** The white label pill (bottom left) and play button (bottom right) of every card. */
function chrome(ctx: CanvasRenderingContext2D, label: string, tag: string, font: string) {
  const y = TEX_H - 96;
  ctx.font = `600 30px ${font}`;
  const lw = ctx.measureText(label).width;
  ctx.font = `500 30px ${font}`;
  const tw = tag ? ctx.measureText(tag).width + 14 : 0;
  ctx.beginPath();
  ctx.roundRect(36, y, lw + tw + 52, 60, 30);
  ctx.fillStyle = "#f2f2ef";
  ctx.fill();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = `600 30px ${font}`;
  ctx.fillStyle = "#0b0d12";
  ctx.fillText(label, 62, y + 31);
  if (tag) {
    ctx.font = `500 30px ${font}`;
    ctx.fillStyle = "#8a8d96";
    ctx.fillText(tag, 62 + lw + 14, y + 31);
  }
  ctx.beginPath();
  ctx.arc(TEX_W - 70, y + 30, 31, 0, Math.PI * 2);
  ctx.fillStyle = "#f2f2ef";
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(TEX_W - 79, y + 17);
  ctx.lineTo(TEX_W - 57, y + 30);
  ctx.lineTo(TEX_W - 79, y + 43);
  ctx.closePath();
  ctx.fillStyle = "#0b0d12";
  ctx.fill();
}

/** Small window bar along the top, like a screen recording inside the card. */
function topBar(ctx: CanvasRenderingContext2D, look: Look) {
  ctx.fillStyle = look.deco;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(44 + i * 22, 40, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillRect(TEX_W - 190, 35, 140, 10);
}

function drawSlide(s: Slide, look: Look, label: string, font: string) {
  const [c, ctx] = canvas2d();
  base(ctx, look);
  topBar(ctx, look);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const max = TEX_W - 160;
  const cy = TEX_H / 2 - 24 + (s.bottom ? 0 : 30);
  ctx.fillStyle = look.small;
  fit(ctx, s.top, 600, 52, max, font);
  ctx.fillText(s.top, TEX_W / 2, cy - 104);
  ctx.fillStyle = look.big;
  fit(ctx, s.big, 800, 150, max, font);
  ctx.fillText(s.big, TEX_W / 2, cy);
  if (s.bottom) {
    ctx.fillStyle = look.small;
    fit(ctx, s.bottom, 600, 48, max, font);
    ctx.fillText(s.bottom, TEX_W / 2, cy + 104);
  }
  ctx.restore();
  chrome(ctx, label, "CCM", font);
  return c;
}

function drawStop(s: Stop, look: Look, pattern: number, font: string) {
  const [c, ctx] = canvas2d();
  base(ctx, look);
  topBar(ctx, look);
  ctx.strokeStyle = look.deco;
  ctx.fillStyle = look.deco;
  ctx.globalAlpha = 0.8;
  if (pattern % 3 === 0) {
    // A floor plan: rows of booth squares.
    for (let y = 80; y < TEX_H - 150; y += 56) {
      for (let x = TEX_W * 0.55; x < TEX_W - 40; x += 56) {
        if ((x * 7 + y * 3) % 11 < 3) ctx.fillRect(x, y, 44, 44);
        else ctx.strokeRect(x + 1, y + 1, 42, 42);
      }
    }
  } else if (pattern % 3 === 1) {
    for (let y = 60; y < TEX_H; y += 32) {
      for (let x = TEX_W * 0.5; x < TEX_W; x += 32) {
        const r = 2 + 9 * Math.max(0, 1 - Math.hypot(x - TEX_W * 0.8, y - TEX_H * 0.42) / 300);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    ctx.lineWidth = 5;
    for (let r = 40; r < 520; r += 50) {
      ctx.beginPath();
      ctx.arc(TEX_W * 0.8, TEX_H * 0.42, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const max = TEX_W * 0.6;
  ctx.fillStyle = look.small;
  fit(ctx, s.top, 600, 44, max, font);
  ctx.fillText(s.top, 60, 170);
  ctx.fillStyle = look.big;
  fit(ctx, s.big, 800, 100, max, font);
  ctx.fillText(s.big, 60, 280);
  ctx.restore();
  chrome(ctx, s.label, s.tag, font);
  return c;
}

/** The logo card. LOGO_W is the logo's width as a fraction of the card width. */
const LOGO_W = 0.36;
function drawLogoCard(logo: HTMLImageElement | null) {
  const [c, ctx] = canvas2d();
  base(ctx, LOGO_LOOK);
  const glow = ctx.createRadialGradient(TEX_W / 2, TEX_H / 2, 0, TEX_W / 2, TEX_H / 2, TEX_W * 0.5);
  glow.addColorStop(0, "rgba(90,150,255,0.3)");
  glow.addColorStop(1, "rgba(90,150,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, TEX_W, TEX_H);
  topBar(ctx, LOGO_LOOK);
  ctx.restore();
  if (logo) {
    const lw = TEX_W * LOGO_W;
    const lh = (lw * logo.naturalHeight) / logo.naturalWidth;
    ctx.drawImage(logo, (TEX_W - lw) / 2, (TEX_H - lh) / 2, lw, lh);
  }
  return c;
}

const vertexCard = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const fragmentCard = /* glsl */ `
uniform sampler2D uA;
uniform sampler2D uB;
uniform float uMix;
uniform float uOpacity;
uniform float uBright;
varying vec2 vUv;
void main() {
  vec4 c = mix(texture2D(uA, vUv), texture2D(uB, vUv), uMix);
  gl_FragColor = vec4(c.rgb * uBright, c.a * uOpacity);
}`;

const smooth = (a: number, b: number, t: number) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

export type Corridor = {
  /** Plays the entry: the camera flies in from far down the corridor while the lights come up. */
  start(): void;
  /** travel: camera position in cards (0 = showreel, 4 = logo card); fade: 0..1 dissolve. */
  set(travel: number, fade: number): void;
  /** Screen rectangle of the logo on card 4 when the camera rests in front of it. */
  logoRect(): Rect;
  /** Screen points (x, y) and colours (r, g, b) sampled from card 4, for the particles. */
  sample(): { points: Float32Array; colors: Float32Array };
  dispose(): void;
};

// Corridor geometry, matched to the reference framing: the hanging card spans ~40% of the width,
// the walls start just outside its edges, the floor sits just under it, the vanishing point is
// well above the card (camera above the card, looking slightly down).
const HALF = 2.25; // corridor half width (inner edge of the wall cards)
const WALL_CARD_D = 1.7; // wall card size across the shelf (x)
const WALL_CARD_H = 1.12;
const ROW_STEP = 1.26;
const FLOOR_Y = -1.5;
const ROWS_Y = [0, 1, 2, 3, 4].map((r) => FLOOR_Y + 0.66 + r * ROW_STEP);
const CEIL_Y = FLOOR_Y + 5 * ROW_STEP + 0.3;
const CAM_UP = 1.15; // the height the camera aims from: keeps the corridor's perspective
// The eye sits lower than that while looking the same way, so the cards sit a little above the
// middle of the screen (owner 2026-12-14: "my point of view goes down, the things stay").
const CAM_Y = 0.55;
const ATLAS_COLS = 4;
const ATLAS_ROWS = 4;
const LAMPS = CARD_COUNT + 3;
// After the loader the camera flies in from this far behind its first stop (owner 2026-12-14,
// intro frames 007-018: the corridor approaches from the distance).
const FLY = 34;
const ENTRY_MS = 3400;

// Shared lighting for the wall, floor and rig: the warm far end, a lamp under the ceiling rig at
// each card, and the pointer's light. Hand-tuned rather than physical, like the reference.
const LIGHT_GLSL = /* glsl */ `
uniform vec3 uLamps[${LAMPS}];
uniform float uLampOn[${LAMPS}];
uniform vec3 uCursor;
uniform float uCursorOn;
uniform float uEndZ;
uniform float uLevel;
uniform vec3 uFogColor;
uniform float uFog;
uniform vec3 uCamPos;
// The light takes the colour of the card in front (intro frames 020, 040, 046).
uniform vec3 uWarm;
uniform vec3 uHot;
#define WARM uWarm
#define HOT uHot
vec3 lightAt(vec3 p, vec3 n, float rim) {
  vec3 acc = vec3(0.0);
  for (int i = 0; i < ${LAMPS}; i++) {
    vec3 d = uLamps[i] - p;
    float dist = length(d);
    float ndl = max(dot(n, d / dist), 0.0);
    float a = uLampOn[i] / (1.0 + dist * dist * 0.8);
    acc += WARM * a * (0.25 + 0.75 * ndl) * (1.0 + rim * 2.5);
  }
  // The far end: a wall of warm light that brightens everything near it.
  float far = exp(-max(p.z - uEndZ, 0.0) * 0.032);
  vec3 toEnd = normalize(vec3(-p.x * 0.6, 0.4 - p.y * 0.2, uEndZ - p.z));
  acc += HOT * far * (0.1 + 1.1 * max(dot(n, toEnd), 0.0)) * (1.0 + rim * 6.0);
  vec3 dc = uCursor - p;
  float dcl = length(dc);
  acc += vec3(0.5, 0.7, 1.0) * uCursorOn * max(dot(n, dc / dcl), 0.0) * 1.4 / (1.0 + dcl * dcl * 2.5);
  return acc * uLevel;
}
vec3 fogged(vec3 c, vec3 p) {
  float d = length(p - uCamPos);
  // The haze turns warm towards the far end.
  float warm = exp(-max(p.z - uEndZ, 0.0) * 0.045) * uLevel;
  vec3 fogCol = mix(uFogColor, uWarm * 0.5, warm);
  return mix(fogCol, c, exp(-d * uFog));
}`;

// Wall cards hang from rails by their top edge (owner 2026-12-14: left, middle and right all
// hang, as on the reference). They react like a hover: only the cards around the wall point under the pointer
// (uHover, faded by uHoverOn) lean out into the corridor on their bottom edge, and wobble for a
// moment while the pointer moves over them (uWobble, decaying). While the camera glides, the
// cards near it rock on their shelves as if the move pushed them (uScroll, decaying).
const wallVertex = /* glsl */ `
attribute vec2 aTile;
attribute float aShade;
uniform float uTime;
uniform vec3 uHover;
uniform float uHoverOn;
uniform float uWobble;
uniform float uScroll;
uniform vec3 uCamAt;
varying vec2 vUv;
varying vec3 vPos;
varying vec3 vNormal;
varying vec3 vObjN;
varying float vShade;
void main() {
  mat4 m = modelMatrix * instanceMatrix;
  vec3 at = m[3].xyz;
  float ph = fract(sin(dot(at.xz, vec2(12.9898, 78.233))) * 43758.5453) * 6.2831;
  vec3 dh = at - uHover;
  float near = uHoverOn * exp(-dot(dh, dh) * 0.8);
  float a = -near * (0.08 + uWobble * 0.12 * sin(uTime * 7.0 + ph)) * sign(at.x);
  float b = near * uWobble * 0.08 * sin(uTime * 5.3 + ph * 1.7);
  float dz = at.z - uCamAt.z;
  float rock = uScroll * exp(-dz * dz * 0.012);
  a -= rock * 0.07 * sin(uTime * 6.0 + ph) * sign(at.x);
  b += rock * 0.09 * sin(uTime * 4.7 + ph * 1.3);
  // A faint idle sway, so the hanging racks never look frozen.
  a -= 0.012 * sin(uTime * 0.9 + ph) * sign(at.x);
  vec3 q = position - vec3(0.0, ${(WALL_CARD_H / 2).toFixed(3)}, 0.0);
  q = vec3(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a), q.z);
  q = vec3(q.x, q.y * cos(b) - q.z * sin(b), q.y * sin(b) + q.z * cos(b));
  q += vec3(0.0, ${(WALL_CARD_H / 2).toFixed(3)}, 0.0);
  vec4 wp = m * vec4(q, 1.0);
  vPos = wp.xyz;
  vNormal = normalize(mat3(m) * normal);
  vObjN = normal;
  vec2 fuv = position.xy / vec2(${WALL_CARD_D.toFixed(3)}, ${WALL_CARD_H.toFixed(3)}) + 0.5;
  vUv = fuv * vec2(${(1 / ATLAS_COLS).toFixed(5)}, ${(1 / ATLAS_ROWS).toFixed(5)}) + aTile;
  vShade = aShade;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const wallFragment = /* glsl */ `
uniform sampler2D uAtlas;
${LIGHT_GLSL}
varying vec2 vUv;
varying vec3 vPos;
varying vec3 vNormal;
varying vec3 vObjN;
varying float vShade;
void main() {
  vec3 n = normalize(vNormal);
  vec3 col;
  if (vObjN.z > 0.5) {
    // Card face: its picture, kept dark, lifted by nearby light.
    vec3 tex = texture2D(uAtlas, vUv).rgb;
    tex = pow(tex, vec3(2.2));
    tex = mix(vec3(dot(tex, vec3(0.3, 0.55, 0.15))), tex, 0.55);
    vec3 l = lightAt(vPos, n, 0.0);
    col = tex * vShade * (0.018 + l * 0.06) + vec3(0.003, 0.004, 0.006);
  } else if (vObjN.z < -0.5) {
    col = vec3(0.01, 0.011, 0.014) + lightAt(vPos, n, 0.0) * 0.03;
  } else {
    // Card edges: thin glossy rims that catch the warm light.
    float inner = step(0.5, -sign(vPos.x) * n.x) + step(0.5, n.y);
    col = vec3(0.014, 0.018, 0.026) + lightAt(vPos, n, 1.0) * (0.09 + 0.3 * inner);
  }
  gl_FragColor = vec4(fogged(col, vPos), 1.0);
}`;

const solidVertex = /* glsl */ `
varying vec3 vPos;
varying vec3 vNormal;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vPos = wp.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const solidFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uGloss;
uniform float uEmit;
${LIGHT_GLSL}
varying vec3 vPos;
varying vec3 vNormal;
void main() {
  vec3 n = normalize(vNormal);
  vec3 col = uColor * (0.25 + lightAt(vPos, n, 0.0)) + uColor * uEmit;
  // Floor sheen: a soft warm streak down the middle towards the far end.
  float streak = exp(-vPos.x * vPos.x * 0.9) * exp(-max(vPos.z - uEndZ, 0.0) * 0.03);
  col += HOT * streak * uGloss * uLevel * 0.22;
  // Floor marks: small faint chevrons scattered in a loose grid (intro frames 016-020).
  if (uGloss > 0.5) {
    vec2 g = vPos.xz / 0.34;
    vec2 id = floor(g);
    float h = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453);
    vec2 f = fract(g) - 0.5;
    float ang = floor(h * 4.0) * 1.5708;
    f = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * f;
    float v = abs(abs(f.x) * 0.9 - (f.y + 0.08));
    float mark = smoothstep(0.035, 0.0, v) * step(abs(f.x), 0.13) * step(h, 0.55);
    col += mark * (uColor * 0.6 + lightAt(vPos, n, 0.0) * 0.5);
  }
  gl_FragColor = vec4(fogged(col, vPos), 1.0);
}`;

export function createCorridor(
  canvas: HTMLCanvasElement,
  opts: { slides: Slide[]; stops: Stop[]; wall: WallCard[]; showreel: string; logo: HTMLImageElement; font: string },
): Corridor {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
  const bg = new THREE.Color(BG);
  renderer.setClearColor(bg);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, 1, 0.05, 220);

  const tex = (c: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };

  // Hanging card textures.
  const slideTex = opts.slides.map((s, i) => tex(drawSlide(s, LOOKS[i % 4], opts.showreel, opts.font)));
  const stopLooks = [3, 1, 2];
  const stopTex = opts.stops.map((s, i) => tex(drawStop(s, LOOKS[stopLooks[i % 3]], i, opts.font)));
  const logoCanvas = drawLogoCard(opts.logo);
  const logoTex = tex(logoCanvas);
  const logoBareTex = tex(drawLogoCard(null));

  // Wall atlas: the teaser cards and CCM's events, 4 x 4 tiles at half size. Read raw in the
  // wall shader (it linearises itself), so no colour-space conversion here.
  const TILE_W = TEX_W / 2;
  const TILE_H = TEX_H / 2;
  const [atlasCanvas, atlasCtx] = canvas2d(TILE_W * ATLAS_COLS, TILE_H * ATLAS_ROWS);
  const tiles: HTMLCanvasElement[] = [
    ...opts.slides.map((s, i) => drawSlide(s, LOOKS[i % 4], opts.showreel, opts.font)),
    ...opts.stops.map((s, i) => drawStop(s, LOOKS[stopLooks[i % 3]], i, opts.font)),
    ...opts.wall.map((w, i) => drawStop({ top: w.tag, big: w.title, label: w.title, tag: w.tag }, LOOKS[(i + 3) % LOOKS.length], i, opts.font)),
  ].slice(0, ATLAS_COLS * ATLAS_ROWS);
  tiles.forEach((t, i) => atlasCtx.drawImage(t, (i % ATLAS_COLS) * TILE_W, Math.floor(i / ATLAS_COLS) * TILE_H, TILE_W, TILE_H));
  const atlas = new THREE.CanvasTexture(atlasCanvas);
  atlas.anisotropy = 4;

  const zStart = 12 + FLY;
  const zEnd = -(SPACING * (CARD_COUNT - 1) + 34);
  const endZ = zEnd + 4;
  const lampPos = Array.from({ length: LAMPS }, (_, i) => new THREE.Vector3(0, CARD_Y + CARD_H / 2 + 0.35, -i * SPACING + 0.7));
  const lampOn = new Array<number>(LAMPS).fill(0);
  const shared = {
    uLamps: { value: lampPos },
    uLampOn: { value: lampOn },
    uCursor: { value: new THREE.Vector3() },
    uCursorOn: { value: 0 },
    uEndZ: { value: endZ },
    uLevel: { value: 0 },
    uFogColor: { value: new THREE.Color(BG).convertSRGBToLinear() },
    uFog: { value: 0.024 },
    uCamPos: { value: new THREE.Vector3() },
    uWarm: { value: COOL.clone() },
    uHot: { value: COOL_HOT.clone() },
  };

  // Wall cards: upright cards hanging from a rail per row, faces towards the camera, packed
  // like files in a hanging rack; some hang proud of the row, some turn a little.
  type Inst = { x: number; y: number; z: number; ry: number; rz: number; tile: number; shade: number };
  const instances: Inst[] = [];
  for (const side of [-1, 1]) {
    for (const ry of ROWS_Y) {
      for (let z = zStart; z > zEnd; z -= 0.3 + Math.random() * 0.16) {
        if (Math.random() < 0.05) continue;
        const proud = Math.random() < 0.18 ? 0.08 + Math.random() * 0.2 : Math.random() * 0.05;
        instances.push({
          x: side * (HALF + WALL_CARD_D / 2 - proud),
          y: ry + (Math.random() - 0.5) * 0.012,
          z,
          ry: side * (Math.random() < 0.15 ? 0.05 + Math.random() * 0.08 : Math.random() * 0.02),
          rz: (Math.random() - 0.5) * 0.02,
          tile: Math.floor(Math.random() * tiles.length),
          shade: 0.45 + Math.random() * 0.6,
        });
      }
    }
  }
  // Rounded cards, as on the reference: a rounded rectangle extruded to a thin slab.
  const roundRect = (w: number, h: number, r: number) => {
    const sh = new THREE.Shape();
    const x = -w / 2;
    const y = -h / 2;
    sh.moveTo(x + r, y);
    sh.lineTo(x + w - r, y);
    sh.quadraticCurveTo(x + w, y, x + w, y + r);
    sh.lineTo(x + w, y + h - r);
    sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    sh.lineTo(x + r, y + h);
    sh.quadraticCurveTo(x, y + h, x, y + h - r);
    sh.lineTo(x, y + r);
    sh.quadraticCurveTo(x, y, x + r, y);
    return sh;
  };
  const cardGeo = new THREE.ExtrudeGeometry(roundRect(WALL_CARD_D, WALL_CARD_H, 0.11), { depth: 0.035, bevelEnabled: false, curveSegments: 5 });
  cardGeo.translate(0, 0, -0.0175);
  const tileAttr = new Float32Array(instances.length * 2);
  const shadeAttr = new Float32Array(instances.length);
  instances.forEach((p, i) => {
    tileAttr[i * 2] = (p.tile % ATLAS_COLS) / ATLAS_COLS;
    tileAttr[i * 2 + 1] = 1 - (Math.floor(p.tile / ATLAS_COLS) + 1) / ATLAS_ROWS;
    shadeAttr[i] = p.shade;
  });
  cardGeo.setAttribute("aTile", new THREE.InstancedBufferAttribute(tileAttr, 2));
  cardGeo.setAttribute("aShade", new THREE.InstancedBufferAttribute(shadeAttr, 1));
  const wallMat = new THREE.ShaderMaterial({
    vertexShader: wallVertex,
    fragmentShader: wallFragment,
    uniforms: { ...shared, uAtlas: { value: atlas }, uTime: { value: 0 }, uHover: { value: new THREE.Vector3() }, uHoverOn: { value: 0 }, uWobble: { value: 0 }, uScroll: { value: 0 }, uCamAt: { value: new THREE.Vector3() } },
  });
  const wall = new THREE.InstancedMesh(cardGeo, wallMat, instances.length);
  const m = new THREE.Matrix4();
  const e = new THREE.Euler();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  instances.forEach((p, i) => {
    e.set(0, p.ry, p.rz);
    q.setFromEuler(e);
    m.compose(new THREE.Vector3(p.x, p.y, p.z), q, one);
    wall.setMatrixAt(i, m);
  });
  wall.frustumCulled = false;
  scene.add(wall);
  // Hooks: a short hanger from the rail to the top of each wall card.
  const hookGeo = new THREE.BoxGeometry(0.03, 0.1, 0.03);
  hookGeo.translate(0, WALL_CARD_H / 2 + 0.045, 0);
  const hooks = new THREE.InstancedMesh(hookGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color("#262a31") }), instances.length);
  instances.forEach((p, i) => {
    m.compose(new THREE.Vector3(p.x, p.y, p.z), q.identity(), one);
    hooks.setMatrixAt(i, m);
  });
  hooks.frustumCulled = false;
  scene.add(hooks);


  const solid = (color: string, gloss = 0, emit = 0) =>
    new THREE.ShaderMaterial({
      vertexShader: solidVertex,
      fragmentShader: solidFragment,
      uniforms: { ...shared, uColor: { value: new THREE.Color(color).convertSRGBToLinear() }, uGloss: { value: gloss }, uEmit: { value: emit } },
    });

  // Hanging racks: a rail over each row of wall cards and a hook from the rail to each card,
  // then the back walls, floor, ceiling and the central ceiling beam.
  const len = zStart - zEnd;
  const midZ = (zStart + zEnd) / 2;
  const railMat = solid("#3b4048", 1);
  const RAIL_UP = WALL_CARD_H / 2 + 0.09;
  for (const side of [-1, 1]) {
    for (const ry of ROWS_Y) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, len, 8), railMat);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(side * (HALF + WALL_CARD_D / 2), ry + RAIL_UP, midZ);
      scene.add(rail);
      // Brackets that hold the rail to the back wall, every few metres.
      for (let z = zStart; z > zEnd; z -= 3.2) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(WALL_CARD_D / 2 + 0.16, 0.035, 0.05), railMat);
        arm.position.set(side * (HALF + WALL_CARD_D * 0.75 + 0.08), ry + RAIL_UP + 0.03, z);
        scene.add(arm);
      }
    }
    const back = new THREE.Mesh(new THREE.PlaneGeometry(len, CEIL_Y - FLOOR_Y), solid("#08090c"));
    back.rotation.y = side * -Math.PI / 2;
    back.position.set(side * (HALF + WALL_CARD_D + 0.1), (CEIL_Y + FLOOR_Y) / 2, midZ);
    scene.add(back);
  }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * (HALF + WALL_CARD_D), len), solid("#2a2a31", 1));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, FLOOR_Y, midZ);
  scene.add(floor);
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(2 * (HALF + WALL_CARD_D), len), solid("#060708"));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, CEIL_Y, midZ);
  scene.add(ceiling);
  const rigMat = solid("#2a2826");
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, len), rigMat);
  beam.position.set(0, CEIL_Y - 0.11, midZ);
  scene.add(beam);
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, len), rigMat);
    rail.position.set(side * 0.3, CEIL_Y - 0.26, midZ);
    scene.add(rail);
  }

  // The far end: a bright warm opening that blooms.
  const glowTex = (() => {
    const [c, ctx] = canvas2d(256, 256);
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "rgba(240,246,255,1)");
    g.addColorStop(0.18, "rgba(150,190,255,0.9)");
    g.addColorStop(0.5, "rgba(50,110,255,0.35)");
    g.addColorStop(1, "rgba(50,110,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return tex(c);
  })();
  const endGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(2 * (HALF + WALL_CARD_D) * 1.6, (CEIL_Y - FLOOR_Y) * 1.5),
    new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  endGlow.position.set(0, (CEIL_Y + FLOOR_Y) / 2 - 0.4, endZ);
  scene.add(endGlow);

  // Trolleys along the ceiling beam (one over each card, a few more beyond), as on the
  // reference: a carriage on the rails, a lamp housing with a light strip, a sprung piston with
  // a coiled cable beside it, and a clamp that grips the hanging card's top edge.
  const lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 1.35, 1.9) });
  const darkMat = solid("#58606e", 0, 0.25);
  const metalMat = solid("#8a93a2", 1, 0.3);
  const chromeMat = solid("#d6dde8", 1, 0.4);
  class Helix extends THREE.Curve<THREE.Vector3> {
    constructor(private r: number, private h: number, private turns: number, private x = 0) {
      super();
    }
    getPoint(t: number, out = new THREE.Vector3()) {
      const a = t * this.turns * Math.PI * 2;
      return out.set(this.x + Math.cos(a) * this.r, (t - 0.5) * this.h, Math.sin(a) * this.r);
    }
  }
  const top = CARD_H / 2; // a fixture's origin sits at card centre height; the card top is here
  const gap = CEIL_Y - 0.22 - (CARD_Y + top); // card top to the underside of the beam
  const box = (w: number, hh: number, d: number, mat: THREE.Material, x: number, y: number, z = 0) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), mat);
    mesh.position.set(x, y, z);
    return mesh;
  };
  const cyl = (r: number, hh: number, mat: THREE.Material, x: number, y: number) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, hh, 14), mat);
    mesh.position.set(x, y, 0);
    return mesh;
  };
  const springGeo = new THREE.TubeGeometry(new Helix(0.08, 0.5, 7), 140, 0.011, 6);
  const cableGeo = new THREE.TubeGeometry(new Helix(0.03, 0.5, 12, 0.14), 180, 0.009, 5);
  const fixtures: THREE.Group[] = [];
  for (let i = 0; i < LAMPS; i++) {
    const f = new THREE.Group();
    const yCar = top + gap - 0.09;
    // As on the reference, the housing sits about a third of a card height over the card.
    const yHead = top + 0.98;
    // Carriage riding the two rails under the beam, with its wheels.
    f.add(box(0.7, 0.14, 0.62, darkMat, 0, yCar));
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 12), metalMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(sx * 0.3, yCar + 0.06, sz * 0.22);
        f.add(wheel);
      }
    }
    // Mast down to the lamp housing.
    const mastLen = yCar - 0.07 - (yHead + 0.11);
    f.add(box(0.12, mastLen, 0.12, metalMat, 0, yHead + 0.11 + mastLen / 2));
    f.add(box(0.26, 0.04, 0.2, metalMat, 0, yHead + 0.13 + mastLen * 0.35));
    // Lamp housing with its light strip facing the camera.
    f.add(box(0.44, 0.22, 0.3, metalMat, 0, yHead));
    f.add(box(0.4, 0.05, 0.31, darkMat, 0, yHead + 0.02));
    f.add(box(0.3, 0.025, 0.01, lampMat, 0, yHead + 0.02, 0.152));
    f.add(box(0.06, 0.025, 0.01, lampMat, -0.17, yHead + 0.02, 0.152));
    // Sprung piston: outer cylinder, chrome rod, spring round it, coiled cable beside it.
    f.add(cyl(0.058, 0.24, metalMat, 0, yHead - 0.23));
    f.add(cyl(0.026, 0.62, chromeMat, 0, top + 0.5));
    const spring = new THREE.Mesh(springGeo, chromeMat);
    spring.position.set(0, top + 0.5, 0);
    f.add(spring);
    const cable = new THREE.Mesh(cableGeo, darkMat);
    cable.position.set(0, top + 0.5, 0);
    f.add(cable);
    f.add(box(0.2, 0.06, 0.14, metalMat, 0, top + 0.22));
    f.position.set(0, CARD_Y, -i * SPACING);
    scene.add(f);
    fixtures.push(f);
  }
  const cards: { group: THREE.Group; mat: THREE.ShaderMaterial; z: number }[] = [];
  for (let i = 0; i < CARD_COUNT; i++) {
    const first = i === 0 ? slideTex[0] : i === CARD_COUNT - 1 ? logoTex : stopTex[i - 1];
    const mat = new THREE.ShaderMaterial({
      vertexShader: vertexCard,
      fragmentShader: fragmentCard,
      transparent: true,
      side: THREE.DoubleSide,
      uniforms: { uA: { value: first }, uB: { value: first }, uMix: { value: 0 }, uOpacity: { value: 1 }, uBright: { value: 1 } },
    });
    // The group's origin is the card's top edge, where it hangs, so it swings from there.
    const group = new THREE.Group();
    const face = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W, CARD_H), mat);
    face.position.y = -CARD_H / 2;
    group.add(face);
    // The clamp: a block over the top edge and a jaw on each face, swinging with the card.
    group.add(box(0.34, 0.12, 0.1, darkMat, 0, 0.13));
    for (const jz of [-1, 1]) group.add(box(0.3, 0.13, 0.014, metalMat, 0, 0.01, jz * 0.014));
    const z = -i * SPACING;
    group.position.set(0, CARD_Y + CARD_H / 2, z);
    scene.add(group);
    cards.push({ group, mat, z });
  }

  // Light colour per hanging card (linear): blue and white throughout (owner 2026-12-14),
  // with a faint tint of the card in front.
  const cardLight = [LOOKS[0].light, ...stopLooks.map((i) => LOOKS[i].light), LOGO_LOOK.light].map((c) =>
    new THREE.Color(c).convertSRGBToLinear().lerp(COOL, 0.82),
  );
  const lightA = new THREE.Color();
  const WHITE = new THREE.Color(1, 1, 1);

  // The pointer's light: a small blue-white dot that lights the wall cards near it.
  const cursorDot = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.7, 2.6) }));
  scene.add(cursorDot);

  // A few embers in the air, as on the reference.
  const EMBERS = 46;
  const emberPos = new Float32Array(EMBERS * 3);
  const emberSeed = new Float32Array(EMBERS * 3);
  for (let i = 0; i < EMBERS; i++) {
    emberSeed[i * 3] = (Math.random() - 0.5) * 2 * HALF;
    emberSeed[i * 3 + 1] = FLOOR_Y + Math.random() * (CEIL_Y - FLOOR_Y);
    emberSeed[i * 3 + 2] = zStart - Math.random() * (zStart - zEnd) * 0.6;
  }
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute("position", new THREE.BufferAttribute(emberPos, 3));
  const emberMat = new THREE.PointsMaterial({ color: new THREE.Color(1.0, 1.4, 2.4), size: 0.05, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const embers = new THREE.Points(emberGeo, emberMat);
  embers.frustumCulled = false;
  scene.add(embers);

  // Bloom, so the far end, the lamps and the rims glow as on the reference.
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.7, 0.8, 0.82);
  composer.addPass(bloom);
  // Dark vignette towards the edges and corners, as on the reference.
  composer.addPass(
    new ShaderPass({
      uniforms: { tDiffuse: { value: null } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader:
        "uniform sampler2D tDiffuse; varying vec2 vUv; void main() { vec4 c = texture2D(tDiffuse, vUv); vec2 d = (vUv - 0.5) * vec2(1.25, 1.0); float v = smoothstep(0.78, 0.16, length(d)); gl_FragColor = vec4(c.rgb * mix(0.06, 1.0, v * v), c.a); }",
    }),
  );
  composer.addPass(new OutputPass());

  let w = 1;
  let h = 1;
  let front = 6; // camera distance in front of a card (set in resize)
  const basePitch = new THREE.Quaternion(); // camera pitch, set in resize()
  const resize = () => {
    w = canvas.clientWidth || innerWidth;
    h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloom.resolution.set(w / 2, h / 2);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const k = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // As on the reference: the hanging card takes ~40% of the width (more on narrow screens).
    front = Math.max(CARD_H / (0.42 * k), CARD_W / ((camera.aspect < 1 ? 0.86 : 0.4) * k * camera.aspect));
    // Look down just enough that the card sits in the vertical middle (a touch below it), as on
    // the reference (owner 2026-12-14: the card was too high).
    basePitch.setFromEuler(new THREE.Euler(-Math.atan(CAM_UP / front) + 0.02, 0, 0));
  };

  const pointer = { x: 0, y: 0, in: false };
  const onMove = (e: PointerEvent) => {
    pointer.x = e.clientX / innerWidth - 0.5;
    pointer.y = e.clientY / innerHeight - 0.5;
    pointer.in = true;
    kick();
  };
  const onLeave = () => {
    pointer.in = false;
  };

  let travel = 0;
  let fade = 0;
  let visible = true;
  let started = 0; // time of start(), 0 = not yet
  const cam = { x: 0, y: 0 };
  // Pointer motion: a wobble that the wall cards share, and the hanging card's swing (a damped
  // pendulum pushed by the pointer's speed).
  const prevPointer = { x: 0, y: 0 };
  let wobble = 0;
  let hoverOn = 0;
  const hoverAt = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const swing = { a: 0, va: 0, b: 0, vb: 0 };
  // Scroll wiggle: the camera's glide speed rocks the cards (owner 2026-12-14).
  let prevTravel = travel;
  let rock = 0;

  // Showreel: the slide changes every SLIDE_MS with a short crossfade.
  const SLIDE_MS = 2600;
  const XFADE_MS = 450;
  let fly = 0; // 0..1: how far the entry flight still has to go
  const t0 = performance.now();
  const ray = new THREE.Vector3();

  // Pointer: as on the reference, the hanging card stays put on screen while the corridor
  // turns around it. The camera orbits a pivot at the card in front, and that card turns with
  // the camera. The orbit fades out at the logo card, so its screen rectangle is exact.
  const orbit = new THREE.Quaternion();
  const offset = new THREE.Vector3();
  const pose = (tr: number, still: boolean) => {
    const par = still ? 0 : 1 - smooth(CARD_COUNT - 1.6, CARD_COUNT - 1, tr);
    // Only a faint lean: the pointer moves what it is over, not the whole view (owner 2026-12-14).
    orbit.setFromEuler(new THREE.Euler(cam.y * 0.025 * par, cam.x * 0.045 * par, 0, "YXZ"));
    offset.set(0, CAM_Y, front).applyQuaternion(orbit);
    camera.position.set(offset.x, CARD_Y + offset.y, -tr * SPACING + offset.z + (still ? 0 : fly * FLY));
    camera.quaternion.copy(orbit).multiply(basePitch);
    camera.updateMatrixWorld();
  };

  let raf = 0;
  const frame = (now: number) => {
    raf = 0;
    const t = now - t0;
    cam.x += (pointer.x - cam.x) * 0.05;
    cam.y += (pointer.y - cam.y) * 0.05;
    const dx = pointer.x - prevPointer.x;
    const dy = pointer.y - prevPointer.y;
    prevPointer.x = pointer.x;
    prevPointer.y = pointer.y;
    // Entry: the camera flies in from far down the corridor while the lights come up.
    const entry = started ? Math.min(1, (now - started) / ENTRY_MS) : 0;
    fly = 1 - (1 - Math.pow(1 - entry, 4));
    pose(travel, false);

    // What the pointer is over: the hanging card in front, or a spot on the left or right wall.
    ray.set(pointer.x * 2, -pointer.y * 2, 0.5).unproject(camera).sub(camera.position).normalize();
    const front_ = cards[Math.min(CARD_COUNT - 1, Math.round(travel))];
    let overCard = false;
    let overWall = false;
    if (pointer.in && ray.z < 0) {
      const tc = (front_.z - camera.position.z) / ray.z;
      hit.copy(camera.position).addScaledVector(ray, tc);
      overCard = Math.abs(hit.x) < CARD_W / 2 && Math.abs(hit.y - CARD_Y) < CARD_H / 2;
    }
    if (pointer.in && !overCard && Math.abs(ray.x) > 0.01) {
      const tw = (Math.sign(ray.x) * HALF - camera.position.x) / ray.x;
      hit.copy(camera.position).addScaledVector(ray, tw);
      overWall = tw > 0 && tw < 16 && hit.y > FLOOR_Y && hit.y < CEIL_Y;
      if (overWall) {
        // A jump to the other wall moves the spot at once; along one wall it follows smoothly.
        if (hoverOn < 0.05 || Math.sign(hit.x) !== Math.sign(hoverAt.x)) hoverAt.copy(hit);
        else hoverAt.lerp(hit, 0.25);
      }
    }
    hoverOn += ((overWall ? 1 : 0) - hoverOn) * 0.08;
    const speed = Math.min(0.25, Math.hypot(dx, dy) * 4);
    wobble = Math.min(1, wobble * 0.95 + (overWall ? speed : 0));
    // The hanging card swings while the pointer moves over it, and when the camera glides: it
    // tips back as if pushed by the move, with a little sideways rock.
    const push = overCard ? 1 : 0;
    const tv = Math.max(-0.08, Math.min(0.08, travel - prevTravel));
    prevTravel = travel;
    rock = Math.min(1, rock * 0.94 + Math.abs(tv) * 2.2);
    swing.va += -swing.a * 0.03 - swing.va * 0.06 + dx * 0.35 * push + tv * 0.06 * Math.sin(t / 160);
    swing.vb += -swing.b * 0.03 - swing.vb * 0.06 + dy * 0.2 * push - tv * 0.22;
    swing.a = Math.max(-0.12, Math.min(0.12, swing.a + swing.va));
    swing.b = Math.max(-0.1, Math.min(0.1, swing.b + swing.vb));
    wallMat.uniforms.uTime.value = t / 1000;
    wallMat.uniforms.uHover.value.copy(hoverAt);
    wallMat.uniforms.uHoverOn.value = hoverOn;
    wallMat.uniforms.uWobble.value = wobble;
    wallMat.uniforms.uScroll.value = rock;
    wallMat.uniforms.uCamAt.value.copy(camera.position);

    const lights = 0.15 + 0.85 * smooth(0.25, 1, entry);
    shared.uLevel.value = lights;
    // Light colour: blend between the colours of the two cards around the camera.
    const ci = Math.min(CARD_COUNT - 1, Math.floor(travel));
    const cf = smooth(0.2, 0.8, travel - ci);
    lightA.copy(cardLight[ci]).lerp(cardLight[Math.min(CARD_COUNT - 1, ci + 1)], cf);
    shared.uWarm.value.copy(lightA);
    shared.uHot.value.copy(lightA).lerp(WHITE, 0.4);
    shared.uCamPos.value.copy(camera.position);

    for (let i = 0; i < CARD_COUNT; i++) {
      const c = cards[i];
      const lift = smooth(0, 0.7, travel - i);
      c.group.position.set(0, CARD_Y + CARD_H / 2 + lift * 4, c.z);
      fixtures[i].position.set(0, CARD_Y + lift * 4, c.z);
      // The card in front leans with the pointer.
      const near = 1 - Math.min(1, Math.abs(travel - i));
      c.group.quaternion.identity().slerp(orbit, near);
      // The swing fades out on the logo card, whose screen rectangle must stay exact.
      const sw = near * (1 - smooth(CARD_COUNT - 1.6, CARD_COUNT - 1, travel));
      c.group.rotateZ(-swing.a * sw);
      c.group.rotateX(swing.b * sw);
      if (lift > 0) c.group.rotateX(lift * 0.5);
      const dist = c.z - (camera.position.z - front);
      c.mat.uniforms.uBright.value = 0.8 * (1 - Math.min(0.85, Math.max(0, -dist - 2) / 40)) * (0.3 + 0.7 * lights);
      lampPos[i].set(0, CARD_Y + lift * 4 + CARD_H / 2 + 0.05, c.z + 0.5);
      lampOn[i] = 2.2 * (1 - lift);
    }
    for (let i = CARD_COUNT; i < LAMPS; i++) lampOn[i] = 2.2;

    // Showreel slides.
    const idx = Math.floor(t / SLIDE_MS);
    const local = t - idx * SLIDE_MS;
    const s0 = cards[0].mat.uniforms;
    s0.uA.value = slideTex[idx % slideTex.length];
    s0.uB.value = slideTex[(idx + 1) % slideTex.length];
    s0.uMix.value = smooth(SLIDE_MS - XFADE_MS, SLIDE_MS, local);
    // Logo card: hand the logo to the HTML logo as soon as the dissolve starts, then fade out.
    const last = cards[CARD_COUNT - 1].mat.uniforms;
    last.uA.value = last.uB.value = fade > 0 ? logoBareTex : logoTex;
    last.uOpacity.value = 1 - smooth(0, 0.3, fade);

    // Pointer light: a point ~3 units in front of the camera, under the pointer (ray from above).
    cursorDot.position.copy(camera.position).addScaledVector(ray, 3);
    shared.uCursor.value.copy(cursorDot.position);
    shared.uCursorOn.value = pointer.in ? lights : 0;
    cursorDot.visible = pointer.in;

    // Embers drift slowly.
    for (let i = 0; i < EMBERS; i++) {
      const sp = 0.00008 + (i % 7) * 0.00002;
      const y = ((emberSeed[i * 3 + 1] - FLOOR_Y + t * sp) % (CEIL_Y - FLOOR_Y)) + FLOOR_Y;
      emberPos[i * 3] = emberSeed[i * 3] + Math.sin(t * 0.0005 + i) * 0.2;
      emberPos[i * 3 + 1] = y;
      emberPos[i * 3 + 2] = emberSeed[i * 3 + 2] + Math.cos(t * 0.0004 + i * 1.7) * 0.2;
    }
    emberGeo.attributes.position.needsUpdate = true;
    emberMat.opacity = 0.9 * lights;
    endGlow.material.opacity = lights;

    composer.render();
    // Everything here moves (showreel, embers, pointer), so keep going while on screen.
    if (visible && fade < 1 && !document.hidden) raf = requestAnimationFrame(frame);
  };
  const kick = () => {
    if (!raf && visible && fade < 1 && !document.hidden) raf = requestAnimationFrame(frame);
  };

  const onResize = () => {
    resize();
    kick();
  };
  resize();
  addEventListener("resize", onResize);
  addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("pointerleave", onLeave);
  document.addEventListener("visibilitychange", kick);
  const io = new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    kick();
  });
  io.observe(canvas);
  kick();

  // Projects card 4's corners with the camera at rest in front of it.
  const lastRect = (): Rect => {
    const savedP = camera.position.clone();
    const savedR = camera.rotation.clone();
    pose(CARD_COUNT - 1, true);
    const z = cards[CARD_COUNT - 1].z;
    const p = (x: number, y: number) => {
      const v = new THREE.Vector3(x, y + CARD_Y, z).project(camera);
      return [(v.x * 0.5 + 0.5) * w, (-v.y * 0.5 + 0.5) * h];
    };
    const [x0, y0] = p(-CARD_W / 2, CARD_H / 2);
    const [x1, y1] = p(CARD_W / 2, -CARD_H / 2);
    camera.position.copy(savedP);
    camera.rotation.copy(savedR);
    camera.updateMatrixWorld();
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };

  const textures = [...slideTex, ...stopTex, logoTex, logoBareTex, atlas, glowTex];

  return {
    start() {
      if (!started) started = performance.now();
      kick();
    },
    set(tr, f) {
      if (tr === travel && f === fade) return;
      travel = tr;
      fade = f;
      kick();
    },
    logoRect() {
      const r = lastRect();
      const lw = r.w * LOGO_W;
      const lh = (lw * opts.logo.naturalHeight) / opts.logo.naturalWidth;
      return { x: r.x + (r.w - lw) / 2, y: r.y + (r.h - lh) / 2, w: lw, h: lh };
    },
    sample() {
      const r = lastRect();
      const data = logoCanvas.getContext("2d")!.getImageData(0, 0, TEX_W, TEX_H).data;
      const pts: number[] = [];
      const cols: number[] = [];
      const step = 9;
      for (let y = 0; y < TEX_H; y += step) {
        for (let x = 0; x < TEX_W; x += step) {
          const i = (y * TEX_W + x) * 4;
          if (data[i + 3] < 128) continue;
          const bright = data[i] > 200 && data[i + 1] > 200;
          if (!bright && Math.random() > 0.4) continue;
          pts.push(r.x + (x / TEX_W) * r.w, r.y + (y / TEX_H) * r.h);
          cols.push(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255);
        }
      }
      return { points: new Float32Array(pts), colors: new Float32Array(cols) };
    },
    dispose() {
      cancelAnimationFrame(raf);
      io.disconnect();
      removeEventListener("resize", onResize);
      removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", kick);
      for (const t of textures) t.dispose();
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.InstancedMesh || o instanceof THREE.Points) {
          o.geometry.dispose();
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((mm) => mm.dispose());
        }
      });
      composer.dispose();
      renderer.dispose();
    },
  };
}
