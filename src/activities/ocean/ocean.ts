/* Under the sea: she steers a little submarine with her finger, down from the sunny water to the dark bottom, where its lamp comes on.
   Nine animals live there, each with a true fact. She can also clean the sea with a net, and with three friends play "Where is...?". */
import { FISH, RUBBISH, type Fish } from '../../content/sea-words';
import { askGame } from '../../core/askgame';
import { carry } from '../../core/carry';
import { centre, el, esc, sleep, vmin } from '../../core/dom';
import { burst } from '../../core/fx';
import { isRejected, onTap } from '../../core/input';
import { dropPics, hasPics, holdPics, pic } from '../../core/pictures';
import { act, scene as playScene } from '../../core/playscene';
import { activity, alive, celebrate, currentAct, prompt, type Act } from '../../core/screens';
import { S, label, save } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';
import { earnEgg, eggsReady, openEgg } from '../eggs/basket';

const P = (n: string) => pic('ocean/' + n), ZONES = ['sunny', 'blue', 'deep'];
export const OCEAN_PICS = [...ZONES, 'sub', 'net', 'tile', ...RUBBISH, ...FISH.map(f => f.id)].map(n => 'ocean/' + n);
const met = (f: Fish) => S.ocean.met.includes(f.id), ASK_FROM = 3;

activity({
  id: 'ocean', key: 'se_title', art: 'ocean/tile', a: '#9fdcf5', b: '#2a86c4', s: '#1a5484', noStars: true,
  keys: () => ['se_dive', 'se_blue', 'se_deep', 'se_found', 'se_all', 'se_clean', 'se_thanks', 'se_know', 'n1', 'n2', 'n3', 'n4', 'n5', ...FISH.flatMap(f => ['se_n_' + f.id, 'se_w_' + f.id, 'se_f_' + f.id])],
  ready: () => hasPics(OCEAN_PICS),
  prepare: () => holdPics('ocean', OCEAN_PICS),
  leave() { this.stop?.(); this.stop = undefined; dropPics('ocean'); setTimeout(() => { if (currentAct !== this) this.play.innerHTML = ''; }, 1500); },
  start(tok: number) { this.sub = { x: 0.5, y: 0.5 }; this.zone = 0; dive(this, tok); },
});
const scene = (a: Act, cls: string, zone: number) => playScene(a, 'ocean', cls, P(ZONES[zone]));
const tool = (cls: string, src: string | undefined, name: string, fn: () => void, inner = `<img alt="" src="${src}">`) => { const b = el('button', 'dntool ' + cls, inner); b.setAttribute('aria-label', name); onTap(b, fn); return b; };
const back = (a: Act, tok: number) => (root: HTMLElement) => { root.appendChild(tool('back', P('sub'), 'Back to the submarine', () => { if (a.locked) return; sfx.whoosh(); dive(a, tok); })); };

/* ---------- The submarine ---------- */
function dive(a: Act, tok: number) {
  const { root, off } = scene(a, 'dive', 0), world = el('div', 'seworld', ZONES.map((z, i) => `<img class="sezone" style="--i:${i}" alt="" src="${P(z)}">`).join('')), sub = el('div', 'sesub', `<img alt="" src="${P('sub')}"><img class="seface" alt="" src="${pic('leokadia/face-happy')}">`), dark = el('div', 'sedark');
  a.test = { game: 'dive', y: a.sub.y }; let W = 0, H = 0, x = 0, y = 0, cam = 0, goal: Fish | null = null, finger: { id: number; x: number; y: number } | null = null, to: { x: number; y: number } | null = null, leaving = false, heard = 0;
  const homes = FISH.map(f => {
    const b = el('button', 'sefish' + (met(f) ? ' met' : ''), `<img alt="" src="${P(f.id)}">${met(f) ? `<span class="sign">${esc(label('se_n_' + f.id)[0])}</span>` : ''}`); b.dataset.fish = f.id; b.setAttribute('aria-label', f.name[0]);
    b.style.cssText = `width:${f.size}vmin;height:${f.size}vmin;left:${f.x * 100}%;top:${(f.zone + f.y) / 3 * 100}%;--d:${f.x * -7}s`; onTap(b, () => { sfx.tap(); goal = f; finger = null; }); world.appendChild(b); return f;
  });
  world.appendChild(sub); root.append(world, dark); const at = (f: Fish) => ({ x: f.x * W, y: (f.zone + f.y) * H });
  const lay = () => { const w = root.clientWidth, h = root.clientHeight; if (!w || (w === W && h === H)) return; W = w; H = h; x = a.sub.x * W; y = a.sub.y * H; to = null; cam = Math.max(0, Math.min(2 * H, y - H * 0.55)); world.style.height = 3 * H + 'px'; };
  const see = new ResizeObserver(lay); see.observe(root); lay(); off.push(() => see.disconnect());
  const press = (e: PointerEvent) => { if (isRejected(e) || (e.target as Element).closest('button')) return; const r = root.getBoundingClientRect(); goal = null; finger = { id: e.pointerId, x: e.clientX - r.left, y: e.clientY - r.top }; };
  const drag = (e: PointerEvent) => { if (finger?.id !== e.pointerId) return; const r = root.getBoundingClientRect(); finger.x = e.clientX - r.left; finger.y = e.clientY - r.top; }, lift = (e: PointerEvent) => { if (finger?.id === e.pointerId) finger = null; };
  root.addEventListener('pointerdown', press); addEventListener('pointermove', drag); addEventListener('pointerup', lift); addEventListener('pointercancel', lift); off.push(() => { removeEventListener('pointermove', drag); removeEventListener('pointerup', lift); removeEventListener('pointercancel', lift); });

  const next = FISH.find(f => !met(f));
  if (next) root.appendChild(tool('chip', P(next.id), 'Take me to the next animal', () => { sfx.bubble(); goal = next; finger = null; }, `<img alt="" src="${P(next.id)}"><i></i>`));
  root.appendChild(tool('clean', P('net'), 'Clean the sea', () => { sfx.chime(); clean(a, tok); }));
  if (S.ocean.met.length >= ASK_FROM) root.appendChild(tool('ask', '', 'Where is the animal?', () => { sfx.chime(); askGame(a, tok, { name: 'ocean', bg: P('sunny'), ids: S.ocean.met, src: P, where: i => 'se_w_' + i, called: i => 'se_n_' + i, praise: 'se_know', mind: S.ocean, tool: back(a, tok), done: () => dive(a, tok) }); }, '<b>?</b>'));

  let raf = 0, last = performance.now(); off.push(() => cancelAnimationFrame(raf));
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop); const dt = Math.min(50, now - last) / 1000, v = vmin(); last = now; if (leaving || !W) return;
    if (finger) to = { x: finger.x, y: finger.y + cam }; if (goal) to = at(goal);
    if (to) {
      const dx = to.x - x, dy = to.y - y, d = Math.hypot(dx, dy), go = Math.min(d, 62 * v * dt * Math.min(1, 0.25 + d / (22 * v)));
      if (d > 0.4 * v) { x += dx / d * go; y += dy / d * go; if (Math.abs(dx) > 2 * v) sub.classList.toggle('left', dx < 0); sub.style.setProperty('--tilt', Math.max(-16, Math.min(16, dy / d * 16)) + 'deg'); if (now - heard > 1500) { heard = now; sfx.bubble(); } } else { if (!finger && !goal) to = null; sub.style.setProperty('--tilt', '0deg'); }
    }
    x = Math.max(9 * v, Math.min(W - 9 * v, x)); y = Math.max(0.3 * H, Math.min(2.86 * H, y)); a.sub.x = x / W; a.sub.y = y / H; a.test.y = a.sub.y;
    cam += (Math.max(0, Math.min(2 * H, y - H * 0.55)) - cam) * Math.min(1, dt * 5);
    world.style.transform = `translate3d(0,${-cam}px,0)`; sub.style.transform = `translate(${x}px,${y}px)`;
    dark.style.opacity = String(Math.max(0, Math.min(0.88, (y / H - 1.72) * 2.4))); dark.style.setProperty('--x', x + 'px'); dark.style.setProperty('--y', y - cam + 'px');
    const zone = y / H < 0.98 ? 0 : y / H < 1.95 ? 1 : 2; if (zone > a.zone) { a.zone = zone; prompt(a, zone === 1 ? 'se_blue' : 'se_deep'); }
    // Arriving at an animal she tapped, or bumping into a new one.
    for (const f of homes) { const p = at(f); if ((goal === f || (!goal && !met(f))) && Math.hypot(p.x - x, p.y - y) < (f.size * 0.42 + (goal === f ? 5 : 1)) * v) { leaving = true; void meet(a, tok, f); return; } }
  };
  raf = requestAnimationFrame(loop); prompt(a, 'se_dive');
}

/* ---------- Meeting an animal ---------- */
async function meet(a: Act, tok: number, f: Fish) {
  const fresh = !met(f), { root } = scene(a, 'meet', f.zone), here = () => alive(tok) && root.isConnected, b = el('button', 'dnbig swims', `<img alt="" src="${P(f.id)}">`); b.style.setProperty('--size', '1'); b.setAttribute('aria-label', f.name[0]);
  // The submarine waits a little to the side, so that it does not bump into the same animal again.
  a.sub.x = f.x > 0.5 ? f.x - 0.34 : f.x + 0.34; a.test = { game: 'meet', fish: f.id }; onTap(b, () => { act(b, 'roar'); sfx.bubble(); }); root.appendChild(b); back(a, tok)(root); a.repeat = () => say(['se_n_' + f.id, 'se_f_' + f.id], { hl: a.pill });
  sfx.splash(); const [x, y] = centre(b); burst(x, y, 24); if (fresh) { S.ocean.met.push(f.id); save(); }
  await prompt(a, 'se_n_' + f.id); if (!here()) return; await sleep(200); if (!here()) return; await Promise.all([prompt(a, 'se_f_' + f.id), sleep(1500)]); if (!here() || !fresh) return;
  const count = S.ocean.met.length, all = count === FISH.length, egg = count === 5 || all; if (egg) earnEgg(); a.locked = true; await sleep(500); if (!here()) return;
  if (!await celebrate(all ? 'se_all' : 'se_found')) return; if (egg && eggsReady()) { openEgg('ocean'); return; } if (here()) dive(a, tok);
}

/* ---------- Cleaning the sea ---------- */
function clean(a: Act, tok: number) {
  const { root } = scene(a, 'clean', 0), sea = el('div', 'sejunk'), net = el('div', 'senet', `<img alt="" src="${P('net')}"><span></span>`); let n = 0; a.test = { game: 'clean', done: n };
  root.append(sea, net); back(a, tok)(root);
  RUBBISH.forEach((r, i) => {
    const b = el('button', 'sebit', `<img alt="" draggable="false" src="${P(r)}">`); b.dataset.junk = r; b.setAttribute('aria-label', r); b.style.cssText = `left:${[14, 33, 51, 69, 87][i]}%;top:${[30, 72, 28, 74, 34][i]}%;--d:${i * -0.9}s`; let gone = false;
    carry(b, {
      target: () => net, enabled: () => !gone && !a.locked, pick: () => sfx.bubble(),
      drop: async () => {
        if (gone) return; gone = true; n++; a.test.done = n; b.classList.add('gone'); sfx.plop(); act(net, 'catch'); net.querySelector('span')!.insertAdjacentHTML('beforeend', `<img alt="" src="${P(r)}">`); const mine = say('n' + n); if (n < RUBBISH.length) return;
        a.locked = true; await Promise.all([mine, sleep(700)]); if (!alive(tok) || !root.isConnected) return; S.ocean.clean++; save(); sfx.chime();
        for (const [k, f] of FISH.filter(q => q.zone === 0 || met(q)).slice(0, 5).entries()) { const e = el('img', 'separade'); e.alt = ''; e.src = P(f.id)!; e.style.cssText = `--k:${k};width:${f.size}vmin;height:${f.size}vmin`; sea.appendChild(e); }
        await Promise.all([prompt(a, 'se_thanks'), sleep(3600)]); if (alive(tok) && root.isConnected && await celebrate('se_thanks') && root.isConnected) dive(a, tok);
      },
    });
    sea.appendChild(b);
  });
  prompt(a, 'se_clean');
}
