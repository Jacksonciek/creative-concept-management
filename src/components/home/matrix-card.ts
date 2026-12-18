/**
 * The card on the right of the upcoming-event screen (frames intro/051-065). The particles of the
 * logo card settle on a grid coloured by a drawn exhibition booth, and the card shows the drawing
 * itself, plainly and without any hover effect (owner point 12 of 2026-12-18).
 *
 * PLACEHOLDER: this is the slot of the 3D booth the owner will model in Blender (owner point 6,
 * done last). The booth is drawn in code until then.
 */

/** An isometric exhibition booth: platform, two walls, header sign, screen, counter, spotlights. */
function paintBooth(ctx: CanvasRenderingContext2D, w: number, h: number, font: string) {
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#020c13");
  bg.addColorStop(0.55, "#04265c");
  bg.addColorStop(1, "#005cff");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(w * 0.5, h * 0.55, 0, w * 0.5, h * 0.55, w * 0.5);
  glow.addColorStop(0, "rgba(0,184,255,0.75)");
  glow.addColorStop(1, "rgba(0,92,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Isometric projection: x to the lower right, y to the lower left, z up. 1 unit = 1 m.
  const s = h * 0.088;
  const pt = (x: number, y: number, z: number) => [w * 0.5 + (x - y) * s * 0.9, h * 0.63 + (x + y) * s * 0.46 - z * s] as const;
  const face = (fill: string | CanvasGradient, ...pts: (readonly [number, number])[]) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  /** A box from (x, y, z) with size (a, b, c): top, right-facing and left-facing sides. */
  const box = (x: number, y: number, z: number, a: number, b: number, c: number, top: string, right: string, left: string) => {
    face(right, pt(x + a, y, z), pt(x + a, y + b, z), pt(x + a, y + b, z + c), pt(x + a, y, z + c));
    face(left, pt(x, y + b, z), pt(x + a, y + b, z), pt(x + a, y + b, z + c), pt(x, y + b, z + c));
    face(top, pt(x, y, z + c), pt(x + a, y, z + c), pt(x + a, y + b, z + c), pt(x, y + b, z + c));
  };
  box(-3, -3, -0.3, 6, 6, 0.3, "#0b3b86", "#0a6cff", "#005cff");
  box(-3, -3, 0, 6, 0.2, 4, "#e6f4ff", "#1b6fe0", "#2f8cff"); // back wall, right side
  box(-3, -3, 0, 0.2, 6, 4, "#e6f4ff", "#0c3f96", "#0f56c4"); // back wall, left side
  // Blue panels and a screen on the walls.
  face("#dff2ff", pt(-2.4, -2.8, 0.5), pt(0.2, -2.8, 0.5), pt(0.2, -2.8, 3), pt(-2.4, -2.8, 3));
  face("#00d0ff", pt(-2.8, -2.2, 0.5), pt(-2.8, 2.4, 0.5), pt(-2.8, 2.4, 2.8), pt(-2.8, -2.2, 2.8));
  face("#020c13", pt(0.7, -2.8, 1.2), pt(2.6, -2.8, 1.2), pt(2.6, -2.8, 2.6), pt(0.7, -2.8, 2.6));
  // Header sign across the front of the platform, on two posts.
  box(2.7, 2.7, 0, 0.16, 0.16, 4, "#fff", "#8fc4ff", "#cfe6ff");
  box(2.7, -2.8, 4, 0.2, 5.7, 0.8, "#ffffff", "#005cff", "#003fd1");
  box(-2.8, 2.7, 4, 5.7, 0.2, 0.8, "#ffffff", "#0a4fd6", "#0a6cff");
  // Counter with a plant, two stools.
  box(0.6, 0.8, 0, 1.6, 0.7, 1.1, "#ffffff", "#01a2ff", "#eaf5ff");
  box(-1.6, 0.2, 0, 0.5, 0.5, 0.7, "#00e0ff", "#0090d0", "#00b8ff");
  box(-1.4, 1.5, 0, 0.5, 0.5, 0.7, "#00e0ff", "#0090d0", "#00b8ff");
  // Sign lettering, sheared along the front edge.
  const [tx, ty] = pt(0, 2.9, 4.36);
  ctx.save();
  ctx.transform(0.9, 0.46, 0, 1, tx, ty);
  ctx.font = `800 ${s * 0.62}px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.fillText("YOUR BRAND", 0, 0);
  ctx.restore();
  // Light cones from the header.
  for (const x of [-1.8, 0, 1.8]) {
    const [lx, ly] = pt(x, 2.6, 4);
    const cone = ctx.createLinearGradient(lx, ly, lx, ly + s * 4);
    cone.addColorStop(0, "rgba(255,255,255,0.4)");
    cone.addColorStop(1, "rgba(255,255,255,0)");
    face(cone, [lx, ly], [lx + s * 1.1, ly + s * 4], [lx - s * 1.1, ly + s * 4]);
  }
}

export type MatrixCard = {
  /** Cell centres (screen px) and colours (0..1), for the particles. */
  /** Cell centres and colours, and the cell size in px: the particles tile the card with them. */
  cells(): { points: Float32Array; colors: Float32Array; cell: number };
  dispose(): void;
};

// Cells are at least MIN_CELL px; on large cards they grow, so there are never more cells than
// particles (brand-field.ts, COUNT) and every cell gets one.
const MIN_CELL = 9;
const MAX_CELLS = 4600;
// Size of the drawing; read back once for the cell colours.
const PW = 1120;
const PH = 800;

export function createMatrixCard(canvas: HTMLCanvasElement, opts: { font: string; animate: boolean }): MatrixCard {
  const ctx = canvas.getContext("2d")!;
  const art = document.createElement("canvas");
  art.width = PW;
  art.height = PH;
  const artCtx = art.getContext("2d", { willReadFrequently: true })!;
  paintBooth(artCtx, PW, PH, opts.font);
  const data = artCtx.getImageData(0, 0, PW, PH).data;

  let w = 1;
  let h = 1;
  let dpr = 1;
  let raf = 0;
  let CELL = MIN_CELL;

  // The drawing covers the card (like object-fit: cover).
  const cover = () => {
    const k = Math.max(w / PW, h / PH);
    return { k, x: (w - PW * k) / 2, y: (h - PH * k) / 2 };
  };

  /** Runs fn for every cell with its position and colour (0..255) and strength (0..1). */
  const eachCell = (fn: (x: number, y: number, r: number, g: number, b: number, a: number) => void) => {
    const cols = Math.floor(w / CELL);
    const rows = Math.floor(h / CELL);
    const ox = (w - cols * CELL) / 2 + CELL / 2;
    const oy = (h - rows * CELL) / 2 + CELL / 2;
    const c = cover();
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = ox + col * CELL;
        const y = oy + row * CELL;
        const px = Math.min(PW - 1, Math.max(0, Math.round((x - c.x) / c.k)));
        const py = Math.min(PH - 1, Math.max(0, Math.round((y - c.y) / c.k)));
        const i = (py * PW + px) * 4;
        const l = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
        // Dim accent blue where the drawing is dark, its own colour where it is lit.
        const m = Math.min(1, l * 1.3);
        fn(x, y, data[i] * m, 92 + (data[i + 1] - 92) * m, 255 + (data[i + 2] - 255) * m, 0.22 + 0.78 * m);
      }
    }
  };

  const draw = () => {
    raf = 0;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#020c13";
    ctx.fillRect(0, 0, w, h);
    const at = cover();
    ctx.drawImage(art, at.x, at.y, PW * at.k, PH * at.k);
  };
  const kick = () => {
    if (!raf) raf = requestAnimationFrame(draw);
  };

  const resize = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    w = canvas.clientWidth || 1;
    h = canvas.clientHeight || 1;
    CELL = Math.max(MIN_CELL, Math.sqrt((w * h) / MAX_CELLS));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    kick();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  return {
    cells() {
      const r = canvas.getBoundingClientRect();
      const points: number[] = [];
      const colors: number[] = [];
      eachCell((x, y, cr, cg, cb) => {
        points.push(r.left + x, r.top + y);
        colors.push(cr / 255, cg / 255, cb / 255);
      });
      return { points: new Float32Array(points), colors: new Float32Array(colors), cell: CELL };
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
    },
  };
}
