import { paintPoster, type Poster } from "./matrix-card";

/**
 * The home loader, once per session (frames intro/001-007, ref. the opening of skhiladze.com):
 * a ring of ticks with the name in the middle. An orange dot runs clockwise round the ring as
 * the page loads; as it passes, each sector gets its label along the ring, a spoke grows from
 * the ring to the edge of the screen and a dim poster shows in the wedge between two spokes.
 *
 * `exit()` plays the hand-over to the corridor: wedges and labels fade, the name breaks into
 * particles that sweep up into the vanishing point while the ring shrinks into it and the
 * spokes stay as the corridor's perspective lines, then the screen clears.
 */

export type RadialLoader = {
  /** 0..1, how far the dot has gone round. */
  setProgress(p: number): void;
  exit(onDone: () => void): void;
  dispose(): void;
};

const ACCENT = "251,94,40";
const TICKS = 180;
const EXIT_MS = 1500;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (a: number, b: number, t: number) => {
  const x = clamp01((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function createRadialLoader(
  canvas: HTMLCanvasElement,
  opts: { name: [string, string, string]; labels: string[]; posters: Poster[]; font: string },
): RadialLoader {
  const ctx = canvas.getContext("2d")!;
  const N = opts.labels.length;
  let w = 1;
  let h = 1;
  let dpr = 1;
  let p = 0;
  let exitAt = 0;
  let onDone: (() => void) | null = null;
  let raf = 0;
  let posters: HTMLCanvasElement[] = [];
  let parts: Float32Array | null = null; // x, y, delay, angle per name particle

  const geom = () => {
    const narrow = w < 640;
    return { cx: w / 2, cy: h / 2, R: Math.min(w, h) * (narrow ? 0.36 : 0.3), far: Math.hypot(w, h) };
  };

  const resize = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    w = innerWidth;
    h = innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    // Posters at screen size, so a wedge shows the part of the poster it covers.
    posters = opts.posters.map((pp, i) => {
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(w / 2));
      c.height = Math.max(1, Math.round(h / 2));
      paintPoster(c.getContext("2d")!, c.width, c.height, pp, i, opts.font);
      return c;
    });
  };

  /** The name, in three parts (light, bold, light), fitted inside the ring. */
  const nameFont = (R: number) => {
    let size = R * 0.2;
    const text = () => {
      ctx.font = `300 ${size}px ${opts.font}`;
      const a = ctx.measureText(opts.name[0] + " ").width;
      ctx.font = `700 ${size}px ${opts.font}`;
      const b = ctx.measureText(opts.name[1] + " ").width;
      ctx.font = `300 ${size}px ${opts.font}`;
      const c = ctx.measureText(opts.name[2]).width;
      return [a, b, c];
    };
    let parts_ = text();
    while (parts_[0] + parts_[1] + parts_[2] > R * 1.7 && size > 10) {
      size -= 1;
      parts_ = text();
    }
    return { size, widths: parts_ };
  };

  const drawName = (c: CanvasRenderingContext2D, cx: number, cy: number, R: number) => {
    const { size, widths } = nameFont(R);
    let x = cx - (widths[0] + widths[1] + widths[2]) / 2;
    c.textBaseline = "middle";
    c.textAlign = "left";
    c.fillStyle = "#f2f2ef";
    const weights = [300, 700, 300];
    opts.name.forEach((part, i) => {
      c.font = `${weights[i]} ${size}px ${opts.font}`;
      c.fillText(i < 2 ? part + " " : part, x, cy);
      x += widths[i];
    });
  };

  /** Samples the name's pixels into particles when the exit starts. */
  const sampleName = () => {
    const { cx, cy, R } = geom();
    const off = document.createElement("canvas");
    off.width = Math.round(w);
    off.height = Math.round(h);
    const oc = off.getContext("2d", { willReadFrequently: true })!;
    drawName(oc, cx, cy, R);
    const y0 = Math.max(0, Math.round(cy - R * 0.2));
    const y1 = Math.min(off.height, Math.round(cy + R * 0.2));
    const data = oc.getImageData(0, y0, off.width, y1 - y0).data;
    const pts: number[] = [];
    const left = cx - R;
    for (let y = 0; y < y1 - y0; y += 2) {
      for (let x = 0; x < off.width; x += 2) {
        if (data[(y * off.width + x) * 4 + 3] > 120) pts.push(x, y0 + y, ((x - left) / (2 * R)) * 0.35 + Math.random() * 0.1, Math.random() * Math.PI * 2);
      }
    }
    parts = new Float32Array(pts);
  };

  const frame = (now: number) => {
    raf = 0;
    const t = exitAt ? clamp01((now - exitAt) / EXIT_MS) : 0;
    const { cx, cy, R: R0, far } = geom();
    const shrink = easeInOut(smooth(0.25, 0.9, t));
    const R = R0 * (1 - 0.96 * shrink);
    const fadeOut = 1 - smooth(0, 0.35, t);
    const clear = 1 - smooth(0.6, 1, t);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = `rgba(9,12,18,${clear})`;
    ctx.fillRect(0, 0, w, h);

    const ang = (q: number) => -Math.PI / 2 + q * Math.PI * 2;

    // Wedges between spokes, outside the ring.
    for (let i = 0; i < N; i++) {
      const a = smooth((i + 0.3) / N, (i + 1) / N, p) * fadeOut;
      if (a <= 0.005 || !posters.length) continue;
      ctx.save();
      // The slice between two spokes...
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, far, ang(i / N), ang((i + 1) / N));
      ctx.closePath();
      ctx.clip();
      // ...minus the ring and its labels.
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.moveTo(cx + R0 + 34, cy);
      ctx.arc(cx, cy, R0 + 34, 0, Math.PI * 2);
      ctx.clip("evenodd");
      // Dimmed, as on the reference: the work only glows through the dark.
      ctx.globalAlpha = a * 0.2;
      ctx.drawImage(posters[i % posters.length], 0, 0, w, h);
      ctx.restore();
    }

    // Spokes: grow outwards as the dot passes; during the exit they run from the shrinking ring.
    ctx.lineWidth = 1;
    for (let i = 0; i < N; i++) {
      const g = exitAt ? 1 : smooth(i / N, i / N + 0.08, p);
      if (g <= 0) continue;
      const a = ang(i / N);
      const r0 = R + (exitAt ? 6 : 30);
      const r1 = r0 + (far - r0) * g;
      ctx.strokeStyle = exitAt ? `rgba(${ACCENT},${0.35 * clear})` : "rgba(242,242,239,0.2)";
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }

    // Labels along the ring, centred on their sector.
    const fs = Math.max(9, R0 * 0.055);
    ctx.font = `600 ${fs}px ${opts.font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < N; i++) {
      const a = smooth((i + 0.1) / N, (i + 0.5) / N, p) * fadeOut;
      if (a <= 0.005) continue;
      const label = opts.labels[i].toUpperCase();
      const track = fs * 0.35;
      const widths = [...label].map((ch) => ctx.measureText(ch).width + track);
      const total = widths.reduce((s, x) => s + x, 0);
      const rr = R0 + 18;
      let at = ang((i + 0.5) / N) - total / rr / 2;
      ctx.fillStyle = `rgba(242,242,239,${0.85 * a})`;
      [...label].forEach((ch, k) => {
        const mid = at + widths[k] / rr / 2;
        ctx.save();
        ctx.translate(cx + Math.cos(mid) * rr, cy + Math.sin(mid) * rr);
        ctx.rotate(mid + Math.PI / 2);
        ctx.fillText(ch, 0, 0);
        ctx.restore();
        at += widths[k] / rr;
      });
    }

    // Ticks: lit behind the dot; orange while the ring shrinks away.
    for (let j = 0; j < TICKS; j++) {
      const q = j / TICKS;
      const a = ang(q);
      const len = (j % 5 === 0 ? 7 : 4) * (1 - shrink * 0.6);
      const lit = q <= p;
      ctx.strokeStyle = exitAt ? `rgba(${ACCENT},${0.8 * clear})` : lit ? "rgba(242,242,239,0.6)" : "rgba(242,242,239,0.16)";
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      ctx.lineTo(cx + Math.cos(a) * (R - len), cy + Math.sin(a) * (R - len));
      ctx.stroke();
    }

    // The dot.
    if (!exitAt || t < 0.3) {
      const a = ang(p);
      const x = cx + Math.cos(a) * (R0 + 1);
      const y = cy + Math.sin(a) * (R0 + 1);
      const glow = ctx.createRadialGradient(x, y, 0, x, y, 16);
      glow.addColorStop(0, `rgba(${ACCENT},0.55)`);
      glow.addColorStop(1, `rgba(${ACCENT},0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(x - 16, y - 16, 32, 32);
      ctx.fillStyle = `rgb(${ACCENT})`;
      ctx.globalAlpha = fadeOut;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // The name, or its particles during the exit.
    if (!exitAt) drawName(ctx, cx, cy, R0);
    else if (parts) {
      ctx.fillStyle = "#f2f2ef";
      for (let i = 0; i < parts.length; i += 4) {
        const q = easeInOut(smooth(parts[i + 2], parts[i + 2] + 0.55, t));
        const swirl = Math.sin(q * Math.PI) * R0 * 0.5;
        const x = parts[i] + (cx - parts[i]) * q + Math.cos(parts[i + 3]) * swirl * 0.6;
        const y = parts[i + 1] + (cy - R0 * 0.15 - parts[i + 1]) * q - swirl * (0.6 + 0.4 * Math.sin(parts[i + 3]));
        ctx.globalAlpha = 1 - q * q;
        ctx.fillRect(x, y, 1.6, 1.6);
      }
      ctx.globalAlpha = 1;
    }

    if (exitAt && t >= 1) {
      const done = onDone;
      onDone = null;
      done?.();
      return;
    }
    raf = requestAnimationFrame(frame);
  };

  addEventListener("resize", resize);
  resize();
  raf = requestAnimationFrame(frame);

  return {
    setProgress(v) {
      p = clamp01(v);
    },
    exit(cb) {
      if (exitAt) return;
      p = 1;
      sampleName();
      exitAt = performance.now();
      onDone = cb;
      if (!raf) raf = requestAnimationFrame(frame);
    },
    dispose() {
      cancelAnimationFrame(raf);
      raf = 0;
      removeEventListener("resize", resize);
    },
  };
}
