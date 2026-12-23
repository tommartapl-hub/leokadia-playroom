/* Puzzles: real interlocking jigsaws cut from the app's paintings, shadows to match, and what comes next.
   Pieces snap from a long way off, nothing is timed, and each puzzle grows with her. */
import { BEADS, CUTS, JIGSAWS, PATTERNS, SHADOWS, nextIn } from '../../content/puzzle-words';
import { carry } from '../../core/carry';
import { centre, el, rnd, shuffle, sleep } from '../../core/dom';
import { burst, shake } from '../../core/fx';
import { onTap, turned } from '../../core/input';
import { dropPics, hasPics, holdPics, pic } from '../../core/pictures';
import { activity, alive, celebrate, currentAct, miss, prompt, stars, win, type Act } from '../../core/screens';
import { S, save } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { earnEgg, eggsReady, openEgg } from '../eggs/basket';

const SMALL = [...SHADOWS.flat(), ...BEADS.flat(), 'home/puzzles'];
activity({
  id: 'puzzles', key: 'pz_title', art: 'home/puzzles', a: '#d9f0d0', b: '#5fae4e', s: '#2f6b2a', noStars: true,
  keys: () => ['pz_pick', 'pz_jigsaw', 'pz_done', 'pz_shadow', 'pz_next'],
  ready: () => hasPics([...SMALL, ...JIGSAWS.flatMap(j => [j.scene, ...j.who.map(w => w[0])])]),
  prepare: () => holdPics('puzzles', SMALL),
  leave() { this.stop?.(); this.stop = undefined; dropPics('puzzles'); setTimeout(() => { if (currentAct !== this) this.play.innerHTML = ''; }, 1500); },
  start(tok: number) { menu(this, tok); },
});

function scene(a: Act, cls: string, html: string, counted = false) {
  a.stop?.(); a.stop = undefined; a.repeat = undefined; a.locked = false; a.score = 0; a.noStars = !counted; stars(a);
  turned('puzzles ' + cls); a.play.innerHTML = ''; const root = el('div', 'pz ' + cls, html); a.play.appendChild(root); return root;
}
function back(a: Act, tok: number, root: HTMLElement) {
  const b = el('button', 'pzback', `<img alt="" src="${pic('home/puzzles')}">`); b.setAttribute('aria-label', 'All the puzzles');
  onTap(b, () => { if (a.locked) return; sfx.tap(); menu(a, tok); }); root.appendChild(b);
}

function menu(a: Act, tok: number) {
  const root = scene(a, 'pzmenu', ''); a.test = { game: 'menu' };
  const card = (id: string, html: string, name: string, fn: () => void, i: number) => { const b = el('button', 'pzcard grow c-' + id, html); b.dataset.puzzle = id; b.setAttribute('aria-label', name); b.style.setProperty('--g', i * 0.08 + 's'); onTap(b, () => { sfx.chime(); const [x, y] = centre(b); burst(x, y, 22); fn(); }); root.appendChild(b); };
  card('jigsaw', `<img alt="" src="${pic('home/puzzles')}">`, 'Jigsaw', () => jigsaw(a, tok), 0);
  card('shadow', `<img alt="" src="${pic('animals/duck')}"><img alt="" class="dark" src="${pic('animals/duck')}">`, 'Shadows', () => shadow(a, tok), 1);
  card('next', `<img alt="" src="${pic('count/apple')}"><img alt="" src="${pic('count/star')}"><img alt="" src="${pic('count/apple')}"><b>?</b>`, 'What comes next', () => next(a, tok), 2);
  prompt(a, 'pz_pick');
}

/* ---------- Jigsaw ---------- */
/** One side of a piece from (0,0) to (len,0) with a round knob; dir 1 bulges to the left of travel, -1 to the right, 0 is flat. */
type P = [number, number];
function side(from: P, to: P, dir: number, knob: number): string {
  if (!dir) return `L${to[0]} ${to[1]}`;
  const dx = to[0] - from[0], dy = to[1] - from[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, k = knob * dir;
  const at = (t: number, h: number) => `${(from[0] + ux * (l * 0.5 + t * knob) + uy * h * k).toFixed(1)} ${(from[1] + uy * (l * 0.5 + t * knob) - ux * h * k).toFixed(1)}`;
  return `L${at(-0.55, 0)} C${at(-0.25, 0.1)} ${at(-0.35, 0.4)} ${at(-0.6, 0.62)} C${at(-1.05, 1.1)} ${at(-0.55, 1.6)} ${at(0, 1.6)} C${at(0.55, 1.6)} ${at(1.05, 1.1)} ${at(0.6, 0.62)} C${at(0.35, 0.4)} ${at(0.25, 0.1)} ${at(0.55, 0)} L${to[0]} ${to[1]}`;
}
async function jigsaw(a: Act, tok: number) {
  const lvl = Math.min(CUTS.length, S.puzzles.jigsaw + 1), [cols, rows] = CUTS[lvl - 1], n = cols * rows;
  const { scene: name, who } = JIGSAWS[S.puzzles.pictures % JIGSAWS.length], root = scene(a, 'jig', '<div class="pzframe"></div><div class="pztray"></div>');
  a.test = { game: 'jigsaw', left: n, pieces: n, level: lvl, ready: false }; back(a, tok, root); prompt(a, 'pz_jigsaw');
  const load = async (id: string) => { const i = new Image(); i.src = pic(id); await i.decode().catch(() => {}); return i; };
  const [img, ...guests] = await Promise.all([load(name), ...who.map(g => load(g[0]))]); if (!alive(tok) || !root.isConnected) return;
  // Every inside edge gets a knob, turned one way or the other.
  const across = Array.from({ length: rows }, () => Array.from({ length: cols - 1 }, () => Math.random() < 0.5 ? 1 : -1)), down = Array.from({ length: rows - 1 }, () => Array.from({ length: cols }, () => Math.random() < 0.5 ? 1 : -1));
  const W = 1200, H = 900, cw = W / cols, ch = H / rows, knob = Math.min(cw, ch) * 0.16, pad = knob * 1.7;
  const cover = Math.max(W / img.naturalWidth, H / img.naturalHeight), sw = W / cover, sh = H / cover, sx = (img.naturalWidth - sw) / 2, sy = img.naturalHeight - sh;
  // The painting with its friends in it, once, for the pieces and for the faint picture in the frame.
  const whole = el('canvas', 'pzghost'); whole.width = W; whole.height = H; const wg = whole.getContext('2d')!; wg.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
  guests.forEach((q, i) => { const [, x, y, gh] = who[i], gw = gh * q.naturalWidth / (q.naturalHeight || 1); if (gw) wg.drawImage(q, x - gw / 2, y - gh, gw, gh); });
  const shape = (c: number, r: number) => {
    const A: P = [pad, pad], B: P = [pad + cw, pad], C: P = [pad + cw, pad + ch], D: P = [pad, pad + ch];
    return `M${A[0]} ${A[1]} ${side(A, B, r ? -down[r - 1][c] : 0, knob)} ${side(B, C, c < cols - 1 ? across[r][c] : 0, knob)} ${side(C, D, r < rows - 1 ? down[r][c] : 0, knob)} ${side(D, A, c ? -across[r][c - 1] : 0, knob)}Z`;
  };
  const frame = root.querySelector<HTMLElement>('.pzframe')!, tray = root.querySelector<HTMLElement>('.pztray')!;
  frame.appendChild(whole);
  const w = cw + pad * 2, h = ch + pad * 2, box = (e: HTMLElement) => { e.style.setProperty('--pw', String(w / W)); e.style.setProperty('--ph', String(h / H)); };
  let left = n;
  const holes = Array.from({ length: n }, (_, i) => { const e = el('span', 'pzhole'); e.style.cssText = `left:${(i % cols) * 100 / cols}%;top:${Math.floor(i / cols) * 100 / rows}%;width:${100 / cols}%;height:${100 / rows}%`; frame.appendChild(e); return e; });
  shuffle(Array.from({ length: n }, (_, i) => i)).forEach((i, k) => {
    const c = i % cols, r = Math.floor(i / cols), cv = el('canvas'); cv.width = Math.round(w / 1.6); cv.height = Math.round(h / 1.6);
    const g = cv.getContext('2d')!, path = new Path2D(shape(c, r)); g.scale(cv.width / w, cv.height / h); g.lineJoin = 'round';
    g.save(); g.clip(path); g.drawImage(whole, pad - c * cw, pad - r * ch); g.restore(); g.lineWidth = 7; g.strokeStyle = '#3b2a25'; g.stroke(path); g.lineWidth = 2.5; g.strokeStyle = 'rgba(255,250,240,.7)'; g.stroke(path);
    const slot = el('div', 'pzslot'), b = el('button', 'pzpiece grow'); b.style.setProperty('--g', k * 0.05 + 's'); b.setAttribute('aria-label', `Piece ${i + 1}`); b.dataset.piece = String(i); b.dataset.tap = '320'; box(b); b.appendChild(cv); slot.appendChild(b); tray.appendChild(slot);
    carry(b, {
      target: () => holes[i], enabled: () => !a.locked && !b.classList.contains('in'), pick: () => sfx.tap(),
      drop: () => {
        if (b.classList.contains('in')) return; b.classList.add('in'); b.classList.remove('grow'); b.style.transform = ''; holes[i].appendChild(b); slot.classList.add('gone');
        sfx.click(); const [x, y] = centre(b); burst(x, y, 10, 0.5); left--; a.test.left = left; if (left) return;
        a.locked = true; root.classList.add('whole'); sfx.chime();
        const s = S.puzzles; s.pictures++; if (s.pictures % 2 === 0 && s.jigsaw < CUTS.length - 1) s.jigsaw++; const egg = s.pictures % 4 === 0; if (egg) earnEgg(); save();
        sleep(900).then(async () => { if (!alive(tok) || !root.isConnected) return; const on = await celebrate('pz_done'); a.locked = false; if (!on) return; if (egg && eggsReady()) { openEgg('puzzles'); return; } if (root.isConnected) jigsaw(a, tok); });
      },
    });
  });
  // As big as the tray allows: try every number of columns and keep the best (rim: the outer pieces' see-through edge).
  const lay = () => {
    const f = frame.clientWidth / W, tw = tray.clientWidth, th = tray.clientHeight, sw2 = (cw + pad * 1.3) * f, sh2 = (ch + pad * 1.3) * f, rim = pad * 0.7 * f; if (!f || !tw) return; let best = 0, nc = 1;
    for (let q = 1; q <= n; q++) { const k = Math.min(0.85, tw / (q * sw2 + rim), th / (Math.ceil(n / q) * sh2 + rim)); if (k > best + 0.001) { best = k; nc = q; } }
    tray.style.setProperty('--k', best.toFixed(3)); tray.style.gridTemplateColumns = `repeat(${nc}, ${(sw2 * best).toFixed(1)}px)`; tray.style.gridAutoRows = (sh2 * best).toFixed(1) + 'px';
  };
  lay(); addEventListener('resize', lay); a.stop = () => removeEventListener('resize', lay);
  a.test.ready = true;
}

/* ---------- Whose shadow? ---------- */
function levels(a: Act, key: 'shadow' | 'next', st: { slips: number; played: boolean }) {
  if (a.score === 0 && st.played) { const s = S.puzzles; s[key] = st.slips === 0 ? Math.min(5, s[key] + 1) : st.slips > 4 ? Math.max(1, s[key] - 1) : s[key]; save(); st.slips = 0; }
  st.played = true;
}
function shadow(a: Act, tok: number) {
  const root = scene(a, 'match2', '<div class="pzbig"></div><div class="pzrow"></div>', true), st = { slips: 0, played: false }; let last = ''; back(a, tok, root);
  a.next = () => {
    if (!root.isConnected) return; levels(a, 'shadow', st); const lvl = S.puzzles.shadow, n = Math.min(5, lvl + 1);
    let options: string[];
    if (lvl < 3) options = shuffle(SHADOWS).slice(0, n).map(g => rnd(g)); else options = shuffle(rnd(SHADOWS.filter(g => g.length >= n - 1))).slice(0, n);
    const it = rnd(options.filter(o => o !== last)); last = it; a.test = { game: 'shadow', want: it, level: lvl };
    const big = root.querySelector<HTMLElement>('.pzbig')!, row = root.querySelector<HTMLElement>('.pzrow')!; big.innerHTML = `<img class="dark grow" alt="" src="${pic(it)}">`; row.innerHTML = '';
    options.forEach((o, k) => {
      const b = el('button', 'pzthing grow', `<img alt="" src="${pic(o)}">`); b.style.setProperty('--g', k * 0.07 + 's'); b.dataset.what = o; b.dataset.tap = '320'; b.setAttribute('aria-label', o.split('/')[1]); row.appendChild(b);
      carry(b, { target: () => big, enabled: () => !a.locked, drop: () => {
        if (a.locked) return; if (o !== it) { st.slips++; miss(a, b, ['tryagain']); return; }
        b.classList.add('used'); big.querySelector('img')!.classList.remove('dark'); big.classList.remove('do'); void big.offsetWidth; big.classList.add('do'); win(a, ['praise' + Math.floor(Math.random() * 6)], centre(big));
      } });
    });
    prompt(a, 'pz_shadow');
  };
  a.next();
}

/* ---------- What comes next? ---------- */
function next(a: Act, tok: number) {
  const root = scene(a, 'pattern', '<div class="pzline"></div><div class="pzrow"></div>', true), st = { slips: 0, played: false }; back(a, tok, root);
  a.next = () => {
    if (!root.isConnected) return; levels(a, 'next', st); const lvl = S.puzzles.next, p = rnd(PATTERNS[lvl - 1]), kinds = shuffle(BEADS).map(g => rnd(g)), on = (c: string) => kinds[c.charCodeAt(0) - 65];
    const want = on(nextIn(p)), used = [...new Set([...p].map(on))], options = shuffle(lvl > 1 && used.length < 3 ? [...used, kinds[4]] : used); a.test = { game: 'next', want, pattern: p, level: lvl };
    const line = root.querySelector<HTMLElement>('.pzline')!, row = root.querySelector<HTMLElement>('.pzrow')!; root.style.setProperty('--n', String(p.length + 1)); row.innerHTML = '';
    line.innerHTML = [...p].map((c, i) => `<span class="pzbead grow" style="--g:${i * 0.12}s"><img alt="" src="${pic(on(c))}"></span>`).join('') + '<span class="pzbead what">?</span>'; const hole = line.lastElementChild as HTMLElement;
    options.forEach((o, k) => {
      const b = el('button', 'pzthing grow', `<img alt="" src="${pic(o)}">`); b.style.setProperty('--g', k * 0.07 + 's'); b.dataset.what = o; b.dataset.tap = '320'; b.setAttribute('aria-label', o.split('/')[1]); row.appendChild(b);
      carry(b, { target: () => hole, enabled: () => !a.locked, drop: () => {
        if (a.locked) return; if (o !== want) { st.slips++; shake(b); miss(a, b, ['tryagain']); return; }
        b.classList.add('used'); hole.classList.remove('what'); hole.innerHTML = `<img alt="" src="${pic(o)}">`; [...line.children].forEach((e, i) => { (e as HTMLElement).style.setProperty('--d', i * 0.1 + 's'); setTimeout(() => sfx.step(o === want ? (p.charCodeAt(i % p.length) - 64) * 4 : 1), i * 100); }); line.classList.remove('dance'); void line.offsetWidth; line.classList.add('dance');
        win(a, ['praise' + Math.floor(Math.random() * 6)], centre(hole));
      } });
    });
    prompt(a, 'pz_next');
  };
  a.next();
}
