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
    wide: { babcia: { x: 0.435, y: 0.668, h: 0.42, w: 0.325, behind: 0.62 }, cook: { x: 0.135, y: 0.765, h: 0.2, w: 0.25 }, toys: { x: 0.7, y: 0.765, h: 0.22, w: 0.2 }, guess: { x: 0.9, y: 0.765, h: 0.22, w: 0.2 } },
    tall: { babcia: { x: 0.5, y: 0.668, h: 0.34, w: 0.62, behind: 0.62 }, cook: { x: 0.18, y: 0.806, h: 0.14, w: 0.35 }, toys: { x: 0.54, y: 0.806, h: 0.138, w: 0.28 }, guess: { x: 0.84, y: 0.806, h: 0.138, w: 0.31 } },
  },
  // The floor begins at 0.66.
  cosy: {
    wide: { family: { x: 0.775, y: 0.44, h: 0.2, w: 0.2, hangs: true }, treasures: { x: 0.15, y: 0.4, h: 0.24, w: 0.17, hangs: true }, stories: { x: 0.13, y: 0.79, h: 0.32, w: 0.24 }, phrases: { x: 0.385, y: 0.79, h: 0.25, w: 0.24 }, calm: { x: 0.625, y: 0.79, h: 0.29, w: 0.23 }, music: { x: 0.87, y: 0.79, h: 0.3, w: 0.24 } },
    tall: { family: { x: 0.72, y: 0.335, h: 0.16, w: 0.36, hangs: true }, treasures: { x: 0.24, y: 0.335, h: 0.16, w: 0.32, hangs: true }, stories: { x: 0.25, y: 0.63, h: 0.2, w: 0.44 }, music: { x: 0.75, y: 0.63, h: 0.2, w: 0.44 }, phrases: { x: 0.27, y: 0.835, h: 0.125, w: 0.44 }, calm: { x: 0.74, y: 0.835, h: 0.125, w: 0.4 } },
  },
  // The meadow begins at 0.66; behind it are the green hills.
  garden: {
    wide: { football: { x: 0.1, y: 0.785, h: 0.27, w: 0.19 }, findmap: { x: 0.3, y: 0.785, h: 0.29, w: 0.19 }, space: { x: 0.5, y: 0.785, h: 0.3, w: 0.19 }, dino: { x: 0.7, y: 0.785, h: 0.26, w: 0.19 }, kind: { x: 0.9, y: 0.785, h: 0.27, w: 0.19 } },
    tall: { football: { x: 0.26, y: 0.625, h: 0.21, w: 0.46 }, findmap: { x: 0.74, y: 0.625, h: 0.23, w: 0.44 }, space: { x: 0.165, y: 0.835, h: 0.13, w: 0.31 }, dino: { x: 0.5, y: 0.835, h: 0.13, w: 0.31 }, kind: { x: 0.835, y: 0.835, h: 0.13, w: 0.31 } },
  },
  // The sand begins at a third of the way down.
  beach: {
    wide: { pirate: { x: 0.125, y: 0.785, h: 0.3, w: 0.23 }, ocean: { x: 0.375, y: 0.785, h: 0.29, w: 0.23 }, gems: { x: 0.625, y: 0.785, h: 0.25, w: 0.23 }, swim: { x: 0.875, y: 0.785, h: 0.27, w: 0.23 } },
    tall: { pirate: { x: 0.26, y: 0.595, h: 0.2, w: 0.46 }, ocean: { x: 0.74, y: 0.595, h: 0.2, w: 0.44 }, gems: { x: 0.26, y: 0.825, h: 0.145, w: 0.44 }, swim: { x: 0.74, y: 0.825, h: 0.15, w: 0.44 } },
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
  const spots = place[W > H ? 'wide' : 'tall'], signs: { l: number; r: number; b: number }[] = [];      // from the back to the front, so nothing in front covers a sign
  const things = [...room.querySelectorAll<HTMLElement>('.roomthing')].filter(e => spots[e.dataset.thing!]).sort((a, b) => spots[a.dataset.thing!].y - spots[b.dataset.thing!].y);
  for (const e of things) {
    const s = spots[e.dataset.thing!], img = e.querySelector<HTMLImageElement>('.pic .main')!, over = e.querySelector<HTMLImageElement>('.pic .over'), sign = e.querySelector<HTMLElement>('.sign');
    const box = s.w * span, shape = (img.naturalWidth || 1) / (img.naturalHeight || 1) / (s.behind || 1);   // of the part that shows
    e.style.width = px(box); e.style.setProperty('--cw', px(Math.max(108, Math.min(box * 1.15, 40 * vm))));
    const below = sign ? sign.offsetHeight : 0, feet = Math.max(top + 14 * vm, Math.min(y0 + s.y * h, floor - below)), mid = left + s.x * span;
    const above = Math.max(top, ...signs.filter(q => q.l < mid + box / 2 && q.r > mid - box / 2 && q.b < feet).map(q => q.b));
    const tall = Math.max(9.5 * vm, Math.min(s.h * h, feet - above, box / shape));
    const pic = e.querySelector<HTMLElement>('.pic')!; pic.style.height = px(tall); pic.style.width = px(Math.min(box, tall * shape));
    for (const i of [img, over]) if (i) i.style.height = s.behind ? `${100 / s.behind}%` : ''; e.classList.toggle('behind', !!s.behind); e.classList.toggle('hangs', !!s.hangs);
    e.style.left = px(Math.max(4, Math.min(W - box - 4, left + s.x * span - box / 2))); e.style.top = px(feet - tall);
    if (s.behind) signs.push({ l: mid - box / 2, r: mid + box / 2, b: feet + 2 });      // the ones on the table stay in front of the bear, not over them
    if (sign) signs.push({ l: mid - sign.offsetWidth / 2, r: mid + sign.offsetWidth / 2, b: feet + below + 1.2 * vm });
  }
}

/** The playroom keeps its tidy rows, with Encykleokadia as a big book two rows tall and Leokadia beside it. */
export function arrangePlayroom(grid: HTMLElement) {
  const box = grid.parentElement!, W = box.clientWidth, H = box.clientHeight, wide = W > H, n = grid.children.length; if (!W || !H) return;
  const vm = Math.min(innerWidth, innerHeight) / 100, gx = 2 * vm, gy = 2 * vm, others = Math.max(1, n - 2), shape = 0.86;
  const cols = 3, rows = Math.ceil(others / cols), side = 1.9, band = 1.75;       // side, band: the book's own part, in ordinary tiles
  const u = Math.floor(Math.min(46 * vm, wide ? (W - gx * cols) / (cols + side) : (W - gx * (cols - 1)) / cols, wide ? (H - gy * (rows - 1)) / rows / shape : (H - gy * rows) / (rows + band) / shape));
  grid.style.gap = `${px(gy)} ${px(gx)}`; grid.style.setProperty('--cw', u + 'px');
  grid.style.gridTemplateColumns = (wide ? px(u * side) + ' ' : '') + `repeat(${cols}, ${u}px)`;
  grid.style.gridTemplateRows = (wide ? '' : px(u * shape * band) + ' ') + `repeat(${rows}, ${px(u * shape)})`;
  let k = 0;
  for (const e of grid.children as HTMLCollectionOf<HTMLElement>) {
    const id = e.dataset.thing;
    if (id === 'encyk' || id === 'leo') {
      e.style.gridArea = wide ? `1 / 1 / ${rows + 1} / 2` : '1 / 1 / 2 / 4'; e.style.alignSelf = 'end';
      e.style.justifySelf = wide ? (id === 'encyk' ? 'start' : 'end') : 'center';
      e.style.width = px(u * (id === 'encyk' ? 1.15 : 0.72)); e.style.height = px(id === 'encyk' ? u * shape * (wide ? 1.8 : band) : u * 1.1);
      e.style.marginLeft = wide ? '' : px(u * (id === 'encyk' ? -0.75 : 1.35)); e.style.setProperty('--cw', px(u * (id === 'encyk' ? 1.35 : 1)));
    } else { e.style.gridColumn = String((k % cols) + (wide ? 2 : 1)); e.style.gridRow = String(Math.floor(k / cols) + (wide ? 1 : 2)); k++; }
  }
}
