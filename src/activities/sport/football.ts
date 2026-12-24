/* Football: flick the ball (or tap the goal) to score. Five levels, from an open goal to a penalty shoot-out.
   The rules are in shot.ts. Here: the scene, the finger, and one animation loop.
   Each shot's flight is worked out from start to finish when it is kicked, so the ball can never get stuck or lost. */
import { COLOURS } from '../../content/content';
import { el, rnd, shuffle, sleep } from '../../core/dom';
import { burst } from '../../core/fx';
import { isQuiet, isRejected, when } from '../../core/input';
import { dropPics, hasPics, holdPics, pic } from '../../core/pictures';
import { activity, alive, celebrate, currentAct, praise, prompt, stars, type Act } from '../../core/screens';
import { MAX, S, save, wordsHTML } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';
import { earnEgg, eggsReady, openEgg } from '../eggs/basket';
import { aim, badgeFor, judge, steer, step, type Outcome, type Rules, type Spot, type Target } from './shot';

const P = (n: string) => 'football/' + n;
const CROWD = ['pig', 'rabbit', 'cow', 'hedgehog', 'cat', 'duck'];
export const FOOTBALL_PICS = ['pitch', 'goal', 'ball', 'bucket', 'trophy', 'tile',
  'leo-ready', 'leo-run', 'leo-kick', 'leo-cheer', 'leo-trophy', 'leo-giggle',
  'stork-ready', 'stork-dive', 'stork-tangled', 'stork-sit', 'fox-ball', 'medal-bronze', 'medal-silver', 'medal-gold',
  ...CROWD.map(c => 'crowd-' + c)].map(P);

const TARGET_SPOTS: [number, number][] = [[-0.62, 0.7], [0.62, 0.7], [0, 0.32]];
const RETURN_MS = 420;       // the ball rolling back to her feet
const RESULT_MS = 650;       // the net, the save or the funny miss
type Phase = 'ready' | 'flying' | 'result' | 'back';

interface Pitch {
  root: HTMLElement; goal: HTMLElement; net: HTMLElement; ball: HTMLElement; ballImg: HTMLElement; shadow: HTMLElement;
  leo: HTMLImageElement; stork: HTMLImageElement; extra: HTMLImageElement; board: HTMLElement; crowd: HTMLElement; discs: HTMLElement;
}
interface Box { w: number; h: number; vm: number; r: number; bx: number; by: number; gx: number; ground: number; fence: number; gw: number; gh: number }
/** Places in the painting of the pitch, from its top (0) to its bottom (1): where the fence stands, and the grass the goal and the keeper stand on. */
const FENCE = 0.6, GRASS = 0.685, SHAPE = 0.5, ANCHOR = 0.6;      // SHAPE: the goal's height for its width. ANCHOR: object-position of .pitchbg

activity({
  id: 'football', key: 'fb_title', art: 'football/tile', a: '#c9f2a5', b: '#58b947', s: '#2f8a2a', goal: 5,
  keys() {
    const n = Array.from({ length: MAX() }, (_, i) => i + 1);
    return ['fb_kick', 'fb_goal', 'fb_almost', 'fb_saved', 'fb_oops', 'fb_small', 'fb_keeper', 'fb_targets', 'fb_team', 'fb_trophy', 'fb_fast', 'fb_slow',
      'fb_left', 'fb_right', 'fb_high', 'fb_low', 'fb_big', 'fb_little', ...COLOURS.map(c => 'fb_c_' + c.id), ...n.map(i => 'fb_n_' + i),
      ...n.filter(i => i >= 3 && i <= 10).map(i => 'fb_goals_' + i), ...n.map(i => 'n' + i)];
  },
  ready: () => hasPics(FOOTBALL_PICS),
  prepare: () => holdPics('football', FOOTBALL_PICS),
  leave() {
    this.stop?.(); dropPics('football');
    // Let the pitch's pictures go too, once the next screen is really showing.
    const mine = this.stop, tidy = () => { if (this.stop !== mine) return; if (currentAct === this) setTimeout(tidy, 1500); else this.play.innerHTML = ''; };
    setTimeout(tidy, 1500);
  },
  start(tok: number) { play(this, tok); },
});

function build(a: Act): Pitch {
  const root = el('div', 'pitch', `<img class="pitchbg" alt="" src="${pic(P('pitch'))}">
    <div class="fans"></div>
    <div class="goalbox"><img class="net" alt="" src="${pic(P('goal'))}"><div class="discs"></div></div>
    <img class="stork" alt=""><img class="extra" alt="" hidden>
    <div class="scoreboard" hidden></div>
    <div class="ballshadow"></div><img class="leo" alt="">
    <div class="ball"><img alt="" src="${pic(P('ball'))}"></div>`);
  root.querySelectorAll('img').forEach(i => { i.draggable = false; });
  const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const crowd = q('.fans');
  CROWD.forEach((c, i) => { const f = el('img', 'fan'); f.alt = ''; f.src = pic(P('crowd-' + c)); f.style.setProperty('--d', `${-i * 0.37}s`); crowd.appendChild(f); });
  a.play.innerHTML = ''; a.play.appendChild(root);
  return { root, goal: q('.goalbox'), net: q('.net'), ball: q('.ball'), ballImg: q('.ball img'), shadow: q('.ballshadow'), leo: q('.leo'), stork: q('.stork'), extra: q('.extra'), board: q('.scoreboard'), crowd, discs: q('.discs') };
}

function play(a: Act, tok: number) {
  const p = build(a);
  let prog = { level: S.football.level, wins: 0, misses: 0 };
  let phase: Phase = 'ready', at = 0;                 // when this phase began
  let goalU = 0, goalSize = 1;                        // small goals move about; -1..1 across the pitch
  let targets: Target[] = [], callKey = 'fb_kick';
  let need = 0, got = 0, keeperEase = 1;              // the shoot-out
  let shot: { to: Spot; ms: number; arc: number; spin: number } | null = null;
  let result: Outcome = 'goal', busyRound = false, kicks = 0;
  let box: Box = measure(), raf = 0, seen = performance.now(), keeperT = 0, keeperU = 0;

  function measure(): Box {
    const w = p.root.clientWidth || innerWidth, h = p.root.clientHeight || innerHeight, vm = Math.min(w, h) / 100;
    // The painting covers the screen, so where its grass is depends on how it is cropped.
    const bg = p.root.querySelector<HTMLImageElement>('.pitchbg')!, iw = bg.naturalWidth || 1210, ih = bg.naturalHeight || 912, tall = ih * Math.max(w / iw, h / ih);
    const at = (part: number) => (h - tall) * ANCHOR + tall * part, r = Math.max(34, 8.5 * vm), by = h - Math.max(46, 15 * vm);
    const ground = Math.min(at(GRASS), by - r - 2 * vm), fence = Math.min(at(FENCE), ground - 5 * vm), top = (prog.level === 5 ? 29 : 25.5) * vm;
    const gw = Math.min(w * 0.86, (ground - top) / SHAPE, 100 * vm) * goalSize, gh = gw * SHAPE;
    const room = Math.max(0, (w - gw) / 2 - 3 * vm);
    return { w, h, vm, r, bx: w / 2, by, gx: w / 2 + goalU * room, ground, fence, gw, gh };
  }
  const place = (s: Spot): [number, number] => [box.gx + s.u * box.gw / 2, box.ground - s.v * box.gh * 0.86 - box.r * 0.3];

  function layout() {
    box = measure();
    p.goal.style.cssText = `width:${box.gw}px;height:${box.gh}px;left:${box.gx - box.gw / 2}px;top:${box.ground - box.gh}px`;
    p.crowd.style.top = `${box.fence - 14.5 * box.vm}px`;      // their feet are behind the fence
    p.discs.querySelectorAll<HTMLElement>('.disc').forEach((d, i) => {
      const t = targets[i]; if (!t) return;
      const size = Math.min(box.gh * 0.46, box.gw * 0.24) * (t.r / 0.2);
      d.style.cssText += `;width:${size}px;height:${size}px;font-size:${size * 0.5}px;left:${(t.u + 1) / 2 * box.gw - size / 2}px;top:${(1 - t.v * 0.86) * box.gh - size / 2}px`;
    });
  }
  const pose = (e: HTMLImageElement, name: string) => { const u = pic(P(name)); if (e.dataset.pose !== name) { e.dataset.pose = name; e.src = u; } };
  const setPhase = (x: Phase) => { phase = x; at = performance.now(); p.root.dataset.phase = x; };
  const rules = (): Rules => ({ level: prog.level, targets, keeper: prog.level === 3 || prog.level === 5 ? { u: keeperU, reach: 0.24 * keeperEase } : null });

  /* ----- Setting up the next kick ----- */
  function setUp(announce: string | null) {
    const again = prog.level === 4 && targets.length > 0 && result !== 'goal';   // missed: the same call again
    if (!again) { targets = []; callKey = 'fb_kick'; }
    goalSize = prog.level === 2 ? 0.66 : 1;
    goalU = prog.level === 2 ? rnd([-0.9, -0.45, 0, 0.45, 0.9].filter(u => u !== goalU)) : 0;
    if (prog.level === 4 && !again) callTarget();
    if (prog.level === 5) { if (!need) startShootOut(); callKey = 'fb_goals_' + need; }
    p.root.dataset.level = String(prog.level);
    p.board.hidden = prog.level !== 5; a.prog.style.visibility = prog.level === 5 ? 'hidden' : '';
    if (prog.level === 5) drawBoard();
    p.discs.innerHTML = '';
    for (const t of targets) { const d = el('div', 'disc'); d.dataset.id = t.id; d.innerHTML = discFace(t); if (t.id.startsWith('c_')) d.style.setProperty('--c', COLOURS.find(c => 'c_' + c.id === t.id)!.hex); p.discs.appendChild(d); }
    layout();
    a.promptKey = callKey; a.pill.innerHTML = wordsHTML(callKey);
    pose(p.leo, 'leo-ready'); pose(p.stork, prog.level === 3 || prog.level === 5 ? 'stork-ready' : 'stork-sit');
    if (announce) say([announce, callKey], { hl: a.pill });
  }
  function callTarget() {
    const kind = rnd(['colour', 'number', 'side', 'height', 'size'].filter(k => k !== a.lastKind)); a.lastKind = kind;
    const mk = (id: string, [u, v]: [number, number], ok: boolean, r = 0.2): Target => ({ id, u, v, r, ok });
    if (kind === 'colour') { const cs = shuffle(COLOURS).slice(0, 3), want = rnd(cs); targets = cs.map((c, i) => mk('c_' + c.id, TARGET_SPOTS[i], c === want)); callKey = 'fb_c_' + want.id; }
    if (kind === 'number') { const ns = shuffle(Array.from({ length: MAX() }, (_, i) => i + 1)).slice(0, 3), want = rnd(ns); targets = ns.map((n, i) => mk('n_' + n, TARGET_SPOTS[i], n === want)); callKey = 'fb_n_' + want; }
    if (kind === 'side') { const left = Math.random() < 0.5; targets = [mk('star', [-0.6, 0.45], left), mk('star', [0.6, 0.45], !left)]; callKey = left ? 'fb_left' : 'fb_right'; }
    if (kind === 'height') { const high = Math.random() < 0.5; targets = [mk('star', [0, 0.78], high), mk('star', [0, 0.25], !high)]; callKey = high ? 'fb_high' : 'fb_low'; }
    if (kind === 'size') { const big = Math.random() < 0.5, flip = Math.random() < 0.5 ? 1 : -1; targets = [mk('star', [-0.52 * flip, 0.48], big, 0.3), mk('star', [0.58 * flip, 0.48], !big, 0.13)]; callKey = big ? 'fb_big' : 'fb_little'; }
  }
  const discFace = (t: Target) => t.id.startsWith('n_') ? `<b>${t.id.slice(2)}</b>` : t.id === 'star' ? '<b>★</b>' : '';
  function startShootOut() { need = rnd([3, 4, 5, 6, 7, 8, 9, 10].filter(n => n <= Math.min(MAX(), 4 + S.football.cups * 2))); got = 0; keeperEase = 1; }
  const drawBoard = () => { p.board.innerHTML = Array.from({ length: need }, (_, i) => `<img alt="" class="${i < got ? 'lit' : ''}" src="${pic(P('ball'))}">`).join(''); };

  /* ----- Kicking ----- */
  function kick(raw: Spot, power: number) {
    if (phase !== 'ready' || a.locked || !alive(tok)) return;
    const to = steer(raw, rules()), fast = Math.max(0, Math.min(1, power));
    shot = { to, ms: 900 - fast * 380, arc: box.gh * (0.1 + 0.25 * to.v), spin: (to.u >= 0 ? 1 : -1) * (420 + fast * 500) };
    kicks++; a.lastPower = fast; pose(p.leo, 'leo-kick'); sfx.kick(); setPhase('flying');
    if (prog.level === 3 || prog.level === 5) p.stork.classList.add('alert');
  }
  function arrive() {
    const r = judge(shot!.to, rules()); result = r.outcome; setPhase('result');
    const [x, y] = place(shot!.to), page = p.root.getBoundingClientRect();
    if (result === 'goal') {
      p.net.classList.remove('bulge'); void p.net.offsetWidth; p.net.classList.add('bulge');
      p.net.style.transformOrigin = `${(shot!.to.u + 1) * 50}% ${(1 - shot!.to.v) * 100}%`;
      sfx.net(); sfx.crowd(); burst(page.left + x, page.top + y, 34); p.root.classList.add('party');
      pose(p.leo, 'leo-cheer'); pose(p.stork, prog.level === 3 || prog.level === 5 ? rnd(['stork-tangled', 'stork-dive']) : 'stork-sit');
    } else {
      sfx.boing(); pose(p.leo, 'leo-giggle');
      if (result === 'saved') pose(p.stork, 'stork-sit');
      if (result === 'wide' || result === 'post') { pose(p.extra, rnd(['fox-ball', 'bucket'])); p.extra.hidden = false; p.extra.style.left = `${Math.max(12 * box.vm, Math.min(box.w - 12 * box.vm, x))}px`; p.extra.style.top = `${box.ground}px`; }
    }
    settle(result, tok);
  }
  /** Words, stars and levels. The ball comes back on its own clock (RESULT_MS + RETURN_MS), whatever is being said. */
  async function settle(out: Outcome, t: number) {
    const won = out === 'goal', before = prog.level;
    if (won) { S.football.goals++; save(); }
    if (before === 5) {
      if (won) {
        got++; drawBoard();
        if (got >= need) return finish(['n' + got, 'fb_team'], 'fb_trophy', true);
        prog.misses = 0; say(['fb_goal', 'n' + got]); return;
      }
      if (++prog.misses >= 2) { keeperEase = Math.max(0.35, keeperEase - 0.3); prog.misses = 0; }   // easier, and she keeps her goals
      say(out === 'saved' ? 'fb_saved' : 'fb_almost'); return;
    }
    prog = step(prog, won); S.football.level = prog.level; save();
    if (won) {
      a.score++; stars(a);
      if (a.score >= a.goal) return finish(['fb_goal', praise()], 'fivestars', false);
    }
    const mine = kicks, news = prog.level > before ? { 2: 'fb_small', 3: 'fb_keeper', 4: 'fb_targets', 5: 'fb_team' }[prog.level]! : null;
    const line = won ? (prog.level < 4 && Math.random() < 0.3 ? ['fb_goal', a.lastPower > 0.55 ? 'fb_fast' : 'fb_slow'] : ['fb_goal']) : [out === 'saved' ? 'fb_saved' : out === 'post' || out === 'wide' ? rnd(['fb_almost', 'fb_oops']) : 'fb_almost'];
    const whole = await say(line);
    // The next call waits for this line to finish and the ball to be back. If she has already kicked again, that kick's line covers it.
    if (!whole || (!news && prog.level !== 4)) return;
    while (alive(t) && phase !== 'ready' && kicks === mine) await sleep(60);
    if (alive(t) && kicks === mine && !a.locked) say([news, callKey].filter(Boolean) as string[], { hl: a.pill });
  }
  async function finish(words: string[], cheer: string, cup: boolean) {
    a.locked = true; busyRound = true;
    await say(words); if (!alive(tok)) return;
    pose(p.leo, 'leo-trophy'); if (cup) { S.football.cups++; S.football.level = 4; earnEgg(); }   // every cup earns a surprise egg
    showMedal();
    if (!await celebrate(cheer)) return;
    if (cup && eggsReady()) { openEgg('football'); return; }
    need = 0; a.score = 0; stars(a); if (cup) prog = { level: 4, wins: 0, misses: 0 };
    p.root.querySelector('.medal')?.remove();
    busyRound = false; a.locked = false; setUp(null); setPhase('ready'); prompt(a, callKey);
  }
  function showMedal() {
    const kind = badgeFor(S.football.goals); if (!kind) return;
    const m = el('img', 'medal'); m.alt = ''; m.src = pic(P('medal-' + kind)); p.root.appendChild(m);
  }

  /* ----- One loop draws everything ----- */
  function frame(now: number) {
    if (!alive(tok)) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(50, now - seen); seen = now;
    const since = now - at;
    // The stork paces with a slow, even swing, a little faster as she improves, and freezes once a shot arrives.
    if (phase !== 'result') { keeperT += dt * (prog.level === 5 ? 0.0011 : 0.0008 + prog.wins * 0.00025) * keeperEase; keeperU = Math.sin(keeperT) * 0.62; }
    const active = prog.level === 3 || prog.level === 5, edge = box.w - 14 * box.vm;
    // Off duty, the stork watches from beside the goal, or from the grass in front when a tall screen has no room there.
    const beside = box.w / 2 + box.gw / goalSize / 2 + 9 * box.vm, room = beside <= edge, sx = active ? box.gx + keeperU * box.gw / 2 : Math.min(beside, edge);
    p.stork.style.transform = `translate(${sx}px,${box.ground + (active ? 2 : room ? 4 : 24) * box.vm}px) translate(-50%,-100%)`;

    let x = box.bx, y = box.by, scale = 1, turn = 0, shadeY = box.by + box.r * 0.8;
    if (shot && phase !== 'ready') {
      const [tx, ty] = place(shot.to);
      if (phase === 'flying') {
        const t = Math.min(1, since / shot.ms), e = 1 - Math.pow(1 - t, 1.6);
        x = box.bx + (tx - box.bx) * e; y = box.by + (ty - box.by) * e - Math.sin(Math.PI * t) * shot.arc;
        scale = 1 - 0.56 * e; turn = shot.spin * t; shadeY = box.by + box.r * 0.8 + (box.ground - box.by) * e;
        if (t >= 1) arrive();
      } else {
        const t = phase === 'result' ? Math.min(1, since / RESULT_MS) : 1;
        // In: drops down the net. Saved, post or wide: bounces softly away.
        const drop = Math.min(1, t * 1.6), away = result === 'goal' || result === 'wrong' ? 0 : Math.sin(Math.PI * t) * 9 * box.vm;
        x = tx + (result === 'post' ? Math.sign(shot.to.u) * 8 * box.vm * t : 0); y = ty + (box.ground - box.r * 0.4 - ty) * drop * drop - away; scale = 0.44; turn = shot.spin; shadeY = box.ground;
        if (phase === 'result' && t >= 1) { setPhase('back'); p.root.classList.remove('party'); p.extra.hidden = true; if (!busyRound) setUp(null); }
        else if (phase === 'back') {
          const b = Math.min(1, since / RETURN_MS), e = b * b * (3 - 2 * b);
          x += (box.bx - x) * e; y += (box.by - y) * e; scale = 0.44 + 0.56 * e; turn = shot.spin - 540 * e; shadeY += (box.by + box.r * 0.8 - shadeY) * e;
          if (b >= 1) { shot = null; p.stork.classList.remove('alert'); setPhase('ready'); }
        }
      }
    }
    p.ball.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scale(${scale})`;
    p.ball.style.width = p.ball.style.height = `${box.r * 2}px`;
    p.ballImg.style.transform = `rotate(${turn}deg)`;
    p.shadow.style.transform = `translate(${x}px,${shadeY}px) translate(-50%,-50%) scale(${scale})`;
    p.shadow.style.width = `${box.r * 1.9}px`;
  }

  /* ----- The finger. The app's usual tap needs a still finger, so the pitch listens for itself. ----- */
  let f: { id: number; x: number; y: number; t: number; onBall: boolean; trail: [number, number, number][] } | null = null;
  const down = new Set<number>();
  const here = (e: PointerEvent): [number, number] => { const r = p.root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  p.root.addEventListener('pointerdown', e => {
    down.add(e.pointerId);
    if (down.size > 1 || isRejected(e)) { f = null; return; }              // a second finger or a palm: no shot from any of them
    const [x, y] = here(e); f = { id: e.pointerId, x, y, t: when(e), onBall: Math.hypot(x - box.bx, y - box.by) < box.r * 2.4, trail: [[x, y, performance.now()]] };
  });
  p.root.addEventListener('pointermove', e => {
    if (!f || e.pointerId !== f.id) return;
    if (isRejected(e)) { f = null; return; }
    const [x, y] = here(e), now = performance.now(); f.trail.push([x, y, now]); f.trail = f.trail.filter(s => now - s[2] < 140);
    // Little ones push without letting go, so a long push kicks too.
    if (f.onBall && Math.hypot(x - f.x, y - f.y) > 22 * box.vm) flick(f, x, y);
  });
  const lift = (e: PointerEvent) => {
    down.delete(e.pointerId);
    const g = f; if (!g || e.pointerId !== g.id) return;
    if (e.type === 'pointercancel' || isRejected(e)) { f = null; return; }
    const [x, y] = here(e), far = Math.hypot(x - g.x, y - g.y);
    if (far > 5 * box.vm) { if (g.onBall) flick(g, x, y); else f = null; return; }
    f = null; if (isQuiet(g.t, when(e))) return;
    const u = (x - box.gx) / (box.gw / 2), v = (box.ground - y) / (box.gh * 0.86);
    if (g.onBall) kick({ u: -(box.gx - box.bx) / (box.gw / 2) * 0.2, v: 0.35 }, 0.3);               // tapping the ball: a gentle kick at the goal
    else if (Math.abs(u) < 1.25 && v > -0.35 && v < 1.35) kick({ u: Math.max(-0.84, Math.min(0.84, u)), v: Math.max(0.1, Math.min(0.85, v)) }, 0.45);
  };
  addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
  function flick(g: NonNullable<typeof f>, x: number, y: number) {
    f = null; if (isQuiet(g.t)) return;
    const [ox, oy, ot] = g.trail[0], ms = Math.max(16, performance.now() - ot), speed = Math.hypot(x - ox, y - oy) / box.vm / ms;
    const s = aim(x - g.x, y - g.y, box.by - box.ground, box.gw / 2, box.gx - box.bx, speed, box.gh * 0.86);
    if (s) kick(s, speed / 0.45);
  }

  const watch = new ResizeObserver(layout); watch.observe(p.root);
  a.stop = () => { cancelAnimationFrame(raf); watch.disconnect(); removeEventListener('pointerup', lift); removeEventListener('pointercancel', lift); a.prog.style.visibility = ''; };
  a.repeat = () => say(callKey, { hl: a.pill });
  a.test = { get phase() { return phase; }, get level() { return prog.level; }, set level(n: number) { prog = { level: n, wins: 0, misses: 0 }; need = 0; setUp(null); }, get box() { return box; }, get targets() { return targets; }, get need() { return need; }, get got() { return got; }, get keeperU() { return keeperU; }, get result() { return result; }, get kicks() { return kicks; }, place };

  sfx.whistle(); setPhase('ready'); setUp(null); prompt(a, callKey);
  raf = requestAnimationFrame(frame);
}
