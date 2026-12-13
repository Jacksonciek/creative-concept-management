/**
 * The card on the right of the home "What we do" screen (frames intro/051-065, ref. the "What I
 * make" section of skhiladze.com). The active service's poster is shown as a grid of small
 * chevrons coloured by the poster; the pointer opens a round spotlight that shows the poster
 * itself. Switching service sweeps the new poster across the grid from left to right.
 *
 * Posters are drawn here (no photos exist yet): a colour field, one big word and the service's
 * icon. The same painter fills the wedges of the radial loader (radial-loader.ts).
 */

export type Poster = { word: string; icon: string };

// Card looks in the reference palette (accent #fb5e28, cream, navy, cyan, violet).
type Look = { a: string; b: string; ink: string; icon: string };
const LOOKS: Look[] = [
  { a: "#fb5e28", b: "#ff7a3c", ink: "#140a06", icon: "#fff3ea" },
  { a: "#0d1322", b: "#1b2440", ink: "#d4f53c", icon: "#f2f2ef" },
  { a: "#ecebe6", b: "#ffffff", ink: "#101010", icon: "#fb5e28" },
  { a: "#06202c", b: "#0b3a4a", ink: "#4fe3f0", icon: "#cfeff5" },
  { a: "#1d0b2e", b: "#3a1460", ink: "#ffffff", icon: "#e6d4ff" },
  { a: "#121725", b: "#1b2236", ink: "#f2f2ef", icon: "#fb5e28" },
];

export function lookCount() {
  return LOOKS.length;
}

/** Paints poster `p` with look `i` into a w x h canvas. */
export function paintPoster(ctx: CanvasRenderingContext2D, w: number, h: number, p: Poster, i: number, font: string) {
  const look = LOOKS[i % LOOKS.length];
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, look.a);
  g.addColorStop(1, look.b);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // A soft disc behind the word, as on the reference's "BUILD" poster.
  const disc = ctx.createRadialGradient(w * 0.62, h * 0.5, 0, w * 0.62, h * 0.5, h * 0.62);
  disc.addColorStop(0, "rgba(255,255,255,0.22)");
  disc.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = disc;
  ctx.fillRect(0, 0, w, h);

  // Big word, fitted to the width.
  let size = h * 0.42;
  ctx.font = `800 ${size}px ${font}`;
  while (ctx.measureText(p.word).width > w * 0.74 && size > 12) {
    size -= 4;
    ctx.font = `800 ${size}px ${font}`;
  }
  ctx.fillStyle = look.ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(p.word, w * 0.5, h * 0.52);

  // Service icon (24 x 24 path) in the top right corner.
  const s = h * 0.2;
  ctx.save();
  ctx.translate(w - s * 1.6, s * 0.5);
  ctx.scale(s / 24, s / 24);
  ctx.strokeStyle = look.icon;
  ctx.lineWidth = 1.8;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke(new Path2D(p.icon));
  ctx.restore();
}

export type MatrixCard = {
  /** Shows poster i (sweeps from the current one). */
  show(i: number): void;
  /** Cell centres (screen px) and colours (0..1) of the current poster, for the particles. */
  cells(): { points: Float32Array; colors: Float32Array };
  dispose(): void;
};

const CELL = 11;
const SWEEP_MS = 700;
const SPOT_R = 0.42; // spotlight radius, share of the card height

export function createMatrixCard(canvas: HTMLCanvasElement, posters: Poster[], opts: { font: string; animate: boolean }): MatrixCard {
  const ctx = canvas.getContext("2d")!;
  // Posters at a fixed size, read back once for the cell colours.
  const PW = 640;
  const PH = 400;
  const art = posters.map((p, i) => {
    const c = document.createElement("canvas");
    c.width = PW;
    c.height = PH;
    const cx = c.getContext("2d", { willReadFrequently: true })!;
    paintPoster(cx, PW, PH, p, i, opts.font);
    return { canvas: c, data: cx.getImageData(0, 0, PW, PH).data };
  });

  let w = 1;
  let h = 1;
  let dpr = 1;
  let cur = 0;
  let prev = 0;
  let sweepAt = -1e9;
  let spot = 0; // spotlight radius 0..1
  let spotOn = false;
  const mouse = { x: 0, y: 0 };
  let raf = 0;

  const resize = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    w = canvas.clientWidth || 1;
    h = canvas.clientHeight || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    kick();
  };

  /** Colour of poster p at card point (x, y), as [r, g, b] 0..255. */
  const sample = (p: number, x: number, y: number) => {
    const px = Math.min(PW - 1, Math.max(0, Math.round((x / w) * PW)));
    const py = Math.min(PH - 1, Math.max(0, Math.round((y / h) * PH)));
    const d = art[p].data;
    const i = (py * PW + px) * 4;
    return [d[i], d[i + 1], d[i + 2]];
  };

  // The chevron colour: dim accent where the poster is dark, the poster colour where it is lit.
  const glyph = (rgb: number[]) => {
    const l = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
    const m = Math.min(1, l * 1.25);
    return [251 + (rgb[0] - 251) * m, 94 + (rgb[1] - 94) * m, 40 + (rgb[2] - 40) * m, 0.35 + 0.65 * m];
  };

  const draw = (now: number) => {
    raf = 0;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#140b09";
    ctx.fillRect(0, 0, w, h);

    const sweep = opts.animate ? Math.min(1, (now - sweepAt) / SWEEP_MS) : 1;
    const front = sweep * (w + 80) - 40;
    const cols = Math.floor(w / CELL);
    const rows = Math.floor(h / CELL);
    const ox = (w - cols * CELL) / 2 + CELL / 2;
    const oy = (h - rows * CELL) / 2 + CELL / 2;
    ctx.lineWidth = 1.2;
    ctx.lineCap = "round";
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = ox + c * CELL;
        const y = oy + r * CELL;
        const near = Math.abs(x - front) < 40;
        const p = x < front ? cur : prev;
        const [cr, cg, cb, a] = glyph(sample(p, x, y));
        ctx.strokeStyle = `rgba(${cr | 0},${cg | 0},${cb | 0},${near ? Math.random() : a})`;
        ctx.beginPath();
        ctx.moveTo(x - 3, y - 1.5);
        ctx.lineTo(x, y + 2);
        ctx.lineTo(x + 3, y - 1.5);
        ctx.stroke();
      }
    }

    // Spotlight: the poster itself inside a soft circle around the pointer.
    const target = spotOn ? 1 : 0;
    spot += (target - spot) * (opts.animate ? 0.16 : 1);
    if (Math.abs(target - spot) < 0.004) spot = target;
    if (spot > 0.01) {
      const R = h * SPOT_R * spot;
      ctx.save();
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, R, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(art[cur].canvas, 0, 0, w, h);
      ctx.restore();
    }
    if (sweep < 1 || spot !== target) kick();
  };
  const kick = () => {
    if (!raf) raf = requestAnimationFrame(draw);
  };

  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    spotOn = e.pointerType === "mouse";
    kick();
  };
  const onLeave = () => {
    spotOn = false;
    kick();
  };
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerleave", onLeave);
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  return {
    show(i) {
      if (i === cur) return;
      prev = cur;
      cur = i;
      sweepAt = performance.now();
      kick();
    },
    cells() {
      const r = canvas.getBoundingClientRect();
      const cols = Math.floor(w / CELL);
      const rows = Math.floor(h / CELL);
      const ox = (w - cols * CELL) / 2 + CELL / 2;
      const oy = (h - rows * CELL) / 2 + CELL / 2;
      const pts = new Float32Array(cols * rows * 2);
      const out = new Float32Array(cols * rows * 3);
      let n = 0;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++, n++) {
          const px = ox + x * CELL;
          const py = oy + y * CELL;
          pts[n * 2] = r.left + px;
          pts[n * 2 + 1] = r.top + py;
          const [cr, cg, cb] = glyph(sample(cur, px, py));
          out[n * 3] = cr / 255;
          out[n * 3 + 1] = cg / 255;
          out[n * 3 + 2] = cb / 255;
        }
      }
      return { points: pts, colors: out };
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
    },
  };
}
