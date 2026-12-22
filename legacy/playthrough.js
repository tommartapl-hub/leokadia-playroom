const { chromium } = require('playwright');
const W = +process.argv[2] || 1920, H = +process.argv[3] || 1080, tag = process.argv[4] || 'land';
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: W, height: H } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/ERR_TUNNEL|fonts/.test(m.text()) && errs.push(m.text()));
  await p.goto('file://' + require('path').resolve(__dirname, '../app/dist/leokadias-playroom.html') + ''); await p.waitForTimeout(800);
  // Instrument: any speech cut short without a tap or navigation in the previous 200 ms is a sync fault.
  await p.evaluate(() => {
    window.__last = 0; window.__faults = []; window.__said = [];
    addEventListener('pointerdown', () => __last = performance.now(), true);
    const g0 = go; window.go = (...a) => { __last = performance.now(); return g0(...a); }; document.addEventListener('click', () => __last = performance.now(), true);
    const h0 = hush; window.hush = () => { if (resolveCurrent && performance.now() - __last > 200) __faults.push({ at: Math.round(performance.now()), screen: current }); return h0(); };
    const s0 = say; window.say = (k, o) => { __said.push([current, [].concat(k).join('+')]); return s0(k, o); };
  });
  await p.click('#goBtn', { force: true }); await p.waitForTimeout(2500);
  await p.screenshot({ path: `${require('path').resolve(__dirname, '../screenshots')}/${tag}-home.png` });
  const tap = sel => p.evaluate(s => { const e = typeof s === 'string' ? document.querySelector(s) : s; e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); e.click && 0; }, sel);
  const settle = async () => { await p.waitForFunction(() => !resolveCurrent && (!currentAct || !currentAct.locked), null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(300); };
  const acts = ['count', 'find', 'howmany', 'train', 'bubbles', 'animals', 'vehicles', 'body', 'food', 'opposites', 'colours', 'shapes', 'paint', 'memory', 'family'];
  for (const id of acts) {
    await p.evaluate(i => go(i), id); await p.waitForTimeout(1500);
    if (id === 'count') { for (let i = 0; i < 7; i++) { await p.evaluate(i => document.querySelectorAll('#count .cell')[i].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), i); await p.waitForTimeout(120); } await p.waitForTimeout(900); }
    if (id === 'find') { await settle(); await p.evaluate(() => [...document.querySelectorAll('#find .bubble')].find(b => +b.textContent === ACTS.find.target).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await p.waitForTimeout(400); }
    if (id === 'howmany') { await settle(); await p.evaluate(() => document.querySelectorAll('#howmany .thing')[0].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await p.waitForTimeout(600); }
    if (id === 'train') { await p.waitForTimeout(800); for (let i = 0; i < 3; i++) { await p.evaluate(() => document.querySelector('#train .queue button').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await p.waitForTimeout(500); } }
    if (id === 'bubbles') { await settle(); await p.evaluate(() => [...document.querySelectorAll('#bubbles .soap')].find(b => b.textContent === '1').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await p.waitForTimeout(500); }
    if (id === 'animals') { await p.evaluate(() => document.querySelector('#animals [data-m="find"]').click()); await p.waitForTimeout(1200); }
    if (id === 'colours') await p.waitForTimeout(3500);
    if (id === 'paint') await p.evaluate(() => { const c = document.querySelector('#paint canvas'), r = c.getBoundingClientRect(); const ev = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { bubbles: true, clientX: r.left + x, clientY: r.top + y, pointerId: 1 })); ev('pointerdown', 100, 100); for (let i = 0; i < 40; i++) ev('pointermove', 100 + i * 18, 100 + Math.sin(i / 4) * 80 + i * 4); ev('pointerup', 0, 0); });
    if (id === 'memory') { await settle(); await p.evaluate(() => document.querySelectorAll('#memory .mcard')[0].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await p.waitForTimeout(700); }
    await p.screenshot({ path: `${require('path').resolve(__dirname, '../screenshots')}/${tag}-${id}.png` });
  }
  // Sync run: answer 3 rounds correctly in several games, never tapping during speech, and check nothing got cut off.
  const correct = {
    find: () => [...document.querySelectorAll('#find .bubble')].find(b => +b.textContent === ACTS.find.target),
    shapes: () => [...document.querySelectorAll('#shapes .piece')].find(b => b.getAttribute('aria-label') === ACTS.shapes.target.en),
    opposites: () => [...document.querySelectorAll('#opposites .sizecard')].find(b => (b.style.getPropertyValue('--sz') === '90%') === ACTS.opposites.askBig),
    food: () => [...document.querySelectorAll('#food .food')].find(b => b.getAttribute('aria-label') === ACTS.food.target.food),
    body: () => document.querySelector(`#body [data-part="${ACTS.body.target.id}"]`)
  };
  for (const id of Object.keys(correct)) {
    await p.evaluate(i => go(i), id);
    for (let r = 0; r < 3; r++) {
      await settle();
      const ok = await p.evaluate(f => { const e = eval('(' + f + ')')(); if (!e) return false; e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return true; }, correct[id].toString());
      if (!ok) console.log('no target', id);
      await p.waitForTimeout(200);
    }
    await settle();
  }
  // Celebration: count to 10 quickly and let it finish on its own
  await p.evaluate(() => { S.max = '10'; go('count'); }); await p.waitForTimeout(1500);
  for (let i = 0; i < 10; i++) { await p.evaluate(i => document.querySelectorAll('#count .cell')[i].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), i); await p.waitForTimeout(90); }
  await p.waitForTimeout(5200); await p.screenshot({ path: `${require('path').resolve(__dirname, '../screenshots')}/${tag}-cheer.png` });
  await p.waitForTimeout(6000);
  const res = await p.evaluate(() => ({ faults: __faults, said: __said.length, sample: __said.slice(-12) }));
  await p.evaluate(() => { go('home'); paintSettings(); paintRecorder(); $('sheet').hidden = false; }); await p.waitForTimeout(500);
  await p.screenshot({ path: `${require('path').resolve(__dirname, '../screenshots')}/${tag}-settings.png` });
  console.log(JSON.stringify(res)); console.log('errors', JSON.stringify(errs));
  await b.close();
})();
