/* The swimming pool: jump in, blow bubbles, kick to the flag, float like a starfish, dive for rings.
   Each game has three badges. Nothing can be lost: letting go, stopping or a wrong ring only means "a bit more". */
import { RINGS, SWIM_GAMES, type SwimGame } from '../../content/swim-words';
import { centre, el, esc, rnd, shuffle, sleep, vmin } from '../../core/dom';
import { burst } from '../../core/fx';
import { isQuiet, isRejected, onTap, when } from '../../core/input';
import { fitGrid } from '../../core/layout';
import { dropPics, hasPics, holdPics, pic } from '../../core/pictures';
import { activity, alive, celebrate, currentAct, prompt, type Act } from '../../core/screens';
import { S, label, save } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';
import { earnEgg, eggsReady, openEgg } from '../eggs/basket';

const P = (n: string) => pic('swim/' + n);
export const SWIM_PICS = ['pool', 'under', 'leo-ready', 'leo-kick', 'leo-star', 'leo-jump', 'leo-bubbles', 'ring-red', 'ring-yellow', 'ring-blue', 'ring-green', 'float', 'flag',
  'duck', 'hippo', 'walrus', 'cat', 'frog', 'fish'].map(n => 'swim/' + n);

activity({
  id: 'swim', key: 'sw_title', art: 'swim/duck', a: '#a5ecff', b: '#28b3cf', s: '#0e7f99', noStars: true,
  keys: () => ['sw_choose', 'sw_jump', 'sw_splash', 'sw_longer', 'sw_flag', 'sw_shh', 'sw_got', 'sw_m_5', 'sw_m_10', 'sw_m_25', ...Array.from({ length: 10 }, (_, i) => 'n' + (i + 1)),
    ...SWIM_GAMES.flatMap(g => ['sw_n_' + g.id, 'sw_go_' + g.id, 'sw_b_' + g.id]), ...RINGS.map(r => 'sw_ring_' + r.id)],
  ready: () => hasPics(SWIM_PICS),
  prepare: () => holdPics('swim', SWIM_PICS),
  leave() { this.stop?.(); dropPics('swim'); setTimeout(() => { if (currentAct !== this) this.play.innerHTML = ''; }, 1500); },
  start(tok: number) { menu(this, tok); },
});

/** Our own badge: a coloured ring (blue, green, gold) with waves, one star for each step. */
export function badge(g: SwimGame, level: number) {
  const c = ['#b9c4d6', '#3aa8e6', '#36b66a', '#f4b52c'][level];
  return `<span class="swbadge" style="--c:${c}"><img alt="" src="${P(g.pic)}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45" fill="none" stroke="${c}" stroke-width="8"/>
    <path d="M9 72 Q19 62 30 72 T50 72 T70 72 T91 72 L84 82 A45 45 0 0 1 16 82 Z" fill="${c}"/>${Array.from({ length: level }, (_, i) => `<path transform="translate(${50 + (i - (level - 1) / 2) * 17} 84)" d="M0 -7 L2 -2 L7 -2 L3 1.6 L4.6 7 L0 3.6 L-4.6 7 L-3 1.6 L-7 -2 L-2 -2 Z" fill="#fff"/>`).join('')}</svg></span>`;
}
const have = (id: string) => S.swim[id] || 0;

function menu(a: Act, tok: number) {
  a.stop?.(); a.test = { game: 'menu' };
  a.play.innerHTML = '<div class="poolmenu"></div>'; const grid = a.play.firstElementChild as HTMLElement;
  SWIM_GAMES.forEach((g, i) => {
    const [l1, l2] = label('sw_n_' + g.id);
    const b = el('button', 'poolcard grow', `${badge(g, have(g.id))}<span class="t1">${esc(l1)}</span>${l2 ? `<span class="t2">${esc(l2)}</span>` : ''}`);
    b.dataset.game = g.id; b.style.setProperty('--g', i * 0.06 + 's');
    onTap(b, async () => {
      if (a.locked) return; a.locked = true; sfx.plop(); const [x, y] = centre(b); burst(x, y, 20);
      await say('sw_n_' + g.id, { hl: b }); if (!alive(tok)) return;
      a.locked = false; play(a, tok, g);
    });
    grid.appendChild(b);
  });
  fitGrid(grid, [{ aspect: 1.2, max: 44 }]);
  prompt(a, 'sw_choose');
}

interface Pool { root: HTMLElement; line: () => number; leo: HTMLImageElement; count: HTMLElement; off: (() => void)[] }

async function play(a: Act, tok: number, g: SwimGame) {
  const level = Math.min(2, have(g.id)), size = g.size[level], under = g.id === 'ring' || g.id === 'bubbles';
  const root = el('div', 'pool ' + g.id, `<img class="poolbg" alt="" src="${P(under ? 'under' : 'pool')}"><div class="ripples"></div><img class="swleo" alt=""><div class="swcount"></div>`);
  a.play.innerHTML = ''; a.play.appendChild(root);
  const bg = root.querySelector<HTMLImageElement>('.poolbg')!, off: (() => void)[] = [];
  a.stop = () => off.splice(0).forEach(f => f());
  /** Where the water starts on this screen: the painting is anchored to the bottom and cropped to fit. */
  const line = () => { const w = root.clientWidth, h = root.clientHeight, iw = bg.naturalWidth || 4, ih = bg.naturalHeight || 3; return h - ih * Math.max(w / iw, h / ih) * 0.5; };
  const p: Pool = { root, line, leo: root.querySelector('.swleo')!, count: root.querySelector('.swcount')!, off };
  // The dots stay under the title, also when it needs two lines on an upright screen.
  const title = new ResizeObserver(() => { let y = a.pill.offsetHeight; for (let e: HTMLElement | null = a.pill; e; e = e.offsetParent as HTMLElement | null) y += e.offsetTop; p.count.style.top = y + 1.8 * vmin() + 'px'; }); title.observe(a.pill); off.push(() => title.disconnect());
  a.repeat = () => prompt(a, a.promptKey || 'sw_go_' + g.id);
  a.test = { game: g.id, size, done: 0, ready: false };
  prompt(a, 'sw_go_' + g.id);
  await GAMES[g.id](a, p, size, () => alive(tok)); if (!alive(tok)) return;
  a.stop();
  const won = have(g.id) < 3, next = Math.min(3, have(g.id) + 1);
  if (won) { S.swim[g.id] = next; if (next !== 2) earnEgg(); save(); }          // the first and the gold badge each earn an egg
  root.insertAdjacentHTML('beforeend', `<div class="swaward">${badge(g, next)}</div>`); sfx.fanfare();
  a.test.game = 'award';
  await sleep(900); if (!alive(tok)) return;
  if (!await celebrate('sw_b_' + g.id)) return;
  if (won && next !== 2 && eggsReady()) { openEgg('swim'); return; }
  menu(a, tok);
}

/* ---------- Little helpers ---------- */
const splash = (p: Pool, x: number, y: number, n: number) => {
  for (let i = 0; i < n; i++) {
    const d = el('i', 'drop'); d.style.left = x + 'px'; d.style.top = y + 'px'; p.root.appendChild(d);
    const s = vmin(), dx = (Math.random() - 0.5) * 60 * s, up = (12 + Math.random() * 30) * s;
    d.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: `translate(${dx * 0.6}px,${-up}px) scale(1.2)`, opacity: 1, offset: 0.45 }, { transform: `translate(${dx}px,${8 * s}px) scale(.5)`, opacity: 0 }], { duration: 700 + Math.random() * 500, easing: 'ease-out' }).onfinish = () => d.remove();
  }
};
const visitor = (p: Pool, name: string, css: string) => { const v = el('img', 'swpal'); v.alt = ''; v.src = P(name); v.style.cssText = css; p.root.appendChild(v); return v; };
const dots = (p: Pool, size: number, got: number) => { p.count.innerHTML = Array.from({ length: size }, (_, i) => `<i class="${i < got ? 'on' : ''}"></i>`).join(''); };
/** Finger down and up on the pool. Palms and touches left over from the last screen don't count. */
function press(p: Pool, down: (e: PointerEvent) => void, up: () => void) {
  let id = -1;
  const d = (e: PointerEvent) => { if (id !== -1 || isRejected(e) || isQuiet(when(e), when(e))) return; id = e.pointerId; down(e); };
  const u = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; up(); };
  p.root.addEventListener('pointerdown', d); addEventListener('pointerup', u); addEventListener('pointercancel', u);
  p.off.push(() => { p.root.removeEventListener('pointerdown', d); removeEventListener('pointerup', u); removeEventListener('pointercancel', u); });
}
/** Calls fn every frame with the time since the last one, until it returns true or the screen changes. */
const loop = (p: Pool, live: () => boolean, fn: (dt: number) => boolean) => new Promise<void>(res => {
  let raf = 0, seen = performance.now();
  const f = (now: number) => { const dt = Math.min(50, now - seen); seen = now; if (!live() || fn(dt)) { res(); return; } raf = requestAnimationFrame(f); };
  raf = requestAnimationFrame(f); p.off.push(() => cancelAnimationFrame(raf));
});

/** Bubble colours: a light tint and the dark line around it. All stand out from the turquoise water. */
const BUBBLES: [string, string][] = [['#ffb3d1', '#8a1f56'], ['#fff0a6', '#7a4b00'], ['#d9c4ff', '#432a86'], ['#ffd0a8', '#8a3410'], ['#ffffff', '#12386e']];
type Game = (a: Act, p: Pool, size: number, live: () => boolean) => Promise<void>;
const GAMES: Record<SwimGame['id'], Game> = {
  /* Bounce and count on the edge, then jump. The bigger the count, the bigger the splash. */
  async jump(a, p, size, live) {
    p.leo.src = P('leo-ready') || P('leo-jump');
    const place = () => { p.leo.style.cssText = `height:44vmin;left:26%;top:${Math.max(18 * vmin(), p.line() - 41 * vmin())}px`; }; place();
    const cat = visitor(p, 'cat', `right:4vmin;top:${Math.max(18 * vmin(), p.line() - 30 * vmin())}px;height:38vmin`);
    let n = 0; dots(p, size, 0); a.test.ready = true;
    await new Promise<void>(res => press(p, () => {
      if (n >= size || !live()) return; n++; a.test.done = n; dots(p, size, n); sfx.step(n + 2);
      p.leo.animate([{ transform: 'none' }, { transform: 'scale(1.08,.86)' }, { transform: `translateY(${-(3 + n)}vmin) scale(.95,1.06)` }, { transform: 'none' }], { duration: 300 });
      say('n' + n).then(ok => { if (n >= size && (ok || !live())) res(); else if (n >= size) res(); });
    }, () => {}));
    if (!live()) return;
    say('sw_jump'); sfx.whoosh(); p.leo.src = P('leo-jump');
    const [x] = centre(p.root), here = p.leo.getBoundingClientRect(), dx = x - here.left - here.width / 2, water = p.line() + 14 * vmin() - here.top;
    await p.leo.animate([{ transform: 'none' }, { transform: `translate(${dx * 0.5}px,${-14 * vmin()}px) rotate(-14deg)`, offset: 0.4 }, { transform: `translate(${dx}px,${water}px) rotate(10deg)` }], { duration: 850, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
    if (!live()) return;
    sfx.splash(); splash(p, x, p.line() + 16 * vmin(), 26 + size * 5); p.leo.style.opacity = '0';
    cat.animate([{ transform: 'none' }, { transform: 'translateY(-10%) rotate(8deg)' }, { transform: 'translateY(-14%) rotate(-10deg)' }, { transform: 'none' }], { duration: 700, delay: 250 });
    await say('sw_splash');
  },

  /* Hold to grow a bubble, let go to send it up. A quick tap still makes a tiny one, and four tiny ones count as a big one. */
  async bubbles(a, p, size, live) {
    p.leo.src = P('leo-bubbles'); p.leo.style.cssText = 'height:46vmin;left:50%;bottom:0;margin-left:-23vmin';
    visitor(p, 'fish', 'left:6vmin;top:34%;height:18vmin'); dots(p, size, 0);
    let got = 0, held = 0, tiny = 0, b: HTMLElement | null = null, end: () => void = () => {};
    const over = new Promise<void>(r => { end = r; });
    const free = () => {
      const x = b; if (!x) return; b = null; const big = held > 450;
      x.animate([{ transform: x.style.transform }, { transform: x.style.transform + ` translate(${(Math.random() - 0.5) * 30}vmin,-90vmin)` }], { duration: 2600, easing: 'ease-in' }).onfinish = () => { x.remove(); };
      if (!big && ++tiny % 4) { sfx.pop(); if (tiny % 4 === 1) say('sw_longer'); return; }
      got++; a.test.done = got; dots(p, size, got); sfx.bubble(); say('n' + got).then(() => { if (got >= size) end(); });
    };
    press(p, () => { if (got >= size) return; held = 0; b = el('div', 'bub'); const [tint, line] = BUBBLES[got % BUBBLES.length], big = 22 + Math.random() * 11; b.style.cssText = `--t:${tint};--l:${line};width:${big}vmin;height:${big}vmin`; p.root.appendChild(b); sfx.bubble(); }, free);
    a.test.ready = true;
    loop(p, live, dt => { if (b) { held += dt; const s = 0.24 + Math.min(1, held / 1300) * 0.76; b.style.setProperty('--w', String(1 / s)); b.style.transform = `translate(-50%,-50%) scale(${s})`; if (held > 2600) free(); } return got >= size; });
    p.off.push(end); await over;
  },

  /* Tap to kick. She glides between taps, so any speed gets there. */
  async kick(a, p, size, live) {
    p.leo.src = P('leo-kick'); p.leo.style.cssText = 'height:26vmin;left:0';
    const flag = visitor(p, 'flag', 'height:30vmin;right:3vmin'), pals = [visitor(p, 'duck', 'height:13vmin;left:44%'), visitor(p, 'hippo', 'height:26vmin;left:62%')];
    let v = 0, x = 0, said = 0; const kicks = { 5: 9, 10: 15, 25: 26 }[size] || 12;
    press(p, () => { v = Math.min(1.5 / kicks, v + 0.62 / kicks); a.test.done++; sfx.paddle(); const r = p.leo.getBoundingClientRect(); splash(p, r.left + r.width * 0.12, r.top + r.height * 0.6, 5); }, () => {});
    a.test.ready = true; let t = 0;
    await loop(p, live, dt => {
      t += dt; x = Math.min(1, x + v * dt / 420); v *= Math.pow(0.9965, dt);
      const w = p.root.clientWidth, top = p.line() + 12 * vmin(), lw = p.leo.offsetWidth || 30 * vmin(), room = w - lw - 20 * vmin();
      p.leo.style.top = top + Math.sin(t / 420) * vmin() + 'px'; p.leo.style.left = 2 * vmin() + x * room + 'px';
      p.leo.style.transform = `rotate(${Math.sin(t / (v > 0.01 ? 90 : 420)) * 2.5}deg)`; flag.style.top = top - 11 * vmin() + 'px';
      pals.forEach((d, i) => { d.style.top = p.line() + (i ? -14 : 1) * vmin() + Math.sin(t / 600 + i) * vmin() + 'px'; });
      const m = Math.floor(x * size + 0.001); if (m !== said) { said = m; p.count.innerHTML = `<b>${m} m</b>`; if (m < size && m <= 10) sfx.step(m); }
      return x >= 1;
    });
    if (!live()) return; sfx.chime(); const [fx, fy] = centre(flag); burst(fx, fy, 40);
    await say(['sw_flag', 'sw_m_' + size]);
  },

  /* Calm: a finger resting on the water keeps her floating while the voice counts. Lifting it only pauses. */
  async star(a, p, size, live) {
    p.leo.src = P('leo-star'); p.leo.style.cssText = 'height:48vmin;left:50%;margin-left:-24vmin';
    p.root.classList.add('calm'); dots(p, size, 0);
    let on = false, sum = 0, n = 0, t = 0, asked = 0;
    press(p, () => { on = true; p.root.classList.add('floating'); }, () => { on = false; p.root.classList.remove('floating'); if (n < size && performance.now() - asked > 4000) { asked = performance.now(); say('sw_shh'); } });
    a.test.ready = true;
    await loop(p, live, dt => {
      t += dt; if (on) sum += dt;
      const top = Math.max(p.line() + 3 * vmin(), 34 * vmin()); p.leo.style.top = Math.min(top, p.root.clientHeight - 52 * vmin()) + 'px';
      p.leo.style.transform = `rotate(${Math.sin(t / 1500) * 4}deg) scale(${1 + Math.sin(t / 1100) * 0.02})`;
      if (sum >= (n + 1) * 1000) { n++; a.test.done = n; dots(p, size, n); say('n' + n); }
      return n >= size;
    });
    if (live()) { sfx.chime(); await sleep(700); }
  },

  /* Rings on the bottom of the pool: fetch the colour the voice asks for. */
  async ring(a, p, size, live) {
    p.leo.src = P('leo-bubbles'); p.leo.style.cssText = `height:30vmin;left:4vmin;top:${Math.max(19 * vmin(), a.pill.getBoundingClientRect().bottom + 2 * vmin())}px`;
    visitor(p, 'fish', 'right:8vmin;top:26vmin;height:15vmin'); dots(p, size, 0);
    let want = ''; const many = size <= 2 ? 3 : 4;
    for (let i = 0; i < size && live(); i++) {
      const lay = shuffle(RINGS), target = rnd(lay.slice(0, many).filter(r => r.id !== want)); want = target.id; a.test.want = want;
      p.root.querySelectorAll('.swring').forEach(e => e.remove());
      const got = new Promise<HTMLElement>(res => { p.off.push(() => res(p.leo)); lay.slice(0, many).forEach((r, k) => {
        const b = el('button', 'swring grow', `<img alt="" src="${P('ring-' + r.id)}">`); b.dataset.ring = r.id; b.setAttribute('aria-label', r.en + ' ring');
        b.style.cssText = `left:${(k + 0.5) / many * 100}%;bottom:${[7, 17, 9, 15][k]}vmin;--g:${k * 0.08}s`;
        onTap(b, () => { if (!want) return; if (r.id === want) { want = ''; res(b); } else { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); sfx.boing(); say('sw_ring_' + want, { hl: a.pill }); } });
        p.root.appendChild(b);
      }); });
      prompt(a, 'sw_ring_' + want); a.test.ready = true;
      const b = await got; if (!live()) return; a.test.ready = false;
      // Down she goes, and back up with the ring.
      const [lx, ly] = centre(p.leo), [rx, ry] = centre(b), way = `translate(${rx - lx}px,${ry - ly - 12 * vmin()}px)`; sfx.whoosh();
      await p.leo.animate([{ transform: 'none' }, { transform: way + ' rotate(24deg)' }], { duration: 620, easing: 'ease-in-out', fill: 'forwards' }).finished.catch(() => {}); if (!live()) return;
      sfx.bubble(); b.style.animation = 'none'; b.animate([{ transform: 'translate(-50%,0)' }, { transform: `translate(-50%,0) translate(${lx - rx}px,${ly - ry + 6 * vmin()}px) scale(.7)`, opacity: 0.9 }], { duration: 700, easing: 'ease-in-out', fill: 'forwards' });
      p.leo.animate([{ transform: way }, { transform: 'none' }], { duration: 700, easing: 'ease-in-out', fill: 'forwards' });
      a.test.done = i + 1; dots(p, size, i + 1); want = target.id; await say('sw_got'); if (!live()) return; await sleep(200);
    }
  },
};
