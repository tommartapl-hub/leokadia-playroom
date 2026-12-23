/* Opening a surprise egg: peel the foil, crack the chocolate, pop the capsule, click the toy together.
   Every step takes a tap or a swipe anywhere on the egg, and nothing can go wrong. */
import { type Toy } from '../../content/egg-words';
import { centre, el, rnd, sleep, vmin } from '../../core/dom';
import { img } from '../../core/art';
import { burst, shower } from '../../core/fx';
import { isQuiet, isRejected, onTap, quiet, when } from '../../core/input';
import { dropPics, holdPics, pic } from '../../core/pictures';
import { ACTS, activity, alive, go, prompt, type Act } from '../../core/screens';
import { S } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';
import { EGG_PICS, eggsReady, keepToy, nextFoil, openEgg, pickToy, toyPic } from './basket';
import { doTrick } from './tricks';

const LEO = { foil: 'leokadia/unwrap', capsule: 'leokadia/jumping', done: 'leokadia/clapping' };
type Step = 'foil' | 'chocolate' | 'capsule' | 'build' | 'done';

activity({
  id: 'egg', key: 'eg_title', art: 'egg/foil-flowers', a: '#f3b6ff', b: '#a04fc0', s: '#74308f', noStars: true,
  keys() { this.toy = eggsReady() ? pickToy() : null; return ['eg_peel', 'eg_crack', 'eg_inside', 'eg_build', 'eg_new', 'eg_all', ...(this.toy ? ['eg_t_' + this.toy.id] : [])]; },
  prepare() { return holdPics('egg', [...EGG_PICS, ...Object.values(LEO), 'egg/shelf', ...(this.toy ? [toyPic(this.toy.id)] : [])]); },
  leave() { dropPics('egg'); },
  start(tok: number) {
    if (!this.toy || S.eggs.waiting < 1) { go('home'); return; }   // nothing to open
    open(this, tok, this.toy);
  },
});

/* ---------- Cutting pictures into pieces ---------- */
type Pt = [number, number];
const poly = (pts: Pt[]) => `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}% ${y.toFixed(1)}%`).join(',')})`;
const zigzag = (y: number): Pt[] => Array.from({ length: 13 }, (_, i) => [i * 100 / 12, y + (i % 2 ? 2.6 : -2.6)]);
/** One of n torn strips of foil, top to bottom. */
function strip(i: number, n: number) {
  const top: Pt[] = i ? zigzag(i * 100 / n) : [[-2, -2], [102, -2]], end: Pt[] = i < n - 1 ? zigzag((i + 1) * 100 / n + 0.5) : [[-2, 102], [102, 102]];
  return poly([...top, ...end.reverse()]);
}
/** A round jigsaw knob standing on a line, at position c along it. */
const knob = (c: number, side: number, r = 7): Pt[] => Array.from({ length: 9 }, (_, i) => { const t = Math.PI * i / 8; return [c - Math.cos(t) * r, Math.sin(t) * r * side]; });
function jigsaw(): string[] {
  const across: Pt[] = [[-3, 50], ...knob(26, 1).map(([x, y]) => [x, 50 + y] as Pt), ...knob(74, -1).map(([x, y]) => [x, 50 + y] as Pt), [103, 50]];
  const down: Pt[] = [[50, 50], ...knob(76, 1).map(([y, x]) => [50 + x, y] as Pt), [50, 103]];
  const left = across.filter(p => p[0] < 50), right = across.filter(p => p[0] > 50);
  return [poly([[-3, -3], [103, -3], ...across.slice().reverse()]), poly([...left, ...down, [-3, 103]]), poly([...right, [103, 103], ...down.slice().reverse()])];
}

/** A tap or a swipe, anywhere on the element. A long swipe counts again every 14 % of the screen, so she can scrub. */
function onPoke(e: HTMLElement, fn: (dir: number) => void) {
  let d: { id: number; x: number; y: number; t: number; used: boolean } | null = null, last = -1e9;
  const fire = (dir: number) => { const n = performance.now(); if (n - last < 160) return; last = n; fn(dir); };
  e.addEventListener('pointerdown', ev => { if (!isRejected(ev) && !d) d = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, t: when(ev), used: false }; });
  e.addEventListener('pointermove', ev => {
    if (!d || ev.pointerId !== d.id) return;
    if (isRejected(ev)) { d = null; return; }
    if (Math.hypot(ev.clientX - d.x, ev.clientY - d.y) < 14 * vmin() || isQuiet(d.t, when(ev))) return;
    const dir = ev.clientX >= d.x ? 1 : -1; d.x = ev.clientX; d.y = ev.clientY; d.used = true; fire(dir);
  });
  const up = (ev: PointerEvent) => {
    const g = d; if (!g || ev.pointerId !== g.id) return; d = null;
    if (ev.type === 'pointerup' && !g.used && !isRejected(ev) && !isQuiet(g.t, when(ev))) { const [x] = centre(e); fire(ev.clientX >= x ? 1 : -1); }
  };
  e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up); e.addEventListener('pointerleave', up);
  e.addEventListener('click', ev => { if (ev.detail === 0) fire(1); });   // keyboard
}

function open(a: Act, tok: number, toy: Toy) {
  let step: Step = 'foil', left = 4, taps = 0;
  const from: string = a.from && ACTS[a.from] ? a.from : 'home';
  a.from = '';
  a.foot.classList.add('eggfoot');
  const src = (n: string) => pic('egg/' + n), foil = src('foil-' + nextFoil());
  const root = el('div', 'eggstage', `<img class="eggleo" alt="" src="${pic(LEO.foil) || pic('leokadia/front')}">
    <button class="eggbtn" aria-label="Surprise egg"><img class="choc" alt="" src="${src('chocolate')}">
    ${[0, 1, 2, 3].map(i => `<img class="foil" alt="" src="${foil}" style="clip-path:${strip(i, 4)}">`).join('')}</button>`);
  a.play.appendChild(root);
  const egg = root.querySelector<HTMLButtonElement>('.eggbtn')!, choc = root.querySelector<HTMLImageElement>('.choc')!, leo = root.querySelector<HTMLImageElement>('.eggleo')!;
  const vm = vmin();
  const jiggle = () => egg.animate([{ transform: 'none' }, { transform: 'rotate(-6deg) scale(1.04)' }, { transform: 'rotate(5deg)' }, { transform: 'none' }], { duration: 260 });
  const fly = (e: Element, x: number, y: number, turn: number, ms = 750) => {
    const w = e.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${x * 0.45 * vm}px,${-8 * vm}px) rotate(${turn * 0.4}deg)`, opacity: 1, offset: 0.4 },
      { transform: `translate(${x * vm}px,${y * vm}px) rotate(${turn}deg)`, opacity: 0 }], { duration: ms, easing: 'ease-in', fill: 'forwards' });
    w.onfinish = () => e.remove();
  };

  onPoke(egg, dir => {
    if (!alive(tok)) return;
    if (step === 'foil') {
      const s = egg.querySelector('.foil:not(.off)'); if (!s) return;
      s.classList.add('off'); sfx.crinkle(); fly(s, dir * 46, 34, dir * 110); jiggle();
      if (--left === 0) { step = 'chocolate'; prompt(a, 'eg_crack'); }
    } else if (step === 'chocolate') {
      taps++; sfx.crack(); jiggle();
      if (taps === 1) return;
      if (taps === 2) { choc.src = src('cracked'); return; }
      step = 'capsule'; taps = 0; choc.remove();
      for (const [half, y] of [['half-top', -1], ['half-bottom', 1]] as const) {
        const h = el('img', 'half ' + half); h.alt = ''; h.src = src(half); root.appendChild(h); fly(h, y * 34, y < 0 ? -18 : 40, y * 70, 900);
      }
      egg.classList.add('capsule'); egg.setAttribute('aria-label', 'Toy capsule');
      egg.insertAdjacentHTML('beforeend', `<img class="cap" alt="" style="clip-path:inset(0 0 49.8% 0)" src="${src('capsule')}"><img class="cap" alt="" style="clip-path:inset(49.8% 0 0 0)" src="${src('capsule')}">`);
      const [x, y] = centre(root); burst(x, y, 24, 0.7); if (pic(LEO.capsule)) leo.src = pic(LEO.capsule);
      prompt(a, 'eg_inside');
    } else if (step === 'capsule') {
      if (++taps < 2) { sfx.rattle(); jiggle(); return; }
      step = 'build'; sfx.pop();
      const caps = egg.querySelectorAll('.cap'); fly(caps[0], -30, -30, -80); fly(caps[1], 30, 38, 80);
      egg.disabled = true; setTimeout(() => egg.remove(), 760);
      leo.classList.add('gone'); build();
    }
  });

  function build() {
    prompt(a, 'eg_build');
    const url = pic(toyPic(toy.id)), probe = new Image(); probe.src = url;
    const tall = (probe.naturalHeight || 1) / (probe.naturalWidth || 1), size = 40 * vm;
    const w = Math.min(size, size / tall), h = w * tall, wide = a.play.clientWidth > a.play.clientHeight;
    const nest = el('div', 'toynest', `<img class="ghost" alt="" src="${url}">`); nest.style.cssText = `width:${w}px;height:${h}px`;
    root.appendChild(nest);
    const spots: Pt[] = wide ? [[-43, 9], [44, -13], [30, 9]] : [[0, -25], [-13, 25], [13, 25]];
    let home = 0;
    jigsaw().forEach((cut, i) => {
      const b = el('button', 'toypiece', `<img alt="" src="${url}">`); b.setAttribute('aria-label', `Toy piece ${i + 1}`); b.style.clipPath = cut;
      const away: Pt = [spots[i][0] * vm, spots[i][1] * vm], turn = [-12, 14, -10][i];
      let at = away, g: { id: number; x: number; y: number } | null = null, set = false;
      const put = (x: number, y: number, r: number) => { b.style.transform = `translate(${x}px,${y}px) rotate(${r}deg)`; };
      put(...away, turn); b.animate([{ transform: 'translate(0,0) scale(.2)' }, { transform: b.style.transform }], { duration: 520, easing: 'cubic-bezier(.3,1.5,.5,1)' });
      const snap = () => {
        if (set || !alive(tok)) return; set = true; g = null;
        b.classList.remove('held'); b.classList.add('set'); put(0, 0, 0); sfx.step(5 + home * 4);
        setTimeout(() => { if (!alive(tok)) return; sfx.click(); const [x, y] = centre(nest); burst(x, y, 10, 0.5); if (++home === 3) done(nest, url); }, 260);
      };
      // Drag it home, drop it anywhere, or just tap it: it always clicks into place.
      b.addEventListener('pointerdown', e => { if (set || g || isRejected(e)) return; g = { id: e.pointerId, x: e.clientX, y: e.clientY }; b.classList.add('held'); sfx.tap(); try { b.setPointerCapture(e.pointerId); } catch { /* no such pointer */ } });
      b.addEventListener('pointermove', e => { if (!g || e.pointerId !== g.id) return; at = [away[0] + e.clientX - g.x, away[1] + e.clientY - g.y]; put(...at, turn * Math.min(1, Math.hypot(...at) / Math.hypot(...away))); });
      for (const n of ['pointerup', 'pointercancel'] as const) b.addEventListener(n, e => { if (g && e.pointerId === g.id) snap(); });
      b.addEventListener('click', e => { if (e.detail === 0) snap(); });
      nest.appendChild(b);
    });
  }

  async function done(nest: HTMLElement, url: string) {
    step = 'done';
    const isNew = keepToy(toy);
    await sleep(200); if (!alive(tok)) return;
    nest.innerHTML = `<button class="toydone" aria-label="Toy"><img alt="" src="${url}"></button>`;
    const t = nest.querySelector<HTMLElement>('.toydone')!;
    onTap(t, () => { doTrick(t, toy); say('eg_t_' + toy.id, { hl: a.pill }); });
    if (pic(LEO.done)) { leo.src = pic(LEO.done); leo.classList.remove('gone'); }
    shower(); sfx.fanfare(); doTrick(t, toy);
    a.promptKey = 'eg_t_' + toy.id; prompt(a, a.promptKey);
    // The buttons wait for the end of the line, and a moment of quiet, so drumming fingers don't skip the surprise.
    await say([isNew ? 'eg_new' : 'eg_all', 'eg_t_' + toy.id], { hl: a.pill });
    if (!alive(tok)) return;
    quiet();
    const add = (cls: string, name: string, html: string, fn: () => void) => { const b = el('button', 'round eggnav pop ' + cls, html); b.setAttribute('aria-label', name); onTap(b, () => { sfx.tap(); fn(); }); a.foot.appendChild(b); };
    add('toshelf', 'My toys', `<img alt="" src="${pic('egg/shelf') || url}">`, () => { ACTS.toys.show = toy.family; go('toys'); });
    if (S.eggs.waiting) add('another', 'Open another egg', `<img alt="" src="${src('foil-' + nextFoil())}">`, () => openEgg(from));
    if (from !== 'home' && from !== 'toys') add('back', 'Play again', img(ACTS[from].art!), () => go(from));
  }

  a.repeat = () => prompt(a, a.promptKey || 'eg_peel');
  a.test = { get step() { return step; }, toy, foil: rnd([foil]) };
  prompt(a, 'eg_peel');
}
