/* ======================================================================
   Find Leokadia: the drawing kit.
   Everything is original vector art in a seek-and-find picture-book style: small characters with
   thin dark outlines and flat bright colours. Every function returns an SVG string drawn around
   its own origin, with the feet (or base) at (0,0) and "up" as negative y, so a scene can place
   and depth-sort it.
   ====================================================================== */
export const INK = '#2b2238';
export type R = () => number;
export function rng(seed: number): R {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
export const pick = <T>(r: R, a: readonly T[]): T => a[Math.floor(r() * a.length)];
export const n = (v: number) => (Math.round(v * 10) / 10).toString();
const O = `stroke="${INK}" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round"`;
export const OUT = O;

export const SKIN = ['#fbe0cb', '#f6cfb0', '#eab58f', '#d89a6e', '#b97a50', '#8d5a3a', '#6a4430'];
export const HAIR = ['#2b1d14', '#4a2f1d', '#6e4424', '#94602f', '#c48a3f', '#e8c15c', '#f4dc8a', '#9b9b9b', '#dedede', '#a5402a', '#161616'];
export const CLOTH = ['#ff5a5f', '#ff8a3d', '#ffc83d', '#7bd389', '#2fb67c', '#3fa7f5', '#2d6cdf', '#7b5cff', '#c56cf0', '#ff6fb5', '#24c6c8', '#f2f2f2', '#3a3a52', '#b5835a', '#8fd14f', '#ffd6e0', '#9ad0ff', '#e94e3c'];
export const DARK = ['#3a3a52', '#2d4f8c', '#5b4636', '#4b4b4b', '#7a2e3a', '#1f5c4a', '#6b5b95', '#2f2f2f'];

/** Thick outlined stroke (limbs, handles): an ink stroke with a coloured stroke on top. */
export function limb(d: string, colour: string, w = 3.4) {
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 2.1}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
export const at = (x: number, y: number, svg: string, extra = '') => `<g transform="translate(${n(x)} ${n(y)})${extra ? ' ' + extra : ''}">${svg}</g>`;

/* ---------------------------------------------------------------- people */
export type Pose = 'stand' | 'walk' | 'run' | 'wave' | 'cheer' | 'sit' | 'point' | 'carry' | 'reach' | 'dance' | 'hands' | 'shrug' | 'tumble';
export type Face = 'smile' | 'grin' | 'o' | 'laugh' | 'sleep' | 'worried' | 'cheeky' | 'cross';
export interface PersonSpec {
  pose?: Pose; kid?: boolean; skin?: string; hair?: string; hairStyle?: string;
  top?: string; bottom?: string; dress?: boolean; coat?: boolean; shoes?: string; socks?: string;
  hat?: string; hatColour?: string; face?: Face; glasses?: boolean; beard?: boolean; moustache?: boolean;
  flip?: boolean; holdR?: string; holdL?: string; scarf?: string; bag?: string; apron?: string; stripes?: string;
  bows?: string; old?: boolean;
}
interface Skel { hl: [number, number]; el: [number, number]; hr: [number, number]; er: [number, number]; fl: [number, number]; kl: [number, number]; fr: [number, number]; kr: [number, number]; dy: number; lean: number }
const SK: Record<Pose, Skel> = {
  stand: { hl: [-8, -16], el: [-8.6, -23], hr: [8, -16], er: [8.6, -23], fl: [-3, 0], kl: [-3, -8], fr: [3, 0], kr: [3, -8], dy: 0, lean: 0 },
  walk: { hl: [-9.5, -19], el: [-9, -25], hr: [7, -15.5], er: [8.4, -23], fl: [-6.5, 0], kl: [-4.5, -8], fr: [5, -1.5], kr: [3.4, -8.5], dy: 0, lean: 0 },
  run: { hl: [-11, -27], el: [-12, -21], hr: [10, -18], er: [11, -25], fl: [-9.5, -3], kl: [-2, -9], fr: [8, 0], kr: [6, -8], dy: 0, lean: 6 },
  wave: { hl: [-8, -16], el: [-8.6, -23], hr: [11, -42], er: [11, -33], fl: [-3, 0], kl: [-3, -8], fr: [3, 0], kr: [3, -8], dy: 0, lean: 0 },
  cheer: { hl: [-12, -43], el: [-11, -34], hr: [12, -43], er: [11, -34], fl: [-4.5, 0], kl: [-4, -8], fr: [4.5, 0], kr: [4, -8], dy: 0, lean: 0 },
  sit: { hl: [-7.5, -12], el: [-8.5, -17], hr: [7.5, -12], er: [8.5, -17], fl: [-4, 0], kl: [-4, -7], fr: [4, 0], kr: [4, -7], dy: 6, lean: 0 },
  point: { hl: [-8, -16], el: [-8.6, -23], hr: [15, -29], er: [10, -28], fl: [-3, 0], kl: [-3, -8], fr: [3, 0], kr: [3, -8], dy: 0, lean: 0 },
  carry: { hl: [-4.5, -21], el: [-9, -21], hr: [4.5, -21], er: [9, -21], fl: [-3, 0], kl: [-3, -8], fr: [3, 0], kr: [3, -8], dy: 0, lean: 0 },
  reach: { hl: [-8, -16], el: [-8.6, -23], hr: [5, -47], er: [8, -38], fl: [-3, 0], kl: [-3, -8], fr: [3, 0], kr: [3, -8], dy: 0, lean: 0 },
  dance: { hl: [-12, -37], el: [-11, -30], hr: [11, -20], er: [11.5, -26], fl: [-6, 0], kl: [-5, -8], fr: [8.5, -7], kr: [9, -12], dy: 0, lean: -3 },
  hands: { hl: [-4, -36], el: [-9, -30], hr: [4, -36], er: [9, -30], fl: [-3, 0], kl: [-3, -8], fr: [3, 0], kr: [3, -8], dy: 0, lean: 0 },
  shrug: { hl: [-12, -27], el: [-10, -22], hr: [12, -27], er: [10, -22], fl: [-3, 0], kl: [-3, -8], fr: [3, 0], kr: [3, -8], dy: 0, lean: 0 },
  tumble: { hl: [-13, -38], el: [-11, -31], hr: [12, -22], er: [12, -28], fl: [-8, -6], kl: [-6, -11], fr: [9, -2], kr: [5, -8], dy: 0, lean: 10 },
};
const HEAD_Y = -37;

function hairBack(style: string, c: string, r: number, hy: number) {
  switch (style) {
    case 'long': return `<path d="M${n(-r - 1)} ${n(hy)} Q${n(-r - 2.5)} ${n(hy + r * 2.3)} ${n(-r + 1)} ${n(hy + r * 2.5)} L${n(r - 1)} ${n(hy + r * 2.5)} Q${n(r + 2.5)} ${n(hy + r * 2.3)} ${n(r + 1)} ${n(hy)} Z" fill="${c}" ${O}/>`;
    case 'pony': return `<path d="M${n(r * 0.6)} ${n(hy - r * 0.6)} Q${n(r + 6)} ${n(hy - r * 0.2)} ${n(r + 3)} ${n(hy + r * 1.6)} Q${n(r + 0.5)} ${n(hy + r * 0.6)} ${n(r * 0.6)} ${n(hy)} Z" fill="${c}" ${O}/>`;
    case 'braid': return `<path d="M${n(-r * 0.2)} ${n(hy + r * 0.4)} q-1.6 3 0 6 q1.6 3 0 6 q-1.6 3 0 6" fill="none" stroke="${INK}" stroke-width="4.6" stroke-linecap="round"/><path d="M${n(-r * 0.2)} ${n(hy + r * 0.4)} q-1.6 3 0 6 q1.6 3 0 6 q-1.6 3 0 6" fill="none" stroke="${c}" stroke-width="2.8" stroke-linecap="round"/>`;
    case 'bob': return `<path d="M${n(-r - 1.2)} ${n(hy - 1)} Q${n(-r - 1.6)} ${n(hy + r * 1.05)} ${n(-r * 0.5)} ${n(hy + r * 1.05)} L${n(r * 0.5)} ${n(hy + r * 1.05)} Q${n(r + 1.6)} ${n(hy + r * 1.05)} ${n(r + 1.2)} ${n(hy - 1)} Z" fill="${c}" ${O}/>`;
    case 'afro': return `<circle cx="0" cy="${n(hy - 1.5)}" r="${n(r + 3.4)}" fill="${c}" ${O}/>`;
    default: return '';
  }
}
function hairFront(style: string, c: string, r: number, hy: number, bows?: string) {
  const cap = `<path d="M${n(-r - 0.4)} ${n(hy + 0.6)} Q${n(-r - 0.6)} ${n(hy - r * 1.25)} 0 ${n(hy - r * 1.12)} Q${n(r + 0.6)} ${n(hy - r * 1.25)} ${n(r + 0.4)} ${n(hy + 0.6)} Q${n(r * 0.55)} ${n(hy - r * 0.5)} ${n(-r * 0.1)} ${n(hy - r * 0.62)} Q${n(-r * 0.6)} ${n(hy - r * 0.35)} ${n(-r - 0.4)} ${n(hy + 0.6)} Z" fill="${c}" ${O}/>`;
  switch (style) {
    case 'bald': return `<path d="M${n(-r)} ${n(hy + 0.5)} q-1 -2 0.4 -3.4 M${n(r)} ${n(hy + 0.5)} q1 -2 -0.4 -3.4" fill="none" stroke="${c}" stroke-width="2"/>`;
    case 'spiky': return `<path d="M${n(-r - 0.4)} ${n(hy)} L${n(-r)} ${n(hy - r * 0.9)} L${n(-r * 0.5)} ${n(hy - r * 0.8)} L${n(-r * 0.3)} ${n(hy - r * 1.5)} L${n(0.4)} ${n(hy - r * 0.95)} L${n(r * 0.5)} ${n(hy - r * 1.45)} L${n(r * 0.6)} ${n(hy - r * 0.8)} L${n(r + 0.8)} ${n(hy - r * 1.05)} L${n(r + 0.4)} ${n(hy)} Q0 ${n(hy - r * 0.6)} ${n(-r - 0.4)} ${n(hy)} Z" fill="${c}" ${O}/>`;
    case 'curly': return [[-r * 0.8, -r * 0.55], [-r * 0.35, -r * 0.95], [r * 0.2, -r * 1.0], [r * 0.75, -r * 0.6], [-r * 1.0, 0], [r * 1.0, 0]].map(([x, y]) => `<circle cx="${n(x)}" cy="${n(hy + y)}" r="${n(r * 0.48)}" fill="${c}" ${O}/>`).join('');
    case 'bun': return cap + `<circle cx="0" cy="${n(hy - r * 1.3)}" r="${n(r * 0.48)}" fill="${c}" ${O}/>`;
    case 'bunches': {
      const b = (sx: number) => `<ellipse cx="${n(sx * (r + 2.4))}" cy="${n(hy + 0.6)}" rx="2.6" ry="3.6" fill="${c}" ${O} transform="rotate(${sx * 20} ${n(sx * (r + 2.4))} ${n(hy + 0.6)})"/>` +
        (bows ? `<path d="M${n(sx * (r + 0.6) - 1.8)} ${n(hy - 2.6)} l1.8 1.2 l1.8 -1.2 l0 2.6 l-1.8 -1.2 l-1.8 1.2 Z" fill="${bows}" ${O}/>` : '');
      return b(-1) + b(1) + cap;
    }
    case 'afro': return '';
    case 'fringe': return cap + `<path d="M${n(-r * 0.8)} ${n(hy - r * 0.4)} Q0 ${n(hy - r * 0.1)} ${n(r * 0.8)} ${n(hy - r * 0.4)}" fill="${c}" ${O}/>`;
    default: return cap;
  }
}
function hatSvg(hat: string, c: string, r: number, hy: number) {
  const top = hy - r * 0.6;
  switch (hat) {
    case 'cap': return `<path d="M${n(-r - 0.3)} ${n(top + 1.2)} Q${n(-r)} ${n(hy - r * 1.35)} 0 ${n(hy - r * 1.3)} Q${n(r)} ${n(hy - r * 1.35)} ${n(r + 0.3)} ${n(top + 1.2)} Z" fill="${c}" ${O}/><path d="M${n(r * 0.1)} ${n(top + 1.2)} L${n(r + 5)} ${n(top + 2.2)} L${n(r)} ${n(top - 0.3)}" fill="${c}" ${O}/>`;
    case 'beret': return `<ellipse cx="-1" cy="${n(top - 1)}" rx="${n(r + 1.8)}" ry="3" fill="${c}" ${O}/><circle cx="-1" cy="${n(top - 4)}" r="1" fill="${c}" ${O}/>`;
    case 'tophat': return `<rect x="${n(-r * 0.75)}" y="${n(top - 9)}" width="${n(r * 1.5)}" height="9" fill="${c}" ${O}/><rect x="${n(-r - 2)}" y="${n(top - 0.6)}" width="${n(r * 2 + 4)}" height="2" rx="1" fill="${c}" ${O}/>`;
    case 'bowler': return `<path d="M${n(-r * 0.8)} ${n(top)} Q${n(-r * 0.8)} ${n(top - 7.5)} 0 ${n(top - 7.5)} Q${n(r * 0.8)} ${n(top - 7.5)} ${n(r * 0.8)} ${n(top)} Z" fill="${c}" ${O}/><rect x="${n(-r - 1.8)}" y="${n(top - 0.6)}" width="${n(r * 2 + 3.6)}" height="1.8" rx=".9" fill="${c}" ${O}/>`;
    case 'beanie': return `<path d="M${n(-r - 0.5)} ${n(top + 1.6)} Q${n(-r)} ${n(hy - r * 1.45)} 0 ${n(hy - r * 1.4)} Q${n(r)} ${n(hy - r * 1.45)} ${n(r + 0.5)} ${n(top + 1.6)} Z" fill="${c}" ${O}/><rect x="${n(-r - 0.8)}" y="${n(top)}" width="${n(r * 2 + 1.6)}" height="2.6" rx="1.2" fill="${c}" ${O}/><circle cx="0" cy="${n(hy - r * 1.5)}" r="1.8" fill="#fff" ${O}/>`;
    case 'sunhat': return `<ellipse cx="0" cy="${n(top + 0.4)}" rx="${n(r + 5.5)}" ry="2.6" fill="${c}" ${O}/><path d="M${n(-r * 0.75)} ${n(top + 0.4)} Q${n(-r * 0.7)} ${n(top - 6)} 0 ${n(top - 6)} Q${n(r * 0.7)} ${n(top - 6)} ${n(r * 0.75)} ${n(top + 0.4)} Z" fill="${c}" ${O}/><path d="M${n(-r * 0.75)} ${n(top - 0.8)} L${n(r * 0.75)} ${n(top - 0.8)}" stroke="#ff5a5f" stroke-width="1.6"/>`;
    case 'headscarf': return `<path d="M${n(-r - 1)} ${n(hy + r * 0.6)} Q${n(-r - 1.6)} ${n(hy - r * 1.4)} 0 ${n(hy - r * 1.25)} Q${n(r + 1.6)} ${n(hy - r * 1.4)} ${n(r + 1)} ${n(hy + r * 0.6)} Q${n(r * 0.5)} ${n(hy - r * 0.55)} 0 ${n(hy - r * 0.6)} Q${n(-r * 0.5)} ${n(hy - r * 0.55)} ${n(-r - 1)} ${n(hy + r * 0.6)} Z" fill="${c}" ${O}/><circle cx="-2" cy="${n(hy - r * 0.95)}" r=".8" fill="#fff"/><circle cx="2" cy="${n(hy - r * 0.8)}" r=".8" fill="#fff"/>`;
    case 'chef': return `<rect x="${n(-r * 0.7)}" y="${n(top - 4)}" width="${n(r * 1.4)}" height="4.6" fill="#fff" ${O}/><circle cx="${n(-r * 0.45)}" cy="${n(top - 6)}" r="3" fill="#fff" ${O}/><circle cx="${n(r * 0.45)}" cy="${n(top - 6)}" r="3" fill="#fff" ${O}/><circle cx="0" cy="${n(top - 8)}" r="3.4" fill="#fff" ${O}/>`;
    case 'bucket': return `<path d="M${n(-r - 1.5)} ${n(hy + r * 0.9)} L${n(-r * 0.7)} ${n(top - 7)} L${n(r * 0.7)} ${n(top - 7)} L${n(r + 1.5)} ${n(hy + r * 0.9)} Z" fill="${c}" ${O}/><path d="M${n(-r - 1.5)} ${n(hy + r * 0.9)} Q0 ${n(hy + r * 1.6)} ${n(r + 1.5)} ${n(hy + r * 0.9)}" fill="none" stroke="${INK}" stroke-width="1"/>`;
    case 'hood': return `<path d="M${n(-r - 1.8)} ${n(hy + r * 0.9)} Q${n(-r - 2.4)} ${n(hy - r * 1.55)} 0 ${n(hy - r * 1.45)} Q${n(r + 2.4)} ${n(hy - r * 1.55)} ${n(r + 1.8)} ${n(hy + r * 0.9)} L${n(r)} ${n(hy + r * 0.6)} Q${n(r * 1.05)} ${n(hy - r * 1.1)} 0 ${n(hy - r * 1.1)} Q${n(-r * 1.05)} ${n(hy - r * 1.1)} ${n(-r)} ${n(hy + r * 0.6)} Z" fill="${c}" ${O}/>`;
    case 'flowers': return ['#ff5a5f', '#ffc83d', '#3fa7f5', '#ff6fb5', '#ffffff', '#ff8a3d'].map((fc, i) => {
      const a = Math.PI * (1.05 + i * 0.18); const x = Math.cos(a) * (r + 0.6), y = hy + Math.sin(a) * (r + 0.6) + 0.4;
      return `<circle cx="${n(x)}" cy="${n(y)}" r="2.2" fill="${fc}" ${O}/><circle cx="${n(x)}" cy="${n(y)}" r=".7" fill="#ffd23f"/>`;
    }).join('') + `<path d="M${n(r * 0.9)} ${n(hy - 1)} q3 4 1 9 M${n(r * 0.9)} ${n(hy - 1)} q5 3 4 9" fill="none" stroke="#ff5a5f" stroke-width="1.3"/><path d="M${n(r * 0.95)} ${n(hy - 1.5)} q4 3 5 8" fill="none" stroke="#3fa7f5" stroke-width="1.3"/>`;
    case 'crown': return `<path d="M${n(-r * 0.8)} ${n(top)} L${n(-r * 0.9)} ${n(top - 6)} L${n(-r * 0.4)} ${n(top - 2.6)} L0 ${n(top - 7)} L${n(r * 0.4)} ${n(top - 2.6)} L${n(r * 0.9)} ${n(top - 6)} L${n(r * 0.8)} ${n(top)} Z" fill="#ffc83d" ${O}/>`;
    case 'pot': return `<path d="M${n(-r - 1.4)} ${n(hy + 0.4)} L${n(-r - 0.6)} ${n(top - 6)} L${n(r + 0.6)} ${n(top - 6)} L${n(r + 1.4)} ${n(hy + 0.4)} Z" fill="#9aa3b5" ${O}/><path d="M${n(-r - 1.4)} ${n(top - 1)} h-3 M${n(r + 1.4)} ${n(top - 1)} h3" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/><path d="M-2 ${n(top - 7)} q-1 -3 1 -5 M2 ${n(top - 7)} q1 -3 -1 -5" stroke="#cfd6e2" stroke-width="1.2" fill="none"/>`;
    default: return '';
  }
}
function faceSvg(face: Face, r: number, hy: number, kid: boolean, glasses: boolean) {
  const ex = r * 0.36, ey = hy - r * 0.02;
  let eyes = `<circle cx="${n(-ex)}" cy="${n(ey)}" r=".95" fill="${INK}"/><circle cx="${n(ex)}" cy="${n(ey)}" r=".95" fill="${INK}"/>`;
  if (face === 'sleep' || face === 'laugh') eyes = `<path d="M${n(-ex - 1.2)} ${n(ey)} q1.2 ${face === 'laugh' ? -1.3 : 1.1} 2.4 0 M${n(ex - 1.2)} ${n(ey)} q1.2 ${face === 'laugh' ? -1.3 : 1.1} 2.4 0" fill="none" stroke="${INK}" stroke-width=".9" stroke-linecap="round"/>`;
  if (face === 'o' || face === 'worried') eyes = `<circle cx="${n(-ex)}" cy="${n(ey)}" r="1.3" fill="#fff" stroke="${INK}" stroke-width=".7"/><circle cx="${n(ex)}" cy="${n(ey)}" r="1.3" fill="#fff" stroke="${INK}" stroke-width=".7"/><circle cx="${n(-ex)}" cy="${n(ey)}" r=".6" fill="${INK}"/><circle cx="${n(ex)}" cy="${n(ey)}" r=".6" fill="${INK}"/>`;
  if (face === 'cross') eyes += `<path d="M${n(-ex - 1.4)} ${n(ey - 2.2)} l2.2 .8 M${n(ex + 1.4)} ${n(ey - 2.2)} l-2.2 .8" stroke="${INK}" stroke-width=".8"/>`;
  const my = hy + r * 0.42;
  const mouth: Record<Face, string> = {
    smile: `<path d="M-1.8 ${n(my)} q1.8 1.6 3.6 0" fill="none" stroke="${INK}" stroke-width=".85" stroke-linecap="round"/>`,
    grin: `<path d="M-2.3 ${n(my - 0.3)} q2.3 2.6 4.6 0 Z" fill="#fff" stroke="${INK}" stroke-width=".8"/>`,
    laugh: `<path d="M-2.4 ${n(my - 0.5)} q2.4 3.6 4.8 0 Z" fill="#b8324b" stroke="${INK}" stroke-width=".8"/>`,
    o: `<ellipse cx="0" cy="${n(my + 0.3)}" rx="1.2" ry="1.5" fill="#b8324b" stroke="${INK}" stroke-width=".7"/>`,
    sleep: `<path d="M-1.2 ${n(my)} h2.4" stroke="${INK}" stroke-width=".8" stroke-linecap="round"/>`,
    worried: `<path d="M-1.8 ${n(my + 0.8)} q1.8 -1.6 3.6 0" fill="none" stroke="${INK}" stroke-width=".85" stroke-linecap="round"/>`,
    cheeky: `<path d="M-1.8 ${n(my)} q1.8 1.6 3.6 -0.6" fill="none" stroke="${INK}" stroke-width=".85" stroke-linecap="round"/><path d="M0.4 ${n(my + 0.6)} q.9 1.6 1.8 0" fill="#ff7aa8" stroke="${INK}" stroke-width=".6"/>`,
    cross: `<path d="M-1.8 ${n(my + 0.6)} h3.6" stroke="${INK}" stroke-width=".85" stroke-linecap="round"/>`,
  };
  const cheeks = kid || face === 'laugh' || face === 'grin' ? `<circle cx="${n(-r * 0.62)}" cy="${n(hy + r * 0.3)}" r="1.25" fill="#ff8fab" opacity=".55"/><circle cx="${n(r * 0.62)}" cy="${n(hy + r * 0.3)}" r="1.25" fill="#ff8fab" opacity=".55"/>` : '';
  const gl = glasses ? `<circle cx="${n(-ex)}" cy="${n(ey)}" r="1.9" fill="#e9f6ff" fill-opacity=".5" stroke="${INK}" stroke-width=".7"/><circle cx="${n(ex)}" cy="${n(ey)}" r="1.9" fill="#e9f6ff" fill-opacity=".5" stroke="${INK}" stroke-width=".7"/><path d="M${n(-ex + 1.9)} ${n(ey)} h${n(2 * ex - 3.8)}" stroke="${INK}" stroke-width=".7"/>` : '';
  return cheeks + eyes + gl + mouth[face];
}

/** A small cartoon person. Origin at the feet. Adults are about 46 units tall, children about 33. */
export function person(p: PersonSpec = {}, r: R = Math.random): string {
  const pose = p.pose || 'stand', s = SK[pose];
  const skin = p.skin || pick(r, SKIN), hair = p.hair || pick(r, HAIR), top = p.top || pick(r, CLOTH), bottom = p.bottom || pick(r, DARK);
  const shoes = p.shoes || pick(r, ['#2b2238', '#5b3b2a', '#ffffff', '#e94e3c', '#3fa7f5']);
  const hairStyle = p.hairStyle || pick(r, ['short', 'short', 'bob', 'long', 'bun', 'pony', 'curly', 'spiky', 'bald', 'fringe', 'afro', 'braid']);
  const face = p.face || pick(r, ['smile', 'smile', 'grin', 'smile', 'o', 'laugh', 'cheeky'] as Face[]);
  const hr = p.kid ? 7.4 : 6.3, dy = s.dy, hy = HEAD_Y + dy;
  const sh = (x: number, y: number): [number, number] => [x + s.lean * ((-y - 15) / 22), y + (y < -14 ? dy : 0)];
  const P = (pt: [number, number]) => `${n(pt[0])} ${n(pt[1])}`;
  const shoulderL = sh(-5.6, -29.5), shoulderR = sh(5.6, -29.5), hipL: [number, number] = [-2.6, -15 + dy * 0.85], hipR: [number, number] = [2.6, -15 + dy * 0.85];
  const legC = p.dress ? skin : bottom;
  const legs = (pose === 'sit'
    ? limb(`M${P(hipL)} Q${n(hipL[0] - 1)} ${n(hipL[1] + 3)} ${P(s.kl)} L${P(s.fl)}`, legC, 3.6) + limb(`M${P(hipR)} Q${n(hipR[0] + 1)} ${n(hipR[1] + 3)} ${P(s.kr)} L${P(s.fr)}`, legC, 3.6)
    : limb(`M${P(hipL)} Q${P(s.kl)} ${P(s.fl)}`, legC, 3.8) + limb(`M${P(hipR)} Q${P(s.kr)} ${P(s.fr)}`, legC, 3.8))
    + (p.socks ? limb(`M${n(s.fl[0])} ${n(s.fl[1] - 3)} L${P(s.fl)}`, p.socks, 3.8) + limb(`M${n(s.fr[0])} ${n(s.fr[1] - 3)} L${P(s.fr)}`, p.socks, 3.8) : '')
    + `<ellipse cx="${n(s.fl[0] - 0.8)}" cy="${n(s.fl[1] - 0.3)}" rx="3" ry="1.8" fill="${shoes}" ${O}/><ellipse cx="${n(s.fr[0] + 0.8)}" cy="${n(s.fr[1] - 0.3)}" rx="3" ry="1.8" fill="${shoes}" ${O}/>`;
  const sleeve = p.coat || p.dress || r() < 0.6 ? top : skin;
  const arm = (shp: [number, number], el: [number, number], h: [number, number]) => {
    const e = sh(el[0], el[1]), hh = sh(h[0], h[1]);
    return limb(`M${P(shp)} Q${P(e)} ${P(hh)}`, sleeve, 3.2) + `<circle cx="${n(hh[0])}" cy="${n(hh[1])}" r="1.9" fill="${skin}" ${O}/>`;
  };
  const tl = sh(-6.4, -30), tr = sh(6.4, -30);
  const hemY = p.dress || p.coat ? -7 + dy : -14.2 + dy * 0.85, hemW = p.dress ? 10.5 : p.coat ? 8.6 : 7.2;
  const torso = `<path d="M${P(tl)} Q${n((tl[0] + tr[0]) / 2)} ${n(tl[1] - 2.4)} ${P(tr)} L${n(hemW + s.lean * 0.1)} ${n(hemY)} Q0 ${n(hemY + (p.dress ? 2.6 : 1.4))} ${n(-hemW + s.lean * 0.1)} ${n(hemY)} Z" fill="${top}" ${O}/>`
    + (p.stripes ? `<path d="M${n(tl[0] + 0.6)} ${n(-25 + dy)} h${n(tr[0] - tl[0] - 1.2)} M${n(tl[0] + 0.3)} ${n(-20.5 + dy)} h${n(tr[0] - tl[0] - 0.4)}" stroke="${p.stripes}" stroke-width="1.8"/>` : '')
    + (p.coat ? `<path d="M${n((tl[0] + tr[0]) / 2)} ${n(tl[1] - 1)} L${n(s.lean * 0.1)} ${n(hemY + 1)}" stroke="${INK}" stroke-width=".7"/><circle cx="${n(s.lean * 0.2 + 1.4)}" cy="${n(-24 + dy)}" r=".6" fill="${INK}"/><circle cx="${n(s.lean * 0.15 + 1.4)}" cy="${n(-19 + dy)}" r=".6" fill="${INK}"/>` : '')
    + (p.apron ? `<path d="M${n(-4 + s.lean * 0.3)} ${n(-24 + dy)} h8 l1 ${n(hemY + 24 - dy + 3)} h-10 Z" fill="${p.apron}" ${O}/>` : '')
    + (p.scarf ? `<path d="M${n(tl[0] + 1)} ${n(tl[1] + 0.6)} Q${n((tl[0] + tr[0]) / 2)} ${n(tl[1] + 3.2)} ${n(tr[0] - 1)} ${n(tr[1] + 0.6)}" stroke="${INK}" stroke-width="4.2" fill="none" stroke-linecap="round"/><path d="M${n(tl[0] + 1)} ${n(tl[1] + 0.6)} Q${n((tl[0] + tr[0]) / 2)} ${n(tl[1] + 3.2)} ${n(tr[0] - 1)} ${n(tr[1] + 0.6)}" stroke="${p.scarf}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M${n(tr[0] - 2.4)} ${n(tr[1] + 2)} l1 6" stroke="${p.scarf}" stroke-width="2.4" stroke-linecap="round"/>` : '')
    + (p.bag ? `<path d="M${n(tl[0] + 1)} ${n(tl[1])} L${n(tr[0] + 1.6)} ${n(-14 + dy)}" stroke="${INK}" stroke-width=".9"/><rect x="${n(tr[0] - 0.6)}" y="${n(-17 + dy)}" width="5" height="4.6" rx="1" fill="${p.bag}" ${O}/>` : '');
  const hx = s.lean * 0.95;
  const head = `<g transform="translate(${n(hx)} 0)">${hairBack(hairStyle, hair, hr, hy)}<circle cx="0" cy="${n(hy)}" r="${hr}" fill="${skin}" ${O}/>`
    + (p.beard ? `<path d="M${n(-hr + 0.6)} ${n(hy + 0.4)} Q${n(-hr + 1)} ${n(hy + hr + 3)} 0 ${n(hy + hr + 3)} Q${n(hr - 1)} ${n(hy + hr + 3)} ${n(hr - 0.6)} ${n(hy + 0.4)} Q0 ${n(hy + hr * 0.75)} ${n(-hr + 0.6)} ${n(hy + 0.4)} Z" fill="${hair}" ${O}/>` : '')
    + faceSvg(face, hr, hy, !!p.kid, !!p.glasses)
    + (p.moustache ? `<path d="M-3 ${n(hy + hr * 0.3)} q1.5 -1.2 3 0 q1.5 -1.2 3 0 q-1.5 1.6 -3 0.4 q-1.5 1.2 -3 -0.4Z" fill="${hair}" ${O}/>` : '')
    + (p.hat === 'hood' || p.hat === 'headscarf' || p.hat === 'bucket' || p.hat === 'pot' ? '' : hairFront(hairStyle, hair, hr, hy, p.bows))
    + (p.hat ? hatSvg(p.hat, p.hatColour || pick(r, CLOTH), hr, hy) : '') + `</g>`;
  const handAt = (h: [number, number], svg?: string) => svg ? at(sh(h[0], h[1])[0], sh(h[0], h[1])[1], svg) : '';
  // Arms behind the body for "carry"/"hands" poses would be hidden; draw arms in front.
  const body = legs + torso + head + arm(shoulderL, s.el, s.hl) + arm(shoulderR, s.er, s.hr) + handAt(s.hl, p.holdL) + handAt(s.hr, p.holdR);
  const sc = p.kid ? 0.72 : p.old ? 0.97 : 1;
  const tf = [p.flip ? 'scale(-1 1)' : '', sc !== 1 ? `scale(${sc})` : '', pose === 'tumble' ? 'rotate(-14)' : ''].filter(Boolean).join(' ');
  return (tf ? `<g transform="${tf}">` : '<g>') + `<ellipse cx="0" cy="0.6" rx="8" ry="2.2" fill="#000" opacity=".12"/>` + body + '</g>';
}
/** A random passer-by. */
export function randomPerson(r: R, over: PersonSpec = {}): string {
  const kid = r() < 0.24, old = !kid && r() < 0.16, dress = r() < 0.28;
  const poses: Pose[] = ['stand', 'walk', 'walk', 'walk', 'wave', 'point', 'stand', 'run', 'shrug', 'carry', 'hands'];
  const hat = r() < 0.32 ? pick(r, ['cap', 'beret', 'beanie', 'sunhat', 'bowler', 'cap', 'beanie']) : old && r() < 0.5 ? 'headscarf' : undefined;
  const hold = r() < 0.38 ? pick(r, HOLDABLES)(r) : undefined;
  return person({ kid, old, dress, coat: !dress && r() < 0.3, glasses: r() < 0.16, beard: !kid && !dress && r() < 0.12, moustache: !kid && !dress && r() < 0.1,
    hair: old ? pick(r, ['#9b9b9b', '#dedede', '#cfcfcf']) : undefined, hat, flip: r() < 0.5, pose: pick(r, poses), holdR: hold,
    scarf: r() < 0.22 ? pick(r, CLOTH) : undefined, bag: r() < 0.2 ? pick(r, CLOTH) : undefined, stripes: r() < 0.15 ? '#ffffff' : undefined, ...over }, r);
}

/* ---------------------------------------------------------------- small things people hold */
export const HOLDABLES: ((r: R) => string)[] = [
  r => balloon(pick(r, ['#ff5a5f', '#3fa7f5', '#ffc83d', '#7bd389', '#c56cf0'])),
  () => `<path d="M0 0 l2.4 -5 l2.4 5 Z" fill="#f7c873" ${O}/><circle cx="2.4" cy="-6" r="2.6" fill="#ff9ec4" ${O}/>`,                      // ice cream
  () => `<rect x="-1" y="-6" width="6" height="7" rx="1" fill="#e9e3d6" ${O}/><path d="M0 -6 q2.4 -3 4.8 0" fill="none" stroke="${INK}" stroke-width=".8"/>`, // paper bag
  () => `<rect x="-0.5" y="-5" width="3.6" height="6" rx=".8" fill="#2b2238" ${O}/><rect x=".2" y="-4.3" width="2.2" height="3.6" fill="#9ad0ff"/>`, // phone
  r => `<path d="M0 0 L0 -14" stroke="${INK}" stroke-width="1"/><path d="M-8 -12 Q0 -20 8 -12 Z" fill="${pick(r, CLOTH)}" ${O}/>`,              // umbrella
  () => `<rect x="-3" y="-4" width="7" height="5" rx="1" fill="#3a3a52" ${O}/><circle cx=".5" cy="-1.5" r="1.6" fill="#9ad0ff" ${O}/>`,            // camera
  () => `<rect x="-1" y="-1" width="7" height="9" fill="#f2efe6" ${O}/><path d="M0 1.5 h5 M0 3.5 h5 M0 5.5 h3" stroke="#9b9b9b" stroke-width=".6"/>`, // newspaper
  () => `<path d="M-2 0 q4 -9 8 0 Z" fill="#7bd389" ${O}/><circle cx="2" cy="-4" r="1.4" fill="#ff5a5f"/>`,                                           // shopping bag of veg
  () => `<ellipse cx="2" cy="-2" rx="4" ry="2" fill="#e6b36a" ${O}/>`,                                                                                 // bread loaf
  () => `<path d="M0 0 l0 -10" stroke="#7a4b2a" stroke-width="1.2"/><circle cx="0" cy="-12" r="3" fill="#ff6fb5" ${O}/><circle cx="0" cy="-12" r="1" fill="#ffd23f"/>`, // flower
];
export function balloon(c: string, h = 22) {
  return `<path d="M0 0 q-2 ${n(-h * 0.4)} 1 ${n(-h * 0.7)} q2 ${n(-h * 0.2)} 0 ${n(-h * 0.3)}" fill="none" stroke="${INK}" stroke-width=".6"/><ellipse cx="0" cy="${n(-h - 4.5)}" rx="4.2" ry="5" fill="${c}" ${O}/><ellipse cx="-1.4" cy="${n(-h - 6.4)}" rx="1" ry="1.6" fill="#fff" opacity=".6"/>`;
}

/* ---------------------------------------------------------------- animals */
export function pigeon(r: R = Math.random, peck = false) {
  const c = pick(r, ['#a7afc2', '#9aa3b5', '#b9c0cf', '#8c94a8']);
  return `<g transform="scale(${r() < 0.5 ? -1 : 1} 1)"><ellipse cx="0" cy="-3.6" rx="4.6" ry="3.2" fill="${c}" ${O}/><path d="M-4 -4 l-3 -1 l1 2.6 Z" fill="${c}" ${O}/>`
    + (peck ? `<circle cx="4.2" cy="-1.8" r="2" fill="${c}" ${O}/><path d="M6 -1.2 l1.6 .6 l-1.6 .5Z" fill="#f2a33a" ${O}/>` : `<circle cx="3.8" cy="-6.8" r="2.2" fill="${c}" ${O}/><path d="M5.8 -6.8 l1.8 .5 l-1.8 .6Z" fill="#f2a33a" ${O}/><circle cx="4.3" cy="-7.3" r=".5" fill="${INK}"/><path d="M2.6 -5.2 q1.2 .8 2.4 0" stroke="#7fd1a8" stroke-width="1" fill="none"/>`)
    + `<path d="M-1 -.6 v1 M1.4 -.6 v1" stroke="#f2a33a" stroke-width=".9"/></g>`;
}
export function dog(c = '#c98b4e', pose: 'stand' | 'run' | 'sit' = 'stand', flip = false) {
  const legs = pose === 'run' ? `<path d="M-7 -4 l-4 3 M-4 -4 l-2 4 M5 -4 l3 4 M7 -4 l5 2" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M-7 -4 l-4 3 M-4 -4 l-2 4 M5 -4 l3 4 M7 -4 l5 2" stroke="${c}" stroke-width="1.4" stroke-linecap="round"/>`
    : pose === 'sit' ? '' : `<path d="M-6 -4 v4 M-3 -4 v4 M4 -4 v4 M7 -4 v4" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M-6 -4 v4 M-3 -4 v4 M4 -4 v4 M7 -4 v4" stroke="${c}" stroke-width="1.4" stroke-linecap="round"/>`;
  const body = pose === 'sit' ? `<ellipse cx="0" cy="-5" rx="5.5" ry="5" fill="${c}" ${O}/>` : `<ellipse cx="0" cy="-6" rx="9" ry="4" fill="${c}" ${O}/>`;
  return `<g${flip ? ' transform="scale(-1 1)"' : ''}>${legs}<path d="M-8.5 -7 q-4 -4 -3 -8" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M-8.5 -7 q-4 -4 -3 -8" fill="none" stroke="${c}" stroke-width="1.4" stroke-linecap="round"/>${body}<circle cx="8.5" cy="${pose === 'sit' ? -11 : -9.5}" r="4" fill="${c}" ${O}/><ellipse cx="7" cy="${pose === 'sit' ? -13 : -11.5}" rx="1.6" ry="3" fill="#7a4b2a" ${O} transform="rotate(20 7 -12)"/><circle cx="12.2" cy="${pose === 'sit' ? -10.6 : -9}" r="1" fill="${INK}"/><circle cx="9.6" cy="${pose === 'sit' ? -12 : -10.6}" r=".6" fill="${INK}"/>${pose === 'run' ? `<path d="M11 -7 q1 2.6 -.6 3" fill="#ff7aa8" ${O}/>` : ''}</g>`;
}
export function cat(c = '#f2a33a', curl = false, flip = false) {
  if (curl) return `<g${flip ? ' transform="scale(-1 1)"' : ''}><ellipse cx="0" cy="-3.4" rx="6.4" ry="3.6" fill="${c}" ${O}/><circle cx="5" cy="-4.6" r="3" fill="${c}" ${O}/><path d="M3.4 -7 l.6 -2.6 l1.6 2 M5.6 -7.4 l1.4 -2.4 l.8 2.4" fill="${c}" ${O}/><path d="M4 -4.6 q.7 .6 1.4 0 M6 -4.6 q.7 .6 1.4 0" stroke="${INK}" stroke-width=".6" fill="none"/><path d="M-6 -3 q-3 3 2 3.6" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M-6 -3 q-3 3 2 3.6" stroke="${c}" stroke-width="1.2" fill="none" stroke-linecap="round"/></g>`;
  return `<g${flip ? ' transform="scale(-1 1)"' : ''}><path d="M-5 -5 q-6 -3 -4 -10" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M-5 -5 q-6 -3 -4 -10" stroke="${c}" stroke-width="1.2" fill="none" stroke-linecap="round"/><ellipse cx="0" cy="-5" rx="5" ry="5" fill="${c}" ${O}/><circle cx="1" cy="-12" r="3.6" fill="${c}" ${O}/><path d="M-1.6 -14 l.2 -3.4 l2 2.2 M2.4 -14.6 l1.8 -2.6 l.4 3" fill="${c}" ${O}/><circle cx="0" cy="-12.4" r=".6" fill="${INK}"/><circle cx="2.6" cy="-12.4" r=".6" fill="${INK}"/><path d="M-2 -10.6 h-3 M4 -10.6 h3" stroke="${INK}" stroke-width=".4"/></g>`;
}
export function goose(flip = false) {
  return `<g${flip ? ' transform="scale(-1 1)"' : ''}><path d="M-2 -1 v1.5 M1.5 -1 v1.5" stroke="#f2a33a" stroke-width="1.2"/><ellipse cx="0" cy="-5" rx="7" ry="4.2" fill="#fff" ${O}/><path d="M4.5 -7 q2 -6 0 -11" fill="none" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/><path d="M4.5 -7 q2 -6 0 -11" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="4.6" cy="-18.6" r="2.6" fill="#fff" ${O}/><path d="M6.8 -18.8 l3.4 1 l-3.2 1 Z" fill="#f2a33a" ${O}/><circle cx="5.2" cy="-19.4" r=".55" fill="${INK}"/></g>`;
}

/* ---------------------------------------------------------------- street furniture and stalls */
export function bench(c = '#8b5a2b') {
  return `<rect x="-16" y="-9" width="32" height="3.2" rx="1" fill="${c}" ${O}/><rect x="-16" y="-15" width="32" height="3" rx="1" fill="${c}" ${O}/><path d="M-13 -6 v6 M13 -6 v6 M-13 -12 v6 M13 -12 v6" stroke="${INK}" stroke-width="1.6"/>`;
}
export function lamp() {
  return `<ellipse cx="0" cy="0" rx="4" ry="1.6" fill="#3a3a52" ${O}/><path d="M0 0 V-46" stroke="${INK}" stroke-width="3"/><path d="M0 0 V-46" stroke="#4b5a77" stroke-width="1.6"/><path d="M-5 -46 h10 l-2 -8 h-6 Z" fill="#ffe9a3" ${O}/><path d="M-5.6 -54 h11.2 l-5.6 -3.4 Z" fill="#3a3a52" ${O}/>`;
}
export function planter(r: R = Math.random) {
  const g = pick(r, ['#5cbf5c', '#4aa856', '#6fcf63']);
  return `<rect x="-9" y="-9" width="18" height="9" rx="1.5" fill="#c8733f" ${O}/><circle cx="0" cy="-22" r="10" fill="${g}" ${O}/><circle cx="-6" cy="-16" r="6.4" fill="${g}" ${O}/><circle cx="6.4" cy="-16.5" r="6.6" fill="${g}" ${O}/><path d="M0 -9 V-14" stroke="#7a4b2a" stroke-width="2"/>`;
}
export function barrel(c = '#a86a3a') {
  return `<path d="M-8 0 Q-10 -9 -8 -18 L8 -18 Q10 -9 8 0 Z" fill="${c}" ${O}/><path d="M-9.3 -5 h18.6 M-9.3 -13 h18.6" stroke="${INK}" stroke-width="1"/><ellipse cx="0" cy="-18" rx="8" ry="2.4" fill="#c98b55" ${O}/>`;
}
export function crate(c = '#d29a5a') {
  return `<rect x="-8" y="-12" width="16" height="12" fill="${c}" ${O}/><path d="M-8 -6 h16 M-8 -12 l16 12" stroke="${INK}" stroke-width=".7"/>`;
}
export function umbrellaTable(c: string, r: R = Math.random) {
  const stripe = pick(r, ['#ffffff', '#ffe9a3']);
  return `<ellipse cx="0" cy="0" rx="12" ry="3.6" fill="#000" opacity=".1"/><path d="M0 0 V-28" stroke="${INK}" stroke-width="1.6"/><ellipse cx="0" cy="-9" rx="9" ry="3" fill="#f6efe2" ${O}/><path d="M-7 -8 v7 M7 -8 v7" stroke="${INK}" stroke-width="1.2"/>`
    + `<path d="M-24 -26 Q0 -44 24 -26 Q18 -23 12 -26 Q6 -23 0 -26 Q-6 -23 -12 -26 Q-18 -23 -24 -26 Z" fill="${c}" ${O}/><path d="M-12 -26 Q-6 -40 0 -40 Q6 -40 12 -26 Q6 -23 0 -26 Q-6 -23 -12 -26Z" fill="${stripe}" ${O}/>`;
}
/** A market stall: striped canopy, counter and goods. The vendor is drawn separately, behind the counter. */
export function stall(c: string, goods: string, w = 64) {
  const hw = w / 2, scal = Array.from({ length: Math.round(w / 8) }, (_, i) => `Q${n(-hw + i * 8 + 4)} ${-28} ${n(-hw + i * 8 + 8)} ${-32}`).join(' ');
  const stripes = Array.from({ length: Math.round(w / 16) }, (_, i) => `<path d="M${n(-hw + i * 16)} -50 L${n(-hw + i * 16 + 8)} -50 L${n(-hw + i * 16 + 8)} -32 L${n(-hw + i * 16)} -32 Z" fill="#fff"/>`).join('');
  return `<path d="M${-hw + 2} -32 V0 M${hw - 2} -32 V0" stroke="${INK}" stroke-width="2.2"/><path d="M${-hw + 2} -32 V0 M${hw - 2} -32 V0" stroke="#8b5a2b" stroke-width="1"/>`
    + `<rect x="${-hw}" y="-14" width="${w}" height="14" fill="#c8915a" ${O}/><path d="M${-hw} -9 h${w}" stroke="${INK}" stroke-width=".6"/>`
    + goods
    + `<path d="M${-hw - 3} -50 L${hw + 3} -50 L${hw + 3} -32 ${''}L${-hw - 3} -32 Z" fill="${c}" ${O}/>${stripes}<path d="M${-hw - 3} -32 ${scal.replace(/^Q/, 'Q')} L${hw + 3} -32" fill="${c}" ${O}/><path d="M${-hw - 3} -50 L${hw + 3} -50 L${hw + 3} -32 L${-hw - 3} -32 Z" fill="none" ${O}/>`;
}
export const GOODS: Record<string, (w: number, r: R) => string> = {
  flowers: (w, r) => Array.from({ length: Math.round(w / 7) }, (_, i) => { const x = -w / 2 + 4 + i * 7; const c = pick(r, ['#ff5a5f', '#ffc83d', '#ff6fb5', '#c56cf0', '#ffffff', '#ff8a3d']);
    return `<path d="M${x} -14 v-6" stroke="#3f9b4a" stroke-width="1.2"/><circle cx="${x}" cy="-21" r="2.8" fill="${c}" ${O}/><circle cx="${x}" cy="-21" r=".9" fill="#ffd23f"/>`; }).join(''),
  apples: (w, r) => Array.from({ length: Math.round(w / 5) }, (_, i) => `<circle cx="${n(-w / 2 + 3 + i * 5)}" cy="${-16 - (i % 2) * 2.6}" r="2.6" fill="${pick(r, ['#e94e3c', '#ff5a5f', '#8fd14f', '#ffc83d'])}" ${O}/>`).join(''),
  bread: w => Array.from({ length: Math.round(w / 9) }, (_, i) => `<ellipse cx="${n(-w / 2 + 5 + i * 9)}" cy="-17" rx="4.4" ry="2.8" fill="#d99b52" ${O}/><path d="M${n(-w / 2 + 3 + i * 9)} -18 l1.4 2 M${n(-w / 2 + 6 + i * 9)} -18.4 l1.4 2" stroke="${INK}" stroke-width=".5"/>`).join(''),
  cheese: w => Array.from({ length: Math.round(w / 8) }, (_, i) => `<path d="M${n(-w / 2 + 2 + i * 8)} -14 l3 -9 l3 9 Z" fill="#f2c76b" ${O}/><path d="M${n(-w / 2 + 3.4 + i * 8)} -17 h3.2 M${n(-w / 2 + 4 + i * 8)} -20 h2" stroke="#9a5b2a" stroke-width=".6"/>`).join(''),
  hats: (w, r) => Array.from({ length: Math.round(w / 12) }, (_, i) => `<ellipse cx="${n(-w / 2 + 7 + i * 12)}" cy="-15" rx="5.4" ry="1.6" fill="${pick(r, CLOTH)}" ${O}/><path d="M${n(-w / 2 + 3.4 + i * 12)} -15 q3.6 -7 7.2 0" fill="${pick(r, CLOTH)}" ${O}/>`).join(''),
  honey: w => Array.from({ length: Math.round(w / 8) }, (_, i) => `<rect x="${n(-w / 2 + 3 + i * 8)}" y="-21" width="5.4" height="7" rx="1.4" fill="#f4b223" ${O}/><rect x="${n(-w / 2 + 2.6 + i * 8)}" y="-22.6" width="6.2" height="2" fill="#c94a3a" ${O}/>`).join(''),
  toys: (w, r) => Array.from({ length: Math.round(w / 10) }, (_, i) => i % 2 ? `<rect x="${n(-w / 2 + 3 + i * 10)}" y="-20" width="6" height="6" fill="${pick(r, CLOTH)}" ${O}/>` : `<circle cx="${n(-w / 2 + 6 + i * 10)}" cy="-17.6" r="3.4" fill="${pick(r, CLOTH)}" ${O}/><path d="M${n(-w / 2 + 2.6 + i * 10)} -17.6 h6.8" stroke="#fff" stroke-width=".8"/>`).join(''),
  amber: w => Array.from({ length: Math.round(w / 6) }, (_, i) => `<circle cx="${n(-w / 2 + 3 + i * 6)}" cy="-16.6" r="2" fill="#f0a030" ${O}/>`).join('') + `<path d="M${-w / 2 + 2} -24 q${w / 4} 6 ${w / 2} 0 q${w / 4} 6 ${w / 2 - 4} 0" stroke="#f0a030" stroke-width="1.8" fill="none"/>`,
  sausages: w => `<path d="M${-w / 2 + 4} -44 h${w - 8}" stroke="${INK}" stroke-width=".8"/>` + Array.from({ length: Math.round(w / 7) }, (_, i) => `<path d="M${n(-w / 2 + 6 + i * 7)} -44 q-1.4 7 0 12" stroke="${INK}" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M${n(-w / 2 + 6 + i * 7)} -44 q-1.4 7 0 12" stroke="#b5523a" stroke-width="2.4" stroke-linecap="round" fill="none"/>`).join('') + `<rect x="${-w / 2 + 4}" y="-19" width="${w - 8}" height="5" rx="2" fill="#b5523a" ${O}/>`,
  balloons: (w, r) => Array.from({ length: 6 }, (_, i) => at(-w / 2 + 6 + i * (w - 12) / 5, -14, balloon(pick(r, ['#ff5a5f', '#3fa7f5', '#ffc83d', '#7bd389', '#c56cf0', '#ff6fb5']), 16 + (i % 3) * 5))).join(''),
  wood: w => Array.from({ length: Math.round(w / 9) }, (_, i) => `<rect x="${n(-w / 2 + 2 + i * 9)}" y="-21" width="6" height="7" rx="1" fill="#e0b27a" ${O}/><circle cx="${n(-w / 2 + 5 + i * 9)}" cy="-23.4" r="2.4" fill="#e0b27a" ${O}/>`).join(''),
  veg: (w, r) => Array.from({ length: Math.round(w / 6) }, (_, i) => i % 3 === 0 ? `<path d="M${n(-w / 2 + 3 + i * 6)} -14 l1.6 -7 l1.6 7Z" fill="#ff8a3d" ${O}/>` : `<circle cx="${n(-w / 2 + 4.6 + i * 6)}" cy="-16.6" r="2.6" fill="${pick(r, ['#8fd14f', '#c56cf0', '#e94e3c'])}" ${O}/>`).join(''),
};

/** Splash, puff and motion marks for gags. */
export const puff = (r = 5) => `<g opacity=".9"><circle cx="0" cy="0" r="${r}" fill="#fff" ${O}/><circle cx="${n(r * 0.9)}" cy="${n(-r * 0.4)}" r="${n(r * 0.7)}" fill="#fff" ${O}/><circle cx="${n(-r * 0.9)}" cy="${n(-r * 0.3)}" r="${n(r * 0.65)}" fill="#fff" ${O}/></g>`;
export const motion = (len = 8) => `<path d="M0 0 h-${len} M1 -3 h-${len * 0.7} M1 3 h-${len * 0.7}" stroke="${INK}" stroke-width=".8" stroke-linecap="round"/>`;
export const zzz = () => `<text x="0" y="0" font-family="Fredoka,sans-serif" font-weight="700" font-size="7" fill="${INK}">z</text><text x="4" y="-5" font-family="Fredoka,sans-serif" font-weight="700" font-size="5" fill="${INK}">z</text>`;
export const notes = () => `<path d="M0 0 v-6 l4 -1.4 v6" fill="none" stroke="${INK}" stroke-width=".9"/><ellipse cx="-1" cy="0" rx="1.6" ry="1.1" fill="${INK}"/><ellipse cx="3" cy="-1.4" rx="1.6" ry="1.1" fill="${INK}"/>`;
export const hearts = () => `<path d="M0 0 c-3 -2 -3 -5 0 -4 c3 -1 3 2 0 4Z" fill="#ff5a8a" ${O}/>`;
