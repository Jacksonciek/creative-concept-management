/**
 * The flowing, grainy gradient of owner points 5, 6 and 8 (frames bg/, ref. propagande.studio) in
 * the palette of expandmarketing.io: large soft shapes of light over near-black navy, with heavy
 * film grain and a fine halftone weave. Shared by the upcoming-event screen (brand-field.ts,
 * moving and bent by the pointer) and the four hanging cards (intro-corridor.ts, still).
 */
export const FLOW_GLSL = /* glsl */ `
float flowHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float flowNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(flowHash(i), flowHash(i + vec2(1.0, 0.0)), u.x), mix(flowHash(i + vec2(0.0, 1.0)), flowHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float flowFbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 3; i++) { v += a * flowNoise(p); p = p * 2.03 + 11.7; a *= 0.5; }
  return v;
}
// Brightness 0..1 of the light at p (height = 1), time t.
float flowField(vec2 p, float t) {
  vec2 w = vec2(flowFbm(p * 0.8 + vec2(t, -t * 0.6)), flowFbm(p * 0.8 + vec2(-t * 0.7, t) + 7.3));
  float n = flowFbm(p * 0.7 + w * 1.7 + vec2(t * 0.5, 0.0));
  // A long diagonal band, like the bright arc that crosses the reference.
  float band = 1.0 - smoothstep(0.0, 0.36, abs(p.y - 0.6 + 0.4 * sin(p.x * 1.15 + t * 2.2) - 0.2 * (n - 0.5)));
  return clamp(smoothstep(0.38, 0.72, n) * 0.8 + band * 0.5, 0.0, 1.0);
}
// Palette ramp (sRGB): #020c13, deep blue, #005cff, #01a2ff, #00e0ff, near white.
vec3 flowRamp(float v) {
  vec3 c = mix(vec3(0.008, 0.047, 0.075), vec3(0.0, 0.13, 0.42), smoothstep(0.0, 0.3, v));
  c = mix(c, vec3(0.0, 0.36, 1.0), smoothstep(0.22, 0.55, v));
  c = mix(c, vec3(0.004, 0.635, 1.0), smoothstep(0.5, 0.76, v));
  c = mix(c, vec3(0.0, 0.88, 1.0), smoothstep(0.72, 0.9, v));
  return mix(c, vec3(0.86, 0.97, 1.0), smoothstep(0.9, 1.0, v));
}
// Grain plus the fine weave of the reference, strongest in the mid tones. px in pixels.
vec3 flowGrain(vec3 c, vec2 px, float v, float seed) {
  float g = flowHash(px + fract(seed) * 97.0) - 0.5;
  float weave = sin(px.x * 1.9) * sin(px.y * 1.9);
  float mid = 0.35 + 0.65 * smoothstep(0.05, 0.4, v);
  return max(c * (1.0 + g * 0.34 * mid + weave * 0.1 * mid) + g * 0.035, 0.0);
}`;
