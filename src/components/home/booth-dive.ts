/**
 * Clicking the booth card on the upcoming-event screen flies the camera into it (owner request of
 * 2026-12-18): the card comes to the middle and grows until it fills the screen, then the view
 * keeps pushing into the booth, past its front and into the room, while the next page (the booth
 * booking of the event) is fetched behind it. Once that page is there, the view fades away.
 *
 * A copy of the card's pixels is drawn into a fixed layer above everything, so the move survives
 * the route change. Only transform, clip-path, filter and opacity are animated.
 *
 * PLACEHOLDER until the Blender booth exists: the "room" is the drawn booth, zoomed into.
 */

const EASE = "cubic-bezier(0.65, 0, 0.2, 1)";
/** The point of the drawing the camera heads for: the back corner of the room, between the walls. */
const FOCUS = { x: 0.47, y: 0.46 };

export function diveIntoBooth(source: HTMLCanvasElement, navigate: () => void, arrived: () => boolean) {
  const r = source.getBoundingClientRect();
  const W = innerWidth;
  const H = innerHeight;
  const radius = parseFloat(getComputedStyle(source.parentElement!).borderTopLeftRadius) || 28;

  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = "position:fixed;inset:0;z-index:90;pointer-events:none;overflow:hidden;";
  const dim = document.createElement("div");
  dim.style.cssText = "position:absolute;inset:0;background:#020c13;opacity:0;";
  const frame = document.createElement("div");
  frame.style.cssText = "position:absolute;inset:0;";
  const copy = document.createElement("canvas");
  copy.width = source.width;
  copy.height = source.height;
  copy.getContext("2d")!.drawImage(source, 0, 0);
  copy.style.cssText = `position:absolute;left:0;top:0;width:${r.width}px;height:${r.height}px;transform-origin:0 0;will-change:transform,filter;`;
  frame.append(copy);
  layer.append(dim, frame);
  document.body.append(layer);

  // 1. The card, where it is. 2. The card filling the screen (cover), centred. 3. Deep inside it.
  const cover = Math.max(W / r.width, H / r.height);
  const deep = cover * 4.2;
  const at = (s: number, fx: number, fy: number) =>
    `translate3d(${W / 2 - fx * r.width * s}px, ${H / 2 - fy * r.height * s}px, 0) scale(${s})`;
  const steps = [
    { transform: `translate3d(${r.left}px, ${r.top}px, 0) scale(1)`, filter: "blur(0px) brightness(1)", offset: 0 },
    { transform: at(cover, 0.5, 0.5), filter: "blur(0px) brightness(1)", offset: 0.45 },
    { transform: at(deep, FOCUS.x, FOCUS.y), filter: "blur(8px) brightness(1.35)", offset: 1 },
  ];
  const clip = (x: number, y: number, w: number, h: number, rad: number) =>
    `inset(${y}px ${W - x - w}px ${H - y - h}px ${x}px round ${rad}px)`;

  const TOTAL = 1150;
  const opts: KeyframeAnimationOptions = { duration: TOTAL, easing: EASE, fill: "forwards" };
  copy.animate(steps, opts);
  frame.animate(
    [
      { clipPath: clip(r.left, r.top, r.width, r.height, radius), offset: 0 },
      { clipPath: clip(0, 0, W, H, 0), offset: 0.45 },
      { clipPath: clip(0, 0, W, H, 0), offset: 1 },
    ],
    opts,
  );
  dim.animate([{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 1 }], opts);
  // The light at the end of the push: the room opens up into the next page.
  const flash = frame.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], opts);

  // Ask for the page while the camera is still moving, so it is ready when the move ends.
  setTimeout(navigate, TOTAL * 0.45);
  flash.finished.then(async () => {
    const start = performance.now();
    // Wait until the new page is on screen (not only its URL), then two frames for it to paint.
    while (!arrived() && performance.now() - start < 4000) {
      await new Promise((res) => requestAnimationFrame(res));
    }
    for (let i = 0; i < 2; i++) await new Promise((res) => requestAnimationFrame(res));
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "start", behavior: "instant" });
    await dim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: "ease-out", fill: "forwards" }).finished;
    layer.remove();
  });
}
