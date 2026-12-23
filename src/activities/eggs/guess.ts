/* Guess the egg. Two games in turn: shine a torch through the shell to see what is hiding, and watch the toy hop into
   an egg, then keep an eye on it while the eggs change places. Any toy can come, also one she hasn't found yet. */
import { TOYS, type Toy } from '../../content/egg-words';
import { carry } from '../../core/carry';
import { centre, el, rnd, shuffle, sleep } from '../../core/dom';
import { burst } from '../../core/fx';
import { onTap } from '../../core/input';
import { dropPics, hasPics, holdPics, pic } from '../../core/pictures';
import { activity, alive, currentAct, miss, prompt, win, type Act } from '../../core/screens';
import { S, save } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { EGG_PICS, FOILS, eggsReady, toyPic } from './basket';
import { doTrick } from './tricks';

activity({
  id: 'guess', key: 'eq_title', art: 'egg/foil-stars', a: '#ffe2ee', b: '#d9608f', s: '#8d2f57',
  keys: () => ['eq_light', 'eq_watch', 'eq_where', ...TOYS.map(t => 'eg_t_' + t.id)],
  ready: () => eggsReady() && hasPics(TOYS.map(t => toyPic(t.id))),
  prepare: () => holdPics('guess', [...EGG_PICS, ...TOYS.map(t => toyPic(t.id))]),
  leave() { this.stop?.(); this.stop = undefined; dropPics('guess'); setTimeout(() => { if (currentAct !== this) this.play.innerHTML = ''; }, 1500); },
  start(tok: number) {
    let round = 0, slips = 0, last = '';
    this.next = () => {
      if (!alive(tok)) return; this.stop?.(); this.stop = undefined;
      if (this.score === 0 && round) { const g = S.guess; g.level = slips === 0 ? Math.min(5, g.level + 1) : slips > 4 ? Math.max(1, g.level - 1) : g.level; save(); slips = 0; }
      const toy = rnd(TOYS.filter(t => t.id !== last)); last = toy.id; this.play.innerHTML = '';
      (round++ % 5 < 3 ? torch : where)(this, tok, toy, S.guess.level, () => { slips++; });
    };
    this.next();
  },
});

const foil = () => rnd(FOILS);
/** The egg opens like a box and the toy jumps out. */
function openUp(egg: HTMLElement, toy: Toy) {
  sfx.crack(); egg.classList.add('open');
  egg.innerHTML = `<span class="toyout"><img alt="" src="${pic(toyPic(toy.id))}"></span><img class="gt" alt="" src="${pic('egg/half-top')}"><img class="gb" alt="" src="${pic('egg/half-bottom')}">`;
  const [x, y] = centre(egg); burst(x, y, 26); setTimeout(() => { if (egg.isConnected) doTrick(egg.querySelector<HTMLElement>('.toyout')!, toy); }, 380);
}

function torch(a: Act, _tok: number, toy: Toy, lvl: number, slip: () => void) {
  const root = el('div', 'gs torch', `<div class="gegg"><img class="shell" alt="" src="${pic('egg/foil-' + foil())}"><span class="beam"><img alt="" src="${pic(toyPic(toy.id))}"></span><i class="lamp"></i></div><div class="gsrow"></div>`); a.play.appendChild(root);
  root.classList.toggle('shade', lvl >= 4);
  // From level 3 the others come from the same family, so she has to look closely.
  const n = Math.min(5, lvl + 1), pool = shuffle(TOYS.filter(t => t !== toy && (lvl < 3 || t.family === toy.family))), options = shuffle([toy, ...pool.slice(0, n - 1)]);
  a.test = { game: 'torch', want: toy.id, level: lvl, n };
  const egg = root.querySelector<HTMLElement>('.gegg')!, row = root.querySelector<HTMLElement>('.gsrow')!;
  let mine = false, raf = 0;
  const at = (x: number, y: number) => { egg.style.setProperty('--x', x.toFixed(1) + '%'); egg.style.setProperty('--y', y.toFixed(1) + '%'); };
  const follow = (e: PointerEvent) => { mine = true; const r = egg.getBoundingClientRect(); at(Math.max(12, Math.min(88, (e.clientX - r.left) * 100 / r.width)), Math.max(14, Math.min(88, (e.clientY - r.top) * 100 / r.height))); };
  egg.addEventListener('pointerdown', e => { e.preventDefault(); sfx.click(); follow(e); }); egg.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') follow(e); });
  // Until she takes the torch it wanders by itself, so there is always something to see.
  const t0 = performance.now(), sway = (t: number) => { if (!root.isConnected || mine) return; const s = (t - t0) / 1000; at(50 + Math.sin(s * 1.1) * 24, 54 + Math.sin(s * 0.7 + 1) * 24); raf = requestAnimationFrame(sway); };
  at(50, 54); raf = requestAnimationFrame(sway); a.stop = () => cancelAnimationFrame(raf);
  options.forEach((o, k) => {
    const b = el('button', 'gspick grow', `<img alt="" src="${pic(toyPic(o.id))}">`); b.style.setProperty('--g', k * 0.07 + 's'); b.dataset.what = o.id; b.dataset.tap = '320'; b.setAttribute('aria-label', o.en); row.appendChild(b);
    carry(b, { target: () => egg, enabled: () => !a.locked, drop: () => {
      if (a.locked) return; if (o !== toy) { slip(); miss(a, b, ['tryagain']); return; }
      b.classList.add('used'); openUp(egg, toy); win(a, ['eg_t_' + toy.id], centre(egg));
    } });
  });
  prompt(a, 'eq_light');
}

async function where(a: Act, tok: number, toy: Toy, lvl: number, slip: () => void) {
  const n = lvl < 3 ? 2 : 3, foils = shuffle(FOILS), same = lvl >= 4, root = el('div', 'gs where'); a.play.appendChild(root); root.style.setProperty('--n', String(n));
  a.test = { game: 'where', level: lvl, n, ready: false }; a.locked = true;
  const home = Math.floor(Math.random() * n), spot = Array.from({ length: n }, (_, i) => i);
  const eggs = spot.map(i => { const b = el('button', 'gegg hop', `<img class="shell" alt="" src="${pic('egg/foil-' + foils[same ? 0 : i])}">`); b.style.setProperty('--at', String(i)); b.setAttribute('aria-label', 'Egg ' + (i + 1)); root.appendChild(b); return b; });
  const guest = el('img', 'gsguest'); guest.alt = ''; guest.src = pic(toyPic(toy.id)); guest.style.setProperty('--at', String(home)); root.appendChild(guest); a.test.want = home;
  prompt(a, 'eq_watch'); const here = () => alive(tok) && root.isConnected;
  await sleep(1700); if (!here()) return; guest.classList.add('in'); sfx.boing(); await sleep(650); if (!here()) return; guest.remove(); eggs[home].classList.add('gulp'); sfx.pop(); await sleep(500);
  const moves = [2, 3, 3, 4, 5][lvl - 1], ms = [950, 850, 800, 700, 620][lvl - 1]; root.style.setProperty('--ms', ms + 'ms');
  for (let m = 0; m < moves; m++) {
    if (!here()) return; const [i, j] = shuffle(Array.from({ length: n }, (_, k) => k)); [spot[i], spot[j]] = [spot[j], spot[i]]; sfx.swish();
    eggs[i].classList.add('over'); eggs[j].classList.add('under'); eggs[i].style.setProperty('--at', String(spot[i])); eggs[j].style.setProperty('--at', String(spot[j])); await sleep(ms + 90); eggs.forEach(e => e.classList.remove('over', 'under'));
  }
  if (!here()) return; a.locked = false; a.test.ready = true; prompt(a, 'eq_where');
  eggs.forEach((b, i) => onTap(b, () => {
    if (a.locked || b.classList.contains('empty')) return;
    if (i !== home) { slip(); b.classList.add('empty'); miss(a, b, ['tryagain']); return; }
    openUp(b, toy); win(a, ['eg_t_' + toy.id], centre(b));
  }));
}
