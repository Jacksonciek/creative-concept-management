/**
 * One shared animation frame for the scroll-driven parts of the page, split into a read phase
 * and a write phase (scroll smoothness, owner 2026-12-19).
 *
 * Each part used to run its own requestAnimationFrame that read the layout (getBoundingClientRect)
 * and then wrote styles. With many such parts on the home page every read came after another
 * part's write and forced the browser to lay the page out again, several times per frame. Here
 * every job reads first, then every job writes, so the layout is computed once per frame.
 */
type Job = { read: (now: number) => void; write: (now: number) => void };

const queue = new Set<Job>();
let raf = 0;

const run = (now: number) => {
  raf = 0;
  const jobs = [...queue];
  queue.clear();
  for (const j of jobs) j.read(now);
  for (const j of jobs) j.write(now);
};

/** Runs `job` once in the next frame: its `read` before any job's `write`. */
export function schedule(job: Job) {
  queue.add(job);
  if (!raf) raf = requestAnimationFrame(run);
}

/** Drops a job that was scheduled but has not run yet. */
export function unschedule(job: Job) {
  queue.delete(job);
}

/**
 * Tells whether `el` is within `margin` screens of the viewport, kept up to date by an
 * IntersectionObserver, so off-screen parts skip their per-frame work entirely.
 */
export function nearScreen(el: Element, margin = 1, onChange?: (near: boolean) => void) {
  const state = { near: true, stop: () => io.disconnect() };
  const io = new IntersectionObserver(
    ([e]) => {
      state.near = e.isIntersecting;
      onChange?.(state.near);
    },
    { rootMargin: `${margin * 100}% 0px` },
  );
  io.observe(el);
  return state;
}
