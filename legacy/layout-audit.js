// Layout audit: every screen and state at many viewports. Usage: node audit.js 1920x1080 1080x1920 ...
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'screenshots'); fs.mkdirSync(OUT, { recursive: true });
const URL = 'file://' + path.join(__dirname, '..', 'app', 'dist', 'index.html');
const PHOTO = 'data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="#ffb3c1"/><circle cx="200" cy="170" r="90" fill="#f7c3a3"/><rect x="90" y="270" width="220" height="130" rx="60" fill="#6a4dff"/></svg>').toString('base64');

const tapAll = sel => `document.querySelectorAll('${sel}').forEach(e=>e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})))`;
const STATES = [
  ['start', null, 400],
  ['home-numbers', `S.tab='numbers';go('home')`], ['home-words', `S.tab='words';go('home')`], ['home-art', `S.tab='art';go('home')`], ['home-family', `S.tab='family';go('home')`],
  ['count', `S.max='20';go('count')`, 1600],
  ['count-mid', `[...document.querySelectorAll('#count .cell')].slice(0,13).forEach(e=>e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})))`, 900, true],
  ['count-10', `S.max='10';go('count')`, 1600],
  ['find', `S.max='20';go('find')`, 1600],
  ['howmany', `go('howmany')`, 1600],
  ['howmany-tapped', tapAll('#howmany .thing'), 900, true],
  ['train-3', `window.__forceTrain=3;go('train')`, 2200],
  ['train-12', `window.__forceTrain=12;go('train')`, 2200],
  ['train-20', `window.__forceTrain=20;go('train')`, 2200],
  ['train-20-full', `for(let i=0;i<20;i++)document.querySelector('#train .queue button').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))`, 900, true],
  ...[0, 1, 2, 3, 4].map(r => [`bubbles-${[5, 8, 10, 12, 15][r]}`, `S.max='20';ACTS.bubbles.start=function(){this.round=${r};this.next();};go('bubbles')`, 1800]),
  ['animals-listen', `ACTS.animals.mode='listen';go('animals')`, 1600],
  ['animals-spot', `document.querySelector('#animals .card').click()`, 900, true],
  ['animals-find', `$('spot').hidden=true;ACTS.animals.mode='find';go('animals')`, 1600],
  ['vehicles-listen', `ACTS.vehicles.mode='listen';go('vehicles')`, 1600],
  ['vehicles-find', `ACTS.vehicles.mode='find';go('vehicles')`, 1600],
  ['body', `go('body')`, 1600],
  ['food', `go('food')`, 1600],
  ['opposites', `go('opposites')`, 1600],
  ['colours', `go('colours')`, 3200],
  ['shapes', `go('shapes')`, 1600],
  ['paint', `go('paint')`, 1600],
  ['memory-4', `ACTS.memory.start=function(){this.round=0;this.next();};go('memory')`, 1700],
  ['memory-6', `ACTS.memory.start=function(){this.round=1;this.next();};go('memory')`, 1700],
  ['memory-6-up', `document.querySelectorAll('#memory .mcard').forEach(c=>c.classList.add('up'))`, 700, true],
  ['family-empty', `go('family')`, 1600],
  ['family-4', `(async()=>{for(let i=0;i<4;i++)await Photos.put({id:'t'+i,role:['mama','tata','babcia','other'][i],name:i==3?'Ciocia Ania':'',data:'${PHOTO}'});go('family')})()`, 1800],
  ['family-9', `(async()=>{for(let i=4;i<9;i++)await Photos.put({id:'t'+i,role:'dziadek',name:'',data:'${PHOTO}'});go('family')})()`, 1800],
  ['family-spot', `document.querySelector('#family .card').click()`, 900, true],
  ['stickers-p1', `$('spot').hidden=true;S.stickers=40;stickerPage=0;go('stickers')`, 900],
  ['stickers-p2', `stickerPage=1;drawStickers()`, 700, true],
  ['cheer', `go('home');celebrate('count20');0`, 1400],
  ['pause', `go('pause')`, 900],
  ['settings', `go('home');paintSettings();paintFamily();paintRecorder();$('sheet').hidden=false`, 900],
  ['settings-bottom', `document.querySelector('.panel').scrollTop=1e5`, 500, true],
];

const CHECK = () => {
  const W = innerWidth, H = innerHeight, vmin = Math.min(W, H) / 100, fails = [];
  const name = e => (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : (e.className && e.className.baseVal ? '.' + e.className.baseVal : '')) + (e.tagName ? `<${e.tagName.toLowerCase()}>` : '') + (e.textContent && e.textContent.trim().length < 30 ? ` "${e.textContent.trim()}"` : '');
  const sheetOpen = !$('sheet').hidden, spotOpen = !$('spot').hidden, cheerOpen = !$('cheer').hidden;
  const root = sheetOpen ? $('sheet') : spotOpen ? $('spot') : cheerOpen ? $('cheer') : document.querySelector('.stage.on');
  if (!root) return ['no active stage'];
  const visible = e => { const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) return false; const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  const skip = e => e.closest('.skyfield,.twinkle,.lift,.shard,.flyword,.train.away,.hole,.yes');
  const els = [...root.querySelectorAll('button,img,.words>span,.t1,.t2,.lbl,.hint,.loadnote,.track,.tray,.frame,.board,.easel,.wagon,.engine,.queue,.diner,.sizecard,.piece,.food,.soap,.bubble,.numbtn,.card,.mcard,.book,.pill,.progress,.tabs,.tab,.tile,.name,.face,.pager,.modeswitch,.crayon,.rec-cell,.fam-item,.empty-note,.panel,.box,.spotcard,.s3,.readout')].filter(e => visible(e) && !skip(e));
  // 1. outside the viewport
  for (const e of els) {
    const r = e.getBoundingClientRect();
    if (e.closest('.panel') && sheetOpen) continue; // panel scrolls by design
    if (r.left < -2 || r.top < -2 || r.right > W + 2 || r.bottom > H + 2) fails.push(`off-screen ${name(e)} [${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}]`);
  }
  // 2. clipped by an ancestor that hides overflow
  for (const e of els) {
    const r = e.getBoundingClientRect();
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.overflowX !== 'visible' || s.overflowY !== 'visible') {
        if (p.classList.contains('panel') || p.classList.contains('skyfield') || p.classList.contains('mcard') || p.classList.contains('card') || p.classList.contains('spotcard') && e.tagName === 'IMG') break;
        const q = p.getBoundingClientRect();
        if (r.left < q.left - 2 || r.top < q.top - 2 || r.right > q.right + 2 || r.bottom > q.bottom + 2) fails.push(`clipped ${name(e)} inside ${name(p).slice(0, 40)}`);
        break;
      }
    }
  }
  // 3. text overflowing its own box
  for (const e of root.querySelectorAll('.words>span,.t1,.t2,.lbl,.tab,.hint,.s3,.rec-cell .txt,.fam-item span,.btn,.seg button,.stkchip,.pager span')) {
    if (!visible(e)) continue;
    if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') fails.push(`text-overflow ${name(e)} ${e.scrollWidth}>${e.clientWidth}`);
  }
  // 4. overlapping controls / text (not nested)
  const solid = els.filter(e => e.matches('button,.words>span,.t1,.hint,.lbl,.pill,.tabs,.progress img,.track,.queue,.board,.diner,.sizecard,.book,.pager,.modeswitch,.easel,.name,.face,.tray,.frame,.readout .big,.readout .say,.box,.spotcard') && !e.closest('.panel'));
  for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) {
    const a = solid[i], b = solid[j];
    if (a.contains(b) || b.contains(a)) continue;
    if (a.closest('.mcard') && b.closest('.mcard') && a.closest('.mcard') === b.closest('.mcard')) continue;
    const r = a.getBoundingClientRect(), q = b.getBoundingClientRect();
    const ox = Math.min(r.right, q.right) - Math.max(r.left, q.left), oy = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top);
    if (ox > 3 && oy > 3) fails.push(`overlap ${name(a).slice(0, 50)} × ${name(b).slice(0, 50)} (${Math.round(ox)}×${Math.round(oy)})`);
  }
  // 5. child touch targets
  if (!sheetOpen) for (const e of root.querySelectorAll('button')) {
    if (!visible(e) || skip(e) || e.closest('.modeswitch,.homefoot,.pager,.holdbtn') || e.classList.contains('clearbtn') || e.classList.contains('holdbtn')) continue;
    const r = e.getBoundingClientRect();
    if (Math.min(r.width, r.height) < 9 * vmin) fails.push(`small-target ${name(e).slice(0, 50)} ${Math.round(r.width)}×${Math.round(r.height)} (<9vmin=${Math.round(9 * vmin)})`);
  }
  // 6. scrolling
  const st = document.querySelector('.stage.on');
  if (st && st.scrollHeight > st.clientHeight + 2) fails.push(`stage scrolls vertically ${st.scrollHeight}>${st.clientHeight}`);
  if (st && st.scrollWidth > st.clientWidth + 2) fails.push(`stage scrolls sideways ${st.scrollWidth}>${st.clientWidth}`);
  const tabs = document.querySelector('.stage.on .tabs'); if (tabs && tabs.scrollWidth > tabs.clientWidth + 2) fails.push('tabs need sideways scrolling');
  return [...new Set(fails)];
};

(async () => {
  const views = process.argv.slice(2).map(v => v.split('x').map(Number));
  const b = await chromium.launch();
  const report = {};
  for (const [w, h] of views) {
    const vp = `${w}x${h}`;
    const ctx = await b.newContext({ viewport: { width: w, height: h } }); const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL); await p.waitForTimeout(600);
    await p.evaluate(() => { window.say = async () => true; window.preload = async () => {}; window.celebrate = (orig => k => { const c = $('cheer'); $('cheerBox').innerHTML = `<div class="words">${wordsHTML(k)}</div><div class="stk">${img(STICKERS[0])}</div>`; c.hidden = false; return new Promise(() => {}); })(); });
    await p.click('#goBtn', { force: true }).catch(() => {});
    await p.waitForTimeout(300);
    for (const [id, js, wait = 1200, keep] of STATES) {
      if (id === 'start') { await p.evaluate(() => { document.querySelectorAll('.stage').forEach(s => s.classList.toggle('on', s.id === 'start')); }); }
      else { if (!keep) await p.evaluate(() => { $('sheet').hidden = true; $('cheer').hidden = true; $('spot').hidden = true; }); await p.evaluate(js); }
      await p.waitForTimeout(wait);
      await p.evaluate(() => document.getAnimations().forEach(an => { try { const t = an.effect && an.effect.getTiming(); if (t && t.iterations !== Infinity) an.finish(); } catch (e) {} }));
      await p.waitForTimeout(150);
      const fails = await p.evaluate(CHECK);
      if (fails.length) report[`${vp} ${id}`] = fails;
      await p.screenshot({ path: path.join(OUT, `${vp}-${id}.png`) });
    }
    if (errs.length) report[`${vp} errors`] = errs;
    await ctx.close();
  }
  await b.close();
  const file = path.join(OUT, `report-${views.map(v => v.join('x')).join('_')}.json`);
  fs.writeFileSync(file, JSON.stringify(report, null, 1));
  console.log(Object.keys(report).length + ' failing states;', Object.values(report).reduce((n, f) => n + f.length, 0) + ' failures');
})();
