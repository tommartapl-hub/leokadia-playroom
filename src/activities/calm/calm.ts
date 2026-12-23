/* The quiet corner: a cloud to breathe with, a glitter jar, and fireflies over a pond. No score, no stars, no hurry,
   and only soft, low sounds. It looks after itself: nothing here asks her to do anything. */
import { note } from '../../core/band';
import { el } from '../../core/dom';
import { onTap, turned } from '../../core/input';
import { dropPics, hasPics, holdPics, pic } from '../../core/pictures';
import { activity, alive, currentAct, prompt, type Act } from '../../core/screens';

const PICS = ['calm/cloud', 'calm/jar', 'calm/lantern', 'calm/firefly', 'calm/night', 'home/calm'];
activity({
  id: 'calm', key: 'cc_title', art: 'home/calm', a: '#dfe6ff', b: '#5b6fb5', s: '#33427a', noStars: true,
  keys: () => ['cc_pick', 'cc_cloud', 'cc_in', 'cc_out', 'cc_jar', 'cc_fly'],
  ready: () => hasPics(PICS),
  prepare: () => holdPics('calm', PICS),
  leave() { this.stop?.(); this.stop = undefined; dropPics('calm'); setTimeout(() => { if (currentAct !== this) this.play.innerHTML = ''; }, 1500); },
  start(tok: number) { menu(this, tok); },
});

function scene(a: Act, cls: string) { a.stop?.(); a.stop = undefined; turned('calm ' + cls); a.play.innerHTML = ''; const r = el('div', 'calmbox ' + cls); a.play.appendChild(r); return r; }
function back(a: Act, tok: number, root: HTMLElement) { const b = el('button', 'muscorner back', `<img alt="" src="${pic('home/calm')}">`); b.setAttribute('aria-label', 'The quiet corner'); onTap(b, () => menu(a, tok)); root.appendChild(b); }

function menu(a: Act, tok: number) {
  const root = scene(a, 'calmmenu'); a.test = { game: 'menu' };
  ([['cloud', 'The cloud', cloud], ['jar', 'The glitter jar', jar], ['firefly', 'The fireflies', flies]] as const).forEach(([id, name, fn], i) => {
    const b = el('button', 'calmcard grow', `<img alt="" src="${pic('calm/' + id)}">`); b.dataset.calm = id; b.setAttribute('aria-label', name); b.style.setProperty('--g', i * 0.12 + 's'); onTap(b, () => { note('bell', -12, 0, 0.35); fn(a, tok); }); root.appendChild(b);
  });
  prompt(a, 'cc_pick');
}

/** Four seconds in, six seconds out: slower than she breathes, but easy to follow. */
function cloud(a: Act, tok: number) {
  const root = scene(a, 'breathe'), c = el('div', 'puff', `<img alt="" src="${pic('calm/cloud')}">`), ring = el('i', 'halo'); root.append(ring, c); back(a, tok, root); a.test = { game: 'cloud', breaths: 0 }; let t = 0, n = 0;
  const on = () => alive(tok) && root.isConnected;
  const breathe = (inn: boolean) => { if (!on()) return; root.classList.toggle('in', inn); if (n < 6) { a.promptKey = inn ? 'cc_in' : 'cc_out'; prompt(a, a.promptKey); } [0, 4, 7].forEach((s, i) => note('triangle', s, i * 0.5, 0.05)); if (!inn) { n++; a.test.breaths = n; } t = window.setTimeout(() => breathe(!inn), inn ? 4000 : 6000); };
  prompt(a, 'cc_cloud').then(() => { if (on()) t = window.setTimeout(() => breathe(true), 700); }); a.stop = () => clearTimeout(t);
}

/** Glitter that swirls when she shakes or strokes the jar, and slowly comes to rest. */
function jar(a: Act, tok: number) {
  const root = scene(a, 'jarbox'), j = el('button', 'jar', `<canvas></canvas><img alt="" src="${pic('calm/jar')}">`), cv = j.firstElementChild as HTMLCanvasElement; j.setAttribute('aria-label', 'Shake the jar'); root.appendChild(j); back(a, tok, root);
  const W = cv.width = 300, H = cv.height = 420, g = cv.getContext('2d')!, colours = ['#ffd75e', '#fff3b8', '#c9d3e6', '#ffffff', '#f7a8c4', '#9fd8ef'];
  const bits = Array.from({ length: 260 }, () => ({ x: Math.random() * W, y: H - 6 - Math.random() * Math.random() * 40, vx: 0, vy: 0, r: 1.6 + Math.random() * 3, c: colours[Math.floor(Math.random() * colours.length)], f: 0.25 + Math.random() * 0.5, a: Math.random() * 6 }));
  let raf = 0, before = 0, stir = 0; a.test = { game: 'jar', shakes: 0, height: 0 };
  const shake = (dx: number, power: number) => { stir = Math.min(1, stir + power); for (const b of bits) { b.vx += dx * (0.3 + Math.random()) + (Math.random() - 0.5) * 9 * power; b.vy -= Math.random() * 13 * power; } };
  const draw = (now: number) => {
    if (!j.isConnected) return; const dt = Math.min(2.2, (now - before) / 16.7 || 1); before = now; stir *= Math.pow(0.988, dt); g.clearRect(0, 0, W, H); let up = 0;
    for (const b of bits) {
      b.a += 0.05 * dt; b.vx += (Math.sin(b.a + b.y / 40) * 0.09 * stir + Math.cos(b.y / 60 + now / 900) * 0.12 * stir) * dt; b.vy += (0.022 * b.f - 0.05 * stir * Math.random()) * dt; const drag = Math.pow(0.965, dt); b.vx *= drag; b.vy = Math.min(b.f * 1.1, b.vy * drag);
      b.x += b.vx * dt; b.y += b.vy * dt; if (b.x < b.r) { b.x = b.r; b.vx *= -0.5; } if (b.x > W - b.r) { b.x = W - b.r; b.vx *= -0.5; } if (b.y < b.r) { b.y = b.r; b.vy = 0; } const floor = H - b.r - (b.f * 60) % 26; if (b.y > floor) { b.y = floor; b.vy = 0; b.vx *= 0.8; }
      up += H - b.y; g.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(b.a * 1.4)); g.fillStyle = b.c; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill();
    }
    a.test.height = Math.round(up / bits.length); raf = requestAnimationFrame(draw);
  };
  raf = requestAnimationFrame(draw); a.stop = () => cancelAnimationFrame(raf);
  let px = 0; const jolt = () => { a.test.shakes++; j.classList.remove('jolt'); void j.offsetWidth; j.classList.add('jolt'); [0, 0.07, 0.15, 0.24].forEach((t, i) => note('triangle', [7, 12, 4, 9][i], t, 0.06)); };
  j.addEventListener('pointerdown', e => { e.preventDefault(); px = e.clientX; shake(0, 0.8); jolt(); });
  j.addEventListener('pointermove', e => { if (!e.buttons && e.pointerType !== 'touch') return; const d = e.clientX - px; px = e.clientX; if (Math.abs(d) > 3) { shake(Math.max(-3, Math.min(3, d / 6)), 0.06); j.style.transform = `translateX(${Math.max(-8, Math.min(8, d))}px) rotate(${Math.max(-5, Math.min(5, d / 3))}deg)`; } });
  const still = () => { j.style.transform = ''; }; j.addEventListener('pointerup', still); j.addEventListener('pointercancel', still);
  prompt(a, 'cc_jar');
}

/** Each firefly has its own note of a scale in which every note sounds well with every other. */
function flies(a: Act, tok: number) {
  const root = scene(a, 'pond'), scale = [-12, -10, -8, -5, -3, 0, 2, 4]; a.test = { game: 'firefly', lit: 0 };
  const lamp = el('img', 'lantern'); lamp.alt = ''; lamp.src = pic('calm/lantern'); root.appendChild(lamp);
  scale.forEach((s, i) => {
    const b = el('button', 'glowfly', `<i></i><img alt="" src="${pic('calm/firefly')}">`); b.setAttribute('aria-label', 'Firefly ' + (i + 1)); b.style.cssText = `left:${10 + (i % 4) * 23 + (i > 3 ? 8 : 0)}%;top:${i > 3 ? 52 : 12 + (i % 2) * 12}%;--d:${-i * 1.7}s;--t:${9 + i * 1.3}s`; root.appendChild(b);
    onTap(b, () => { note('bell', s, 0, 0.4); note('triangle', s, 0.12, 0.05); b.classList.remove('shine'); void b.offsetWidth; b.classList.add('shine'); a.test.lit++; }, { debounce: 120 });
  });
  back(a, tok, root); prompt(a, 'cc_fly');
}
