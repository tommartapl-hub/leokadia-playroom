/* Cooking: choose a dish, add what the voice asks for, stir, roll, let Grandma Bear do the hot part, then eat it all up.
   Recipes are data (content/cook-words.ts). As she cooks more dishes, things that don't belong appear among the ingredients. */
import { ADDS, RECIPES, type CookStep, type Into, type Recipe } from '../../content/cook-words';
import { carry, rub } from '../../core/carry';
import { centre, el, esc, rnd, shuffle, sleep, vmin } from '../../core/dom';
import { burst } from '../../core/fx';
import { onTap } from '../../core/input';
import { fitGrid } from '../../core/layout';
import { dropPics, holdPics, pic } from '../../core/pictures';
import { activity, alive, celebrate, currentAct, prompt, type Act } from '../../core/screens';
import { S, label, save } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';
import { earnEgg, eggsReady, openEgg } from '../eggs/basket';

const P = (n: string) => pic('cook/' + n);
const FOOD = Object.keys(ADDS);
export const COOK_PICS = ['kitchen', 'table', 'bowl', 'pot', 'plate', 'board', 'bread', 'spoon', 'rolling-pin', 'dough', 'dough-flat', 'babcia-bear', 'babcia-tray',
  'hen', 'mouse-cheese', 'pig-flour', 'leo-cook', 'leo-stir', 'leo-taste', ...FOOD, ...RECIPES.map(r => 'done-' + r.id)].map(n => 'cook/' + n);
/** Who comes to look when something goes in: once per recipe each. */
const VISITORS: Record<string, string> = { egg: 'hen', 'grated-cheese': 'mouse-cheese', twarog: 'mouse-cheese', flour: 'pig-flour' };

activity({
  id: 'cook', key: 'ck_title', art: 'cook/pot', a: '#ffd9a0', b: '#f08a4b', s: '#b5551c', noStars: true,
  keys: () => ['ck_choose', 'ck_not', 'ck_stir', 'ck_roll', 'ck_hot', 'ck_ready', 'ck_eat', 'yum', 'n1', 'n2', 'n3', 'n4', ...RECIPES.flatMap(r => ['ck_d_' + r.id, 'ck_made_' + r.id]),
    ...Object.entries(ADDS).flatMap(([id, f]) => Object.keys(f).map(n => `ck_add_${id}_${n}`))],
  prepare: () => holdPics('cook', COOK_PICS),
  leave() {
    this.stop?.(); dropPics('cook');
    const tidy = () => { if (currentAct === this) return; this.play.innerHTML = ''; }; setTimeout(tidy, 1500);
  },
  start(tok: number) { menu(this, tok); },
});

/* ---------- The menu ---------- */
function menu(a: Act, tok: number) {
  a.play.innerHTML = '<div class="dishes"></div>'; a.test = { step: 'menu' };
  const grid = a.play.querySelector<HTMLElement>('.dishes')!;
  RECIPES.forEach((r, i) => {
    const [l1, l2] = label('ck_d_' + r.id), made = S.cook.made.includes(r.id);
    const b = el('button', 'dish grow' + (made ? ' made' : ''), `<img alt="" src="${P('done-' + r.id)}"><span class="t1">${esc(l1)}</span>${l2 && l2 !== l1 ? `<span class="t2">${esc(l2)}</span>` : ''}`);
    b.dataset.dish = r.id; b.style.setProperty('--g', i * 0.05 + 's');
    onTap(b, async () => {
      if (a.locked) return; a.locked = true;
      sfx.chime(); const [x, y] = centre(b); burst(x, y, 24);
      await say('ck_d_' + r.id, { hl: b }); if (!alive(tok)) return;
      a.locked = false; cook(a, tok, r);
    });
    grid.appendChild(b);
  });
  fitGrid(grid, [{ aspect: 1.12, max: 40 }]);
  prompt(a, 'ck_choose');
}

/* ---------- Cooking one dish ---------- */
/** The opening of the bowl and the pot, in percent of the picture, so food can drop inside them. */
const RIM = { bowl: { x: 50, y: 21, rx: 43, ry: 16 }, pot: { x: 50, y: 20, rx: 35, ry: 15 } };
const frontOf = ({ x, y, rx, ry }: typeof RIM.bowl) => {
  const curve = Array.from({ length: 17 }, (_, i) => { const t = Math.PI * i / 16; return `${x - Math.cos(t) * rx}% ${y + Math.sin(t) * ry}%`; });
  return `polygon(0 ${y}%,${curve.join(',')},100% ${y}%,100% 100%,0 100%)`;
};

async function cook(a: Act, tok: number, r: Recipe) {
  const root = el('div', 'kitchen', `<img class="kbg" alt="" src="${P('kitchen')}">
    <img class="kleo" alt="" src="${P('leo-cook')}"><button class="kbabcia" aria-label="Grandma Bear"><img alt="" src="${P('babcia-bear')}"></button>
    <div class="kcard"></div><div class="kpot"></div><div class="ktray"></div>`);
  a.play.innerHTML = ''; a.play.appendChild(root);
  const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const card = q('.kcard'), pot = q('.kpot'), tray = q('.ktray'), leo = q<HTMLImageElement>('.kleo'), babcia = q<HTMLButtonElement>('.kbabcia');
  const undo: (() => void)[] = []; a.stop = () => { undo.splice(0).forEach(f => f()); };
  const seen = new Set<string>(), hard = Math.min(2, Math.floor(S.cook.total / 3));   // 0, 1 or 2 things that don't belong
  const pose = (n: string) => { const u = P(n); if (u) leo.src = u; };
  a.test = { step: '', recipe: r.id, want: '', left: 0 };

  function dish(into: Into) {
    if (pot.dataset.into === into) return;
    pot.dataset.into = into; pot.className = 'kpot ' + into;
    const base = { bowl: 'bowl', pot: 'pot', flat: 'dough-flat', plate: 'plate', bread: 'bread' }[into];
    pot.innerHTML = `<img class="base" alt="" src="${P(base)}"><div class="inside"></div>${into === 'bowl' || into === 'pot' ? `<img class="front" alt="" src="${P(base)}" style="clip-path:${frontOf(RIM[into])}">` : ''}`;
    if (r.mix && (into === 'bowl' || into === 'pot')) { const m = RIM[into]; pot.querySelector('.inside')!.insertAdjacentHTML('beforebegin', `<div class="mix" style="left:${m.x - m.rx}%;top:${m.y - m.ry * 0.5}%;width:${m.rx * 2}%;height:${m.ry * 1.5}%;background:${r.mix}"></div>`); }
  }
  function visitor(id: string) {
    const v = VISITORS[id]; if (!v || seen.has(v) || !P(v)) return; seen.add(v);
    const i = el('img', 'visitor'); i.alt = ''; i.src = P(v); root.appendChild(i); setTimeout(() => sfx.boing(), 250);
    i.onanimationend = () => i.remove(); setTimeout(() => i.remove(), 4000);
  }
  let laid = 0;
  /** Put one ingredient into the dish. */
  function land(id: string, into: Into) {
    const inside = pot.querySelector('.inside')!, k = laid++;
    const copies = into === 'flat' || into === 'plate' ? 3 : 1;
    for (let c = 0; c < copies; c++) {
      const i = el('img', 'in'); i.alt = ''; i.src = P(id);
      const [x, y, s] = into === 'bread' ? [50, 46 - k * 9, 62] : into === 'flat' || into === 'plate' ? [28 + ((k * 3 + c) * 37 % 46), 24 + ((k * 3 + c) * 23 % 38), 21] : [26 + (k * 31 % 48), 20 + (k * 7 % 9), 40];
      i.style.cssText = `left:${x}%;top:${y}%;width:${s}%;--r:${(k * 47 + c * 80) % 50 - 25}deg;z-index:${k + 1}`; inside.appendChild(i);
    }
    const [x, y] = centre(pot); burst(x, y, 10, 0.5);
    pot.animate([{ transform: 'none' }, { transform: 'scale(1.06,.95)' }, { transform: 'none' }], { duration: 260 });
  }

  /* ----- The steps ----- */
  async function add(st: Extract<CookStep, { do: 'add' }>) {
    dish(st.into); laid = 0; pose('leo-cook');
    const mine = st.items.map(i => i[0]), others = shuffle(FOOD.filter(f => P(f) && !r.steps.some(s => s.do === 'add' && s.items.some(i => i[0] === f)))).slice(0, hard);
    card.innerHTML = st.items.map(([id, n]) => `<span data-i="${id}"><img alt="" src="${P(id)}">${n > 1 ? `<b>${n}</b>` : ''}</span>`).join(''); card.hidden = false;
    tray.innerHTML = ''; tray.hidden = false;
    let want = '', left = 0, key = '', next: () => void = () => {};
    for (const id of shuffle([...mine, ...others])) {
      const b = el('button', 'kfood grow', `<img alt="" src="${P(id)}">`); b.dataset.food = id; b.setAttribute('aria-label', id);
      carry(b, {
        target: () => pot, pick: () => sfx.tap(), enabled: () => alive(tok) && !b.disabled,
        drop: () => {
          if (id !== want || left < 1) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); sfx.boing(); if (want) say(mine.includes(id) ? key : ['ck_not', key], { hl: a.pill }); return; }
          left--; a.test.left = left; sfx.plop(); land(id, st.into); visitor(id);
          if (!left) { b.disabled = true; b.classList.add('used'); card.querySelector(`[data-i="${id}"]`)!.classList.add('ok'); next(); }
          else say('n' + (total - left));
        },
      });
      tray.appendChild(b);
    }
    let total = 0;
    for (const [id, n] of st.items) {
      want = id; left = total = n; key = `ck_add_${id}_${n}`; Object.assign(a.test, { step: 'add', want, left });
      card.querySelectorAll('span').forEach(s => s.classList.toggle('now', s.dataset.i === id));
      // Her first dishes show her which one; later she listens and finds it herself.
      if (S.cook.total < 2) tray.querySelector(`[data-food="${id}"]`)!.classList.add('hint');
      const got = new Promise<void>(res => { next = res; });
      prompt(a, key); await got; tray.querySelector('.hint')?.classList.remove('hint');
      if (!alive(tok)) return;
      sfx.chime(); if (n > 1) await say('n' + n); else await sleep(420);
      if (!alive(tok)) return;
    }
    want = ''; card.hidden = tray.hidden = true;
  }
  /** Stir and roll: rub until it is done. */
  function rubbing(kind: 'stir' | 'roll', need: number, draw: (part: number, x: number, y: number) => void) {
    return new Promise<void>(res => {
      let sum = 0, tick = 0;
      Object.assign(a.test, { step: kind, want: '' }); prompt(a, kind === 'stir' ? 'ck_stir' : 'ck_roll');
      const off = rub(root, (px, x, y) => {
        if (!alive(tok)) return; sum += px; const part = Math.min(1, sum / need); draw(part, x, y);
        if (sum - tick > 24 * vmin()) { tick = sum; sfx.swish(); }
        if (part >= 1) { off(); undo.splice(undo.indexOf(off), 1); res(); }
      }, 15 * vmin());
      undo.push(off);
    });
  }
  async function stir() {
    pose('leo-stir'); if (!pot.dataset.into) dish('bowl');
    const spoon = el('img', 'kspoon'); spoon.alt = ''; spoon.src = P('spoon'); pot.querySelector('.inside')!.after(spoon);
    const mix = pot.querySelector<HTMLElement>('.mix'), inside = pot.querySelector<HTMLElement>('.inside')!;
    let turn = 0;
    await rubbing('stir', 190 * vmin(), part => {
      turn += 0.22; spoon.style.transform = `translate(${Math.cos(turn) * 60 - 50}%,${Math.sin(turn) * 5 - 88}%) rotate(${Math.cos(turn) * 14}deg)`;
      if (mix) { mix.style.opacity = String(part); inside.style.opacity = String(1 - part * 1.1); }
      inside.querySelectorAll<HTMLElement>('.in').forEach((i, k) => { i.style.marginLeft = `${Math.cos(turn + k * 1.7) * 9}%`; i.style.marginTop = `${Math.sin(turn + k * 1.7) * 3}%`; });
    });
    if (!alive(tok)) return; sfx.chime(); spoon.remove(); pose('leo-cook'); await sleep(350);
  }
  async function roll() {
    pot.dataset.into = 'dough'; pot.className = 'kpot dough';
    pot.innerHTML = `<img class="base" alt="" src="${P('dough')}"><img class="pin" alt="" src="${P('rolling-pin')}">`;
    const base = pot.querySelector<HTMLImageElement>('.base')!, pin = pot.querySelector<HTMLElement>('.pin')!;
    await rubbing('roll', 170 * vmin(), (part, x) => {
      const [px] = centre(pot), dx = Math.max(-14 * vmin(), Math.min(14 * vmin(), x - px));
      pin.style.transform = `translate(-50%,-50%) translateX(${dx}px)`; base.style.transform = `scale(${0.72 + part * 0.36},${0.78 - part * 0.28})`;
    });
    if (!alive(tok)) return; sfx.chime(); dish('flat'); pot.classList.add('pop'); await sleep(450);
  }
  /** Grandma Bear does anything hot. Tap her (or the food) and count down together. */
  async function hot() {
    a.test.step = 'hot'; babcia.classList.add('call'); prompt(a, 'ck_hot');
    await new Promise<void>(res => { let gone = false; const go = () => { if (gone || !alive(tok)) return; gone = true; res(); }; onTap(babcia, go); onTap(pot, go); });
    if (!alive(tok)) return;
    babcia.classList.remove('call'); sfx.whoosh();
    const [bx, by] = centre(babcia), [px, py] = centre(pot);
    await pot.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${bx - px}px,${by - py}px) scale(.35)`, opacity: 0 }], { duration: 520, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
    if (!alive(tok)) return;
    const face = babcia.querySelector('img')!; face.src = P('babcia-tray') || face.src; babcia.classList.add('busy');
    for (const n of [3, 2, 1]) { sfx.sizzle(); const ok = await say('n' + n); if (!alive(tok)) return; if (!ok) await sleep(500); }
    sfx.ding(); babcia.classList.remove('busy'); face.src = P('babcia-bear');
    pot.getAnimations().forEach(x => x.cancel());
    const last = r.steps[r.steps.length - 1].do === 'hot';
    if (r.steps.some(s => s.do === 'add' && s.into === 'plate') && !last) dish('plate');
    else if (last) pot.style.visibility = 'hidden';
    else { const m = pot.querySelector<HTMLElement>('.mix'); if (m) m.style.opacity = '.55'; pot.classList.add('steam'); }
    await sleep(250);
  }
  async function eat() {
    a.test.step = 'show'; tray.hidden = card.hidden = true; pot.remove(); pose('leo-taste'); babcia.classList.add('proud');
    root.querySelector<HTMLImageElement>('.kbg')!.src = P('table') || P('kitchen'); root.classList.add('dinner');
    const src = P('done-' + r.id), box = el('button', 'kdone pop', `<img class="under" alt="" src="${P(r.under)}"><canvas></canvas>`); box.setAttribute('aria-label', r.dish[0]);
    root.appendChild(box);
    const food = new Image(); food.src = src; await food.decode().catch(() => {}); if (!alive(tok)) return;
    const cv = box.querySelector('canvas')!, size = Math.round(46 * vmin()), tall = food.naturalHeight / (food.naturalWidth || 1), dpr = Math.min(devicePixelRatio || 1, 2);
    const w = tall > 1 ? size / tall : size, h = w * tall; cv.width = w * dpr; cv.height = h * dpr; box.style.width = w + 'px'; box.style.height = h + 'px';
    const cx = cv.getContext('2d')!; cx.drawImage(food, 0, 0, cv.width, cv.height);
    const [x, y] = centre(box); burst(x, y, 50); sfx.fanfare();
    await prompt(a, 'ck_ready'); if (!alive(tok)) return;
    a.test.step = 'eat'; a.test.left = 5; prompt(a, 'ck_eat');
    /* Bites: each tap takes a mouthful where she touched, and the empty plate shows underneath. */
    await new Promise<void>(res => {
      onTap(box, e => {
        if (!a.test.left || !alive(tok)) return; a.test.left--;
        const at = e as PointerEvent, r = box.getBoundingClientRect(), real = at.clientX > r.left && at.clientX < r.right;
        const ux = real ? (at.clientX - r.left) / r.width : Math.random(), uy = real ? (at.clientY - r.top) / r.height : Math.random();
        const spot = [(0.2 + ux * 0.6) * cv.width, (0.2 + uy * 0.6) * cv.height], rad = Math.max(cv.width, cv.height) * 0.17;
        cx.globalCompositeOperation = 'destination-out'; cx.fillStyle = '#000';
        for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2; cx.beginPath(); cx.arc(spot[0] + Math.cos(t) * rad * 0.55, spot[1] + Math.sin(t) * rad * 0.55, rad * 0.62, 0, 7); cx.fill(); }
        sfx.munch(); burst(at.clientX || r.left, at.clientY || r.top, 8, 0.4);
        leo.animate([{ transform: 'none' }, { transform: 'scale(1.05,.96)' }, { transform: 'none' }], { duration: 240 });
        if (a.test.left === 3) say('yum');
        if (!a.test.left) { cv.style.opacity = '0'; res(); }
      }, { debounce: 180 });
    });
  }

  a.repeat = () => prompt(a, a.promptKey || 'ck_title');
  for (const st of r.steps) {
    if (st.do === 'add') await add(st); else if (st.do === 'stir') await stir(); else if (st.do === 'roll') await roll(); else await hot();
    if (!alive(tok)) return;
  }
  await eat(); if (!alive(tok)) return;
  await sleep(500); if (!alive(tok)) return;
  const first = !S.cook.made.includes(r.id);
  S.cook.total++; if (first) { S.cook.made.push(r.id); earnEgg(); } save();   // the first time she cooks a dish, it earns an egg
  a.test.step = 'done';
  if (!await celebrate('ck_made_' + r.id)) return;
  if (first && eggsReady()) { openEgg('cook'); return; }
  menu(a, tok);
}
export const cookReady = () => COOK_PICS.every(p => pic(p));
export const anyDish = () => rnd(RECIPES);
