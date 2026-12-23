/* ======================================================================
   Find Leokadia: the scene engine (shared by every page).
   - A scene is painted pictures standing on a painted ground, planned in art/scenes/<id>.json and put together by
     tools/build_scene.py. A page exists here as soon as its src/content/find/<id>.json does.
   - Smooth: while it moves, only one flat picture moves. When it rests, a canvas over the part she can see is drawn
     sharp, once. When something wiggles, only the small patch around it is drawn again.
   - The scene is far bigger than the screen: drag to move, pinch / wheel / big + and − to zoom. A drag or a pinch
     never counts as a tap. Every tap target is at least 48 px across, however far out she has zoomed.
   - Right thing: it wiggles, gets a ring, a happy sound and its name. Anybody in the crowd does something funny.
     Nothing there: a small puff, never a failure sound. Hint flies to a hidden thing and makes it sparkle.
   - The find list pops up from a tab at the bottom (closed at first). Progress saves on the device.
   ====================================================================== */
import { img } from '../../core/art';
import { camera } from '../../core/camera';
import { el, esc, reducedMotion } from '../../core/dom';
import { burst, shower } from '../../core/fx';
import { onHold, onTap } from '../../core/input';
import { activity, celebrate, go, prompt, type Act } from '../../core/screens';
import { langs, pick2, wordsHTML } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';
import { FIND_PAGES } from '../../content/find-words';

/* ---------------------------------------------------------------- pages and saved progress */
type Kind = '' | 'crowd' | 'leokadia' | 'look' | `item:${string}`;
interface SceneData {
  size: [number, number]; sheets: number; icons: string[];
  pics: Record<string, [number, number, number, number, number]>;          // sheet, left, top, width, height
  things: [string, number, number, number, number, Kind, number?, number?][];  // picture, middle, feet, height, mirrored, what it is, centre of the part that shows
  also: Record<string, [string, number, number]>;                          // a picture that has a find painted on it: which find, and between which heights (0 top, 1 bottom)
}
const SCENES: Record<string, SceneData> = {};
for (const [path, data] of Object.entries(import.meta.glob('../../content/find/*.json', { eager: true, import: 'default' }))) SCENES[path.replace(/^.*\/|\.json$/g, '')] = data as SceneData;
export const isBuilt = (id: string) => id in SCENES;
export interface Progress { f: string[]; leo: boolean; done: boolean }
const KEY = 'leokadia-find';
export function loadProgress(): Record<string, Progress> { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } }
function saveProgress(all: Record<string, Progress>) { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* full or private */ } }
export function progressOf(id: string): Progress { return loadProgress()[id] || { f: [], leo: false, done: false }; }
export function starsFor(p: Progress, total = 15) { const n = p.f.length + (p.leo ? 1 : 0); return n >= total + 1 ? 3 : n >= 10 ? 2 : n >= 5 ? 1 : 0; }
export const sceneState = { page: 'poland' };

/* ---------------------------------------------------------------- pictures */
const file = (id: string, part: string | number) => `${import.meta.env.BASE_URL}find/${id}-${part}.webp`;
const FLAT = 0.7;                                   // the flat picture and the ground are kept at this size
async function picture(src: string) { const i = new Image(); i.decoding = 'async'; i.src = src; await i.decode(); return i; }
/** The same, unpacked ready to draw with. Without this the first drawing would stop everything while it unpacks them all. */
type Sheet = HTMLImageElement | ImageBitmap;
async function sheet(src: string): Promise<Sheet> { try { return await createImageBitmap(await (await fetch(src)).blob()); } catch { return picture(src); } }     // from the file itself: unpacked away from the screen, so nothing waits
const drop = (s: Sheet | null) => { if (s && 'close' in s) s.close(); };

/* ---------------------------------------------------------------- how things move: t runs from 0 to 1 */
interface Pose { x: number; y: number; r: number; sx: number; sy: number }   // sideways and up (parts of its height), turn, stretch; all about its feet
const swing = (t: number, n: number) => Math.sin(t * Math.PI * 2 * n) * (1 - t);
const up = (t: number) => Math.sin(Math.min(1, t) * Math.PI);
const MOVES: Record<string, [number, (t: number) => Partial<Pose>]> = {
  wiggle: [0.8, t => ({ r: swing(t, 2) * 0.2, sx: 1 + up(t) * 0.14, sy: 1 + up(t) * 0.14 })],
  hop: [0.7, t => ({ y: up(t / 0.7) * (t < 0.7 ? 0.24 : 0), sy: t > 0.7 ? 1 - up((t - 0.7) / 0.3) * 0.1 : 1 })],
  hops: [1.2, t => ({ y: Math.abs(Math.sin(t * Math.PI * 3)) * 0.16 * (1 - t * 0.5) })],
  shake: [0.6, t => ({ x: swing(t, 3) * 0.09 })],
  sway: [1.4, t => ({ r: Math.sin(t * Math.PI * 4) * 0.12 * up(t) })],
  turn: [0.9, t => ({ sx: Math.cos(t * Math.PI * 2) })],
  bounce: [0.8, t => ({ sx: 1 + swing(t, 2) * 0.16, sy: 1 - swing(t, 2) * 0.16 })],
  breathe: [1.3, t => ({ sy: 1 + up(t) * 0.05, r: Math.sin(t * Math.PI * 2) * 0.04 })],
};
const FUNNY = ['hop', 'shake', 'turn', 'bounce', 'hops', 'sway'], FUNNY_SFX = [() => sfx.pop(), () => sfx.toot(), () => sfx.whoosh(), () => sfx.pop(), () => sfx.step(9), () => sfx.tap()];

/* ---------------------------------------------------------------- the activity */
const page = () => FIND_PAGES.find(x => x.id === sceneState.page)!;
const itemKey = (id: string) => { const p = page(), it = p.items.find(i => i.id === id)!; return `fl_${p.id}_${it.clip || it.id}`; };
let flat: HTMLImageElement | null = null;
activity({
  id: 'findscene', key: 'fl_title', art: 'home/find', a: '#ffd166', b: '#ff9f1c', s: '#d37a00', noStars: true,
  keys() { const p = page(); return ['fl_title', 'fl_leo', 'fl_notleo', 'fl_keep', 'fl_done', 'fl_look', ...p.items.map(i => itemKey(i.id))]; },
  async prepare() { flat = await picture(file(sceneState.page, 'all')).catch(() => null); },
  start() {
    if (!flat && !navigator.onLine) { sfx.boing(); void go('findmap'); return; }      // no internet and this scene is not saved: back to the scenes
    startScene(this as Act);
  },
  leave() { const a = this as Act; if (a.cleanup) a.cleanup(); a.cleanup = undefined; },
  repeat() { prompt(this as Act, 'fl_title'); },
});

interface T { n: string; x: number; y: number; w: number; h: number; m: boolean; k: Kind; cx: number; cy: number; move?: string; from?: number }
function startScene(a: Act) {
  const p = page(), d = SCENES[p.id], [W, H] = d.size;
  const all = loadProgress(), prog: Progress = all[p.id] || { f: [], leo: false, done: false }; all[p.id] = prog;
  const store = () => { all[p.id] = prog; saveProgress(all); };
  const things: T[] = d.things.map(([n, x, y, h, m, k, cx, cy]) => { const q = d.pics[n], w = h * q[3] / q[4]; return { n, x, y, w, h, m: !!m, k, cx: cx ?? x, cy: cy ?? y - h / 2 }; });
  const leo = things.find(t => t.k === 'leokadia')!, itemOf = (id: string) => things.find(t => t.k === 'item:' + id)!;
  const total = p.items.length, icon = (id: string) => `<i class="fl-ic" style="background-image:url(${file(p.id, 'icons')});background-position:${d.icons.indexOf(id) / (d.icons.length - 1) * 100}% 0"></i>`;

  a.root.classList.add('fl-on');
  a.play.innerHTML = `<div class="fl-view"><div class="fl-world" style="width:${W}px;height:${H}px"><canvas class="fl-sharp" hidden></canvas><div class="fl-over"></div></div></div>
    <div class="fl-zoom"><button class="round fl-plus" aria-label="Zoom in"><b>+</b></button><button class="round fl-minus" aria-label="Zoom out"><b>−</b></button></div>
    <button class="round fl-hint" aria-label="Hint">${img('2728')}</button>
    <div class="fl-list" hidden><div class="fl-cards"></div><button class="fl-reset holdable" aria-label="Start this page again: press and hold"><span>↺</span><svg class="hold" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/></svg></button></div>`;
  a.foot.innerHTML = `<button class="fl-tab" aria-label="Find list"><span class="fl-leo">${icon('leokadia')}<i></i></span><span class="fl-count"></span><span class="fl-arrow">▲</span></button>`;
  const q = <E extends HTMLElement>(s: string) => a.play.querySelector<E>(s)!;
  const view = q('.fl-view'), world = q('.fl-world'), over = q('.fl-over'), pen = (c: HTMLCanvasElement) => c.getContext('2d', { alpha: false })!;
  let sharp = q<HTMLCanvasElement>('.fl-sharp'), ctx = pen(sharp), back = document.createElement('canvas'); back.className = 'fl-sharp'; back.hidden = true; sharp.after(back);
  const list = q('.fl-list'), cards = q('.fl-cards'), tab = a.foot.querySelector<HTMLElement>('.fl-tab')!;
  if (flat) { flat.style.width = W + 'px'; flat.style.height = H + 'px'; flat.alt = ''; world.insertBefore(flat, sharp); }

  /* Drawing: any part of the scene, at any size */
  let alive = true, sheets: Sheet[] = [], ground: Sheet | null = null;
  let patch = { x: 0, y: 0, w: 0, h: 0, k: 1 };       // the part of the scene the sharp canvas holds, and its pixels per unit
  /** rest: everybody standing still, for a part that is being got ready behind the scenes. */
  const draw = (x0: number, y0: number, x1: number, y1: number, c = ctx, P = patch, rest = false) => {
    // whole pixels, so that pieces drawn one after another meet without a seam
    const k = P.k, l = Math.max(0, Math.floor((x0 - P.x) * k)), o = Math.max(0, Math.floor((y0 - P.y) * k)), r = Math.min(Math.ceil(P.w * k), Math.ceil((x1 - P.x) * k)), b = Math.min(Math.ceil(P.h * k), Math.ceil((y1 - P.y) * k));
    if (r <= l || b <= o || !ground) return;
    x0 = P.x + l / k; y0 = P.y + o / k; x1 = P.x + r / k; y1 = P.y + b / k;
    const base = () => c.setTransform(k, 0, 0, k, -P.x * k, -P.y * k);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(l, o, r - l, b - o); c.clip(); base();
    const gx = Math.max(0, x0 - 2), gy = Math.max(0, y0 - 2), gw = Math.min(W, x1 + 2) - gx, gh = Math.min(H, y1 + 2) - gy;
    c.drawImage(ground, gx * FLAT, gy * FLAT, gw * FLAT, gh * FLAT, gx, gy, gw, gh);
    const near = things.filter(t => { const e = t.move ? t.h * 0.4 : 0; return t.x + t.w / 2 + e > x0 && t.x - t.w / 2 - e < x1 && t.y + 20 > y0 && t.y - t.h - e < y1; });
    c.fillStyle = 'rgba(70,45,60,.27)';
    for (const t of near) { c.beginPath(); c.ellipse(t.x, t.y - 9, t.w * 0.42, Math.min(t.w * 0.084, 14), 0, 0, 7); c.fill(); }
    const now = performance.now();
    for (const t of near) {
      const [s, sx, sy, sw, sh] = d.pics[t.n], mv = t.move && !rest ? MOVES[t.move] : null;
      if (!mv && !t.m) { c.drawImage(sheets[s], sx, sy, sw, sh, t.x - t.w / 2, t.y - t.h, t.w, t.h); continue; }
      const p = mv ? mv[1](Math.min(1, (now - t.from!) / 1000 / mv[0])) : {};
      c.translate(t.x + (p.x || 0) * t.h, t.y - (p.y || 0) * t.h); if (p.r) c.rotate(p.r); c.scale((p.sx ?? 1) * (t.m ? -1 : 1), p.sy ?? 1);
      c.drawImage(sheets[s], sx, sy, sw, sh, -t.w / 2, -t.h, t.w, t.h); base();
    }
    c.restore();
  };
  /* Moving things: only the patch around each one is drawn again */
  let raf = 0; const moving = new Set<T>();
  const frame = () => {
    const now = performance.now();
    for (const t of [...moving]) {
      const over = now - t.from! >= MOVES[t.move!][0] * 1000, e = t.h * 0.36 + 6; if (over) moving.delete(t);
      if (over) t.move = undefined;
      draw(t.x - t.w / 2 - e, t.y - t.h - e, t.x + t.w / 2 + e, t.y + 24);
    }
    raf = moving.size ? requestAnimationFrame(frame) : 0;
  };
  const act = (t: T, move: string) => { if (!sheets.length || sharp.hidden || reducedMotion()) return; t.move = move; t.from = performance.now(); moving.add(t); if (!raf) raf = requestAnimationFrame(frame); };

  /* Camera. When the picture has been still for a moment, the part on the screen is drawn sharp. */
  let still = 0, job = 0;     // job: the next part is being got ready, a few pieces each frame, so nothing ever stops moving
  const settle = () => {
    if (!alive || !sheets.length) return;
    const m = cam.at(), vw = view.clientWidth, vh = view.clientHeight, k = Math.min(2, devicePixelRatio || 1) * m.s, x = Math.max(0, m.x - vw / 2 / m.s), y = Math.max(0, m.y - vh / 2 / m.s), w = Math.min(W - x, vw / m.s), h = Math.min(H - y, vh / m.s);
    if (patch.x === x && patch.y === y && patch.w === w && patch.h === h && patch.k === k && !sharp.hidden) return;
    const next = { x, y, w, h, k }, cw = Math.ceil(w * k), ch = Math.ceil(h * k), c = pen(back), size = 256; if (back.width !== cw || back.height !== ch) { back.width = cw; back.height = ch; }
    back.style.cssText = `left:${x}px;top:${y}px;width:${cw / k}px;height:${ch / k}px`;
    let px = 0, py = 0; cancelAnimationFrame(job);
    const piece = () => {
      const t0 = performance.now();
      while (py < ch && performance.now() - t0 < 7) { draw(x + px / k, y + py / k, x + Math.min(cw, px + size) / k, y + Math.min(ch, py + size) / k, c, next, true); px += size; if (px >= cw) { px = 0; py += size; } }
      if (py < ch) { job = requestAnimationFrame(piece); return; }
      [sharp, back] = [back, sharp]; ctx = c; patch = next; sharp.hidden = false; back.hidden = true;
    };
    job = requestAnimationFrame(piece);
  };
  const cam = camera(view, world, W, H, (x, y) => tapAt(x, y), { max: 1.7, moved: () => { clearTimeout(still); cancelAnimationFrame(job); still = window.setTimeout(settle, 140); } });
  const whole = () => cam.fly(W / 2, H / 2, cam.min(), 1);
  void cam.fly(W / 2, H / 2, cam.min(), 0.01);
  const opening = window.setTimeout(() => void cam.fly(W * 0.5, H * 0.52, Math.max(cam.min() * 1.5, Math.min(0.85, view.clientWidth / 1500)), 1.3), 350);
  void Promise.all([sheet(file(p.id, 'ground')), ...Array.from({ length: d.sheets }, (_, i) => sheet(file(p.id, i)))]).then(([g, ...s]) => { if (!alive) { [g, ...s].forEach(drop); return; } ground = g; sheets = s; clearTimeout(still); still = window.setTimeout(settle, 140); }).catch(() => { /* the flat picture is enough to play with */ });
  onTap(q('.fl-plus'), () => { sfx.tap(); cam.zoom(1.6); });
  onTap(q('.fl-minus'), () => { sfx.tap(); cam.zoom(1 / 1.6); });

  /* Now and then somebody in the crowd moves by themselves */
  const life = window.setInterval(() => {
    if (document.hidden || moving.size > 2 || sharp.hidden) return;
    const seen = things.filter(t => t.k === 'crowd' && t.x > patch.x && t.x < patch.x + patch.w && t.y - t.h / 2 > patch.y && t.y - t.h / 2 < patch.y + patch.h), t = seen[Math.floor(Math.random() * seen.length)];
    if (t && !t.move) act(t, ['breathe', 'sway', 'hop'][Math.floor(Math.random() * 3)]);
  }, 850);

  /* Little signs in the scene */
  const put = (cls: string, x: number, y: number, html = '') => { const e = el('div', cls, html); e.style.left = x + 'px'; e.style.top = y + 'px'; over.appendChild(e); return e; };
  const ring = (t: T, colour = '#2fb54a') => { const r = Math.max(46, Math.min(t.w, t.h) * 0.5 + 10), e = put('fl-ring', t.cx - r, t.cy - r); e.style.width = e.style.height = r * 2 + 'px'; e.style.setProperty('--c', colour); };
  const sparkle = (t: T) => {
    const r = Math.max(50, t.h * 0.55), e = put('fl-sparkle', t.cx, t.cy, Array.from({ length: 8 }, (_, i) => { const g = i / 8 * Math.PI * 2; return `<svg viewBox="-9 -9 18 18" style="margin:${Math.sin(g) * r}px 0 0 ${Math.cos(g) * r}px"><path d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6Z" fill="#fff6a8" stroke="#ffb02e" stroke-width=".8" style="animation-delay:${i * 0.08}s"/></svg>`; }).join(''));
    setTimeout(() => e.remove(), 3300);
  };

  /* Taps */
  let misses = 0, funny = 0;
  function tapAt(clientX: number, clientY: number) {
    const m = cam.at(), r = view.getBoundingClientRect(), wx = m.x + (clientX - r.left - r.width / 2) / m.s, wy = m.y + (clientY - r.top - r.height / 2) / m.s, reach = 24 / m.s;
    const far = (t: T) => Math.hypot(t.cx - wx, t.cy - wy), inside = (t: T, part: number) => Math.abs(wx - t.x) < t.w * part && wy < t.y - t.h * (0.5 - part) && wy > t.y - t.h * (0.5 + part);
    const special = things.filter(t => t.k && t.k !== 'crowd' && (far(t) <= reach || inside(t, 0.46))).sort((u, v) => far(u) - far(v));
    let t: T | undefined = special[0], id = t && t.k.startsWith('item:') ? t.k.slice(5) : '';
    for (let i = things.length - 1; i >= 0 && !t; i--) {              // the front one first
      const u = things[i], twin = d.also[u.n];
      if (twin && inside(u, 0.5) && (wy - u.y + u.h) / u.h >= twin[1] && (wy - u.y + u.h) / u.h <= twin[2]) { t = u; id = twin[0]; }
      else if (u.k === 'crowd' && inside(u, 0.42)) t = u;
    }
    if (!t) {
      const e = put('fl-puff', wx, wy, `<b style="transform:scale(${Math.max(1, 1 / m.s)})">?</b>`); setTimeout(() => e.remove(), 900); sfx.pop();
      if (++misses % 4 === 0) say('fl_keep', { hl: a.pill });
      return;
    }
    if (t === leo) {
      act(t, 'hops');
      if (!prog.leo) { prog.leo = true; store(); ring(t, '#ff3b6b'); sfx.fanfare(); burst(clientX, clientY, 70); paintList(); say('fl_leo', { hl: a.pill }).then(checkDone); }
      else { sfx.chime(); say('fl_leo', { hl: a.pill }); }
    } else if (t.k === 'look') { act(t, 'hop'); sfx.toot(); say('fl_notleo', { hl: a.pill }); }
    else if (id) {
      if (t.k) act(t, 'wiggle');
      if (!prog.f.includes(id)) { prog.f.push(id); store(); ring(itemOf(id)); sfx.chime(); burst(clientX, clientY, 34); paintList(); say(itemKey(id), { hl: a.pill }).then(checkDone); }
      else { sfx.tap(); say(itemKey(id), { hl: a.pill }); }
    } else { const n = funny++ % FUNNY.length; act(t, FUNNY[n]); FUNNY_SFX[n](); }
  }
  async function checkDone() {
    if (!alive || prog.done || prog.f.length < total || !prog.leo || !a.root.classList.contains('on')) return;
    prog.done = true; store(); paintList();
    shower(); await whole();
    if (alive) await celebrate('fl_done');
  }

  /* Hint: fly to something still hidden and make it sparkle */
  onTap(q('.fl-hint'), async () => {
    sfx.tap();
    const left = p.items.filter(i => !prog.f.includes(i.id)).map(i => itemOf(i.id)); if (!prog.leo) left.push(leo);
    if (!left.length) return;
    const t = left[Math.floor(Math.random() * left.length)];
    await cam.fly(t.cx, t.cy, Math.max(cam.at().s, 1), 0.9);
    if (alive) { sparkle(t); say('fl_look', { hl: a.pill }); }
  });

  /* The find list */
  const names = (en: string, pl: string) => langs().map((l, i) => `<${i ? 'small' : 'span'}>${esc(pick2(en, pl, l))}</${i ? 'small' : 'span'}>`).join('');
  function paintList() {
    cards.innerHTML = '';
    const card = (cls: string, id: string, words: string, key: string) => { const c = el('button', 'fl-card' + cls, `${icon(id)}<b>${words}</b><i class="tick"></i>`); onTap(c, () => { sfx.tap(); say(key, { hl: a.pill }); }); cards.appendChild(c); };
    card(' leo' + (prog.leo ? ' got' : ''), 'leokadia', names('Leokadia', 'Leokadia'), 'fl_title');
    p.items.forEach(it => card(prog.f.includes(it.id) ? ' got' : '', it.id, names(it.en, it.pl), itemKey(it.id)));
    a.foot.querySelector('.fl-count')!.textContent = `${prog.f.length}/${total}`;
    tab.classList.toggle('leo-got', prog.leo); tab.classList.toggle('done', prog.done);
  }
  const setList = (open: boolean) => { list.hidden = !open; tab.classList.toggle('open', open); };
  onTap(tab, () => { sfx.tap(); setList(!!list.hidden); });
  onHold(q('.fl-reset'), 1200, () => { prog.f = []; prog.leo = false; prog.done = false; store(); over.innerHTML = ''; paintList(); sfx.whoosh(); setList(false); void whole(); });
  paintList();
  prog.f.forEach(id => { const t = itemOf(id); if (t) ring(t); }); if (prog.leo) ring(leo, '#ff3b6b');   // found on an earlier visit

  // for the automated test (tests/find.ts)
  Object.assign(window, { __findThings: () => things.filter(t => t.k).map(t => ({ k: t.k, x: t.cx, y: t.cy, r: Math.min(t.w, t.h) / 2 })), __findFly: (x: number, y: number, s: number) => cam.fly(x, y, s, 0.01), __findSharp: () => !sharp.hidden && { ...patch }, __findMoving: () => moving.size });
  a.pill.innerHTML = wordsHTML('fl_title');
  say(['fl_title'], { hl: a.pill });
  a.cleanup = () => {                                  // give every big picture back
    alive = false; clearTimeout(still); clearTimeout(opening); clearInterval(life); cancelAnimationFrame(raf); cancelAnimationFrame(job); moving.clear(); cam.stop();
    a.root.classList.remove('fl-on'); [ground, ...sheets].forEach(drop); sheets = []; ground = null; flat = null; sharp.width = sharp.height = back.width = back.height = 1; a.play.innerHTML = ''; a.foot.innerHTML = '';
  };
}
