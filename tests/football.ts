// Football: the rules on their own, then real flicks, taps, palms and a whole shoot-out in the built app.
// Usage: node tests/football.ts     (needs a build in dist/)
import { join } from 'node:path';
import type { Page } from 'playwright';
import { SHOTS, VIEWPORTS, launch, openApp, serve } from './lib.ts';
import { aim, badgeFor, judge, steer, step, type Rules, type Target } from '../src/activities/sport/shot.ts';

const fails: string[] = []; let checks = 0;
const ok = (c: unknown, what: string) => { checks++; if (!c) fails.push(what); };

/* ---------- Rules ---------- */
const open1: Rules = { level: 1, targets: [], keeper: null };
ok(aim(0, 50, 300, 200, 0, 0.3) === null, 'a flick down the pitch is not a shot');
ok(aim(100, -5, 300, 200, 0, 0.3) === null, 'a sideways flick is not a shot');
ok(Math.abs(aim(0, -80, 300, 200, 0, 0.3)!.u) < 1e-9, 'a straight flick goes straight');
ok(aim(20, -80, 300, 200, 0, 0.3)!.u > 0 && aim(-20, -80, 300, 200, 0, 0.3)!.u < 0, 'left goes left and right goes right');
ok(aim(0, -80, 300, 200, 0, 0.6)!.v > aim(0, -80, 300, 200, 0, 0.1)!.v, 'a faster flick goes higher');
{ const v = aim(0, -80, 200, 300, 0, 0.3, 250)!.v; ok(Math.abs(aim(180, -(200 + v * 250), 200, 300, 0, 0.3, 250)!.u - 0.6) < 1e-9, 'a flick straight at something high in the goal goes to it'); }
ok(judge(steer({ u: 1.5, v: 0.3 }, open1), open1).outcome === 'goal', 'level 1 steers a near miss in');
ok(judge(steer({ u: 4, v: 0.3 }, open1), open1).outcome === 'wide', 'a wild kick can still miss');
ok(judge({ u: 0.1, v: 0.3 }, { level: 3, targets: [], keeper: { u: 0, reach: 0.24 } }).outcome === 'saved', 'the stork saves a shot straight at them');
ok(judge({ u: 0.7, v: 0.3 }, { level: 3, targets: [], keeper: { u: 0, reach: 0.24 } }).outcome === 'goal', 'a shot past the stork scores');
const two: Target[] = [{ id: 'a', u: -0.6, v: 0.5, r: 0.2, ok: true }, { id: 'b', u: 0.6, v: 0.5, r: 0.2, ok: false }];
ok(judge(steer({ u: -0.4, v: 0.4 }, { level: 4, targets: two, keeper: null }), { level: 4, targets: two, keeper: null }).outcome === 'goal', 'near the called target counts');
ok(judge(steer({ u: 0.6, v: 0.5 }, { level: 4, targets: two, keeper: null }), { level: 4, targets: two, keeper: null }).outcome === 'wrong', 'the other target does not');
let pr = { level: 1, wins: 0, misses: 0 };
for (let i = 0; i < 3; i++) pr = step(pr, true); ok(pr.level === 2, 'three in a row moves up');
pr = step(step(pr, false), false); ok(pr.level === 1, 'two misses make it easier');
pr = step(step(pr, false), false); ok(pr.level === 1, 'never below level 1');
ok(badgeFor(9) === '' && badgeFor(10) === 'bronze' && badgeFor(30) === 'silver' && badgeFor(75) === 'gold', 'badges');

/* ---------- The real game ---------- */
const { url, server } = await serve(4179);
const b = await launch();
const T = `__app.ACTS.football.test`;
type Touch = [type: string, x: number, y: number, id?: number, size?: number];
/** Touches at pitch positions, sent through the same listeners a finger uses. */
const touch = (p: Page, list: Touch[], gap = 16) => p.evaluate(async ([evs, ms]) => {
  const root = document.querySelector('.pitch')!, r = root.getBoundingClientRect();
  for (const [t, x, y, id = 5, size = 20] of evs as Touch[]) {
    root.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: id, isPrimary: id === 5, pointerType: 'touch', clientX: r.left + x, clientY: r.top + y, width: size, height: size }));
    if (ms) await new Promise(res => setTimeout(res, ms as number));
  }
}, [list, gap] as const);
const st = (p: Page) => p.evaluate(`(()=>{const t=${T};return{phase:t.phase,level:t.level,box:t.box,need:t.need,got:t.got,result:t.result,kicks:t.kicks,targets:t.targets,goals:__app.S.football.goals,cheers:window.__cheers||0,score:__app.ACTS.football.score}})()`) as Promise<any>;
const ready = (p: Page) => p.waitForFunction(`__app.current==='egg'||${T}.phase==='ready'&&!__app.ACTS.football.locked`, null, { timeout: 8000 });
const open = async (w: number, h: number) => {
  const o = await openApp(b, url, w, h, { touch: true });
  await o.p.evaluate(() => { const w = window as any, A = w.__app; w.__said = []; w.__cheers = 0; A.S.max = '10'; A.hooks.say = async (k: string[]) => { w.__said.push(k.join('+')); return true; }; A.hooks.preload = async () => {}; A.hooks.celebrate = async () => { w.__cheers++; return true; }; });
  await o.p.evaluate(`__app.go('football')`); await o.p.waitForTimeout(700);
  return o;
};
const flick = (p: Page, box: any, dx: number, dy: number) => touch(p, [['pointerdown', box.bx, box.by], ...[1, 2, 3, 4].map(i => ['pointermove', box.bx + dx * i / 4, box.by + dy * i / 4] as Touch), ['pointerup', box.bx + dx, box.by + dy]]);
/** Tap a place in the goal once the ball is ready; returns what happened. */
const shoot = async (p: Page, spot: string) => { await ready(p); const [x, y] = await p.evaluate(`${T}.place(${spot})`) as [number, number]; const s = await st(p); await touch(p, [['pointerdown', x, y], ['pointerup', x, y]], 0); const now = await st(p);
  if (now.kicks !== s.kicks + 1) throw new Error('a tap in the goal did not kick: ' + JSON.stringify({ spot, x, y, s, now }));
  await ready(p); return { ...s, ...await st(p), targets: s.targets }; };
const errsOf = (e: string[]) => e.filter(x => !/Failed to load resource.*404/.test(x));   // lines not voiced yet

async function controls() {
  const { ctx, p, errs } = await open(1180, 820);
  let s = await st(p); const vm = s.box.vm;
  ok(s.level === 1 && s.phase === 'ready', 'starts at level 1, ready');
  const quietNow = async (what: string) => { await p.waitForTimeout(120); const n = await st(p); ok(n.phase === 'ready' && n.goals === s.goals, what); };
  await flick(p, s.box, 0, 18 * vm); await quietNow('flicking down does nothing');
  await touch(p, [['pointerdown', s.box.bx, s.box.by, 5, 300], ['pointermove', s.box.bx, s.box.by - 30 * vm, 5, 300], ['pointerup', s.box.bx, s.box.by - 30 * vm, 5, 300]]); await quietNow('a palm does nothing');
  await touch(p, [['pointerdown', s.box.bx, s.box.by, 5], ['pointerdown', s.box.bx + 60, s.box.by, 6], ['pointermove', s.box.bx, s.box.by - 30 * vm, 5], ['pointerup', s.box.bx, s.box.by - 30 * vm, 5], ['pointerup', s.box.bx + 60, s.box.by, 6]]); await quietNow('two fingers do nothing');
  await touch(p, [['pointerdown', 10, s.box.h - 10], ['pointerup', 10, s.box.h - 10]]); await quietNow('tapping the grass does nothing');
  const t0 = await p.evaluate(() => performance.now());
  await flick(p, s.box, 0, -16 * vm); await p.waitForTimeout(60);
  ok((await st(p)).phase === 'flying', 'a flick kicks the ball');
  await p.waitForFunction(`${T}.phase==='result'`); await p.screenshot({ path: join(SHOTS, 'football-goal.png') }); await ready(p);
  const took = await p.evaluate(() => performance.now()) - t0; ok(took < 2600, `the ball is back in time (${Math.round(took)} ms including the flick)`);
  ok((await st(p)).goals === 1, 'and it was a goal');
  await flick(p, s.box, 6 * vm, -26 * vm); await p.waitForTimeout(40); await ready(p); ok((await st(p)).goals === 2, 'a long push that never lets go also scores');
  // A real mouse, the way a grown-up would try it.
  const r = await p.locator('.pitch').boundingBox(); await p.mouse.move(r!.x + s.box.bx, r!.y + s.box.by); await p.mouse.down(); await p.mouse.move(r!.x + s.box.bx - 20, r!.y + s.box.by - 14 * vm, { steps: 5 }); await p.mouse.up();
  await p.waitForTimeout(60); await ready(p); s = await st(p);
  ok(s.goals === 3 && s.level === 2, `a mouse flick scores and three goals reach level 2 (goals ${s.goals}, level ${s.level})`);
  ok(await p.evaluate(() => JSON.parse(localStorage.getItem('leokadia')!).football.level) === 2, 'the level is saved');
  await flick(p, s.box, 0, -16 * vm); await p.evaluate(`__app.go('home')`); await p.waitForTimeout(400);   // leaving mid-flight
  ok(await p.evaluate(`__app.current`) === 'home', 'she can leave while the ball is flying');
  await p.waitForTimeout(2000); ok(!await p.evaluate(() => !!document.querySelector('.pitch')), 'the pitch is let go afterwards');
  fails.push(...errsOf(errs)); await ctx.close();
}
async function levels() {
  const { ctx, p, errs } = await open(1180, 820);
  await p.evaluate(`${T}.level=2`); ok((await shoot(p, '{u:0,v:0.3}')).result === 'goal', 'level 2: scores in the small goal');
  await p.evaluate(`${T}.level=3`); let saves = 0, goals = 0;
  for (const spot of ['{u:__app.ACTS.football.test.keeperU>0?-0.8:0.8,v:0.4}', '{u:__app.ACTS.football.test.keeperU>0?-0.8:0.8,v:0.4}']) (await shoot(p, spot)).result === 'goal' ? goals++ : saves++;
  ok(goals === 2, `level 3: kicking away from the stork scores (${goals} goals, ${saves} saves)`);
  await p.evaluate(`${T}.level=4`);
  let s = await st(p); ok(s.targets.length >= 2 && s.targets.filter((t: Target) => t.ok).length === 1, 'level 4: one called target');
  s = await shoot(p, `${T}.targets.find(t=>!t.ok)`); ok(s.result === 'wrong', 'level 4: the wrong target is not a goal');
  const same = await st(p); ok(JSON.stringify(same.targets) === JSON.stringify(s.targets), 'level 4: the same call comes again after a miss');
  await p.screenshot({ path: join(SHOTS, 'football-targets.png') });
  s = await shoot(p, `${T}.targets.find(t=>t.ok)`); ok(s.result === 'goal', 'level 4: the called target scores');
  await p.waitForTimeout(200); ok(/^fb_(c|n)_|^fb_(left|right|high|low|big|little)$/.test(await p.evaluate(`window.__said.at(-1)`) as string), 'level 4: the next call is spoken');
  await p.evaluate(`${T}.level=5`); s = await st(p); ok(s.need >= 3 && s.need <= 10, `level 5: asks for a number within the grown-ups' maximum (${s.need})`);
  await p.screenshot({ path: join(SHOTS, 'football-shootout.png') });
  const before = s.cheers; let kicks = 0;
  while ((await st(p)).cheers === before && kicks++ < 25) await shoot(p, `{u:${T}.keeperU>0?-0.8:0.8,v:0.4}`);
  ok((await st(p)).cheers === before + 1, `level 5: the shoot-out ends in a trophy (${kicks} kicks for ${s.need})`);
  ok(await p.evaluate(`__app.S.football.cups`) === 1, 'the cup is saved');
  ok(await p.evaluate(`__app.current`) === 'egg' && await p.evaluate(`__app.S.eggs.waiting`) === 1, 'the first cup earns a surprise egg, and it opens');
  fails.push(...errsOf(errs)); await ctx.close();
}
async function sizes(views: [number, number][]) {
  for (const [w, h] of views) {
    const { ctx, p, errs } = await open(w, h);
    for (const level of [1, 2, 4, 5]) {
      await p.evaluate(`${T}.level=${level}`); await p.waitForTimeout(120);
      const bad = await p.evaluate(() => {
        const out: string[] = [], R = (s: string) => document.querySelector(s)!.getBoundingClientRect(), head = R('#football .bar').bottom;
        for (const s of ['.goalbox', '.ball', '.leo', '.stork', '.scoreboard:not([hidden])', ...[...document.querySelectorAll('.disc')].map((_, i) => `.disc:nth-child(${i + 1})`)]) {
          if (!document.querySelector(s)) continue; const r = R(s);
          if (r.left < -2 || r.right > innerWidth + 2 || r.top < -2 || r.bottom > innerHeight + 2) out.push(`${s} off screen [${[r.left, r.top, r.right, r.bottom].map(Math.round)}]`);
          if (s !== '.leo' && r.top < head - 2) out.push(`${s} under the header (${Math.round(r.top)} < ${Math.round(head)})`);
        }
        if (R('.ball').width < 64) out.push('ball smaller than 64 px'); if (R('.goalbox').bottom > R('.ball').top + 4) out.push('ball starts inside the goal');
        return out;
      });
      checks++; for (const x of bad) fails.push(`${w}x${h} level ${level}: ${x}`);
    }
    fails.push(...errsOf(errs)); await ctx.close();
  }
}
await Promise.all([controls(), levels(), sizes([...VIEWPORTS.slice(0, 5), [1180, 820]]), sizes([...VIEWPORTS.slice(5), [820, 1180]])]);
await b.close(); await server.close();
if (fails.length) { console.log(`FAIL ${fails.length} of ${checks}\n  ` + fails.join('\n  ')); process.exit(1); }
console.log(`PASS football: ${checks} checks`);
