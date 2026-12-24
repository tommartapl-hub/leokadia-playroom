/* Where things stand in the rooms on Home.
   A room is a painting that fills the screen and is cropped to fit it, so things are placed by their spot IN THE PAINTING:
   a pot that stands on the table stays on the table whatever the screen's size or shape. */

export interface Spot {
  /** Middle of the thing, from 0 (left end of the part you can see) to 1 (right end). */
  x: number;
  /** How far down the painting its feet are: 0 is the top, 1 is the bottom. */
  y: number;
  /** Its height, as a part of the painting's height, and the most width it may take, as a part of what you can see. */
  h: number; w: number;
  /** Stands behind something in the painting (the table), so only its top part shows: how much of it. */
  behind?: number;
  /** Hangs on the wall: no shadow under it. */
  hangs?: boolean;
}
export interface Place { wide: Record<string, Spot>; tall: Record<string, Spot>; left?: number; right?: number }

export const PLACES: Record<string, Place> = {
  // The table top in the painting runs from 0.66 (its back edge) to 0.84 (its front edge), and ends at 0.8 of the width.
  kitchen: {
    right: 0.8,
    wide: { babcia: { x: 0.43, y: 0.668, h: 0.42, w: 0.33, behind: 0.62 }, cook: { x: 0.15, y: 0.765, h: 0.2, w: 0.27 }, toys: { x: 0.7, y: 0.765, h: 0.22, w: 0.2 }, guess: { x: 0.9, y: 0.765, h: 0.22, w: 0.2 } },
    tall: { babcia: { x: 0.5, y: 0.668, h: 0.34, w: 0.62, behind: 0.62 }, cook: { x: 0.18, y: 0.806, h: 0.14, w: 0.35 }, toys: { x: 0.54, y: 0.806, h: 0.138, w: 0.28 }, guess: { x: 0.84, y: 0.806, h: 0.138, w: 0.31 } },
  },
  // The floor begins at 0.66.
  cosy: {
    wide: { family: { x: 0.775, y: 0.44, h: 0.2, w: 0.2, hangs: true }, stories: { x: 0.13, y: 0.79, h: 0.32, w: 0.24 }, phrases: { x: 0.385, y: 0.79, h: 0.25, w: 0.24 }, calm: { x: 0.625, y: 0.79, h: 0.29, w: 0.23 }, music: { x: 0.87, y: 0.79, h: 0.3, w: 0.24 } },
    tall: { family: { x: 0.5, y: 0.335, h: 0.16, w: 0.36, hangs: true }, stories: { x: 0.25, y: 0.645, h: 0.21, w: 0.44 }, music: { x: 0.75, y: 0.645, h: 0.21, w: 0.44 }, phrases: { x: 0.27, y: 0.835, h: 0.14, w: 0.44 }, calm: { x: 0.74, y: 0.835, h: 0.14, w: 0.4 } },
  },
  // The meadow begins at 0.66; behind it are the green hills.
  garden: {
    wide: { football: { x: 0.13, y: 0.785, h: 0.27, w: 0.24 }, findmap: { x: 0.385, y: 0.785, h: 0.29, w: 0.22 }, space: { x: 0.625, y: 0.785, h: 0.3, w: 0.24 }, swim: { x: 0.87, y: 0.785, h: 0.27, w: 0.22 } },
    tall: { football: { x: 0.26, y: 0.64, h: 0.21, w: 0.46 }, findmap: { x: 0.74, y: 0.64, h: 0.23, w: 0.44 }, space: { x: 0.26, y: 0.835, h: 0.142, w: 0.44 }, swim: { x: 0.74, y: 0.835, h: 0.142, w: 0.42 } },
  },
};

const px = (n: number) => Math.round(n * 10) / 10 + 'px';

/** Stand every thing of a room on its spot. Called again whenever the screen changes size. */
export function arrange(room: HTMLElement, place: Place) {
  const W = room.clientWidth, H = room.clientHeight, bg = room.querySelector<HTMLImageElement>('.roombg')!; if (!W || !H) return;
  const iw = bg.naturalWidth || 1210, ih = bg.naturalHeight || 912, vm = Math.min(W, H) / 100, scale = Math.max(W / iw, H / ih);
  const w = iw * scale, h = ih * scale, x0 = (W - w) / 2, y0 = H - h;      // .roombg: cover, held to the bottom
  const pad = Math.max(12, 2 * vm), left = Math.max(pad, x0 + (place.left ?? 0) * w), right = Math.min(W - pad, x0 + (place.right ?? 1) * w), span = right - left;
  const top = 16 * vm, floor = H - 17.5 * vm;                              // the name above, the arrows below
  for (const e of room.querySelectorAll<HTMLElement>('.roomthing')) {
    const s = place[W > H ? 'wide' : 'tall'][e.dataset.thing!], img = e.querySelector<HTMLImageElement>('.pic .main')!, over = e.querySelector<HTMLImageElement>('.pic .over'), sign = e.querySelector<HTMLElement>('.sign'); if (!s) continue;
    const box = s.w * span, shape = (img.naturalWidth || 1) / (img.naturalHeight || 1) / (s.behind || 1);   // of the part that shows
    e.style.width = px(box); e.style.setProperty('--cw', px(Math.max(108, Math.min(box * 1.15, 40 * vm))));
    const below = sign ? sign.offsetHeight : 0, feet = Math.min(y0 + s.y * h, floor - below);
    const tall = Math.max(9.5 * vm, Math.min(s.h * h, feet - top, box / shape));
    const pic = e.querySelector<HTMLElement>('.pic')!; pic.style.height = px(tall); pic.style.width = px(Math.min(box, tall * shape));
    for (const i of [img, over]) if (i) i.style.height = s.behind ? `${100 / s.behind}%` : ''; e.classList.toggle('behind', !!s.behind); e.classList.toggle('hangs', !!s.hangs);
    e.style.left = px(Math.max(4, Math.min(W - box - 4, left + s.x * span - box / 2))); e.style.top = px(feet - tall);
  }
}
