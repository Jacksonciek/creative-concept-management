import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { FLOW_GLSL } from "./flow-glsl";

/**
 * Home corridor (owner points 6 and 22, frames intro/007-050, ref. the opening of skhiladze.com):
 * a long dark corridor whose walls are racks of large hanging cards, lit from the far end and by
 * a lamp over each of the four hanging cards in the middle. Every middle card has its own light
 * colour from the palette (expandmarketing.io blues), which takes over the whole corridor as the
 * camera reaches it. The middle cards are static: text over the flowing, grainy gradient of
 * flow-glsl.ts. Small motes float in the air.
 *
 * The pointer acts like a hover: the wall cards under it lean out and sway as it moves, and the
 * middle card swings from its top edge while the pointer moves over it or while the camera
 * glides.
 *
 * `start()` opens the scene out of the splash: the picture bursts from the middle of the black
 * screen through an expanding, rippling lens (frames splash/016-020) while the camera flies in
 * from far down the corridor. `set` then moves the camera to cards 1-4 (brand-intro.tsx glides
 * it there card by card); a passed card lifts out over the camera. The last card carries the CCM
 * logo and is the one that breaks into particles (brand-field.ts).
 */

export type CardText = { kicker: string; top: string; big: string; bottom: string; label: string; tag: string };
export type WallCard = { title: string; tag: string };
export type Rect = { x: number; y: number; w: number; h: number };

const BG = "#020c13";

const CARD_W = 4;
const CARD_H = 2.4;
const TEX_W = 2048;
/** Timing of the logo card's dissolve, shared with brand-field.ts: a grain at card x (0..1)
 * leaves at progress x * SWEEP + SCATTER * random. */
export const DISSOLVE_SWEEP = 0.38;
export const DISSOLVE_SCATTER = 0.12;
const TEX_H = Math.round((TEX_W * CARD_H) / CARD_W);
const SPACING = 15;
const CARD_Y = 0.35;
export const CARD_COUNT = 5;

// Per middle card: its light on the corridor (sRGB, from the palette), and where in the flowing
// gradient its background sits.
const CARD_LIGHT = ["#0a80ff", "#00d8ff", "#a8d8ff", "#00b8ff", "#1496ff"];
const CARD_SEED = [3.1, 11.4, 24.2, 30.8, 37.5];

// Wall card looks, all from the palette: background, big text, small text.
const WALL_LOOKS = [
  ["#06182b", "#0b2f5c", "#00e0ff", "#b9d8f5"],
  ["#003fd1", "#005cff", "#ffffff", "#cfe4ff"],
  ["#eaf2fb", "#ffffff", "#020c13", "#3b5675"],
  ["#005cff", "#01a2ff", "#020c13", "#e6f4ff"],
  ["#020c13", "#0a1f33", "#ffffff", "#7cc8ff"],
  ["#00b8ff", "#00e0ff", "#02203a", "#02365f"],
] as const;

function canvas2d(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

/** Sets the largest font up to `size` at which `text` fits `max`. */
function fit(ctx: CanvasRenderingContext2D, text: string, weight: number, size: number, max: number, font: string) {
  ctx.font = `${weight} ${size}px ${font}`;
  const w = ctx.measureText(text).width;
  if (w > max) ctx.font = `${weight} ${Math.floor((size * max) / w)}px ${font}`;
}

/** The white label pill (bottom left) and round arrow button (bottom right) of every card. */
function chrome(ctx: CanvasRenderingContext2D, w: number, h: number, u: number, label: string, tag: string, font: string) {
  const y = h - 92 * u;
  if (!label) return;
  const size = 30 * u;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = `600 ${size}px ${font}`;
  const lw = ctx.measureText(label).width;
  ctx.font = `500 ${size}px ${font}`;
  const tw = tag ? ctx.measureText(tag).width + 14 * u : 0;
  ctx.beginPath();
  ctx.roundRect(34 * u, y, lw + tw + 52 * u, 60 * u, 30 * u);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.font = `600 ${size}px ${font}`;
  ctx.fillStyle = "#020c13";
  ctx.fillText(label, 60 * u, y + 32 * u);
  if (tag) {
    ctx.font = `500 ${size}px ${font}`;
    ctx.fillStyle = "#7b8794";
    ctx.fillText(tag, 60 * u + lw + 14 * u, y + 32 * u);
  }
  const cx = w - 66 * u;
  const cy = y + 30 * u;
  ctx.beginPath();
  ctx.arc(cx, cy, 31 * u, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - 8 * u, cy + 8 * u);
  ctx.lineTo(cx + 8 * u, cy - 8 * u);
  ctx.moveTo(cx - 5 * u, cy - 8 * u);
  ctx.lineTo(cx + 8 * u, cy - 8 * u);
  ctx.lineTo(cx + 8 * u, cy + 5 * u);
  ctx.lineWidth = 4 * u;
  ctx.lineCap = "round";
  ctx.strokeStyle = "#020c13";
  ctx.stroke();
}

/** A small outlined pill, as on the reference's cards ("02 - Launches"). */
function pill(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, right: boolean, font: string) {
  ctx.font = `600 26px ${font}`;
  const w = ctx.measureText(text).width + 76;
  const x0 = right ? x - w : x;
  ctx.beginPath();
  ctx.roundRect(x0, y, w, 52, 26);
  ctx.fillStyle = "rgba(2,12,19,0.42)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.3)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x0 + 28, y + 26, 6, 0, Math.PI * 2);
  ctx.fillStyle = "#00e0ff";
  ctx.fill();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#eaf5ff";
  ctx.fillText(text, x0 + 48, y + 28);
}

/** Text layer of a middle card, on transparent: the gradient behind it is drawn by the shader. */
function drawCard(c: CardText, index: number, font: string) {
  const [canvas, ctx] = canvas2d(TEX_W, TEX_H);
  pill(ctx, `0${index + 1}  ${c.kicker}`, 64, 60, false, font);
  pill(ctx, "Creative Concept Management", TEX_W - 64, 60, true, font);
  const max = TEX_W - 300;
  const cy = TEX_H / 2 - 20;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(2,12,19,0.55)";
  ctx.shadowBlur = 46;
  ctx.fillStyle = "#ffffff";
  // Two lines (the problem in short) sit a little lower than three.
  const dy = c.bottom ? 0 : 90;
  fit(ctx, c.top, 600, 110, max, font);
  ctx.fillText(c.top, TEX_W / 2, cy - 210 + dy);
  fit(ctx, c.big, 800, 300, max, font);
  ctx.fillText(c.big, TEX_W / 2, cy + dy);
  if (c.bottom) {
    fit(ctx, c.bottom, 600, 88, max, font);
    ctx.fillText(c.bottom, TEX_W / 2, cy + 205);
  }
  ctx.shadowBlur = 0;
  chrome(ctx, TEX_W, TEX_H, 1.9, c.label, c.tag, font);
  return canvas;
}

/** The logo card. LOGO_W is the logo's width as a fraction of the card width. */
const LOGO_W = 0.36;
function drawLogoCard(logo: HTMLImageElement, intro: string, font: string) {
  const [canvas, ctx] = canvas2d(TEX_W, TEX_H);
  const lw = TEX_W * LOGO_W;
  const lh = (lw * logo.naturalHeight) / logo.naturalWidth;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(logo, (TEX_W - lw) / 2, (TEX_H - lh) / 2, lw, lh);
  // "Introducing" above the mark: after the problems, CCM is the answer.
  if (intro) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `500 72px ${font}`;
    ctx.fillStyle = "rgba(255,255,255,0.86)";
    ctx.fillText(intro, TEX_W / 2, (TEX_H - lh) / 2 - 110);
  }
  return canvas;
}

/** A wall card: one of CCM's events as a poster. */
function drawWall(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, card: WallCard, i: number, font: string) {
  const [a, b, big, small] = WALL_LOOKS[i % WALL_LOOKS.length];
  const u = w / 1024;
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // One drawn motif per poster: a floor plan, a dot screen or rings.
  ctx.strokeStyle = ctx.fillStyle = small;
  ctx.globalAlpha = 0.3;
  if (i % 3 === 0) {
    for (let yy = 0; yy < 5; yy++)
      for (let xx = 0; xx < 6; xx++) {
        const r = [w * 0.46 + xx * 92 * u, 60 * u + yy * 92 * u, 74 * u, 74 * u] as const;
        if ((xx * 5 + yy * 3 + i) % 7 < 2) ctx.fillRect(...r);
        else ctx.strokeRect(...r);
      }
  } else if (i % 3 === 1) {
    for (let yy = 30 * u; yy < h; yy += 34 * u)
      for (let xx = w * 0.42; xx < w; xx += 34 * u) {
        ctx.beginPath();
        ctx.arc(xx, yy, (2 + 12 * Math.max(0, 1 - Math.hypot(xx - w * 0.78, yy - h * 0.36) / (w * 0.36))) * u, 0, Math.PI * 2);
        ctx.fill();
      }
  } else {
    ctx.lineWidth = 7 * u;
    for (let r = 50; r < 620; r += 62) {
      ctx.beginPath();
      ctx.arc(w * 0.8, h * 0.34, r * u, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = small;
  ctx.font = `600 ${40 * u}px ${font}`;
  ctx.fillText(card.tag, 54 * u, 100 * u);
  ctx.fillStyle = big;
  // Title in lines of one or two words, so it fills the poster.
  const words = card.title.split(" ");
  const lines: string[] = [];
  for (const word of words) {
    const last = lines[lines.length - 1];
    if (last && (last + word).length < 11) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  lines.slice(0, 5).forEach((line, n) => {
    fit(ctx, line, 800, 124 * u, w * 0.84, font);
    ctx.fillText(line, 50 * u, (236 + n * 122) * u);
  });
  chrome(ctx, w, h, 1.15 * u, card.title.split(" ").slice(0, 2).join(" "), "", font);
  ctx.restore();
}

const vertexCard = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
// The gradient behind a card's text does not move, so it is drawn once into a texture.
const fragmentCardBg = /* glsl */ `
uniform float uSeed;
varying vec2 vUv;
${FLOW_GLSL}
void main() {
  vec2 p = vUv * vec2(${(CARD_W / CARD_H).toFixed(4)}, 1.0);
  float v = clamp(flowField(p * 1.05 + uSeed, uSeed) * 1.0 + 0.24, 0.0, 1.0);
  // The middle stays calm enough for white text.
  vec2 c = (vUv - 0.5) * vec2(1.5, 2.1);
  v *= 0.97 - 0.36 * exp(-dot(c, c) * 3.0);
  gl_FragColor = vec4(flowGrain(flowRamp(v), floor(vUv * vec2(1500.0, 900.0)), v, uSeed), 1.0);
}`;
const fragmentCard = /* glsl */ `
uniform sampler2D uBg;
uniform sampler2D uText;
uniform float uTextOn;
uniform vec3 uGlow;
uniform float uOpacity;
uniform float uBright;
uniform vec2 uTilt;
uniform float uDissolve;
uniform vec4 uLogoBox;
varying vec2 vUv;
vec3 toLinear(vec3 c) { return pow(c, vec3(2.2)); }
float cellHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  // The logo card breaks into particles (brand-field.ts) along a front that sweeps from left to
  // right: each grain of the card disappears at the moment its particle leaves (same timing:
  // DISSOLVE_SWEEP + DISSOLVE_SCATTER * random), with a bright rim on the front.
  float grain = cellHash(floor(vUv * vec2(${(TEX_W / 18).toFixed(1)}, ${(TEX_H / 18).toFixed(1)})));
  float front = vUv.x * ${DISSOLVE_SWEEP.toFixed(3)} + grain * ${DISSOLVE_SCATTER.toFixed(3)} - uDissolve;
  if (uDissolve > 0.0 && front < 0.0) discard;
  vec2 size = vec2(${CARD_W.toFixed(2)}, ${CARD_H.toFixed(2)});
  // Rounded corners from a distance field, so the edge stays sharp at any size.
  vec2 q = abs(vUv - 0.5) * size - size * 0.5 + 0.13;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.13;
  float aa = fwidth(d);
  float shape = 1.0 - smoothstep(-aa, aa, d);
  vec3 col = toLinear(texture2D(uBg, vUv).rgb) * uBright;
  vec4 text = texture2D(uText, vUv);
  // uTextOn only switches off the logo (uLogoBox, centred, so the texture's flip does not
  // matter); "Introducing" stays on the card until the dissolve takes it.
  float inLogo = step(uLogoBox.x, vUv.x) * step(vUv.x, uLogoBox.z) * step(uLogoBox.y, vUv.y) * step(vUv.y, uLogoBox.w);
  col = mix(col, text.rgb / max(text.a, 0.001) * 0.93 * uBright, text.a * mix(1.0, uTextOn, inLogo));
  // A soft sheen that slides over the glossy face as the card swings, and a lit rim.
  float sheen = exp(-pow((vUv.x + vUv.y * 0.35 - 0.62 + uTilt.x * 5.0 + uTilt.y * 4.0) * 7.0, 2.0));
  col += uGlow * sheen * 0.05 * uBright;
  col += uGlow * smoothstep(0.03, 0.0, -d) * 0.7 * uBright;
  if (uDissolve > 0.0) col += vec3(0.55, 0.85, 1.0) * smoothstep(0.035, 0.0, front) * 1.6;
  gl_FragColor = vec4(col, shape * uOpacity);
}`;

const smooth = (a: number, b: number, t: number) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

export type Corridor = {
  /** Resolves once every shader is compiled (in parallel where the browser can), so the first
   * frames do not stall the page. */
  ready(): Promise<void>;
  /** Plays the entry: the camera flies in from far down the corridor, out of the opening ripple if asked. */
  start(ripple: boolean): void;
  /** travel: camera position in cards (0 = first card, 3 = logo card); fade: 0..1 dissolve. */
  set(travel: number, fade: number): void;
  /** Screen rectangle of the logo on the last card when the camera rests in front of it. */
  logoRect(): Rect;
  /** Screen points (x, y) and colours (r, g, b) sampled from the last card, for the particles. */
  sample(): { points: Float32Array; colors: Float32Array };
  dispose(): void;
};

// Corridor geometry, matched to the reference framing: the middle card spans ~40% of the width,
// the walls start just outside its edges and hold three rows of cards about as tall as it.
const HALF = 2.3; // corridor half width (inner edge of the wall cards)
const WALL_CARD_D = 2.6; // wall card width across the rack (x)
const WALL_CARD_H = 2.2;
const ROW_STEP = 2.52;
const ROWS = 3;
const FLOOR_Y = -3.35;
const ROWS_Y = Array.from({ length: ROWS }, (_, r) => FLOOR_Y + 0.22 + WALL_CARD_H / 2 + r * ROW_STEP);
const CEIL_Y = FLOOR_Y + ROWS * ROW_STEP + 0.45;
const CAM_UP = 1.15; // the height the camera aims from: keeps the corridor's perspective
// The eye sits lower than that while looking the same way, so the cards sit a little above the
// middle of the screen (owner 2026-12-14: "my point of view goes down, the things stay").
const CAM_Y = 0.55;
const ATLAS_COLS = 4;
const ATLAS_ROWS = 4;
const LAMPS = CARD_COUNT + 3;
// After the loader the camera flies in from this far behind its first stop (owner 2026-12-14,
// intro frames 007-018: the corridor approaches from the distance).
const FLY = 52;
const ENTRY_MS = 4200;
const RIPPLE_MS = 2300;

// Shared lighting for the wall, floor and rig: the warm far end, a lamp under the ceiling rig at
// each card and a light behind each card. The racks are dark on their own:
// the light sits behind the card in front and dies away towards the screen's edges. Hand-tuned rather than physical, like the reference.
const LIGHT_GLSL = /* glsl */ `
uniform vec3 uLamps[${LAMPS}];
uniform float uLampOn[${LAMPS}];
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
    float a = uLampOn[i] / (1.0 + dist * dist * 0.2 + dist * dist * dist * dist * 0.006);
    acc += WARM * a * (0.1 + 0.9 * ndl) * (1.0 + rim * 2.2);
  }
  // The far end: a wall of warm light that brightens everything near it.
  float far = exp(-max(p.z - uEndZ, 0.0) * 0.06);
  vec3 toEnd = normalize(vec3(-p.x * 0.6, 0.4 - p.y * 0.2, uEndZ - p.z));
  acc += HOT * far * (0.1 + 1.1 * max(dot(n, toEnd), 0.0)) * (1.0 + rim * 6.0);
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
${LIGHT_GLSL}
varying vec3 vLight;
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
  float near = uHoverOn * exp(-dot(dh, dh) * 0.42);
  float a = -near * (0.15 + uWobble * 0.14 * sin(uTime * 7.0 + ph)) * sign(at.x);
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
  // Lit per corner: the walls are too many pixels to light one by one on a laptop GPU.
  vLight = lightAt(vPos, vNormal, abs(normal.z) < 0.5 ? 1.0 : 0.0);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const wallFragment = /* glsl */ `
uniform sampler2D uAtlas;
${LIGHT_GLSL}
varying vec3 vLight;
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
    tex = mix(vec3(dot(tex, vec3(0.3, 0.55, 0.15))), tex, 0.8);
    vec3 l = vLight;
    // A glossy coat: the face picks up the corridor's light at grazing angles.
    float gloss = pow(1.0 - abs(dot(normalize(uCamPos - vPos), n)), 3.0);
    col = tex * vShade * (vec3(0.012, 0.022, 0.045) + l * 0.62) + l * gloss * 0.03 + vec3(0.001, 0.003, 0.005);
  } else if (vObjN.z < -0.5) {
    col = vec3(0.01, 0.011, 0.014) + vLight * 0.03;
  } else {
    // Card edges: thin glossy rims that catch the light.
    float inner = step(0.5, -sign(vPos.x) * n.x) + step(0.5, n.y);
    col = vec3(0.014, 0.018, 0.026) + vLight * (0.1 + 0.42 * inner);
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
  col += HOT * streak * uGloss * uLevel * 0.4;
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
  opts: { cards: CardText[]; wall: WallCard[]; logo: HTMLImageElement; font: string; intro: string },
): Corridor {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  // Sharp by default; the frame loop lowers it on machines that cannot keep up. Integrated
  // laptop and phone GPUs start a step lower, so the resolution rarely has to change mid-scroll.
  const small = innerWidth < 900;
  const gl = renderer.getContext();
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const gpu = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  const weak = /intel|uhd|iris|mali|adreno|powervr|swiftshader|llvmpipe/i.test(gpu);
  let ratio = Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.5, weak ? 0.85 : 2);
  renderer.setPixelRatio(ratio);
  const bg = new THREE.Color(BG);
  renderer.setClearColor(bg);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, 1, 0.05, 220);

  const tex = (c: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };

  // Middle card text layers.
  const cardTex = opts.cards.map((c, i) => tex(drawCard(c, i, opts.font)));
  const logoCanvas = drawLogoCard(opts.logo, opts.intro, opts.font);
  const logoTex = tex(logoCanvas);
  // The logo's box on the logo card in texture coordinates (drawLogoCard), with a small margin.
  const logoBox = () => {
    const lh = (LOGO_W * TEX_W * opts.logo.naturalHeight) / opts.logo.naturalWidth / TEX_H;
    return new THREE.Vector4((1 - LOGO_W) / 2 - 0.01, (1 - lh) / 2 - 0.01, (1 + LOGO_W) / 2 + 0.01, (1 + lh) / 2 + 0.01);
  };
  const cardBg = CARD_SEED.map((seed) => {
    const target = new THREE.WebGLRenderTarget(small ? 1024 : TEX_W, small ? 614 : TEX_H, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8, depthBuffer: false });
    const quad = new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: vertexCard, fragmentShader: fragmentCardBg, uniforms: { uSeed: { value: seed } } }));
    renderer.setRenderTarget(target);
    quad.render(renderer);
    renderer.setRenderTarget(null);
    (quad.material as THREE.Material).dispose();
    quad.dispose();
    return target;
  });

  // Wall atlas: CCM's events as posters, 4 x 4 tiles. Read raw in the wall shader (it linearises
  // itself), so no colour-space conversion here.
  const TILES = ATLAS_COLS * ATLAS_ROWS;
  const TILE_W = small ? 512 : 1024;
  const TILE_H = Math.round((TILE_W * WALL_CARD_H) / WALL_CARD_D);
  const [atlasCanvas, atlasCtx] = canvas2d(TILE_W * ATLAS_COLS, TILE_H * ATLAS_ROWS);
  for (let i = 0; i < TILES; i++) {
    drawWall(atlasCtx, (i % ATLAS_COLS) * TILE_W, Math.floor(i / ATLAS_COLS) * TILE_H, TILE_W, TILE_H, opts.wall[i % opts.wall.length], i, opts.font);
  }
  const atlas = new THREE.CanvasTexture(atlasCanvas);
  atlas.anisotropy = 8;

  const zStart = 12 + FLY;
  const zEnd = -(SPACING * (CARD_COUNT - 1) + 34);
  const endZ = zEnd + 4;
  const lampPos = Array.from({ length: LAMPS }, (_, i) => new THREE.Vector3(0, CARD_Y + CARD_H / 2 + 0.35, -i * SPACING + 0.7));
  const lampOn = new Array<number>(LAMPS).fill(0);
  const shared = {
    uLamps: { value: lampPos },
    uLampOn: { value: lampOn },
    uEndZ: { value: endZ },
    uLevel: { value: 0 },
    uFogColor: { value: new THREE.Color(BG).convertSRGBToLinear() },
    uFog: { value: 0.024 },
    uCamPos: { value: new THREE.Vector3() },
    uWarm: { value: new THREE.Color(CARD_LIGHT[0]).convertSRGBToLinear() },
    uHot: { value: new THREE.Color(CARD_LIGHT[0]).convertSRGBToLinear() },
  };

  // Wall cards: upright cards hanging from a rail per row, faces towards the camera, packed
  // like files in a hanging rack; some hang proud of the row, some turn a little.
  type Inst = { x: number; y: number; z: number; ry: number; rz: number; tile: number; shade: number };
  const instances: Inst[] = [];
  for (const side of [-1, 1]) {
    for (const ry of ROWS_Y) {
      for (let z = zStart; z > zEnd; z -= 0.5 + Math.random() * 0.22) {
        if (Math.random() < 0.04) continue;
        const proud = Math.random() < 0.2 ? 0.1 + Math.random() * 0.24 : Math.random() * 0.06;
        instances.push({
          x: side * (HALF + WALL_CARD_D / 2 - proud),
          y: ry + (Math.random() - 0.5) * 0.012,
          z,
          ry: side * (Math.random() < 0.15 ? 0.05 + Math.random() * 0.08 : Math.random() * 0.02),
          rz: (Math.random() - 0.5) * 0.02,
          tile: Math.floor(Math.random() * TILES),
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
  const cardGeo = new THREE.ExtrudeGeometry(roundRect(WALL_CARD_D - 0.024, WALL_CARD_H - 0.024, 0.17), { depth: 0.04, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 8 });
  cardGeo.translate(0, 0, -0.02);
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
  const hookGeo = new THREE.BoxGeometry(0.05, 0.12, 0.04);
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

  /**
   * Bakes meshes into one mesh per material, in their parent's space: the corridor is drawn
   * with a few dozen draw calls instead of several hundred (owner 2026-12-19: scrolling stutters
   * on laptops, where the CPU cost of each draw call was what held the frame back).
   */
  const merged = (meshes: THREE.Mesh[]) => {
    const byMat = new Map<THREE.Material, THREE.BufferGeometry[]>();
    for (const m of meshes) {
      m.updateMatrix();
      const g = m.geometry.clone().applyMatrix4(m.matrix);
      const mat = m.material as THREE.Material;
      byMat.set(mat, [...(byMat.get(mat) ?? []), g]);
    }
    return [...byMat].map(([mat, geos]) => {
      const mesh = new THREE.Mesh(mergeGeometries(geos), mat);
      geos.forEach((g) => g.dispose());
      return mesh;
    });
  };
  const statics: THREE.Mesh[] = [];

  // Hanging racks: a rail over each row of wall cards and a hook from the rail to each card,
  // then the back walls, floor, ceiling and the central ceiling beam.
  const len = zStart - zEnd;
  const midZ = (zStart + zEnd) / 2;
  const railMat = solid("#3b4048", 1);
  const RAIL_UP = WALL_CARD_H / 2 + 0.09;
  for (const side of [-1, 1]) {
    for (const ry of ROWS_Y) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, len, 10), railMat);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(side * (HALF + WALL_CARD_D / 2), ry + RAIL_UP, midZ);
      statics.push(rail);
      // Brackets that hold the rail to the back wall, every few metres.
      for (let z = zStart; z > zEnd; z -= 3.2) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(WALL_CARD_D / 2 + 0.16, 0.035, 0.05), railMat);
        arm.position.set(side * (HALF + WALL_CARD_D * 0.75 + 0.08), ry + RAIL_UP + 0.03, z);
        statics.push(arm);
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
  statics.push(beam);
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, len), rigMat);
    rail.position.set(side * 0.3, CEIL_Y - 0.26, midZ);
    statics.push(rail);
  }
  for (const m of merged(statics)) scene.add(m);

  // The far end: a bright opening in the colour of the card in front; it blooms.
  const glowTex = (() => {
    const [c, ctx] = canvas2d(256, 256);
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.2, "rgba(255,255,255,0.7)");
    g.addColorStop(0.5, "rgba(255,255,255,0.22)");
    g.addColorStop(1, "rgba(255,255,255,0)");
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
    // One mesh per material for the whole trolley; it still moves as one group.
    const parts = [...f.children] as THREE.Mesh[];
    f.clear();
    f.add(...merged(parts));
    f.position.set(0, CARD_Y, -i * SPACING);
    scene.add(f);
    fixtures.push(f);
  }
  type Hanging = { group: THREE.Group; mat: THREE.ShaderMaterial; slab: THREE.Mesh; z: number };
  const cards: Hanging[] = [];
  const cardLight = CARD_LIGHT.map((c) => new THREE.Color(c).convertSRGBToLinear());
  const slabGeo = new THREE.ExtrudeGeometry(roundRect(CARD_W, CARD_H, 0.13), { depth: 0.05, bevelEnabled: false, curveSegments: 10 });
  for (let i = 0; i < CARD_COUNT; i++) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: vertexCard,
      fragmentShader: fragmentCard,
      transparent: true,
      uniforms: {
        uText: { value: cardTex[i] ?? logoTex },
        uTextOn: { value: 1 },
        uBg: { value: cardBg[i].texture },
        uGlow: { value: cardLight[i] },
        uOpacity: { value: 1 },
        uDissolve: { value: 0 },
        uLogoBox: { value: cardTex[i] ? new THREE.Vector4(1, 1, 0, 0) : logoBox() },
        uBright: { value: 1 },
        uTilt: { value: new THREE.Vector2() },
      },
    });
    // The group's origin is the card's top edge, where it hangs, so it swings from there.
    const group = new THREE.Group();
    const face = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W, CARD_H), mat);
    face.position.y = -CARD_H / 2;
    group.add(face);
    // The card's body behind the face: gives it thickness when it swings.
    const slab = new THREE.Mesh(slabGeo, metalMat);
    slab.position.set(0, -CARD_H / 2, -0.056);
    group.add(slab);
    // The clamp: a block over the top edge and a jaw on each face, swinging with the card.
    group.add(box(0.34, 0.12, 0.12, darkMat, 0, 0.13));
    group.add(box(0.3, 0.13, 0.014, metalMat, 0, 0.01, 0.014));
    const z = -i * SPACING;
    group.position.set(0, CARD_Y + CARD_H / 2, z);
    scene.add(group);
    cards.push({ group, mat, slab, z });
  }

  // The light behind each card spills out round its edges.
  const halos = cardLight.map((color) => {
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W * 1.75, CARD_H * 2.3), new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    scene.add(halo);
    return halo;
  });

  const lightA = new THREE.Color();
  const ICE = new THREE.Color(0.25, 0.75, 1);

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
  // Rendered with multisampling where the GPU can afford it, so card edges and cables stay clean.
  // Integrated GPUs skip the multisampling: on an Intel UHD laptop it alone took the corridor
  // from about 68 down to 40 frames a second (measured 2026-12-19).
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: weak ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.75, 1.0);
  composer.addPass(bloom);
  // Dark vignette towards the edges and corners, as on the reference.
  composer.addPass(
    new ShaderPass({
      uniforms: { tDiffuse: { value: null } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader:
        "uniform sampler2D tDiffuse; varying vec2 vUv; void main() { vec4 c = texture2D(tDiffuse, vUv); vec2 d = (vUv - 0.5) * vec2(1.25, 1.0); float v = smoothstep(0.86, 0.16, length(d)); gl_FragColor = vec4(c.rgb * mix(0.1, 1.0, v), c.a); }",
    }),
  );
  composer.addPass(new OutputPass());
  // The opening ripple (frames splash/016-020): the picture bursts out of the middle as a bulging
  // lens whose edge throws rings through it, until it fills the screen.
  const ripple = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uOpen: { value: 0 }, uAspect: { value: 1 } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `
uniform sampler2D tDiffuse;
uniform float uOpen;
uniform float uAspect;
varying vec2 vUv;
void main() {
  vec2 d = (vUv - 0.5) * vec2(uAspect, 1.0);
  float r = length(d);
  float full = length(vec2(uAspect, 1.0)) * 0.5;
  float edge = uOpen * full * 1.9;
  float calm = 1.0 - uOpen;
  float x = clamp(r / max(edge, 0.001), 0.0, 1.0);
  // Inside the lens the picture is squeezed towards its rim, then relaxes to normal.
  float bent = mix(r, r * (0.35 + 1.1 * x * x), calm);
  float ring = sin((r - edge) * 34.0) * exp(-abs(r - edge * 0.86) * 5.0);
  bent += ring * 0.075 * smoothstep(0.0, 0.12, uOpen) * calm * 1.6;
  // The lens splits the colours towards its rim, like the glassy burst of the reference.
  vec2 dir = d / max(r, 0.0001) / vec2(uAspect, 1.0);
  float split = 0.035 * calm * x * x;
  vec3 c = vec3(
    texture2D(tDiffuse, clamp(0.5 + dir * bent * (1.0 + split), 0.001, 0.999)).r,
    texture2D(tDiffuse, clamp(0.5 + dir * bent, 0.001, 0.999)).g,
    texture2D(tDiffuse, clamp(0.5 + dir * bent * (1.0 - split), 0.001, 0.999)).b
  );
  c *= 1.0 + ring * 0.5 * calm;
  // A bright cyan-white rim runs along the edge of the opening.
  float rim = exp(-pow((r - edge * 0.86) / (0.02 + 0.05 * uOpen), 2.0)) * calm;
  c += vec3(0.55, 0.92, 1.0) * rim * 0.9;
  float mask = 1.0 - smoothstep(edge * 0.72, edge, r);
  gl_FragColor = vec4(mix(vec3(0.008, 0.047, 0.075), c, uOpen >= 1.0 ? 1.0 : mask), 1.0);
}`,
  });
  composer.addPass(ripple);

  let w = 1;
  let h = 1;
  let front = 6; // camera distance in front of a card (set in resize)
  const basePitch = new THREE.Quaternion(); // camera pitch, set in resize()
  const resize = () => {
    w = canvas.clientWidth || innerWidth;
    h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    composer.setPixelRatio(ratio);
    composer.setSize(w, h);
    bloom.resolution.set(w / 2, h / 2);
    camera.aspect = w / h;
    ripple.uniforms.uAspect.value = w / h;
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
  let rippleMs = 0;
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

  let calm = 1; // 1 = the middle card may swing; 0 once it starts to dissolve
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

  // Lowers the resolution a step whenever frames stay slow for a while. The step itself
  // reallocates every render target (a visible hitch), so it waits until the page is still and
  // the entry has finished; frames during the first seconds (shader warm-up) do not count.
  let slow = 0;
  let lastFrame = 0;
  let lastMove = 0;
  const watchSpeed = (now: number) => {
    const ms = now - lastFrame;
    lastFrame = now;
    if (ms > 300 || !started || now - started < ENTRY_MS) return; // a pause, or still warming up
    slow = Math.max(0, slow + (ms > 26 ? ms / 33 : -0.5));
    if (slow < 30 || ratio <= 0.7 || now - lastMove < 600) return;
    slow = 0;
    ratio = Math.max(0.7, ratio * 0.85);
    renderer.setPixelRatio(ratio);
    resize();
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
    ripple.enabled = !started || now - started < rippleMs;
    if (ripple.enabled) {
      const r = started ? (now - started) / rippleMs : 0;
      ripple.uniforms.uOpen.value = 1 - Math.pow(1 - r, 2.6);
    }
    const entry = started ? Math.min(1, (now - started) / ENTRY_MS) : 0;
    fly = Math.pow(1 - entry, 4);
    watchSpeed(now);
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
    shared.uHot.value.copy(lightA).lerp(ICE, 0.3);
    endGlow.material.color.copy(lightA).lerp(ICE, 0.35).multiplyScalar(1.5);
    calm += ((fade > 0 ? 0 : 1) - calm) * 0.35;
    shared.uCamPos.value.copy(camera.position);

    for (let i = 0; i < CARD_COUNT; i++) {
      const c = cards[i];
      const lift = smooth(0, 0.7, travel - i);
      c.group.position.set(0, CARD_Y + CARD_H / 2 + lift * 4, c.z);
      fixtures[i].position.set(0, CARD_Y + lift * 4, c.z);
      // The card in front leans with the pointer.
      const near = 1 - Math.min(1, Math.abs(travel - i));
      c.group.quaternion.identity().slerp(orbit, near);
      // The logo card comes to rest before it dissolves: the particles start from its pixels.
      const sw = near * calm;
      c.mat.uniforms.uTilt.value.set(swing.a * sw, swing.b * sw);
      c.slab.visible = fade === 0 || i < CARD_COUNT - 1;
      c.group.rotateZ(-swing.a * sw);
      c.group.rotateX(swing.b * sw);
      if (lift > 0) c.group.rotateX(lift * 0.5);
      const dist = c.z - (camera.position.z - front);
      c.mat.uniforms.uBright.value = 1 * (1 - Math.min(0.85, Math.max(0, -dist - 2) / 40)) * (0.3 + 0.7 * lights);
      lampPos[i].set(0, CARD_Y + lift * 4 + 0.2, c.z - 1.1);
      lampOn[i] = 3.4 * (1 - lift);
      halos[i].position.set(0, CARD_Y + lift * 4, c.z - 0.5);
      (halos[i].material as THREE.MeshBasicMaterial).opacity = 0.62 * lights * (1 - lift) * (1 - smooth(0, 0.5, fade));
    }
    for (let i = CARD_COUNT; i < LAMPS; i++) lampOn[i] = 1.6;

    // Logo card: hand the logo to the HTML logo as soon as the dissolve starts, then fade out.
    const last = cards[CARD_COUNT - 1].mat.uniforms;
    // The card itself stays whole and is eaten by the dissolve front; only its logo is handed to
    // the HTML logo (which flies to the navbar) as the dissolve starts.
    last.uTextOn.value = 1 - smooth(0, 0.06, fade);
    last.uDissolve.value = fade;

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

    // Until the shaders are compiled (compileAsync below) a draw would block on them.
    if (compiled) composer.render();
    // Everything here moves (embers, pointer, sway), so keep going while on screen.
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

  // Projects the last card's corners with the camera at rest in front of it.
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

  const textures = [...cardTex, logoTex, atlas, glowTex, ...cardBg];

  // Compile every shader before the first frame, off the main thread where the browser supports
  // it (KHR_parallel_shader_compile): a blocking compile used to freeze the splash for a second.
  // The post-processing passes are tiny; they compile on the first frame.
  let compiled = false;
  // The post-processing passes' materials (bloom, vignette, output, ripple) as well, on quads in
  // a scene of their own: compiled on the first frame they used to block for half a second.
  const passScene = new THREE.Scene();
  const passQuad = new THREE.PlaneGeometry(2, 2);
  for (const pass of composer.passes) {
    for (const v of Object.values(pass)) {
      for (const m of Array.isArray(v) ? v : [v]) {
        if (m instanceof THREE.ShaderMaterial) passScene.add(new THREE.Mesh(passQuad, m));
      }
    }
  }
  // The scene is drawn into the composer's buffer, not the screen, and three.js builds a
  // different program for each (colour space, tone mapping): compile for the buffer, and the
  // passes for both, or the first frame compiles everything again and blocks.
  renderer.setRenderTarget(composer.renderTarget1);
  const jobs = [renderer.compileAsync(scene, camera), renderer.compileAsync(passScene, camera)];
  renderer.setRenderTarget(null);
  jobs.push(renderer.compileAsync(passScene, camera));
  const compiling = Promise.all(jobs)
    .catch(() => {})
    .then(() => {
      compiled = true;
      kick();
    });

  return {
    ready: () => compiling,
    start(withRipple) {
      if (!started) {
        started = performance.now();
        rippleMs = withRipple ? RIPPLE_MS : 0;
      }
      kick();
    },
    set(tr, f) {
      if (tr === travel && f === fade) return;
      lastMove = performance.now();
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
      const step = 18;
      for (let y = 0; y < TEX_H; y += step) {
        for (let x = 0; x < TEX_W; x += step) {
          const logoHere = data[(y * TEX_W + x) * 4 + 3] > 128;
          if (!logoHere && Math.random() > 0.45) continue;
          pts.push(r.x + (x / TEX_W) * r.w, r.y + (y / TEX_H) * r.h);
          // White from the logo, the palette's blues from the gradient around it.
          const b = Math.random();
          if (logoHere) cols.push(1, 1, 1);
          else cols.push(0.05 * b, 0.36 + 0.5 * b * b, 1);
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
