/* The scenes of the short film: real play, one after another.
     node tools/film/scenes.ts <folder> <ffmpeg.exe> <scene>          intro, animals, find, space, football, cook, egg, end */
import { mkdirSync } from 'node:fs';
import { BOTH, film, type Film } from './rig.ts';

const [out, ffmpeg, which] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const silent = '!__app.isSpeaking()', go = (f: Film, id: string) => f.p.evaluate(i => { void (window as any).__app.go(i); }, id);
/** Fly the search scene's camera smoothly from where it is. */
async function glide(f: Film, x: number, y: number, s: number, seconds: number) {
  const a = await f.p.evaluate(() => { const q = (window as any).__findSharp(); return q ? { x: q.x + q.w / 2, y: q.y + q.h / 2, s: innerWidth / q.w } : null; }) as { x: number; y: number; s: number }; f.hide();
  await f.run(seconds, k => { const e = k * k * k * (k * (k * 6 - 15) + 10); return f.p.evaluate(([x, y, s]) => { void (window as any).__findFly(x, y, s); }, [a.x + (x - a.x) * e, a.y + (y - a.y) * e, a.s * (s / a.s) ** e]); });
  await f.run(0.45);
}
/** With two languages nobody touches anything until the second one has been said. */
const polite = async (f: Film) => { if (BOTH) { await f.run(0.25); await f.until(silent, 16); } };
const thing = (f: Film, k: string) => f.p.evaluate(k => (window as any).__findThings().find((t: any) => t.k === k), k) as Promise<{ x: number; y: number }>;

/** From the world map to Egypt, and on to the pyramids. */
async function egypt(f: Film) {
  await f.run(1.7); await f.until(silent, 16);
  await f.tap('.ekland[data-land="eg"]', 0.7); f.hide(); await f.until(`__app.ACTS.encyk.test.page==='country'`, 9); await f.run(1.0); await f.until(silent, 16);
  await f.tap('.ekcard[data-tile="places"]', 0.6); f.hide(); await f.run(0.6); await f.until(silent, 16); await f.run(0.3);
}

const SCENES: Record<string, { saved?: object; play: (f: Film) => Promise<void> }> = {
  intro: { saved: { introDay: '' }, play: async f => {
    await f.skip(1); await f.roll(); await f.run(0.5); await f.tap('#goBtn', 0.7); f.hide();
    await f.until(`__app.current==='home'&&!document.querySelector('.intro')&&__app.isSpeaking()`, 12); await f.until(silent, 16); await f.run(0.25);
    await f.tap('[data-game="encyk"]', 0.6); f.hide(); await f.until(`__app.current==='encyk'`, 5); await egypt(f);
  } },
  find: { play: async f => {
    await go(f, 'findmap'); await f.skip(3.2); if (BOTH) await f.until(silent, 16); await f.roll(); await f.run(0.25);
    await f.tap('.fl-page', 0.6); f.hide(); await f.until(`__app.current==='findscene'&&!!window.__findSharp&&!!window.__findSharp()&&window.__findSharp().w<3300`, 10); await f.run(0.5);
    for (const [k, s] of [['item:dragon', 1.4], ['leokadia', 1.7]] as const) {
      const t = await thing(f, k); await glide(f, t.x, t.y - 20, s, k === 'leokadia' ? 1.6 : 1.15);
      await f.tap([960, 540 + 20 * s], 0.45); f.hide(); await f.run(0.3); await f.until(silent, 16); await f.run(k === 'leokadia' ? 1.1 : 0.15);
    }
  } },
  animals: { play: async f => {
    await go(f, 'encyk'); await f.until(`__app.current==='encyk'`, 20); await f.skip(2.5); await f.tap('.ekland[data-land="eg"]', 0.1); await f.until(`__app.ACTS.encyk.test.page==='country'`, 9); await f.skip(3); await f.tap('.ekcard[data-tile="animals"]', 0.1); await f.run(0.5);
    await f.until(silent, 16); await f.tap('.eknext', 0.3); f.hide(); await f.roll();      // the camel comes first, then the fox
    await f.run(0.8); await f.until(silent, 16); await f.run(0.3);
    if (!await f.p.evaluate(`__app.ACTS.encyk.test.item==='eg-fennec'`)) throw new Error('that is not the fox');
  } },
  space: { saved: { space: { stamps: ['sun', 'mercury', 'venus'], stars: [], trips: 0 } }, play: async f => {
    await go(f, 'space'); await f.until(`__app.current==='space'`, 20); await f.skip(0.4); await f.until(silent, 16); await f.skip(0.4); await f.roll(); await f.run(0.2);
    for (let i = 0; i < 3; i++) { await f.tap('.sprocket.up', i ? 0.12 : 0.5); if (i < 2) { await f.run(0.3); await f.until(silent, 16); } } f.hide();
    await f.until(`__app.ACTS.space.test.game==='map'`, 9); await f.run(0.8); await f.until(silent, 16);
    await f.p.evaluate(() => { (window as any).__app.S.space.stamps.push('moon'); });      // no stamp this time: straight to the fun
    await f.tap('.spball[data-stop="moon"]', 0.5); f.hide(); await f.until(`__app.ACTS.space.test.game==='stop'`, 9); await f.until(`__said.includes('sp_f_moon')`, 9); await f.run(0.3); await f.until(silent, 14);
    await f.tap('.spleo', 0.45); f.hide(); await f.run(1.75); await f.tap('.spalien', 0.45); await f.run(0.75);
  } },
  football: { play: async f => {
    await go(f, 'football'); await f.until(`__app.current==='football'`, 15); await f.until(`__app.ACTS.football.test&&__app.ACTS.football.test.phase==='ready'`, 12); await f.skip(0.6); await f.until(silent, 16); await f.roll(); await f.run(0.2);
    for (const u of [0.45, -0.5]) {
      await f.until(`__app.ACTS.football.test.phase==='ready'`, 9); await polite(f);
      const at = await f.p.evaluate(u => { const t = (window as any).__app.ACTS.football.test, r = document.querySelector('.pitch')!.getBoundingClientRect(), [x, y] = t.place({ u, v: 0.55 }); return [r.left + x, r.top + y] as [number, number]; }, u);
      await f.tap(at, 0.45); f.hide(); await f.run(1.9);
    }
    await f.until(silent, 16);
  } },
  cook: { play: async f => {
    await go(f, 'cook'); await f.until(`__app.current==='cook'`, 15); await f.skip(0.6); await f.p.evaluate(() => { document.querySelector<HTMLElement>('[data-dish="sandwich"]')!.id = 'pickdish'; }); await f.until(silent, 16);
    await f.tap('#pickdish', 0.45); await f.until(`__app.ACTS.cook.test.recipe==='sandwich'&&!!__app.ACTS.cook.test.want`, 9); await f.run(0.9);
    for (const [n, food] of ['ham', 'grated-cheese', 'cucumber', 'lettuce'].entries()) { await f.until(`__app.ACTS.cook.test.want==='${food}'`, 6); if (n === 2) { await f.until(silent, 16); await f.roll(); await f.run(0.1); } else if (n) { await f.run(0.15); await polite(f); } await f.drag(`.kfood[data-food="${food}"]`, '.kpot', 0.5); await f.run(0.55); }
    f.hide(); await f.until(`__app.ACTS.cook.test.step==='show'`, 9); await f.run(1.0); await f.until(silent, 16);
  } },
  egg: { saved: { eggs: { waiting: 1, opened: 0, toys: [] } }, play: async f => {
    await go(f, 'egg'); await f.until(`__app.current==='egg'`, 15); await f.skip(0.7); await f.until(silent, 16); await f.roll(); await f.run(0.15);
    for (let i = 0; i < 4; i++) { await f.tap('.eggbtn', i ? 0.08 : 0.4); await f.run(0.16); } await f.run(0.3); await polite(f);
    for (let i = 0; i < 3; i++) { await f.tap('.eggbtn', 0.08); await f.run(0.3); } await f.run(0.9); await polite(f);
    for (let i = 0; i < 2; i++) { await f.tap('.eggbtn', 0.08); await f.run(0.35); } await f.run(0.75);
    for (let i = 0; i < 3; i++) {
      const s = await f.p.evaluate(i => { const e = document.querySelectorAll<HTMLElement>('.toypiece')[i], at = [[50, 25], [22, 75], [78, 75]][i], n = document.querySelector('.toynest')!.getBoundingClientRect(), q = new DOMPoint((at[0] / 100 - 0.5) * n.width, (at[1] / 100 - 0.5) * n.height).matrixTransform(new DOMMatrix(getComputedStyle(e).transform)); return [n.left + n.width / 2 + q.x, n.top + n.height / 2 + q.y] as [number, number]; }, i);
      if (i === 2) await polite(f); await f.tap(s, 0.35); await f.run(0.3);
    }
    f.hide(); await f.until(`__app.ACTS.egg.test.step==='done'`, 5); await f.run(1.2); await f.until(silent, 16);
  } },
  end: { play: async f => {
    await f.p.evaluate(() => {
      const c = ['#f2594b', '#f08a2c', '#ffc83d', '#6bbf59', '#5bb8e8', '#7b5ea7', '#e2789f', '#f2594b', '#f08a2c', '#ffc83d'], word = (w: string, n: number) => [...w].map((ch, i) => `<span style="--c:${c[(i + n) % c.length]};--d:${0.25 + (i + n) * 0.045}s">${ch}</span>`).join('');
      const e = document.createElement('div'); e.id = 'filmend'; e.innerHTML = `<style>#filmend{position:fixed;left:0;top:0;width:100%;height:100%;z-index:9999;overflow:hidden;font-family:Fredoka,sans-serif;font-weight:700;text-align:center}#filmend .bg{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;animation:fz 7s linear both}
        @keyframes fz{from{transform:scale(1)}to{transform:scale(1.05)}}@keyframes fb{0%{transform:translateY(-420px) rotate(-18deg);opacity:0}55%{transform:translateY(18px) rotate(3deg);opacity:1}75%{transform:translateY(-10px)}100%{transform:none;opacity:1}}@keyframes fu{0%{transform:translateY(620px)}70%{transform:translateY(-22px)}100%{transform:none}}@keyframes fj{0%,100%{transform:none}50%{transform:translateY(-20px) rotate(1.5deg)}}
        #filmend h1{position:absolute;left:0;right:0;top:92px;margin:0;font-size:176px;line-height:1.02;letter-spacing:2px}#filmend h1 span{display:inline-block;color:var(--c);-webkit-text-stroke:16px #3b2a25;paint-order:stroke fill;animation:fb .75s ease-out var(--d) both}
        #filmend .p{position:absolute;bottom:var(--b);left:var(--x);height:var(--h);animation:fu .7s ease-out var(--d) both}#filmend .p img{height:100%;display:block;animation:fj 1s ease-in-out var(--j) infinite}
        #filmend small{position:absolute;right:26px;bottom:16px;font-size:21px;font-weight:600;color:#3b2a25;background:rgba(255,250,240,.82);border-radius:14px;padding:5px 14px}</style>
        <img class="bg" alt="" src="/film-art/screens/words-meadow.webp"><h1>${word('Leokadia’s', 0)}<br>${word('Playroom', 4)}</h1>`
        + ([['cook/babcia-bear', 250, 400, 0.55], ['toy/astronaut-bear', 560, 300, 0.7], ['leokadia/jumping', 790, 520, 0.4], ['space/alien', 1140, 280, 0.75], ['space/dog', 1455, 340, 0.6]] as const).map(([p, x, h, d], i) => `<div class="p" style="--x:${x}px;--h:${h}px;--d:${d}s;--b:${i === 2 ? 40 : 60}px"><img alt="" style="--j:${i * 0.17}s" src="/film-art/${p}.webp"></div>`).join('') + '<small>Pyramids photo: Ricardo Liberato, CC BY-SA 2.0 · Fox photo: Drew Avery, CC BY 2.0</small>';
      document.body.appendChild(e); return Promise.all([...e.querySelectorAll('img')].map(i => i.decode())).then(() => 1);
    });
    await f.roll(); await f.run(BOTH ? 6.4 : 4.6);
  } },
};
const s = SCENES[which]; if (!s) throw new Error('which scene? ' + Object.keys(SCENES).join(', '));
await film(which, out, ffmpeg, 4310 + Object.keys(SCENES).indexOf(which) * 3, s.play, { saved: s.saved }); process.exit(0);
