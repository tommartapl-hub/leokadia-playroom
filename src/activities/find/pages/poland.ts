/* ======================================================================
   Find Leokadia, page 1: Poland, a busy market square.
   An original scene inspired by a Polish old-town square (it is not a map of any real one):
   a church tower with the bugle-call trumpeter, a long cloth hall with a stork's nest and the
   white eagle flag, painted tenements, stalls, a folk band, a cafe garden and a big crowd.
   Every one of the 15 items appears exactly once.
   ====================================================================== */
import { CLOTH, DARK, GOODS, HAIR, INK, OUT as O, SKIN, at, balloon, barrel, bench, cat, crate, dog, goose, hearts, lamp, limb, motion, n, notes, person, pick, pigeon, planter, puff, randomPerson, rng, stall, umbrellaTable, zzz, type R } from '../art';
import { leokadiaFigure, teddy } from '../leokadia';
import type { FindItem, FindPage, Thing } from '../types';
import { FIND_PAGES } from '../../../content/find-words';

const NAMES = Object.fromEntries(FIND_PAGES.find(p => p.id === 'poland')!.items.map(i => [i.id, i]));
const nm = (id: string) => NAMES[id];

const W = 2600, H = 1800;
/** Leokadia and her lookalikes are drawn a little larger than other children, so a young finder has a fair chance. */
const big = (svg: string) => `<g transform="scale(1.15)">${svg}</g>`;

/* ---------------------------------------------------------------- the 15 things to find */
const dragon = () => `<path d="M-14 -4 q-12 2 -10 -8 q2 4 6 3" fill="#4cb050" ${O}/>`
  + `<ellipse cx="0" cy="-10" rx="11" ry="9" fill="#4cb050" ${O}/><ellipse cx="2" cy="-8" rx="6" ry="6" fill="#f6e27a" ${O}/>`
  + `<path d="M-6 -17 l-6 -9 l7 3 Z M-1 -18 l-3 -10 l6 6 Z" fill="#7fd36a" ${O}/>`
  + `<path d="M-4 -1 v3 M5 -1 v3" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M-4 -1 v3 M5 -1 v3" stroke="#4cb050" stroke-width="1.6" stroke-linecap="round"/>`
  + `<path d="M4 -16 q2 -8 9 -8 q8 0 9 6 q0 5 -7 5 q-8 1 -11 -3Z" fill="#4cb050" ${O}/><circle cx="12" cy="-21" r="1.4" fill="#fff" ${O}/><circle cx="12.3" cy="-21" r=".6" fill="${INK}"/>`
  + `<path d="M8 -24 l1 -4 l2 3.4 M13 -24.4 l2 -4 l1 4" fill="#f2a33a" ${O}/><circle cx="20" cy="-17" r=".7" fill="${INK}"/>`
  + `<path d="M22 -16 q6 -2 9 -6 q-1 4 3 3 q-3 3 1 5 q-7 3 -13 -2Z" fill="#ffb02e" ${O}/><path d="M24 -16 q4 -1 6 -3 q0 2 2 2 q-4 3 -8 1Z" fill="#ffe27a"/>`;
const pierogi = () => `<ellipse cx="0" cy="0" rx="13" ry="5" fill="#fff" ${O}/><ellipse cx="0" cy="-.3" rx="9.6" ry="3.4" fill="#e9f3ff"/>`
  + [[-6, -1], [0, -2.4], [6, -1], [-3, 1.2], [3.4, 1]].map(([x, y]) => `<path d="M${x - 4} ${y} q4 -5.4 8 0 Z" fill="#f6dfa4" ${O}/><path d="M${x - 3} ${y - .6} l1 -.8 l1 .8 l1 -.8 l1 .8 l1 -.8" fill="none" stroke="#c9a25a" stroke-width=".5"/>`).join('')
  + `<path d="M-5 -3.6 l1 -1 M2 -4.4 l1.4 -.6" stroke="#5cbf5c" stroke-width="1.2" stroke-linecap="round"/>`;
const pretzel = () => `<circle cx="0" cy="0" r="7" fill="none" stroke="${INK}" stroke-width="5.4"/><circle cx="0" cy="0" r="7" fill="none" stroke="#d98f3e" stroke-width="3.6"/><path d="M-6 -3 l1 .6 M-2 -6.6 l1 .8 M4 -5.6 l.8 1 M6.4 1 l.4 1.2 M2 6.4 l1 -.4 M-5 4 l1 .6" stroke="#fff6d8" stroke-width=".9" stroke-linecap="round"/>`;
const stork = () => `<path d="M-1 0 v-12 M3 0 l-1 -12" stroke="#e5302f" stroke-width="1.5"/><ellipse cx="0" cy="-17" rx="8" ry="5.6" fill="#fff" ${O}/><path d="M-8 -16 q-4 1 -6 4 q4 0 7 -1Z M-3 -13 q-2 4 -7 4 q2 -3 1 -6Z" fill="${INK}"/>`
  + `<path d="M5 -20 q3 -8 1 -15" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M5 -20 q3 -8 1 -15" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle cx="6" cy="-36" r="3" fill="#fff" ${O}/><path d="M8.4 -36.6 l10 2.6 l-10 .4Z" fill="#e5302f" ${O}/><circle cx="6.6" cy="-36.8" r=".6" fill="${INK}"/>`;
const nest = () => `<ellipse cx="0" cy="-2" rx="16" ry="5.4" fill="#9a6b3d" ${O}/><path d="M-14 -3 l8 2 M-8 -5 l9 3 M2 -5 l10 3 M-12 0 l10 -2 M4 0 l10 -3" stroke="#6b4423" stroke-width="1"/>`;
const accordion = () => `<rect x="-10" y="-12" width="5" height="12" rx="1" fill="#e5302f" ${O}/><rect x="5" y="-12" width="5" height="12" rx="1" fill="#e5302f" ${O}/>`
  + `<path d="M-5 -12 l2 12 l2 -12 l2 12 l2 -12 l2 12" fill="#fff" ${O}/><path d="M-9 -10 v2 M-9 -6 v2 M-7 -10 v2 M-7 -6 v2" stroke="#fff" stroke-width="1"/><circle cx="7.4" cy="-9" r=".8" fill="#fff"/><circle cx="7.4" cy="-6" r=".8" fill="#fff"/><circle cx="7.4" cy="-3" r=".8" fill="#fff"/>`;
const trumpet = () => `<path d="M0 0 h14" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M0 0 h14" stroke="#f6c343" stroke-width="1.4" stroke-linecap="round"/><path d="M13 0 l6 -4 v8Z" fill="#f6c343" ${O}/><path d="M5 0 v-2.4 M8 0 v-2.4" stroke="${INK}" stroke-width="1"/>`;
const folkDoll = () => `<path d="M-6 0 Q-7 -9 -3 -12 L3 -12 Q7 -9 6 0 Z" fill="#e5302f" ${O}/><path d="M-5 -4 h10 M-5.6 -1.6 h11.2" stroke="#ffc83d" stroke-width="1.2"/><circle cx="-2" cy="-7" r="1.2" fill="#3fa7f5"/><circle cx="2" cy="-8" r="1.2" fill="#7bd389"/><circle cx="0" cy="-4.6" r="1" fill="#fff"/>`
  + `<rect x="-2.8" y="-16" width="5.6" height="4.4" fill="#fff" ${O}/><circle cx="0" cy="-19" r="3.4" fill="#fbe0cb" ${O}/><path d="M-3.8 -19 q0 -5 3.8 -5 q3.8 0 3.8 5 q-1 -2.4 -3.8 -2.4 q-2.8 0 -3.8 2.4Z" fill="#ffc83d" ${O}/><circle cx="-1.2" cy="-19" r=".45" fill="${INK}"/><circle cx="1.2" cy="-19" r=".45" fill="${INK}"/>`;
const egg = () => `<ellipse cx="0" cy="-10" rx="7.4" ry="10" fill="#e5302f" ${O}/><path d="M-7 -12 h14 M-6.4 -6 h12.8" stroke="#ffc83d" stroke-width="1.6"/><path d="M-5 -9 l2.4 -2 l2.4 2 l2.4 -2 l2.4 2" stroke="#fff" stroke-width=".9" fill="none"/><circle cx="0" cy="-16" r="1.6" fill="#fff"/><circle cx="0" cy="-2.6" r="1.2" fill="#2d6cdf"/>`;
const pickles = () => `<rect x="-6" y="-15" width="12" height="15" rx="2.4" fill="#d9f2e0" fill-opacity=".85" ${O}/><rect x="-6.6" y="-18" width="13.2" height="3.4" rx="1" fill="#e5302f" ${O}/>`
  + `<rect x="-4.6" y="-13" width="3" height="11" rx="1.4" fill="#5c9e3a" ${O}/><rect x="-1" y="-12.6" width="3" height="10.6" rx="1.4" fill="#6fae44" ${O}/><rect x="2.4" y="-13" width="2.6" height="11" rx="1.3" fill="#5c9e3a" ${O}/><path d="M-3 -12 v1 M.5 -10 v1 M3.6 -9 v1" stroke="#cde6a8" stroke-width=".7"/><path d="M-4 -14 q1 -2 2 0" stroke="#3f8a3a" stroke-width=".8" fill="none"/>`;
const bison = () => `<path d="M-14 -4 v5 M-9 -4 v5 M8 -4 v5 M13 -4 v5" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/><path d="M-14 -4 v5 M-9 -4 v5 M8 -4 v5 M13 -4 v5" stroke="#6b4423" stroke-width="2.2" stroke-linecap="round"/>`
  + `<path d="M-20 -10 q-4 2 -3 6" stroke="${INK}" stroke-width="1.6" fill="none"/><ellipse cx="-3" cy="-10" rx="18" ry="9" fill="#7a5233" ${O}/><path d="M2 -20 q14 -4 18 6 q2 8 -6 12 L4 -2Z" fill="#4e3220" ${O}/>`
  + `<ellipse cx="19" cy="-8" rx="6.4" ry="5.6" fill="#5a3a24" ${O}/><path d="M15 -13 q-2 -5 2 -6 M22 -13 q3 -4 0 -6" stroke="#efe4cf" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="17" cy="-9.5" r=".8" fill="#fff"/><circle cx="21.6" cy="-9.5" r=".8" fill="#fff"/><path d="M17 -4 q2.4 1.6 4.4 0" stroke="#2b1d14" stroke-width="1" fill="none"/><path d="M18 -1 q2 4 6 3" fill="none" stroke="#3f9b4a" stroke-width="1.2"/><circle cx="24" cy="1.6" r="2" fill="#ff6fb5" ${O}/>`;
const gingerHeart = () => `<path d="M0 0 C-14 -8 -12 -20 -4 -18 C-1 -17 0 -14 0 -13 C0 -14 1 -17 4 -18 C12 -20 14 -8 0 0Z" fill="#a8622c" ${O}/><path d="M0 -3.4 C-9 -9 -8.6 -16 -4 -15.4 C-1.6 -15 0 -12 0 -11 C0 -12 1.6 -15 4 -15.4 C8.6 -16 9 -9 0 -3.4Z" fill="none" stroke="#fff" stroke-width="1.1" stroke-dasharray="1.6 1.2"/><circle cx="-3" cy="-11" r="1.1" fill="#ff5a5f"/><circle cx="3" cy="-11" r="1.1" fill="#7bd389"/><circle cx="0" cy="-7" r="1.1" fill="#3fa7f5"/>`;
const flowerCrown = () => ['#ff5a5f', '#ffc83d', '#3fa7f5', '#ff6fb5', '#ffffff', '#ff8a3d', '#c56cf0'].map((c, i) => {
  const a = Math.PI * (1 + i / 6); return `<circle cx="${n(Math.cos(a) * 9)}" cy="${n(Math.sin(a) * 5)}" r="2.8" fill="${c}" ${O}/><circle cx="${n(Math.cos(a) * 9)}" cy="${n(Math.sin(a) * 5)}" r=".9" fill="#ffd23f"/>`;
}).join('') + `<path d="M8 1 q2 5 0 11 M8 1 q5 4 5 10" fill="none" stroke="#e5302f" stroke-width="1.4"/><path d="M8.6 1 q4 2 7 7" stroke="#3fa7f5" stroke-width="1.4" fill="none"/>`;
const carriage = () => `<path d="M-10 -24 Q-4 -34 8 -34 L16 -34 L16 -18 L-6 -18 Z" fill="#2b2238" ${O}/><path d="M-6 -18 h24 v-6 h-24Z" fill="#e5302f" ${O}/>`
  + `<circle cx="-4" cy="-8" r="8" fill="none" stroke="${INK}" stroke-width="2.6"/><circle cx="-4" cy="-8" r="8" fill="none" stroke="#e5302f" stroke-width="1.2"/><path d="M-4 -16 v16 M-12 -8 h16 M-9.6 -13.6 l11.2 11.2 M1.6 -13.6 l-11.2 11.2" stroke="${INK}" stroke-width=".6"/>`
  + `<circle cx="14" cy="-6" r="6" fill="none" stroke="${INK}" stroke-width="2.6"/><circle cx="14" cy="-6" r="6" fill="none" stroke="#e5302f" stroke-width="1.2"/><path d="M14 -12 v12 M8 -6 h12" stroke="${INK}" stroke-width=".6"/>`;
const horse = () => `<path d="M-10 -10 v10 M-6 -10 v10 M8 -10 v10 M12 -10 v10" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/><path d="M-10 -10 v10 M-6 -10 v10 M8 -10 v10 M12 -10 v10" stroke="#fdfbf5" stroke-width="2.2" stroke-linecap="round"/>`
  + `<ellipse cx="1" cy="-14" rx="14" ry="7" fill="#fdfbf5" ${O}/><path d="M-13 -16 q-6 2 -5 9" stroke="#d8cfc0" stroke-width="3" fill="none" stroke-linecap="round"/>`
  + `<path d="M11 -18 q4 -12 10 -14 q6 2 4 6 l-6 3 q-2 4 -4 8Z" fill="#fdfbf5" ${O}/><path d="M14 -28 q2 -6 5 -6" stroke="#d8cfc0" stroke-width="2" fill="none"/><circle cx="21" cy="-29" r=".7" fill="${INK}"/><path d="M19 -34 q1 -6 -2 -8 q4 0 5 6" fill="#e5302f" ${O}/>`;
const mushrooms = () => `<path d="M-11 -10 Q-11 2 0 2 Q11 2 11 -10 Z" fill="#c9915a" ${O}/><path d="M-10 -6 h20 M-9 -2 h18 M-6 -10 v11 M0 -10 v12 M6 -10 v11" stroke="#8b5a2b" stroke-width=".7"/><path d="M-11 -10 Q0 -26 11 -10" fill="none" stroke="${INK}" stroke-width="2.6"/><path d="M-11 -10 Q0 -26 11 -10" fill="none" stroke="#c9915a" stroke-width="1.4"/>`
  + [[-6, -11], [0, -13], [6, -11]].map(([x, y]) => `<rect x="${x - 1.4}" y="${y}" width="2.8" height="3.4" fill="#f3e6cc" ${O}/><path d="M${x - 4.4} ${y + .4} q4.4 -7 8.8 0 Z" fill="#8a4b22" ${O}/>`).join('');
const eagleFlag = () => `<path d="M0 0 V-46" stroke="${INK}" stroke-width="2.4"/><path d="M0 0 V-46" stroke="#d9d2c4" stroke-width="1.2"/><circle cx="0" cy="-47" r="1.8" fill="#ffc83d" ${O}/>`
  + `<path d="M1 -45 q11 -3 22 0 q-1 8 0 16 q-11 -3 -22 0Z" fill="#dc143c" ${O}/>`
  + `<g transform="translate(12 -37) scale(.8)"><path d="M0 -6 l-1.6 2 l-6 -2 l2 4 l-3 1 l4 2 l-1 3 l3 -1 l1 4 l1.6 -2 l1.6 2 l1 -4 l3 1 l-1 -3 l4 -2 l-3 -1 l2 -4 l-6 2Z" fill="#fff"/><path d="M-1.4 -7.6 l.7 -1.6 l.7 1 l.7 -1 l.7 1.6Z" fill="#ffc83d"/></g>`;
/** The trumpeter in a tower window: a little arched window with him leaning out. */
const trumpeterWindow = () => `<path d="M-12 0 V-22 Q-12 -32 0 -32 Q12 -32 12 -22 V0 Z" fill="#2b2238" ${O}/>`
  + at(0, 4, person({ pose: 'stand', top: '#2d4f8c', hat: 'cap', hatColour: '#7a2e3a', skin: '#f6cfb0', hair: '#4a2f1d', hairStyle: 'short', face: 'o', moustache: true }))
  + at(4, -27, trumpet()) + `<rect x="-14" y="-2" width="28" height="4" fill="#c9b79c" ${O}/>` + at(24, -34, notes());

export const ITEMS: FindItem[] = [
  { ...nm('dragon'), icon: dragon(), iconBox: [-27, -32, 64, 38] },
  { ...nm('pierogi'), icon: pierogi(), iconBox: [-15, -10, 30, 17] },
  { ...nm('pretzel'), icon: pretzel(), iconBox: [-11, -11, 22, 22] },
  { ...nm('stork'), icon: stork(), iconBox: [-16, -42, 36, 44] },
  { ...nm('accordion'), icon: accordion(), iconBox: [-12, -14, 24, 16] },
  { ...nm('trumpeter'), icon: trumpeterWindow(), iconBox: [-16, -52, 48, 58] },
  { ...nm('doll'), icon: folkDoll(), iconBox: [-8, -25, 16, 27] },
  { ...nm('egg'), icon: egg(), iconBox: [-9, -22, 18, 24] },
  { ...nm('pickles'), icon: pickles(), iconBox: [-9, -20, 18, 22] },
  { ...nm('bison'), icon: bison(), iconBox: [-24, -22, 52, 26] },
  { ...nm('heart'), icon: gingerHeart(), iconBox: [-14, -21, 28, 23] },
  { ...nm('crown'), icon: flowerCrown(), iconBox: [-13, -8, 30, 22] },
  { ...nm('carriage'), icon: at(-14, 0, carriage()) + at(18, 0, horse()), iconBox: [-28, -44, 76, 48] },
  { ...nm('mushrooms'), icon: mushrooms(), iconBox: [-13, -22, 26, 26] },
  { ...nm('flag'), icon: eagleFlag(), iconBox: [-4, -50, 30, 52] },
];

/* ---------------------------------------------------------------- buildings */
function tenement(x: number, w: number, h: number, c: string, r: R) {
  const base = 330, top = base - h, col = Math.max(2, Math.round(w / 34)), rows = Math.max(3, Math.floor((h - 60) / 54));
  const trim = pick(r, ['#ffffff', '#f6efe2', '#ffe9a3']);
  let s = `<rect x="${x}" y="${top}" width="${w}" height="${h}" fill="${c}" ${O}/>`;
  // Gable / attic: stepped, curved or triangular
  const g = r();
  if (g < 0.34) s += `<path d="M${x} ${top} L${x + w * 0.2} ${top} L${x + w * 0.2} ${top - 18} L${x + w * 0.4} ${top - 18} L${x + w * 0.4} ${top - 34} L${x + w * 0.6} ${top - 34} L${x + w * 0.6} ${top - 18} L${x + w * 0.8} ${top - 18} L${x + w * 0.8} ${top} L${x + w} ${top} Z" fill="${c}" ${O}/>`;
  else if (g < 0.67) s += `<path d="M${x} ${top} Q${x + w * 0.1} ${top - 26} ${x + w * 0.3} ${top - 22} Q${x + w * 0.5} ${top - 52} ${x + w * 0.7} ${top - 22} Q${x + w * 0.9} ${top - 26} ${x + w} ${top} Z" fill="${c}" ${O}/><circle cx="${x + w / 2}" cy="${top - 26}" r="7" fill="${trim}" ${O}/>`;
  else s += `<path d="M${x - 4} ${top} L${x + w / 2} ${top - 40} L${x + w + 4} ${top} Z" fill="#c9553b" ${O}/><path d="M${x + w * 0.3} ${top - 12} h${w * 0.4}" stroke="${INK}" stroke-width=".7"/>`;
  s += `<rect x="${x}" y="${top}" width="${w}" height="6" fill="${trim}" ${O}/>`;
  const ww = Math.min(16, (w - 14) / col - 8), gap = (w - col * ww) / (col + 1);
  for (let j = 0; j < rows; j++) for (let i = 0; i < col; i++) {
    const wx = x + gap + i * (ww + gap), wy = top + 22 + j * 54, lit = r() < 0.12;
    s += `<rect x="${n(wx)}" y="${wy}" width="${n(ww)}" height="26" rx="${r() < 0.4 ? 7 : 1.5}" fill="${lit ? '#ffe9a3' : '#5b7fb8'}" ${O}/><path d="M${n(wx + ww / 2)} ${wy} v26 M${n(wx)} ${wy + 12} h${n(ww)}" stroke="${trim}" stroke-width="1.2"/>`;
    if (r() < 0.25) s += `<rect x="${n(wx - 2)}" y="${wy + 25}" width="${n(ww + 4)}" height="5" fill="#a86a3a" ${O}/>` + [0.2, 0.5, 0.8].map(f => `<circle cx="${n(wx + ww * f)}" cy="${wy + 24}" r="2.2" fill="${pick(r, ['#ff5a5f', '#ff6fb5', '#ffc83d'])}" ${O}/>`).join('');
    if (r() < 0.07) s += at(wx + ww / 2, wy + 30, `<circle cx="0" cy="-12" r="5" fill="${pick(r, SKIN)}" ${O}/><circle cx="-1.6" cy="-12.6" r=".6" fill="${INK}"/><circle cx="1.6" cy="-12.6" r=".6" fill="${INK}"/><path d="M-6 -16 q6 -6 12 0" fill="${pick(r, HAIR)}" ${O}/>`);
  }
  // Shop front with awning
  const aw = pick(r, ['#e5302f', '#2fb67c', '#2d6cdf', '#ff8a3d', '#7b5cff']);
  s += `<rect x="${x + 6}" y="${base - 44}" width="${w - 12}" height="44" fill="#3a3a52" ${O}/><rect x="${x + 10}" y="${base - 40}" width="${(w - 20) * 0.6}" height="30" fill="#9ad0ff" ${O}/><rect x="${x + 14 + (w - 20) * 0.6}" y="${base - 38}" width="${(w - 20) * 0.4 - 8}" height="38" fill="#7a4b2a" ${O}/>`
    + `<path d="M${x + 2} ${base - 50} h${w - 4} l-4 12 h${-(w - 12)} Z" fill="${aw}" ${O}/>` + Array.from({ length: Math.floor((w - 12) / 12) }, (_, i) => `<path d="M${x + 8 + i * 12} ${base - 50} l-2 12 h6 l2 -12Z" fill="#fff" opacity=".85"/>`).join('');
  return s;
}
function churchTower() {
  let s = `<rect x="40" y="-10" width="190" height="340" fill="#b8573e" ${O}/><path d="M40 60 h190 M40 140 h190 M40 220 h190" stroke="#8f3f2c" stroke-width="2"/>`;
  for (let y = 0; y < 330; y += 12) for (let x = 40 + ((y / 12) % 2) * 9; x < 230; x += 18) s += `<path d="M${x} ${y} h14" stroke="#9e4734" stroke-width=".7"/>`;
  s += `<path d="M90 330 V250 Q90 210 135 210 Q180 210 180 250 V330 Z" fill="#5b3b2a" ${O}/><path d="M135 210 V330" stroke="${INK}" stroke-width="1"/><circle cx="135" cy="160" r="26" fill="#f6efe2" ${O}/><path d="M135 160 V142 M135 160 L148 166" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`
    + `<path d="M70 115 V90 Q70 78 80 78 Q90 78 90 90 V115Z M180 115 V90 Q180 78 190 78 Q200 78 200 90 V115Z" fill="#2b2238" ${O}/>`;
  return s;
}
function clothHall(): string {
  const x0 = 960, x1 = 1760, roofTop = 470, front = 560, base = 770;
  let s = `<rect x="${x0 - 10}" y="${roofTop - 26}" width="${x1 - x0 + 20}" height="30" fill="#f0e3c4" ${O}/>`;
  for (let x = x0 - 6; x < x1 + 6; x += 26) s += `<path d="M${x} ${roofTop - 26} q6 -14 13 0" fill="#f0e3c4" ${O}/><circle cx="${x + 6.5}" cy="${roofTop - 14}" r="3.4" fill="#d9b779" ${O}/>`;
  s += `<path d="M${x0} ${roofTop} L${x1} ${roofTop} L${x1 + 14} ${front} L${x0 - 14} ${front} Z" fill="#9aa3b5" ${O}/>`;
  for (let y = roofTop + 10; y < front; y += 12) s += `<path d="M${x0 - (y - roofTop) * 0.16} ${y} H${x1 + (y - roofTop) * 0.16}" stroke="#7d869a" stroke-width="1"/>`;
  s += `<rect x="${x0 - 14}" y="${front}" width="${x1 - x0 + 28}" height="${base - front}" fill="#f3e2b8" ${O}/><rect x="${x0 - 14}" y="${front}" width="${x1 - x0 + 28}" height="14" fill="#e2c98f" ${O}/>`;
  for (let x = x0 + 6; x < x1 - 30; x += 52) {
    s += `<path d="M${x} ${base} V${front + 70} Q${x} ${front + 40} ${x + 22} ${front + 40} Q${x + 44} ${front + 40} ${x + 44} ${front + 70} V${base} Z" fill="#7a4b2a" ${O}/>`
      + `<rect x="${x + 4}" y="${front + 88}" width="36" height="${base - front - 88}" fill="#c8915a" ${O}/>`;
    s += `<circle cx="${x + 22}" cy="${front + 26}" r="6" fill="#c9a25a" ${O}/>`;
  }
  return s;
}
function bottomRoofs(r: R) {
  let s = '';
  for (let x = -20; x < W; x += 150 + Math.floor(r() * 60)) {
    const w = 140 + Math.floor(r() * 60), c = pick(r, ['#c9553b', '#b8573e', '#d26a45', '#a84a35']);
    s += `<path d="M${x} ${H + 10} L${x + 12} 1712 L${x + w - 12} 1712 L${x + w} ${H + 10} Z" fill="${c}" ${O}/>`;
    for (let y = 1722; y < H; y += 14) s += `<path d="M${x + 6} ${y} h${w - 12}" stroke="#8f3f2c" stroke-width="1"/>`;
    if (r() < 0.7) { const cx = x + 30 + r() * (w - 60); s += `<rect x="${n(cx)}" y="1700" width="14" height="22" fill="#a86a3a" ${O}/><rect x="${n(cx - 2)}" y="1696" width="18" height="5" fill="#8b5a2b" ${O}/>`; }
    if (r() < 0.35) s += `<rect x="${n(x + w * 0.5 - 12)}" y="1740" width="24" height="18" rx="9" fill="#5b7fb8" ${O}/>`;
  }
  // a cat sunbathing on a roof, and washing on a line between two chimneys
  s += at(820, 1736, cat('#3a3a52', true)) + `<path d="M1500 1716 Q1580 1730 1660 1716" fill="none" stroke="${INK}" stroke-width=".8"/>`
    + [['#ff5a5f', 1516], ['#3fa7f5', 1546], ['#ffc83d', 1584], ['#ffffff', 1622]].map(([c, x]) => `<path d="M${x} 1721 h14 l-2 14 h-10 Z" fill="${c}" ${O}/>`).join('');
  return s;
}
function ground() {
  return `<rect x="0" y="0" width="${W}" height="${H}" fill="#e8d2a6"/><rect x="0" y="330" width="${W}" height="${H - 330}" fill="url(#cobble)"/>`
    + `<path d="M0 1180 C600 1120 1200 1260 1900 1150 S2500 1200 2600 1180" fill="none" stroke="#f3e3c2" stroke-width="46" opacity=".7"/>`
    + `<path d="M1360 330 C1300 800 1450 1300 1300 1800" fill="none" stroke="#f3e3c2" stroke-width="40" opacity=".6"/>`
    + `<path d="M2380 330 V1700" fill="none" stroke="#c9b48a" stroke-width="110" opacity=".55"/>`;
}
const DEFS = `<pattern id="cobble" width="28" height="20" patternUnits="userSpaceOnUse"><rect width="28" height="20" fill="#e2c897"/>`
  + `<ellipse cx="7" cy="5" rx="6" ry="4" fill="#ead6ad" stroke="#cdb183" stroke-width=".7"/><ellipse cx="21" cy="5" rx="6" ry="4" fill="#e6cfa2" stroke="#cdb183" stroke-width=".7"/>`
  + `<ellipse cx="0" cy="15" rx="6" ry="4" fill="#e9d4a9" stroke="#cdb183" stroke-width=".7"/><ellipse cx="14" cy="15" rx="6" ry="4" fill="#ecd8b0" stroke="#cdb183" stroke-width=".7"/><ellipse cx="28" cy="15" rx="6" ry="4" fill="#e9d4a9" stroke="#cdb183" stroke-width=".7"/></pattern>`;

/* ---------------------------------------------------------------- set dressing */
function tree(r: R, k = 1) {
  const g = pick(r, ['#4fae4f', '#5cbf5c', '#3f9b4a', '#6fcf63']), g2 = '#2f8a3e';
  return `<g transform="scale(${k})"><ellipse cx="0" cy="0" rx="14" ry="4" fill="#00000022"/><path d="M-3 0 L-2 -30 L2 -30 L3 0Z" fill="#8b5a2b" ${O}/>`
    + `<circle cx="0" cy="-48" r="22" fill="${g}" ${O}/><circle cx="-15" cy="-36" r="14" fill="${g}" ${O}/><circle cx="15" cy="-37" r="14" fill="${g}" ${O}/><circle cx="-4" cy="-60" r="12" fill="${g}" ${O}/>`
    + `<path d="M-10 -50 q4 -4 8 0 M6 -42 q4 -4 8 0 M-14 -34 q3 -3 6 0" stroke="${g2}" stroke-width="1.2" fill="none"/>`
    + (r() < 0.5 ? [[-8, -44], [9, -52], [12, -34], [-12, -30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="${pick(r, ['#ff5a5f', '#ffc83d', '#ffffff'])}" ${O}/>`).join('') : '') + `</g>`;
}
function flowerBed(r: R, w: number, h: number) {
  let s = `<ellipse cx="0" cy="0" rx="${w / 2}" ry="${h / 2}" fill="#6fbf4f" ${O}/><ellipse cx="0" cy="0" rx="${w / 2 - 6}" ry="${h / 2 - 5}" fill="#7ccf58"/>`;
  for (let i = 0; i < w * h / 90; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.86, x = Math.cos(a) * d * (w / 2 - 6), y = Math.sin(a) * d * (h / 2 - 5);
    s += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(2 + r() * 1.6)}" fill="${pick(r, ['#ff5a5f', '#ffc83d', '#ffffff', '#ff6fb5', '#c56cf0', '#ff8a3d'])}" stroke="${INK}" stroke-width=".5"/>`;
  }
  return s;
}
function carousel(r: R) {
  const cols = ['#ff5a5f', '#ffc83d', '#3fa7f5', '#7bd389', '#c56cf0', '#ff8a3d'];
  let s = `<ellipse cx="0" cy="0" rx="70" ry="20" fill="#c9a25a" ${O}/><ellipse cx="0" cy="-4" rx="66" ry="17" fill="#f3e2b8" ${O}/>`;
  const horses: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + 0.3, x = Math.cos(a) * 52, y = Math.sin(a) * 12 - 6;
    horses.push(at(x, y, `<path d="M0 0 V-62" stroke="#ffd23f" stroke-width="1.8"/><g transform="translate(0 ${-20 - (i % 2) * 6})${Math.cos(a) < 0 ? ' scale(-1 1)' : ''}">`
      + `<ellipse cx="0" cy="0" rx="10" ry="5" fill="${cols[i]}" ${O}/><path d="M7 -2 q4 -8 8 -7 l1 4 l-5 4Z" fill="${cols[i]}" ${O}/><path d="M-6 3 l-2 6 M6 3 l2 6" stroke="${INK}" stroke-width="1.6"/>`
      + (i % 2 ? at(0, -2, person({ kid: true, pose: 'cheer', face: 'laugh', top: pick(r, cols) })) : '') + `</g>`));
  }
  // back ones first, then the pole, then front ones
  s += horses.filter((_, i) => Math.sin(i / 6 * Math.PI * 2 + 0.3) < 0).join('')
    + `<rect x="-6" y="-80" width="12" height="78" fill="#ffffff" ${O}/><path d="M-6 -70 h12 M-6 -50 h12 M-6 -30 h12" stroke="#ff5a5f" stroke-width="3"/>`
    + horses.filter((_, i) => Math.sin(i / 6 * Math.PI * 2 + 0.3) >= 0).join('');
  s += `<path d="M-76 -66 L0 -100 L76 -66 Z" fill="#ff5a5f" ${O}/>` + Array.from({ length: 8 }, (_, i) => `<path d="M${-76 + i * 19} -66 q9.5 10 19 0" fill="${i % 2 ? '#fff' : '#ffc83d'}" ${O}/>`).join('')
    + `<path d="M0 -100 V-112" stroke="${INK}" stroke-width="1.4"/><path d="M0 -112 l12 4 l-12 4Z" fill="#3fa7f5" ${O}/>`;
  return s;
}

/* ---------------------------------------------------------------- composing the square */
export function buildPoland(): FindPage {
  const r = rng(20261222);
  const T: Thing[] = [];
  const keep: { x: number; y: number; rx: number; ry: number }[] = [];
  const add = (x: number, y: number, svg: string, o: Partial<Thing> = {}) => { T.push({ x, y, svg, ...o }); };
  const block = (x: number, y: number, rx: number, ry = rx) => keep.push({ x, y, rx, ry });
  let silly = 0;
  const gag = (x: number, y: number, svg: string, anim: Thing['anim'], rad = 28, cy = -18) => { add(x, y, svg, { k: `silly:${silly++}`, anim, r: rad, cy }); block(x, y - 10, rad + 26, rad + 16); };
  const item = (id: string, x: number, y: number, svg: string, rad: number, cy: number, z = 0) => { add(x, y, svg, { k: `item:${id}`, r: rad, cy, anim: 'wiggle', z }); block(x, y + cy * 0.6, rad + 30, rad + 22); };

  /* Big structures */
  add(0, 0, churchTower(), { z: -2000 });
  const tenementsSvg: string[] = []; let tx = 240;
  while (tx < W) { const w = 120 + Math.floor(r() * 70); tenementsSvg.push(tenement(tx, w, 230 + Math.floor(r() * 80), pick(r, ['#f7b6a8', '#ffd98a', '#a8d8b9', '#b5c8f2', '#f4c7e0', '#f6e2a8', '#c7e8f2', '#f2b880', '#d9c2f0']), r)); tx += w; }
  add(0, 0, tenementsSvg.join(''), { z: -2001 });
  add(0, 0, clothHall(), { z: 770 }); block(1360, 640, 440, 150);

  /* Things to find */
  item('trumpeter', 135, 132, trumpeterWindow(), 20, -22, 3000);
  item('stork', 1540, 774, at(0, -300, nest() + stork()), 22, -318, 10);
  item('flag', 1260, 774, at(0, -324, eagleFlag()), 20, -350, 10);
  item('dragon', 740, 740, dragon(), 24, -14);
  item('carriage', 2330, 640, at(-20, 0, carriage()) + at(14, 0, horse()) + at(-14, -20, person({ pose: 'sit', top: '#2b2238', hat: 'tophat', hatColour: '#2b2238', face: 'smile', beard: true, hair: '#9b9b9b' })), 32, -22);
  item('bison', 1210, 1570, bison(), 26, -12);
  add(1250, 1576, at(0, 0, `<path d="M-7 0 l-2 -10 h18 l-2 10Z" fill="#9aa3b5" ${O}/>` + GOODS.flowers(16, r)));
  item('mushrooms', 1840, 1150, person({ pose: 'walk', old: true, hat: 'headscarf', hatColour: '#3fa7f5', top: '#7a2e3a', dress: true, face: 'smile', holdR: at(2, 4, mushrooms()) }), 22, -16);
  item('crown', 1390, 900, person({ pose: 'dance', kid: true, dress: true, top: '#ffffff', hairStyle: 'long', hair: '#c48a3f', face: 'grin', apron: '#e5302f' }) + at(0, -30.5, `<g transform="scale(.72)">${flowerCrown()}</g>`), 18, -30);
  item('accordion', 900, 830, person({ pose: 'carry', top: '#2fb67c', hat: 'beret', hatColour: '#2b2238', moustache: true, hair: '#4a2f1d', face: 'laugh', holdR: at(-4.5, 6, accordion()) })
    + at(-20, 0, `<ellipse cx="0" cy="-1" rx="7" ry="2.4" fill="#2b2238" ${O}/><circle cx="-2" cy="-2" r="1" fill="#ffc83d"/><circle cx="2" cy="-1.6" r="1" fill="#ffc83d"/>`) + at(22, -6, pigeon(r)) + at(12, -40, notes()), 22, -20);
  item('doll', 2010, 760, person({ pose: 'carry', kid: true, top: '#c56cf0', hairStyle: 'bob', face: 'smile', holdR: at(-4.5, 4, folkDoll()) }), 18, -18);
  item('egg', 1660, 920, `<rect x="-9" y="-6" width="18" height="6" fill="#d9c2a0" ${O}/><rect x="-6" y="-18" width="12" height="12" fill="#efe2c8" ${O}/>` + at(0, -17, `<g transform="scale(1.3)">${egg()}</g>`), 18, -32);
  item('pickles', 2470, 1250, person({ pose: 'tumble', old: true, hat: 'headscarf', hatColour: '#7bd389', top: '#2d6cdf', dress: true, face: 'o' }) + at(18, -48, `<g transform="rotate(25) scale(1.4)">${pickles()}</g>`) + at(12, -40, motion(6)), 22, -38);
  item('heart', 1130, 1300, at(0, 0, `<path d="M0 -54 V-62" stroke="${INK}" stroke-width="1"/>` + at(0, -36, `<g transform="scale(1.3)">${gingerHeart()}</g>`)), 18, -46, 8);
  item('pretzel', 1580, 1010, at(0, -26, `<g transform="scale(1.6)">${pigeon(r)}</g>`) + at(10, -26, `<g transform="scale(1.4)">${pretzel()}</g>`) + at(-16, -30, motion(10)), 18, -30, 400);
  // the pierogi plate sits on a cafe table
  add(2210, 1560, umbrellaTable('#2fb67c', r)); add(2190, 1568, person({ pose: 'sit', face: 'grin', top: '#ff8a3d' })); add(2234, 1568, person({ pose: 'sit', face: 'o', flip: true, top: '#7b5cff', glasses: true }));
  item('pierogi', 2210, 1552, `<g transform="scale(1.35)">${pierogi()}</g>`, 18, -2, 30);
  block(2210, 1550, 70, 50);

  /* Leokadia (partly behind a barrel) and her lookalikes */
  add(2290, 1000, big(leokadiaFigure({ scarf: '#e5302f' }, 'none', 'wave')), { k: 'leokadia', r: 20, cy: -22 });
  add(2306, 1008, barrel('#a86a3a'), { z: 2 });
  block(2295, 1000, 64, 70);
  add(700, 1080, big(leokadiaFigure({}, 'boots', 'walk')), { k: 'look', r: 18, cy: -20, anim: 'hop' }); block(700, 1070, 40, 34);
  add(2060, 1640, big(leokadiaFigure({}, 'coat', 'cheer')), { k: 'look', r: 18, cy: -20, anim: 'hop' }); block(2060, 1630, 40, 34);
  add(1500, 1080, big(leokadiaFigure({}, 'noteddy', 'stand')), { k: 'look', r: 18, cy: -20, anim: 'hop' }); block(1500, 1070, 40, 34);

  /* Market stalls (row 1 under the tenements' shadow, row 2 by the main path) */
  const stallRow = (y: number, list: [number, string, string][]) => list.forEach(([x, c, g]) => {
    add(x, y - 4, at(0, -2, person({ pose: 'stand', apron: pick(r, ['#fff', '#ffe9a3']), face: 'smile' }))); add(x, y, stall(c, GOODS[g](58, r), 64)); block(x, y - 20, 50, 40);
  });
  stallRow(470, [[330, '#e5302f', 'flowers'], [440, '#2d6cdf', 'cheese'], [560, '#2fb67c', 'honey'], [2040, '#ff8a3d', 'wood'], [2160, '#7b5cff', 'amber'], [2280, '#e5302f', 'apples']]);
  stallRow(1300, [[1000, '#2fb67c', 'veg'], [1130, '#ff8a3d', 'bread'], [1260, '#2d6cdf', 'sausages'], [1390, '#e5302f', 'balloons']]);
  stallRow(1010, [[300, '#7b5cff', 'toys'], [420, '#ff8a3d', 'hats']]);
  add(420, 990, at(10, -16, cat('#f2a33a') + at(1, -14, `<ellipse cx="0" cy="0" rx="5" ry="1.4" fill="#ff5a5f" ${O}/><path d="M-3.4 0 q3.4 -6 6.8 0" fill="#ff5a5f" ${O}/>`)), { k: `silly:${silly++}`, anim: 'hop', r: 14, cy: -30, z: 5 });

  /* Gags */
  // 1 dog chasing pigeons
  gag(820, 1200, at(-30, 0, dog('#c98b4e', 'run')) + at(-46, -6, motion(10)) + [[0, -10], [14, -22], [26, -8], [8, -30]].map(([x, y]) => at(x, y, `<g transform="rotate(-20)">${pigeon(r)}</g><path d="M${-2} -6 l-4 -6 l4 1 l2 -5 l2 6" fill="#c9cfdb" ${O}/>`)).join(''), 'hop', 34, -14);
  // 2 waiter tripping, tray of drinks flying
  gag(1990, 1320, person({ pose: 'tumble', top: '#fff', bottom: '#2b2238', face: 'o', moustache: true, hairStyle: 'short' }) + at(18, -52, `<ellipse cx="0" cy="0" rx="9" ry="2" fill="#c9d1de" ${O}/>`)
    + [[10, -62, -30], [22, -66, 20], [28, -58, 50]].map(([x, y, a]) => at(x, y, `<g transform="rotate(${a})"><path d="M-2.4 0 l.6 -6 h3.6 l.6 6Z" fill="#fff" ${O}/><path d="M-1.8 -4 h3.6" stroke="#ff8a3d" stroke-width="2"/></g>`)).join('') + at(30, -46, `<path d="M0 0 q4 -2 3 4 q-3 2 -3 -4" fill="#ff8a3d" opacity=".8"/>`), 'wobble', 30, -30);
  // 3 man with a bucket on his head walking into a lamp post
  gag(470, 860, at(18, 0, lamp()) + person({ pose: 'walk', hat: 'bucket', hatColour: '#3fa7f5', top: '#ff8a3d' }) + at(10, -50, `<path d="M0 0 l2 -5 l2 5 l5 1 l-4 3 l1 5 l-4 -3 l-4 3 l1 -5 l-4 -3Z" fill="#ffc83d" ${O}/>`), 'shake', 28, -24);
  // 4 sleeper on a bench, newspaper on his face, cat on his tummy
  gag(250, 1210, bench() + at(0, -8, `<g transform="rotate(-90)">${person({ pose: 'stand', top: '#2d6cdf', face: 'sleep', hairStyle: 'bald', hair: '#9b9b9b' })}</g>`) + at(-30, -22, `<rect x="0" y="0" width="12" height="9" fill="#f2efe6" ${O}/>`) + at(-6, -18, cat('#3a3a52', true)) + at(-36, -34, zzz()), 'float', 34, -14);
  // 5 the ice-cream queue that goes all the way round and joins itself
  const qx = 1700, qy = 1240;
  gag(qx, qy, `<rect x="-20" y="-22" width="40" height="22" rx="3" fill="#ff9ec4" ${O}/><circle cx="-12" cy="2" r="4" fill="#3a3a52" ${O}/><circle cx="12" cy="2" r="4" fill="#3a3a52" ${O}/><path d="M-22 -22 Q0 -44 22 -22Z" fill="#fff" ${O}/><path d="M-2 -40 l3 -8 l3 8Z" fill="#f7c873" ${O}/><circle cx="1" cy="-49" r="3.6" fill="#ff9ec4" ${O}/>`
    + at(0, -8, person({ pose: 'stand', apron: '#fff', hat: 'chef', face: 'grin' }), ''), 'bounce', 26, -22);
  for (let i = 0; i < 9; i++) { const a = Math.PI * 0.55 + i * 0.62; add(qx + Math.cos(a) * 64, qy + 26 + Math.sin(a) * 34, randomPerson(r, { pose: 'stand', holdR: undefined })); }
  block(qx, qy + 20, 96, 64);
  // 6 balloon seller floating off the ground, two friends holding his ankles
  gag(2140, 1140, at(0, -18, person({ pose: 'cheer', top: '#7b5cff', face: 'o', hat: 'cap', hatColour: '#e5302f', holdR: [0, 1, 2, 3, 4, 5, 6].map(i => at(-6 + i * 2, 0, balloon(pick(r, ['#ff5a5f', '#3fa7f5', '#ffc83d', '#7bd389', '#c56cf0', '#ff6fb5']), 22 + (i % 3) * 7))).join('') }))
    + at(-14, 4, person({ pose: 'reach', face: 'worried', top: '#2fb67c' })) + at(12, 6, person({ pose: 'reach', face: 'laugh', top: '#ffc83d', flip: true })), 'float', 34, -40);
  // 7 painter painting a pigeon in a crown
  gag(640, 1500, `<path d="M-6 0 l6 -34 l6 34 M0 -34 v-4" stroke="#8b5a2b" stroke-width="1.6" fill="none"/><rect x="-12" y="-40" width="24" height="18" fill="#fff" ${O}/>` + at(0, -26, `<g transform="scale(.9)">${pigeon(r)}</g><path d="M2 -9 l-1 -3 l2 1 l1 -2 l1 2 l2 -1 l-1 3Z" fill="#ffc83d" ${O}/>`)
    + at(-22, 0, person({ pose: 'point', flip: true, hat: 'beret', hatColour: '#e5302f', top: '#fff', stripes: '#2d6cdf', face: 'cheeky', moustache: true })) + at(26, -10, crate()) + at(26, -22, pigeon(r)) + at(27, -34, `<path d="M-3 0 l-1 -3 l2 1 l2 -2 l2 2 l2 -1 l-1 3Z" fill="#ffc83d" ${O}/>`), 'wiggle', 32, -20);
  // 8 dropped ice cream and a happy dog
  gag(1100, 1680, person({ kid: true, pose: 'stand', face: 'o', top: '#ff6fb5' }) + at(16, 0, `<circle cx="0" cy="-1" r="3.4" fill="#ff9ec4" ${O}/><path d="M2 -2 l6 -2 l-1 4Z" fill="#f7c873" ${O}/>`) + at(34, 0, dog('#f2efe6', 'stand', true)), 'hop', 28, -14);
  // 9 selfie by the fountain: backing into the water
  add(560, 660, `<ellipse cx="0" cy="0" rx="92" ry="34" fill="#9aa3b5" ${O}/><ellipse cx="0" cy="-4" rx="80" ry="27" fill="#7fc8f5" ${O}/><path d="M-50 -6 q10 -4 20 0 M10 4 q10 -4 20 0 M30 -12 q10 -4 20 0" stroke="#fff" stroke-width="1.4" fill="none"/>`
    + `<rect x="-10" y="-46" width="20" height="40" fill="#c9cfdb" ${O}/><path d="M-16 -46 Q0 -60 16 -46Z" fill="#c9cfdb" ${O}/><path d="M0 -60 q-14 -16 -30 -4 M0 -60 q14 -16 30 -4 M0 -60 v-16" stroke="#7fc8f5" stroke-width="3" fill="none" stroke-linecap="round"/>`);
  block(560, 650, 120, 60);
  gag(470, 690, person({ pose: 'tumble', top: '#ffc83d', face: 'o', holdR: `<rect x="-1" y="-5" width="3.6" height="6" rx=".8" fill="${INK}"/>`, flip: true }) + at(-6, -4, puff(7)) + at(14, -2, puff(5)), 'wobble', 24, -16);
  // 10 the folk band on a little stage: a bird lives in the tuba; 15 two dancers bump heads
  add(400, 1640, `<rect x="-170" y="-30" width="340" height="30" fill="#a86a3a" ${O}/><rect x="-170" y="-34" width="340" height="6" fill="#c98b55" ${O}/><path d="M-170 -150 V-30 M170 -150 V-30" stroke="${INK}" stroke-width="3"/><path d="M-176 -150 h352" stroke="${INK}" stroke-width="1"/>`
    + Array.from({ length: 12 }, (_, i) => `<path d="M${-170 + i * 30} -150 l15 18 l15 -18" fill="${i % 2 ? '#fff' : '#e5302f'}" ${O}/>`).join(''));
  block(400, 1580, 200, 90);
  gag(300, 1606, person({ pose: 'carry', top: '#e5302f', hat: 'cap', hatColour: '#2b2238', face: 'o', holdR: at(-6, 6, `<path d="M0 0 q-6 -16 6 -24 l10 0 q-4 10 -2 24 Z" fill="#f6c343" ${O}/><ellipse cx="11" cy="-24" rx="6" ry="2.4" fill="#2b2238" ${O}/>`) }) + at(12, -46, `<g transform="scale(.8)">${pigeon(r)}</g>`) + at(4, -48, nest()), 'bounce', 24, -24);
  add(360, 1606, person({ pose: 'carry', top: '#fff', apron: '#e5302f', hat: 'flowers', face: 'grin', holdR: at(-8, 2, `<path d="M0 0 h16" stroke="#8b5a2b" stroke-width="1"/><ellipse cx="4" cy="2" rx="5" ry="3" fill="#a8622c" ${O}/>`) }));
  add(420, 1606, person({ pose: 'carry', top: '#2d4f8c', hat: 'beret', hatColour: '#e5302f', face: 'smile', holdR: at(-6, 4, `<ellipse cx="6" cy="0" rx="7" ry="4" fill="#fff" ${O}/><path d="M-1 -3 l14 0" stroke="#e5302f" stroke-width="1.4"/>`) }));
  gag(500, 1606, person({ pose: 'dance', top: '#fff', apron: '#e5302f', dress: true, face: 'cross', hairStyle: 'braid' }) + at(22, 0, person({ pose: 'dance', flip: true, top: '#fff', stripes: '#e5302f', face: 'cross', hat: 'cap', hatColour: '#2b2238' })) + at(11, -50, `<path d="M0 0 l2 -5 l2 5 l5 1 l-4 3 l1 5 l-4 -3 l-4 3 l1 -5 l-4 -3Z" fill="#ffc83d" ${O}/>`), 'spin', 30, -24);
  // 11 goose chasing granny (with umbrella waving)
  gag(1880, 800, person({ pose: 'run', old: true, hat: 'headscarf', hatColour: '#ff6fb5', dress: true, top: '#7b5cff', face: 'o' }) + at(-26, 0, goose()) + at(-38, -10, motion(8)), 'hop', 30, -20);
  // 12 juggler, a pigeon catches one apple
  gag(1250, 880, person({ pose: 'cheer', top: '#ffc83d', stripes: '#e5302f', face: 'grin', hat: 'beanie', hatColour: '#2fb67c' }) + [[-10, -54], [0, -64], [10, -56]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#e94e3c" ${O}/>`).join('') + at(24, -58, pigeon(r) + `<circle cx="7" cy="-6" r="2.6" fill="#e94e3c" ${O}/>`), 'spin', 28, -30);
  // 13 delivery man with a wobbling tower of boxes
  gag(2060, 960, person({ pose: 'carry', top: '#a86a3a', hat: 'cap', hatColour: '#a86a3a', face: 'worried' }) + [0, 1, 2, 3, 4].map(i => at((i % 2 ? 3 : -2) + i * 1.5, -22 - i * 12, crate(i % 2 ? '#d29a5a' : '#c48a3f'), `rotate(${(i - 2) * 4})`)).join(''), 'wobble', 26, -40);
  // 14 a child hiding in a flower bucket
  gag(250, 480, `<path d="M-10 0 l-2 -16 h24 l-2 16Z" fill="#9aa3b5" ${O}/>` + at(0, -10, `<circle cx="0" cy="-6" r="5.4" fill="#f6cfb0" ${O}/><circle cx="-1.8" cy="-6.6" r=".6" fill="${INK}"/><circle cx="1.8" cy="-6.6" r=".6" fill="${INK}"/>`) + at(0, -2, GOODS.flowers(24, r)), 'hop', 18, -16);
  // 16 statue with a pigeon on its head and a boy hanging from its arm
  gag(1250, 700, `<rect x="-22" y="-20" width="44" height="20" fill="#b9b2a5" ${O}/><rect x="-16" y="-32" width="32" height="12" fill="#cfc8bb" ${O}/>` + at(0, -32, `<g transform="scale(1.5)">${person({ pose: 'point', skin: '#8fa3a0', hair: '#8fa3a0', top: '#8fa3a0', bottom: '#8fa3a0', shoes: '#8fa3a0', hairStyle: 'short', face: 'smile', coat: true })}</g>`)
    + at(0, -100, pigeon(r)) + at(26, -40, `<g transform="rotate(10)">${person({ kid: true, pose: 'hands', face: 'laugh', top: '#3fa7f5' })}</g>`), 'shake', 30, -50);
  // 17 bike with a string of sausages and a dog in hot pursuit
  gag(1640, 1540, `<circle cx="-12" cy="-6" r="6" fill="none" stroke="${INK}" stroke-width="2"/><circle cx="12" cy="-6" r="6" fill="none" stroke="${INK}" stroke-width="2"/><path d="M-12 -6 L-2 -18 L10 -18 L12 -6 M-2 -18 L0 -6 L-12 -6" stroke="#e5302f" stroke-width="1.6" fill="none"/>`
    + at(-4, -6, person({ pose: 'carry', top: '#2fb67c', face: 'grin', hat: 'cap', hatColour: '#ffc83d' })) + `<path d="M-14 -16 q-10 4 -16 0 q-8 4 -14 0 q-8 4 -14 0" stroke="${INK}" stroke-width="4.4" fill="none" stroke-linecap="round"/><path d="M-14 -16 q-10 4 -16 0 q-8 4 -14 0 q-8 4 -14 0" stroke="#b5523a" stroke-width="2.8" fill="none" stroke-linecap="round"/>` + at(-74, 0, dog('#3a3a52', 'run')), 'hop', 34, -16);
  // 18 cafe umbrella folded down on a customer: only his legs stick out
  gag(2380, 1440, `<path d="M0 0 V-30" stroke="${INK}" stroke-width="1.6"/><path d="M-10 -10 L0 -40 L10 -10 Q0 -6 -10 -10Z" fill="#ff8a3d" ${O}/>` + limb('M-3 -10 v10', '#3a3a52', 3.4) + limb('M3 -10 v10', '#3a3a52', 3.4) + `<ellipse cx="-4" cy="0" rx="3" ry="1.6" fill="${INK}"/><ellipse cx="4" cy="0" rx="3" ry="1.6" fill="${INK}"/>`, 'shake', 22, -18);
  // 19 children on stilts, one wobbling
  gag(980, 1440, at(0, -18, person({ kid: true, pose: 'shrug', face: 'o', top: '#7bd389' })) + `<path d="M-3 -18 V4 M3 -18 V4" stroke="#8b5a2b" stroke-width="2"/>` + at(30, -18, person({ kid: true, pose: 'cheer', face: 'laugh', top: '#ffc83d' })) + `<path d="M27 -18 L22 4 M33 -18 L38 4" stroke="#8b5a2b" stroke-width="2"/>`, 'wobble', 30, -30);
  // 20 a man chasing his hat blown off by the wind
  gag(1640, 420, person({ pose: 'run', face: 'o', hairStyle: 'bald', hair: '#4a2f1d', top: '#2d6cdf', coat: true }) + at(30, -40, `<g transform="rotate(20)"><ellipse cx="0" cy="0" rx="7" ry="1.8" fill="#2b2238" ${O}/><path d="M-4.6 0 q4.6 -9 9.2 0" fill="#2b2238" ${O}/></g>`) + at(24, -40, motion(8)), 'hop', 30, -30);
  // 21 pigeon stealing a sandwich
  gag(2470, 760, person({ pose: 'point', face: 'cross', top: '#ff6fb5', dress: true, hairStyle: 'bun' }) + at(26, -34, pigeon(r) + `<rect x="5" y="-7" width="7" height="4" fill="#f2d58a" ${O}/><path d="M5 -5 h7" stroke="#7bd389" stroke-width="1.2"/>`), 'flip', 26, -24);
  // 22 a baby throwing toys out of the pram while dad picks them up
  gag(880, 1010, `<rect x="-12" y="-16" width="20" height="12" rx="5" fill="#2d6cdf" ${O}/><path d="M-12 -12 Q-14 -28 4 -24 Z" fill="#9ad0ff" ${O}/><circle cx="-6" cy="-2" r="3" fill="none" stroke="${INK}" stroke-width="1.6"/><circle cx="4" cy="-2" r="3" fill="none" stroke="${INK}" stroke-width="1.6"/><circle cx="-1" cy="-20" r="4.4" fill="#fbe0cb" ${O}/><path d="M-3 -18.6 q2 2 4 0" stroke="${INK}" stroke-width=".8" fill="none"/>`
    + at(14, -30, teddy('#ffc83d')) + at(24, -14, `<circle cx="0" cy="0" r="3" fill="#ff5a5f" ${O}/>`) + at(36, 0, person({ pose: 'reach', flip: true, face: 'worried', top: '#a8d8b9' }), 'rotate(8)'), 'bounce', 28, -18);
  // 23 a big dog walking its owner (who is flying behind on the lead)
  gag(1520, 1680, dog('#7a4b2a', 'run') + `<path d="M-8 -8 Q-24 -14 -34 -24" stroke="#e5302f" stroke-width="1.2" fill="none"/>` + at(-40, -6, person({ pose: 'tumble', top: '#c56cf0', face: 'o', flip: true })), 'hop', 30, -16);

  /* Trees, flower beds and the carousel */
  for (let y = 560; y < 1660; y += 150) { add(36, y, tree(r, 1.25)); block(36, y - 30, 40, 50); add(2566, y + 70, tree(r, 1.25)); block(2566, y + 40, 40, 50); }
  [[180, 1480], [640, 1360], [2000, 1660 - 200], [1000, 1700], [2480, 1060]].forEach(([x, y]) => { add(x, y, tree(r, 1.4)); block(x, y - 40, 40, 60); });
  [[1110, 830, 110, 30], [1600, 830, 110, 30], [560, 760, 150, 26], [1300, 1440, 120, 40], [2330, 760, 120, 34]].forEach(([x, y, w, h]) => { add(x, y, flowerBed(r, w, h), { z: -40 }); block(x, y, w / 2 + 6, h / 2 + 10); });
  gag(1810, 1440, carousel(r), 'bounce', 60, -50);

  /* Furniture and trees scattered round the edges */
  [[90, 520], [90, 900], [90, 1320], [2540, 420], [2540, 900], [2540, 1500], [860, 380], [1900, 380], [700, 1290], [1550, 1400]].forEach(([x, y]) => { add(x, y, planter(r)); block(x, y - 10, 24, 22); });
  [[620, 420], [1000, 400], [1800, 520], [2440, 1340], [160, 1450], [980, 1600], [1860, 1720 - 40]].forEach(([x, y]) => { add(x, y, lamp()); block(x, y, 10, 10); });
  [[150, 760], [2000, 1480], [1350, 1100]].forEach(([x, y]) => { add(x, y, bench(pick(r, ['#8b5a2b', '#2fb67c'])) + at(-8, -6, person({ pose: 'sit', face: 'smile' })) + at(9, -6, person({ pose: 'sit', face: 'laugh', flip: true }))); block(x, y - 10, 34, 20); });
  // cafe garden (bottom right) and a second one (left)
  [[1960, 1420], [2090, 1500], [2330, 1560], [2110, 1640], [2420, 1650], [180, 640], [260, 580]].forEach(([x, y], i) => {
    add(x, y, umbrellaTable(pick(r, ['#e5302f', '#2d6cdf', '#ffc83d', '#7b5cff']), r)); add(x - 20, y + 6, person({ pose: 'sit', face: pick(r, ['smile', 'laugh', 'grin']) })); if (i % 2) add(x + 22, y + 6, person({ pose: 'sit', flip: true, holdR: `<path d="M-1 -4 h3 v4 h-3Z" fill="#fff" ${O}/>` }));
    block(x, y, 50, 30);
  });
  // flocks of pigeons
  for (let f = 0; f < 9; f++) { const fx = 200 + r() * 2200, fy = 400 + r() * 1250; for (let i = 0; i < 5; i++) add(fx + (r() - 0.5) * 60, fy + (r() - 0.5) * 30, pigeon(r, r() < 0.5)); }
  // a few dogs and cats wandering
  for (let i = 0; i < 6; i++) add(200 + r() * 2200, 420 + r() * 1250, i % 2 ? dog(pick(r, ['#c98b4e', '#f2efe6', '#3a3a52', '#e0b27a']), 'stand', r() < 0.5) : cat(pick(r, ['#f2a33a', '#3a3a52', '#f2efe6']), false, r() < 0.5));

  /* The crowd: small groups doing things, filling every open space */
  const free = (x: number, y: number) => keep.every(k => ((x - k.x) / k.rx) ** 2 + ((y - k.y) / k.ry) ** 2 > 1);
  for (let gy = 360; gy < 1700; gy += 46) for (let gx = 30; gx < W - 20; gx += 54) {
    const x = gx + (r() - 0.5) * 40, y = gy + (r() - 0.5) * 30;
    if (r() < 0.2 || !free(x, y)) continue;
    const size = r() < 0.5 ? 1 : r() < 0.7 ? 2 : 3;
    for (let i = 0; i < size; i++) {
      const px = x + (i - (size - 1) / 2) * 16, flip = size > 1 ? i < size / 2 : r() < 0.5;
      add(px, y + (r() - 0.5) * 6, randomPerson(r, size > 1 ? { pose: pick(r, ['stand', 'point', 'wave', 'hands', 'shrug']), flip: !flip } : {}));
    }
  }
  return {
    id: 'poland', en: 'Poland', pl: 'Polska', W, H, defs: DEFS, back: ground(), front: bottomRoofs(r), things: T, items: ITEMS,
    leokadiaIcon: leokadiaFigure({ scarf: '#e5302f' }, 'none', 'wave'),
  };
}
// (unused imports kept tidy for the type checker)
void CLOTH; void DARK; void hearts;
