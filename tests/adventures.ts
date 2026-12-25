// Pirates, the ocean, gems and Kind hearts, played from beginning to end with real pointer input.
// Usage: node tests/adventures.ts [pirate|ocean|gems|kind]     (needs a build that contains the pictures; DIST=<folder> to test another build)
import { join } from 'node:path';
import type { Page } from 'playwright';
import { SHOTS, TAP_JS, launch, openApp, serve } from './lib.ts';
import { FISH, ISLES } from '../src/content/sea-words.ts';
import { GEMS, TAPS } from '../src/content/gem-words.ts';
import { DEEDS } from '../src/content/kind-words.ts';

const only = process.argv[2], fails: string[] = []; let checks = 0;
const ok = (c: unknown, what: string) => { checks++; if (!c) fails.push(what); return !!c; };
const { url, server } = await serve(4210 + ['pirate', 'ocean', 'gems', 'kind'].indexOf(only)), b = await launch();
const saved = (p: Page) => p.evaluate(`JSON.parse(localStorage.leokadia)`) as Promise<any>;

/** One game on one screen, with the tools every part below needs. */
async function open(game: string, w: number, h: number, set: string) {
  const { ctx, p, errs } = await openApp(b, url, w, h, { touch: true }), at = `${game} ${w}x${h}`;
  await p.evaluate(TAP_JS);
  await p.evaluate(() => { const A = (window as any).__app; A.hooks.say = async () => { await new Promise(r => setTimeout(r, 60)); return true; }; A.hooks.preload = async () => {}; A.hooks.celebrate = async () => true; });
  ok(await p.evaluate(`!!document.querySelector('.t-${game}')`), at + ': on Home');
  await p.evaluate(`{const S=__app.S;${set};__app.save()}`);
  const g = {
    p, w, h, at, errs,
    T: () => p.evaluate(`JSON.parse(JSON.stringify(__app.ACTS.${game}.test||{}))`) as Promise<any>,
    until: (js: string, ms = 12000) => p.waitForFunction(js.replace(/\bT\b/g, `__app.ACTS.${game}.test`), null, { timeout: ms }).then(() => true, () => false),
    is: async (name: string, extra = '') => { if (!await g.until(`T?.game==='${name}'${extra}`)) throw new Error(`never came to "${name}": ${JSON.stringify(await g.T())}`); await p.waitForTimeout(560); },
    tap: (sel: string) => p.evaluate(`__tap('.stage.on ${sel}')`),
    box: (sel: string) => p.evaluate(s => { const r = document.querySelector('.stage.on ' + s)!.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, sel),
    shot: (n: string) => p.screenshot({ path: join(SHOTS, `adv-${game}-${w}-${n}.png`) }),
    drag: async (from: string, to: string) => { const s = await g.box(from), t = await g.box(to); await p.mouse.move(s.x + s.w / 2, s.y + s.h / 2); await p.mouse.down(); await p.mouse.move(t.x + t.w / 2, t.y + t.h / 2, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(140); },
    sweep: async (sel: string, over: () => Promise<boolean>) => {
      const r = await g.box(sel), gap = 12 * Math.min(w, h) / 100, rows = Math.max(1, Math.ceil(r.h / gap)); await p.mouse.move(r.x + r.w * 0.12, r.y + r.h * 0.12); await p.mouse.down();
      for (let k = 0; k < rows * 3 && !await over(); k++) { const y = r.y + (k % rows + 0.5) * r.h / rows; await p.mouse.move(r.x + r.w * (k % 2 ? 0.96 : 0.04), y); await p.mouse.move(r.x + r.w * (k % 2 ? 0.04 : 0.96), y, { steps: 10 }); }
      await p.mouse.up();
    },
    /** Off the screen, under the header, too small for her, or two buttons on top of each other. */
    note: async (tag: string, sels: string[]) => {
      checks++; fails.push(...await p.evaluate(({ sels, tag }) => {
        const out: string[] = [], head = document.querySelector('.stage.on .pill')!.getBoundingClientRect().bottom, vm = Math.min(innerWidth, innerHeight) / 100, seen: [string, DOMRect][] = [];
        for (const s of sels) { const found = document.querySelectorAll<HTMLElement>('.stage.on ' + s); if (!found.length) out.push(`${tag}: no ${s}`); for (const e of found) {
          const r = e.getBoundingClientRect(); if (!r.width || getComputedStyle(e).visibility === 'hidden') continue;
          if (r.left < -3 || r.right > innerWidth + 3 || r.top < head - 3 || r.bottom > innerHeight + 3) out.push(`${tag}: ${s} [${[r.left, r.top, r.right, r.bottom].map(Math.round)}] header ${Math.round(head)} in ${innerWidth}x${innerHeight}`);
          if (e.tagName === 'BUTTON' && Math.min(r.width, r.height) < vm * 8.9) out.push(`${tag}: ${s} too small (${Math.round(r.width)}x${Math.round(r.height)})`);
          for (const [t, q] of seen) if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 4 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 4) out.push(`${tag}: ${s} overlaps ${t}`);
          seen.push([s, r]);
        } }
        return [...new Set(out)];
      }, { sels, tag: `${at} ${tag}` }));
    },
    /** After a reward an egg may open: go back to the game. */
    again: async () => { await p.waitForTimeout(900); if (await p.evaluate(`__app.current`) !== game) { await p.evaluate(`__app.go('${game}')`); await p.waitForTimeout(700); } },
    ask: async () => {
      await g.tap('.dntool.ask'); for (let r = 0; r < 4; r++) {
        await g.is('ask', `&&T.round===${r}&&!__app.ACTS.${game}.locked`); const t = await g.T(); await g.note('question ' + t.choices, ['.dnpick', '.dntool']); if (!r) await g.shot('ask');
        if (r === 1) { await g.tap(`.dnpick:not([data-pick="${t.want}"])`); await p.waitForTimeout(450); ok((await g.T()).round === 1, at + ': a wrong answer waits'); }
        await g.tap(`[data-pick="${t.want}"]`); await p.waitForTimeout(250);
      }
    },
    end: async () => {
      await p.evaluate(`__app.go('home')`); await p.waitForTimeout(1900); ok(await p.evaluate(`!document.querySelector('.dino.${game}')`), at + ': let go when she leaves');
      fails.push(...errs.filter(x => !/Failed to load resource.*404/.test(x)).map(x => at + ' ' + x)); await ctx.close();
    },
  };
  await p.evaluate(`__app.go('${game}')`); return g;
}

/* ---------- Pirates: islands number `from` to `to` ---------- */
async function pirate(w: number, h: number, from: number, to: number) {
  const g = await open('pirate', w, h, `S.pirate.isles=${JSON.stringify(ISLES.slice(0, from).map(i => i.id))}`), { p, at } = g;
  for (let i = from; i < to; i++) {
    const isle = ISLES[i], tag = isle.id; await g.is('map'); ok((await g.T()).next === isle.id, `${at} ${tag}: comes next`); await g.note(tag + ' sea', ['.prisle']); if (i === from) await g.shot('map');
    await g.tap(`[data-isle="${isle.id}"]`); await g.is('steps'); await g.note(tag + ' footprints', ['.prfoot', '.dntool']); if (i === from || i === to - 1) await g.shot('steps' + i);
    const n = (await g.T()).of; ok(n === isle.steps, `${at} ${tag}: ${n} footprints`); await g.tap('[data-step="3"]'); ok((await g.T()).done === 0, `${at} ${tag}: the third footprint waits its turn`); await p.waitForTimeout(150);
    for (let k = 1; k <= n; k++) { await g.tap(`[data-step="${k}"]`); await p.waitForTimeout(90); }
    await g.is('dig'); await g.note(tag + ' sand', ['.dnpit', '.dntool']); if (i === from) await g.shot('dig'); await g.sweep('.dnsand', async () => p.evaluate(`!!document.querySelector('.stage.on .prburied.out')||__app.ACTS.pirate.test.game!=='dig'`) as Promise<boolean>);
    await g.is('lock'); await g.note(tag + ' chest', ['.prchest', '.dnfood', '.dntool']); if (i === from || i === to - 1) await g.shot('lock' + i); const want = (await g.T()).want;
    ok(await p.evaluate(`document.querySelectorAll('.stage.on .dnfood').length`) === isle.keys, `${at} ${tag}: ${isle.keys} keys`);
    await g.tap(`.dnfood:not([data-key="${want}"])`); await p.waitForTimeout(500); ok(!(await g.T()).open, `${at} ${tag}: the wrong key does not fit`); await g.drag(`[data-key="${want}"]`, '.prchest'); ok((await g.T()).open, `${at} ${tag}: the right key opens it`);
    await p.waitForTimeout(450); await g.tap('.prchest'); await g.is('treasure'); if (i === from) await g.shot('treasure'); await p.waitForTimeout(1200); await g.again(); ok((await saved(p)).pirate.isles.includes(isle.id), `${at} ${tag}: saved`);
  }
  if (to >= 2) {
    await g.is('map'); await g.note('sea with the monkey', ['.dntool']); await g.tap('.dntool.ask');
    for (let r = 0; r < 3; r++) {
      await g.is('coins', `&&T.round===${r}`); await g.note('coins', ['.prcoin', '.dntool']); if (!r) await g.shot('coins'); const n = (await g.T()).want;
      for (let k = 0; k < n; k++) { if (k % 2) await g.tap('.prcoin:not(.gone)'); else await g.drag('.prcoin:not(.gone)', '.prmonkey'); await p.waitForTimeout(60); } ok(await g.until(`T.given===${n}||T.round!==${r}||T.game==='map'`, 3000), `${at}: ${n} coins counted`);
    }
    await g.is('map'); ok((await saved(p)).pirate.level === 2, at + ': counts further next time');
  }
  await g.end();
}

/* ---------- The ocean ---------- */
async function ocean(w: number, h: number, from: number, to: number) {
  const g = await open('ocean', w, h, `S.ocean.met=${JSON.stringify(FISH.slice(0, from).map(f => f.id))}`), { p, at } = g; await g.is('dive'); await g.note('water', ['.dntool']); await g.shot('dive');
  // Steering with a finger: the submarine goes down.
  if (from === FISH.length) { const y0 = (await g.T()).y; await p.mouse.move(w * 0.45, h * 0.9); await p.mouse.down(); await p.waitForTimeout(6500); await p.mouse.up(); const y1 = (await g.T()).y; ok(y1 > y0 + 0.9, `${at}: dives (${y0} to ${y1})`); await p.waitForTimeout(600); await g.shot('deep'); }
  for (let i = from; i < to; i++) {
    const f = FISH[i]; await g.is('dive'); await g.tap('.dntool.chip'); if (i === from || f.zone === 2) { await p.waitForTimeout(700); await g.shot('way-' + f.id); }
    await g.is('meet'); const got = (await g.T()).fish; ok(got === f.id, `${at}: the arrow leads to ${f.id}, met ${got}`); await g.note(f.id, ['.dnbig', '.dntool']); if (i < from + 2) await g.shot('meet-' + f.id); await p.waitForTimeout(1500); await g.again(); ok((await saved(p)).ocean.met.includes(f.id), `${at} ${f.id}: saved`);
  }
  await g.is('dive'); await g.tap('.dntool.clean'); await g.is('clean'); await g.note('rubbish', ['.sebit', '.senet', '.dntool']); await g.shot('clean');
  for (let k = 0; k < 5; k++) { if (k % 2) await g.tap('.sebit:not(.gone)'); else await g.drag('.sebit:not(.gone)', '.senet'); await p.waitForTimeout(250); } ok((await g.T()).done === 5, at + ': five things in the net');
  await p.waitForTimeout(1900); await g.shot('thanks'); await g.is('dive'); ok((await saved(p)).ocean.clean === 1, at + ': the clean sea is remembered');
  if (to >= 3) { await g.ask(); await g.is('dive'); }
  await g.end();
}

/* ---------- Gems ---------- */
async function gems(w: number, h: number, from: number, to: number) {
  const g = await open('gems', w, h, `S.gems.found=${JSON.stringify(GEMS.slice(0, from).map(x => x.id))}`), { p, at } = g;
  for (let i = from; i < to; i++) {
    const id = GEMS[i].id; await g.is('shelf'); ok((await g.T()).next === id, `${at} ${id}: comes next`); await g.note(id + ' shelf', ['.gmslot', '.dntool']); if (i === from) await g.shot('shelf' + i);
    await g.tap('.dntool.dig'); await g.is('dig'); await g.note(id + ' sand', ['.dnpit', '.dntool']); if (i === from) await g.shot('dig'); await g.sweep('.dnsand', async () => p.evaluate(`!!document.querySelector('.stage.on .prburied.out')||__app.ACTS.gems.test.game!=='dig'`) as Promise<boolean>);
    await g.is('crack'); await g.note(id + ' hammer', ['.gmrock', '.dntool']); if (i === from) await g.shot('crack'); for (let k = 0; k < TAPS; k++) { await g.tap('.gmrock'); await p.waitForTimeout(170); }
    await g.is('polish'); await g.note(id + ' rubbing', ['.gmstone', '.dntool']); if (i === from) await g.shot('polish'); await g.sweep('.gmstone', async () => (await g.T()).game !== 'polish' || (await g.T()).shine >= 1);
    await g.is('meet'); await g.note(id, ['.gmstone', '.dntool']); if (i < from + 2) await g.shot('meet-' + id); await p.waitForTimeout(1500); await g.again(); ok((await saved(p)).gems.found.includes(id), `${at} ${id}: saved`);
  }
  await g.is('shelf'); await g.shot('shelf-end'); if (to >= 3) { await g.ask(); await g.is('shelf'); }
  if (to === GEMS.length) ok(!await p.evaluate(`!!document.querySelector('.stage.on .dntool.dig')`), at + ': nothing left to dig');
  await g.end();
}

/* ---------- Kind hearts ---------- */
async function kind(w: number, h: number, from: number, to: number) {
  const g = await open('kind', w, h, `S.kind=${JSON.stringify(DEEDS.slice(0, from).map(d => d.id))}`), { p, at } = g;
  for (let i = from; i < to; i++) {
    const id = DEEDS[i].id; await g.is('garden'); ok((await g.T()).next === id, `${at} ${id}: comes next`); await g.note(id + ' garden', ['.khplant']); if (i === from) await g.shot('garden' + i);
    await g.tap(`[data-deed="${id}"]`); await g.is('story'); await g.note(id + ' story', ['.khpage', '.khpick', '.dntool']); if (i === from) await g.shot('story');
    await g.tap('[data-pick="other"]'); await p.waitForTimeout(500); ok((await g.T()).game === 'story' && !((await saved(p)).kind || []).includes(id), `${at} ${id}: the other picture changes nothing`);
    await g.tap('[data-pick="kind"]'); await g.is('deed'); await g.note(id + ' deed', ['.khpage']); if (i === from) await g.shot('deed'); await p.waitForTimeout(3300); await g.again(); ok((await saved(p)).kind.includes(id), `${at} ${id}: saved`);
  }
  await g.is('garden'); await g.shot('garden-end'); const s = await saved(p); ok(s.eggs.waiting === (from < 6 && to >= 6 ? 1 : 0) + (to === 12 ? 1 : 0), `${at}: eggs ${s.eggs.waiting}`); await g.end();
}

const L = [1180, 820], U = [820, 1180], l = [844, 390], u = [390, 844], F = FISH.length, G = GEMS.length;
const all: [string, (w: number, h: number, a: number, z: number) => Promise<void>, number[], number, number][] = [
  ['pirate', pirate, L, 0, 3], ['pirate', pirate, L, 3, 6], ['pirate', pirate, U, 0, 2], ['pirate', pirate, U, 4, 6], ['pirate', pirate, l, 4, 6], ['pirate', pirate, u, 4, 6],
  ['ocean', ocean, L, 0, 5], ['ocean', ocean, L, 5, F], ['ocean', ocean, U, 0, 3], ['ocean', ocean, U, F, F], ['ocean', ocean, l, 6, F], ['ocean', ocean, u, F, F],
  ['gems', gems, L, 0, 5], ['gems', gems, L, 8, G], ['gems', gems, U, 0, 2], ['gems', gems, U, 10, G], ['gems', gems, l, 10, G], ['gems', gems, u, 10, G],
  ['kind', kind, L, 0, 6], ['kind', kind, L, 6, 12], ['kind', kind, U, 0, 2], ['kind', kind, U, 10, 12], ['kind', kind, l, 10, 12], ['kind', kind, u, 10, 12],
];
const queue = all.filter(j => !only || j[0] === only);
await Promise.all([1, 2, 3, 4, 5, 6].map(async () => { for (let j = queue.shift(); j; j = queue.shift()) await j[1](j[2][0], j[2][1], j[3], j[4]).catch(e => fails.push(`${j![0]} ${j![2]} ${j![3]}: ${String(e).slice(0, 300)}`)); }));
await b.close(); await server.close();
if (fails.length) { console.log(`FAIL ${fails.length} of ${checks}\n  ` + fails.slice(0, 60).join('\n  ')); process.exit(1); }
console.log(`PASS adventures ${only || ''}: ${checks} checks`);
