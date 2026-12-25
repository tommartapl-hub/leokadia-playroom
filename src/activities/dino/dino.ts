/* Dinosaurs: a valley with eight heaps of bones. She brushes the sand away, puts the skeleton together, and the dinosaur
   wakes up, says who it is and wants its dinner. The ones she has woken live in the valley, and once there are three
   she can play "Where is...?", which grows from two dinosaurs to five as she gets better. No timer, nothing to lose. */
import { DINOS, type Dino } from '../../content/dino-words';
import { carry } from '../../core/carry';
import { centre, el, esc, rnd, shuffle, sleep } from '../../core/dom';
import { burst } from '../../core/fx';
import { onTap } from '../../core/input';
import { act, dug, sandpit, scene as playScene } from '../../core/playscene';
import { dropPics, hasPics, holdPics, pic } from '../../core/pictures';
import { activity, alive, celebrate, currentAct, miss, prompt, type Act } from '../../core/screens';
import { S, label, save } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';
import { earnEgg, eggsReady, openEgg } from '../eggs/basket';

const P = (n: string) => pic('dino/' + n), SILLY = 'stickers/cake';
export const DINO_PICS = [...['valley', 'pit', 'mound', 'fern', 'meat', 'fish', 'tile', ...DINOS.flatMap(d => [d.id, d.id + '-bones'])].map(n => 'dino/' + n), SILLY];
const woken = (d: Dino) => S.dino.woken.includes(d.id);
const ASK_FROM = 3;       // dinosaurs she needs before "Where is...?" opens

activity({
  id: 'dino', key: 'dn_title', art: 'dino/tile', a: '#d8edc2', b: '#6bbf59', s: '#3f7a35', noStars: true,
  keys: () => ['dn_valley', 'dn_visit', 'dn_dig', 'dn_build', 'dn_wake', 'dn_feed', 'dn_fern', 'dn_meat', 'dn_fish', 'dn_no', 'dn_found', 'dn_all', 'dn_know', 'n1', 'n2', 'n3', 'n4', 'n5',
    ...DINOS.flatMap(d => ['dn_n_' + d.id, 'dn_f_' + d.id, 'dn_w_' + d.id])],
  ready: () => hasPics(DINO_PICS),
  prepare: async () => { await holdPics('dino', DINO_PICS); await measure(); },
  leave() { this.stop?.(); this.stop = undefined; dropPics('dino'); setTimeout(() => { if (currentAct !== this) this.play.innerHTML = ''; }, 1500); },
  start(tok: number) { valley(this, tok); },
});

const scene = (a: Act, cls: string, bg = 'valley') => playScene(a, 'dino', cls, P(bg));
function backButton(a: Act, tok: number, root: HTMLElement) {
  const b = el('button', 'dntool back', `<img alt="" src="${P('tile')}">`); b.setAttribute('aria-label', 'Back to the valley');
  onTap(b, () => { if (a.locked) return; sfx.whoosh(); valley(a, tok); }); root.appendChild(b);
}
const roar = (d: Dino) => sfx.roar(d.deep);
/** Width over height of every skeleton. They are cut to their own shape, so no piece is ever empty. */
const shape: Record<string, number> = {};
const measure = () => Promise.all(DINOS.map(async d => { if (shape[d.id] || !P(d.id + '-bones')) return; const i = new Image(); i.src = P(d.id + '-bones'); await i.decode().catch(() => {}); if (i.naturalHeight) shape[d.id] = i.naturalWidth / i.naturalHeight; }));
interface Cut { n: number; r: number; tall: boolean }
/** Three pieces at first, then four and five. A long skeleton is cut into upright slices, a tall one into bands; never so thin that she can't hold them. */
function cutUp(d: Dino): Cut {
  const r = shape[d.id] || 1.5, want = S.dino.woken.length < 3 ? 3 : S.dino.woken.length < 6 ? 4 : 5, tall = r < 1.15;
  return { r, tall, n: tall ? 3 : Math.max(3, Math.min(want, Math.floor(33 * r / 9.5))) };
}
const cutVars = (e: HTMLElement, c: Cut) => { e.style.setProperty('--n', String(c.n)); e.style.setProperty('--r', c.r.toFixed(3)); e.classList.toggle('tall', c.tall); };
/** Piece number i of a skeleton. */
const slice = (d: Dino, i: number) => `<span class="dnbit" style="--i:${i}"><img alt="" draggable="false" src="${P(d.id + '-bones')}"></span>`;

/* ---------- The valley ---------- */
function valley(a: Act, tok: number) {
  const { root } = scene(a, 'valley'), next = DINOS.find(d => !woken(d)), herd = el('div', 'dnherd'); root.appendChild(herd);
  a.test = { game: 'valley', next: next?.id || '' };
  DINOS.forEach((d, i) => {
    const up = woken(d), b = el('button', 'dnspot' + (up ? ' up' : '') + (d === next ? ' next' : ''), `<img alt="" src="${P(up ? d.id : 'mound')}">${up ? `<span class="sign">${esc(label('dn_n_' + d.id)[0])}</span>` : ''}`);
    b.style.setProperty('--size', String(up ? d.size : 0.72)); b.style.setProperty('--d', i * 0.4 + 's'); b.dataset.dino = d.id; b.setAttribute('aria-label', up ? d.name[0] : 'A heap of bones');
    onTap(b, () => { const [x, y] = centre(b); burst(x, y, 16); if (up) { roar(d); meet(a, tok, d); } else { sfx.swish(); dig(a, tok, d); } });
    herd.appendChild(b);
  });
  if (S.dino.woken.length >= ASK_FROM) {
    const q = el('button', 'dntool ask', '<b>?</b>'); q.setAttribute('aria-label', 'Where is the dinosaur?'); onTap(q, () => { sfx.chime(); ask(a, tok, 0); }); root.appendChild(q);
  }
  prompt(a, next ? 'dn_valley' : 'dn_visit');
}

/* ---------- Digging ---------- */
/** Middle of each hiding place, in percent of the pit. */
const HOLES: [number, number][] = [[20, 28], [78, 30], [49, 72], [18, 76], [82, 75]];

function dig(a: Act, tok: number, d: Dino) {
  const { root, off } = scene(a, 'dig', 'pit'), cut = cutUp(d), n = cut.n, pit = el('div', 'dnpit'), tray = el('div', 'dntray');
  cutVars(root, cut); const order = shuffle(HOLES.slice(0, n).map((_, i) => i));
  const bones = HOLES.slice(0, n).map(([x, y], i) => {
    const e = el('div', 'dnbone', slice(d, order[i])); e.style.cssText = `left:${x}%;top:${y}%;--turn:${[-14, 11, 7, 16, -9][i]}deg`; pit.appendChild(e);
    return { e, seen: new Set<number>(), out: false };
  });
  root.append(pit, tray); backButton(a, tok, root);
  a.test = { game: 'dig', dino: d.id, found: 0, of: n };

  let found = 0;
  off.push(sandpit(pit, () => found < n, (x, y, r) => { for (const b of bones) if (!b.out && dug(b.e, b.seen, x, y, r)) void lift(b); }));
  const lift = async (b: typeof bones[number]) => {
    b.out = true; found++; a.test.found = found; const mine = found, [x, y] = centre(b.e); b.e.classList.add('out'); burst(x, y, 22); sfx.pop();
    tray.insertAdjacentHTML('beforeend', b.e.innerHTML); act(tray.lastElementChild!, 'land');
    if (mine < n) { say('n' + mine); return; }
    a.locked = true; await Promise.all([say('n' + mine), sleep(900)]); if (alive(tok) && root.isConnected) build(a, tok, d, cut);
  };
  prompt(a, 'dn_dig');
}

/* ---------- Putting the bones together ---------- */
function build(a: Act, tok: number, d: Dino, cut: Cut) {
  const { root } = scene(a, 'build', 'pit'), wrap = el('div', 'dnbuild', `<div class="dnframe"><img class="ghost" alt="" src="${P(d.id + '-bones')}"></div><div class="dnpieces"></div>`), frame = wrap.querySelector<HTMLElement>('.dnframe')!, pile = wrap.querySelector<HTMLElement>('.dnpieces')!;
  const n = cut.n; cutVars(root, cut); root.appendChild(wrap); backButton(a, tok, root); let done = 0; a.test = { game: 'build', dino: d.id, done, of: n };
  const slots = Array.from({ length: n }, () => { const s = el('div', 'dnslot'); frame.appendChild(s); return s; });
  let order = shuffle(slots.map((_, i) => i)); if (order.every((v, i) => v === i)) order = order.reverse();      // never handed to her already in order
  order.forEach(i => {
    const p = el('button', 'dnpiece', slice(d, i)); p.dataset.piece = String(i); p.setAttribute('aria-label', 'Bones ' + (i + 1)); let put = false;
    carry(p, {
      target: () => slots[i], enabled: () => !put && !a.locked, pick: () => sfx.tap(),
      drop: async () => {
        if (put) return; put = true; done++; a.test.done = done; slots[i].innerHTML = p.innerHTML; p.classList.add('gone'); act(slots[i], 'snap'); sfx.click(); sfx.step(done + 4);
        const [x, y] = centre(slots[i]); burst(x, y, 14, 0.6); if (done < n) return;
        a.locked = true; await sleep(500); if (!alive(tok) || !root.isConnected) return;
        frame.classList.add('shine'); sfx.chime(); await sleep(900); if (alive(tok) && root.isConnected) meet(a, tok, d, true);
      },
    });
    pile.appendChild(p);
  });
  prompt(a, 'dn_build');
}

/* ---------- Awake, and hungry ---------- */
async function meet(a: Act, tok: number, d: Dino, waking = false) {
  const { root } = scene(a, 'meet'), here = () => alive(tok) && root.isConnected;
  const b = el('button', 'dnbig' + (waking ? ' wake' : ''), `<img alt="" src="${P(d.id)}">`); b.style.setProperty('--size', String(Math.max(0.85, d.size))); b.setAttribute('aria-label', d.name[0]);
  onTap(b, () => { if (a.locked) return; act(b, 'roar'); roar(d); }); root.appendChild(b); backButton(a, tok, root);
  a.test = { game: 'meet', dino: d.id, hungry: false }; a.repeat = () => say(['dn_n_' + d.id, 'dn_f_' + d.id], { hl: a.pill });
  if (waking) { roar(d); const [x, y] = centre(b); burst(x, y, 50); await prompt(a, 'dn_wake'); if (!here()) return; }
  await prompt(a, 'dn_n_' + d.id); if (!here()) return; await sleep(200); if (!here()) return;
  await prompt(a, 'dn_f_' + d.id); if (!here()) return; await sleep(300); if (!here()) return;

  // Something it really ate, something it did not, and from the fourth dinosaur a cake. Fish and meat are never offered together: a fish-eater would take either.
  const menu = [d.eats, d.eats === 'fern' ? 'meat' : 'fern', ...(S.dino.woken.length >= 3 ? ['cake'] : [])], table = el('div', 'dntable'); let fed = false;
  for (const m of shuffle(menu)) {
    const f = el('button', 'dnfood', `<img alt="" draggable="false" src="${m === 'cake' ? pic(SILLY) : P(m)}">`); f.dataset.food = m; f.setAttribute('aria-label', m);
    carry(f, {
      target: () => b, enabled: () => !fed && !a.locked, pick: () => sfx.tap(),
      drop: async () => {
        if (fed) return;
        if (m !== d.eats) { act(b, 'shake'); void miss(a, f, ['dn_no']); return; }
        fed = true; a.locked = true; f.classList.add('gone'); act(b, 'eat'); sfx.munch(); const [x, y] = centre(b); burst(x, y, 30);
        await Promise.all([prompt(a, 'dn_' + m), sleep(900)]); if (!here()) return; roar(d); act(b, 'roar');
        const fresh = !woken(d); if (fresh) { S.dino.woken.push(d.id); save(); }
        const count = S.dino.woken.length, all = count === DINOS.length, egg = fresh && (count === 4 || all); if (egg) earnEgg();
        await sleep(900); if (!here()) return;
        if (fresh) { if (!await celebrate(all ? 'dn_all' : 'dn_found')) return; if (egg && eggsReady()) { openEgg('dino'); return; } }
        if (here()) valley(a, tok);
      },
    });
    table.appendChild(f);
  }
  root.appendChild(table); a.test.hungry = true; a.repeat = undefined; prompt(a, 'dn_feed');
}

/* ---------- Where is...? ---------- */
const ROUNDS = 4;
function ask(a: Act, tok: number, round: number, before = '') {
  const { root } = scene(a, 'ask'), mine = DINOS.filter(woken), n = Math.min(mine.length, S.dino.level + 1);
  const want = rnd(mine.filter(d => d.id !== before)), who = shuffle([want, ...shuffle(mine.filter(d => d !== want)).slice(0, n - 1)]), row = el('div', 'dnrow'); let missed = false;
  a.test = { game: 'ask', want: want.id, round, choices: who.length };
  for (const d of who) {
    const b = el('button', 'dnpick', `<img alt="" src="${P(d.id)}">`); b.dataset.pick = d.id; b.setAttribute('aria-label', 'Dinosaur');
    onTap(b, async () => {
      if (a.locked) return;
      if (d !== want) { if (!missed) { missed = true; step(false); } miss(a, b, ['dn_n_' + d.id, 'dn_w_' + want.id]); return; }
      a.locked = true; act(b, 'yes'); roar(d); const [x, y] = centre(b); burst(x, y, 40); if (!missed) step(true);
      await Promise.all([say('dn_n_' + d.id, { hl: a.pill }), sleep(1100)]); if (!alive(tok) || !root.isConnected) return;
      if (round + 1 < ROUNDS) { ask(a, tok, round + 1, d.id); return; }
      if (await celebrate('dn_know') && root.isConnected) valley(a, tok);
    });
    row.appendChild(b);
  }
  row.style.setProperty('--n', String(who.length)); root.appendChild(row); backButton(a, tok, root); prompt(a, 'dn_w_' + want.id);
}
/** Three right first time in a row: one more to choose from. Two rounds with a mistake in a row: one fewer. */
function step(right: boolean) {
  const g = S.dino; g.run = right ? Math.max(0, g.run) + 1 : Math.min(0, g.run) - 1;
  if (g.run >= 3) { g.level = Math.min(4, g.level + 1); g.run = 0; } else if (g.run <= -2) { g.level = Math.max(1, g.level - 1); g.run = 0; }
  save();
}
