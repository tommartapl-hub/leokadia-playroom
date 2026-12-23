/* Space: count down and blast off, then fly wherever she likes. Steer with a finger or tap a planet.
   Every stop has something funny and a true fact, and she jumps as high as she really could there.
   The telescope opens the star pictures. No timer, no crashing, nothing to lose. */
import { STAR_PICS, STOPS, type StarPic, type Stop } from '../../content/space-words';
import { centre, el, esc, rnd, sleep, vmin } from '../../core/dom';
import { burst } from '../../core/fx';
import { isQuiet, isRejected, onTap, when } from '../../core/input';
import { dropPics, hasPics, holdPics, pic } from '../../core/pictures';
import { activity, alive, celebrate, currentAct, prompt, type Act } from '../../core/screens';
import { S, label, save } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { isSpeaking, say } from '../../core/voice';
import { earnEgg, eggsReady, openEgg } from '../eggs/basket';

const P = (n: string) => pic('space/' + n);
export const SPACE_PICS = ['sky', 'sky-warm', 'launch', 'rocket', 'rocket-side', 'telescope', 'star', 'alien', 'alien-hide', 'comet', 'satellite', 'leo-stand', 'leo-jump', 'leo-float', 'leo-pilot',
  ...STOPS.flatMap(s => [s.id, s.funny, ...(s.ground ? [s.ground] : [])])].map(n => 'space/' + n);

activity({
  id: 'space', key: 'sp_title', art: 'space/rocket', a: '#d9c9f5', b: '#7b5ea7', s: '#4a3570', noStars: true,
  keys: () => ['sp_count', 'sp_off', 'sp_back', 'sp_stamp', 'sp_all', 'sp_stars', 'sp_shine', ...Array.from({ length: 10 }, (_, i) => 'n' + (i + 1)),
    ...STOPS.flatMap(s => ['sp_n_' + s.id, 'sp_go_' + s.id, 'sp_f_' + s.id]), ...STAR_PICS.map(s => 'sp_c_' + s.id)],
  ready: () => hasPics(SPACE_PICS),
  prepare: () => holdPics('space', SPACE_PICS),
  leave() { this.stop?.(); dropPics('space'); setTimeout(() => { if (currentAct !== this) this.play.innerHTML = ''; }, 1500); },
  start(tok: number) { this.at = 'earth'; launch(this, tok); },
});

function scene(a: Act, cls: string, bg: string, html = '') {
  a.stop?.(); const off: (() => void)[] = []; a.stop = () => off.splice(0).forEach(f => f());
  const root = el('div', 'space ' + cls, `<img class="spbg" alt="" src="${P(bg)}">${html}`);
  a.play.innerHTML = ''; a.play.appendChild(root);
  return { root, off };
}
/** Her face in the rocket's round window. */
const pilot = () => `<img class="spface" alt="" src="${pic('leokadia/face-happy')}">`;
const flame = '<i class="spflame"></i>';
const award = (egg: boolean) => { if (egg) earnEgg(); save(); };

/* ---------- Countdown ---------- */
function launch(a: Act, tok: number) {
  const from = S.space.trips < 3 ? 3 : S.space.trips < 8 ? 5 : 10;
  const { root } = scene(a, 'launch', 'launch', `<div class="spnum">${from}</div>`);
  const b = el('button', 'sprocket up', `<span class="spin1"><img alt="" src="${P('rocket')}">${flame}</span>`); b.setAttribute('aria-label', 'Rocket'); root.appendChild(b);
  const num = root.querySelector<HTMLElement>('.spnum')!; let n = from, busy = false;
  a.test = { game: 'launch', left: n };
  onTap(b, async () => {
    if (n <= 0) return;
    const said = n--; a.test.left = n; num.textContent = String(said); num.classList.remove('pop'); void num.offsetWidth; num.classList.add('pop');
    sfx.step(said + 4); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
    const ok = await say('n' + said); if (n > 0 || busy || !alive(tok) || (!ok && n > 0)) return;
    busy = true; num.textContent = ''; b.classList.add('blast'); sfx.rocket(); await Promise.all([say('sp_off'), sleep(1500)]); if (!alive(tok)) return;
    S.space.trips++; save(); fly(a, tok);
  });
  prompt(a, 'sp_count');
}

/* ---------- Flying ---------- */
const GAP = 26;   // space between planets, in vmin
/** Where every stop is along the sky, in vmin. */
const ROUTE = (() => { let x = 24; return STOPS.map(s => { const at = x + s.size / 2; x += s.size + GAP; return { ...s, x: at }; }); })();
const LONG = ROUTE[ROUTE.length - 1].x + 50;

function fly(a: Act, tok: number) {
  const { root, off } = scene(a, 'map', 'sky', `<div class="spworld"></div>`), world = root.querySelector<HTMLElement>('.spworld')!;
  const left = STOPS.filter(s => !S.space.stamps.includes(s.id) && s.id !== a.at);
  const goal = left[0] || rnd(STOPS.filter(s => s.id !== a.at)), home = ROUTE.find(r => r.id === a.at)!;
  a.test = { game: 'map', goal: goal.id, x: 0 };
  let v = vmin(), H = root.clientHeight; const top = () => Math.max(16 * v, a.pill.getBoundingClientRect().bottom + 2 * v), low = () => H - 14 * v;
  const yOf = (s: Stop) => { const half = s.size * v / 2; return Math.max(top() + half, Math.min(low() - half, top() + (low() - top()) * s.y / 100)); };
  const balls = ROUTE.map(s => {
    const b = el('button', 'spball' + (s.id === goal.id ? ' goal' : ''), `<img alt="" src="${P(s.id)}"><span class="sign">${esc(label('sp_n_' + s.id)[0])}</span>${S.space.stamps.includes(s.id) ? '<i class="spdone"></i>' : ''}`);
    b.dataset.stop = s.id; b.setAttribute('aria-label', s.name[0]); onTap(b, () => { sfx.tap(); to = s; finger = null; }); world.appendChild(b); return b;
  });
  const bits = ['satellite', 'comet', 'star', 'star', 'star'].map((n, i) => { const e = el('img', 'spbit ' + n); e.alt = ''; e.src = P(n); e.style.setProperty('--d', i * 0.8 + 's'); world.appendChild(e); return e; });
  const lay = () => {
    v = vmin(); H = root.clientHeight; world.style.width = LONG * v + 'px';
    ROUTE.forEach((s, i) => { balls[i].style.cssText = `width:${s.size}vmin;height:${s.size}vmin;left:${(s.x - s.size / 2) * v}px;top:${yOf(s) - s.size * v / 2}px`; });
    bits.forEach((e, i) => { const s = ROUTE[1 + i * 2]; e.style.left = (s.x + s.size / 2 + 7) * v + 'px'; e.style.top = (i % 2 ? low() - 12 * v : top()) + 'px'; });
  };
  lay(); addEventListener('resize', lay); off.push(() => removeEventListener('resize', lay));
  const ship = el('div', 'spship', `<img alt="" src="${P('rocket-side')}">${pilot()}${flame}`); world.appendChild(ship);

  const scope = el('button', 'sptool scope', `<img alt="" src="${P('telescope')}">`); scope.setAttribute('aria-label', 'Join the stars');
  onTap(scope, () => { sfx.chime(); starGame(a, tok); });
  const chip = el('button', 'sptool chip', `<img alt="" src="${P(goal.id)}"><i class="spway"></i>`); chip.setAttribute('aria-label', goal.go[0]);
  onTap(chip, () => { sfx.chime(); to = ROUTE.find(r => r.id === goal.id)!; finger = null; prompt(a, 'sp_go_' + goal.id); });
  root.append(scope, chip);

  let x = home.x * v, y = yOf(home), vx = 0, vy = 0, cam = 0, face = 1, rest = 0, busy = false;
  let to: (Stop & { x: number }) | null = null, finger: { id: number; x: number; y: number } | null = null, asleep = a.at;
  const down = (e: PointerEvent) => { if (finger || busy || isRejected(e) || isQuiet(when(e), when(e)) || (e.target as Element).closest('button')) return; finger = { id: e.pointerId, x: e.clientX, y: e.clientY }; to = null; };
  const move = (e: PointerEvent) => { if (finger && e.pointerId === finger.id) { finger.x = e.clientX; finger.y = e.clientY; } };
  const up = (e: PointerEvent) => { if (finger && e.pointerId === finger.id) finger = null; };
  root.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  let raf = 0, seen = performance.now();
  off.push(() => { cancelAnimationFrame(raf); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); });
  const tick = (now: number) => {
    const dt = Math.min(40, now - seen); seen = now; if (!alive(tok)) return;
    const W = root.clientWidth, aim = to ? [to.x * v, yOf(to)] : finger ? [finger.x + cam, finger.y] : null;
    const fast = 0.095 * v, k = 1 - Math.pow(0.9945, dt);
    let wx = 0, wy = 0;
    if (aim) { const dx = aim[0] - x, dy = aim[1] - y, d = Math.hypot(dx, dy), go = Math.min(fast * (to ? 1.5 : 1), d / 260); if (d > 1) { wx = dx / d * go; wy = dy / d * go; } }
    vx += (wx - vx) * k; vy += (wy - vy) * k; x = Math.max(8 * v, Math.min((LONG - 8) * v, x + vx * dt)); y = Math.max(top(), Math.min(low(), y + vy * dt));
    if (Math.abs(vx) > 0.02) face = vx < 0 ? -1 : 1;
    const speed = Math.hypot(vx, vy); ship.classList.toggle('fast', speed > 0.02 * v);
    ship.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scaleX(${face}) rotate(${Math.max(-32, Math.min(32, Math.atan2(vy, Math.abs(vx) + 0.05) * 57)) + Math.sin(now / 500) * 2}deg)`;
    const want = Math.max(0, Math.min(LONG * v - W, x - W / 2)); cam += (want - cam) * (1 - Math.pow(0.995, dt)); world.style.transform = `translate3d(${-cam}px,0,0)`;
    const g = ROUTE.find(r => r.id === goal.id)!.x * v - cam; chip.dataset.way = g < W * 0.12 ? 'left' : g > W * 0.88 ? 'right' : 'here'; a.test.x = Math.round(x / v);
    // Over a planet and not being steered away: she lands.
    const over = ROUTE.find(s => Math.hypot(s.x * v - x, yOf(s) - y) < Math.max(9, s.size * 0.4) * v);
    if (!over) asleep = ''; const land = over && over.id !== asleep && (to ? to.id === over.id && Math.hypot(over.x * v - x, yOf(over) - y) < 5 * v : !finger && speed < 0.03 * v);
    rest = land ? rest + dt : 0;
    if (over && to && over.id === to.id && over.id === asleep && speed < 0.03 * v) rest += dt;      // she tapped the planet she is already at
    if (over && rest > 260 && !busy) { busy = true; visit(a, tok, over); return; }
    raf = requestAnimationFrame(tick);
  };
  cam = Math.max(0, Math.min(LONG * v - root.clientWidth, x - root.clientWidth / 2)); raf = requestAnimationFrame(tick);
  a.repeat = undefined; prompt(a, 'sp_go_' + goal.id);
}

/* ---------- A stop ---------- */
async function visit(a: Act, tok: number, s: Stop) {
  a.at = s.id; const fresh = !S.space.stamps.includes(s.id), g = a.test?.goal === s.id;
  const { root } = scene(a, 'stop s-' + s.id + (s.ground ? ' solid' : ''), s.ground || 'sky', s.ground ? '' : `<button class="spground"><img alt="" src="${P(s.id)}"></button>`);
  a.test = { game: 'stop', stop: s.id, ready: false };
  sfx.whoosh(); const named = prompt(a, 'sp_n_' + s.id);
  const ground = root.querySelector('.spground'); if (ground) onTap(ground, () => { sfx.boing(); say('sp_n_' + s.id); });

  const pal = el('button', 'spfunny t-' + s.trick, `<img alt="" src="${P(s.funny)}">`); pal.setAttribute('aria-label', 'Something funny');
  onTap(pal, () => { pal.classList.remove('do'); void pal.offsetWidth; pal.classList.add('do'); (s.trick === 'sizzle' ? sfx.sizzle : s.trick === 'spin' ? sfx.whoosh : sfx.boing)(); const [x, y] = centre(pal); burst(x, y, 12, 0.6); });
  root.appendChild(pal);
  if (s.id === 'moon') {
    const al = el('button', 'spalien', `<img alt="" src="${P('alien-hide')}">`); al.setAttribute('aria-label', 'Alien'); let out = false;
    onTap(al, () => { out = !out; al.querySelector('img')!.src = P(out ? 'alien' : 'alien-hide'); al.classList.toggle('out', out); (out ? sfx.pop : sfx.boing)(); }); root.appendChild(al);
  }
  // On solid ground she stands; at the Sun and the giant planets there is nothing to stand on, so she floats.
  const leo = el('button', 'spleo' + (s.ground || s.id === 'earth' ? '' : ' floats'), `<img alt="" src="${P(s.ground || s.id === 'earth' ? 'leo-stand' : 'leo-float')}">`); leo.setAttribute('aria-label', 'Leokadia');
  onTap(leo, () => {
    const im = leo.querySelector('img')!; if (leo.classList.contains('up')) return; leo.classList.add('up'); sfx.boing();
    if (leo.classList.contains('floats')) { im.animate([{ transform: 'none' }, { transform: 'rotate(360deg)' }], { duration: 1400, easing: 'ease-in-out' }).onfinish = () => leo.classList.remove('up'); return; }
    // Height goes up as the pull goes down: six times higher on the Moon than on Earth, and slower too. Capped by the screen.
    const high = Math.min(7 / s.pull, 100), room = Math.max(8, (leo.getBoundingClientRect().top - a.pill.getBoundingClientRect().bottom) / vmin()), up = Math.min(high, room);
    im.src = P('leo-jump');
    im.animate([{ transform: 'none', easing: 'cubic-bezier(.2,.6,.4,1)' }, { transform: `translateY(${-up}vmin)`, easing: 'cubic-bezier(.6,0,.8,.4)' }, { transform: 'none' }], { duration: 520 * Math.sqrt(1 / s.pull) * 1.15 })
      .onfinish = () => { im.src = P('leo-stand'); leo.classList.remove('up'); sfx.plop(); };
  });
  root.appendChild(leo);
  const ship = el('button', 'sptool back', `<img alt="" src="${P('rocket')}">`); ship.setAttribute('aria-label', 'Back to the rocket');
  let left = false; onTap(ship, () => { if (left || a.locked) return; left = true; sfx.rocket(); fly(a, tok); });
  root.appendChild(ship); a.repeat = () => say(['sp_n_' + s.id, 'sp_f_' + s.id], { hl: a.pill });

  a.test.ready = true; const here = root;
  await Promise.all([named, sleep(500)]); while (isSpeaking()) await sleep(120);      // the name is finished before the fact begins
  await sleep(250); if (!alive(tok) || !here.isConnected) return;
  const heard = await say(['sp_f_' + s.id], { hl: a.pill }); if (!alive(tok) || !here.isConnected) return;
  if (g) sfx.chime();
  if (fresh) {
    S.space.stamps.push(s.id); const n = S.space.stamps.length, all = n === STOPS.length; award(n === 5 || all);
    const st = el('div', 'spstamp', `<img alt="" src="${P(s.id)}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="39"/></svg>`); root.appendChild(st); sfx.click();
    a.locked = true; await say('sp_stamp'); if (!alive(tok)) return; a.locked = false;
    if (n === 5 || all) { if (!await celebrate(all ? 'sp_all' : 'sp_stamp')) return; if (eggsReady()) { openEgg('space'); return; } }
  }
  if (heard && here.isConnected) say('sp_back');
}

/* ---------- Star pictures ---------- */
function starGame(a: Act, tok: number, which?: StarPic) {
  const p = which || STAR_PICS.find(s => !S.space.stars.includes(s.id)) || rnd(STAR_PICS), n = p.at.length;
  const { root } = scene(a, 'stars', 'sky', '<div class="spsky"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg></div>');
  const sky = root.querySelector<HTMLElement>('.spsky')!, svg = sky.querySelector('svg')!; let done = 0;
  a.test = { game: 'stars', pic: p.id, done }; a.repeat = undefined;
  const join = (i: number, j: number) => { const [x1, y1] = p.at[i - 1], [x2, y2] = p.at[j - 1]; svg.insertAdjacentHTML('beforeend', `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" pathLength="1" vector-effect="non-scaling-stroke"/>`); };
  const all = p.at.map(([x, y], i) => {
    const b = el('button', 'spstar grow' + (i ? '' : ' next'), `<img alt="" src="${P('star')}"><span>${i + 1}</span>`); b.dataset.star = String(i + 1);
    b.style.cssText = `left:${x}%;top:${y}%;--g:${i * 0.08}s`;
    onTap(b, async () => {
      if (b.classList.contains('lit') || done >= n) return;
      if (i !== done) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); sfx.boing(); say('n' + (done + 1)); return; }
      done++; a.test.done = done; b.classList.add('lit'); b.classList.remove('next'); all[done]?.classList.add('next');
      sfx.step(done + 3); const [cx, cy] = centre(b); burst(cx, cy, 14, 0.6); if (p.from[i]) join(p.from[i], i + 1);
      if (done < n) { say('n' + done); return; }
      if (p.close) join(...p.close);
      root.classList.add('shine'); if (p.pal && pic(p.pal)) root.insertAdjacentHTML('beforeend', `<img class="sppal" alt="" src="${pic(p.pal)}">`);
      sfx.fanfare(); await say(['n' + n, 'sp_c_' + p.id], { hl: a.pill }); if (!alive(tok) || !root.isConnected) return;
      const fresh = !S.space.stars.includes(p.id); if (fresh) S.space.stars.push(p.id); const egg = fresh && S.space.stars.length === STAR_PICS.length; award(egg);
      a.test.game = 'shone'; if (!await celebrate('sp_shine')) return;
      if (egg && eggsReady()) { openEgg('space'); return; }
      if (root.isConnected) fly(a, tok);
    });
    sky.appendChild(b); return b;
  });
  const back = el('button', 'sptool back', `<img alt="" src="${P('rocket')}">`); back.setAttribute('aria-label', 'Back to the rocket'); onTap(back, () => { if (done >= n) return; sfx.rocket(); fly(a, tok); }); root.appendChild(back);
  prompt(a, 'sp_stars');
}
