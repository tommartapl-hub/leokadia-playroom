/* Pirates: six islands on a wide sea. She sails to one, follows the numbered footprints, digs in the sand, finds the key that fits
   the shape on the chest, and there is the treasure. With two treasures the monkey comes to count coins. Nothing can be lost. */
import { COINS, ISLES, KEYS, type Isle } from '../../content/sea-words';
import { carry } from '../../core/carry';
import { centre, el, esc, rnd, shuffle, sleep } from '../../core/dom';
import { burst } from '../../core/fx';
import { onTap } from '../../core/input';
import { dropPics, hasPics, holdPics, pic } from '../../core/pictures';
import { act, dug, sandpit, scene as playScene } from '../../core/playscene';
import { activity, alive, celebrate, currentAct, miss, prompt, type Act } from '../../core/screens';
import { S, label, save } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';
import { earnEgg, eggsReady, openEgg } from '../eggs/basket';

const P = (n: string) => pic('pirate/' + n);
export const PIRATE_PICS = ['sea', 'beach', 'leo', 'leo-spy', 'ship', 'monkey', 'chest', 'chest-open', 'coin', 'tile', ...KEYS.map(k => 'key-' + k.id), ...ISLES.flatMap(i => ['isle-' + i.id, 't-' + i.prize])].map(n => 'pirate/' + n);
const found = (i: Isle) => S.pirate.isles.includes(i.id);
const MONKEY_FROM = 2;      // treasures she needs before the monkey comes

activity({
  id: 'pirate', key: 'pr_title', art: 'pirate/tile', a: '#a5e4e8', b: '#2f9fb0', s: '#1d6b78', noStars: true,
  keys: () => ['pr_sail', 'pr_steps', 'pr_dig', 'pr_no', 'pr_open', 'pr_found', 'pr_all', 'pr_thanks', 'pr_count', ...Array.from({ length: 10 }, (_, i) => 'n' + (i + 1)), ...KEYS.map(k => 'pr_k_' + k.id),
    ...ISLES.flatMap(i => ['pr_i_' + i.id, 'pr_t_' + i.prize]), ...Array.from({ length: COINS - 1 }, (_, i) => 'pr_c_' + (i + 2))],
  ready: () => hasPics(PIRATE_PICS),
  prepare: () => holdPics('pirate', PIRATE_PICS),
  leave() { this.stop?.(); this.stop = undefined; dropPics('pirate'); setTimeout(() => { if (currentAct !== this) this.play.innerHTML = ''; }, 1500); },
  start(tok: number) { this.at = ISLES.find(i => !found(i))?.id || ISLES[0].id; map(this, tok); },
});
const scene = (a: Act, cls: string, bg: string) => playScene(a, 'pirate', cls, P(bg));
function backButton(a: Act, tok: number, root: HTMLElement) {
  const b = el('button', 'dntool back', `<img alt="" src="${P('ship')}">`); b.setAttribute('aria-label', 'Back to the sea');
  onTap(b, () => { if (a.locked) return; sfx.whoosh(); map(a, tok); }); root.appendChild(b);
}

/* ---------- The sea ---------- */
function map(a: Act, tok: number) {
  const { root, off } = scene(a, 'map', 'sea'), next = ISLES.find(i => !found(i)), herd = el('div', 'princes'), ship = el('img', 'prship'); ship.alt = ''; ship.src = P('ship')!; a.test = { game: 'map', next: next?.id || '' };
  const moor = (id: string) => {      // the ship waits beside the island's left shore
    const b = herd.querySelector<HTMLElement>(`[data-isle="${id}"]`), r = root.getBoundingClientRect(); if (!b) return; const q = b.getBoundingClientRect(), w = ship.offsetWidth;
    ship.style.left = Math.max(2, Math.min(r.width - w - 2, q.left - r.left - w * 0.3)) + 'px'; ship.style.top = q.top - r.top + q.height * 0.42 + 'px';
  };
  ISLES.forEach((i, n) => {
    const b = el('button', 'prisle' + (i === next ? ' next' : ''), `<img class="isle" alt="" src="${P('isle-' + i.id)}">${found(i) ? `<img class="got" alt="" src="${P('t-' + i.prize)}">` : ''}<span class="sign">${esc(label('pr_i_' + i.id)[0])}</span>`);
    b.dataset.isle = i.id; b.style.setProperty('--d', n * 0.5 + 's'); b.setAttribute('aria-label', i.name[0]);
    onTap(b, async () => {
      if (a.locked) return; a.locked = true; sfx.splash(); const from = ship.offsetLeft; ship.classList.add('sails'); moor(i.id); ship.classList.toggle('left', parseFloat(ship.style.left) < from - 2); a.at = i.id;
      await Promise.all([say('pr_i_' + i.id, { hl: b }), sleep(1700)]); if (alive(tok) && root.isConnected) steps(a, tok, i);
    });
    herd.appendChild(b);
  });
  root.append(herd, ship); const see = new ResizeObserver(() => { ship.classList.remove('sails'); moor(a.at); }); see.observe(herd); off.push(() => see.disconnect());
  if (S.pirate.isles.length >= MONKEY_FROM) { const m = el('button', 'dntool ask', `<img alt="" src="${P('monkey')}">`); m.setAttribute('aria-label', 'Count coins with the monkey'); onTap(m, () => { if (a.locked) return; sfx.chime(); coins(a, tok, 0); }); root.appendChild(m); }
  prompt(a, 'pr_sail');
}

/* ---------- The footprints: numbers in order ---------- */
const PRINT = '<svg viewBox="0 0 60 80" aria-hidden="true"><path d="M30 3C46 3 53 17 51 33c-1 9-5 13-5 19H14c0-6-4-10-5-19C7 17 14 3 30 3Z" fill="#b9824a"/><path d="M15 58h30c1 12-5 19-15 19S14 70 15 58Z" fill="#b9824a"/></svg>';
function steps(a: Act, tok: number, isle: Isle) {
  const { root, off } = scene(a, 'steps', 'beach'), path = el('div', 'prpath'), n = isle.steps, leo = el('img', 'prleo'); leo.alt = ''; leo.src = P('leo-spy')!; let done = 0; a.test = { game: 'steps', done, of: n };
  const spots: HTMLElement[] = [el('i', 'prstart')];
  for (let k = 1; k <= n; k++) {
    const b = el('button', 'prfoot', `${PRINT}<b>${k}</b>`); b.dataset.step = String(k); b.setAttribute('aria-label', String(k)); spots.push(b);
    onTap(b, async () => {
      if (a.locked || k <= done) return; if (k !== done + 1) { sfx.boing(); act(b, 'no'); act(spots[done + 1], 'look'); say('n' + (done + 1)); return; }
      done = k; a.test.done = done; b.classList.add('been'); spots[k + 1]?.classList.add('next'); sfx.step(k + 4); stand(); const mine = say('n' + k); if (k < n) return;
      a.locked = true; await Promise.all([mine, sleep(900)]); if (alive(tok) && root.isConnected) dig(a, tok, isle);
    });
  }
  path.append(...spots, leo); root.appendChild(path); spots[1].classList.add('next'); backButton(a, tok, root);
  let at: [number, number][] = [];
  const stand = () => { const [x, y] = at[done]; leo.style.left = x + '%'; leo.style.top = y + '%'; };
  const lay = () => {      // a winding path: to and fro in rows, whatever the screen's shape
    const wide = path.clientWidth > path.clientHeight, cols = Math.min(wide ? 6 : 3, n + 1), rows = Math.ceil((n + 1) / cols);
    at = spots.map((_, i) => { const r = Math.floor(i / cols), c = r % 2 ? cols - 1 - i % cols : i % cols; return [(c + 0.5) / cols * 100, (r + 0.5 + (cols > 1 ? (i % 2 ? 0.13 : -0.13) : 0)) / rows * 100]; });
    spots.forEach((s, i) => { s.style.left = at[i][0] + '%'; s.style.top = at[i][1] + '%'; }); stand();
  };
  const see = new ResizeObserver(lay); see.observe(path); lay(); off.push(() => see.disconnect());
  prompt(a, 'pr_steps');
}

/* ---------- Digging ---------- */
function dig(a: Act, tok: number, isle: Isle) {
  const { root, off } = scene(a, 'dig', 'beach'), pit = el('div', 'dnpit'), chest = el('div', 'prburied', `<img alt="" src="${P('chest')}">`), seen = new Set<number>(); let out = false; a.test = { game: 'dig' };
  const [x, y] = rnd([[28, 40], [70, 42], [50, 60], [34, 64], [68, 64]]); chest.style.left = x + '%'; chest.style.top = y + '%'; pit.appendChild(chest); root.appendChild(pit); backButton(a, tok, root);
  off.push(sandpit(pit, () => !out, (px, py, r) => {
    if (out || !dug(chest, seen, px, py, r)) return; out = true; a.locked = true; chest.classList.add('out'); const [cx, cy] = centre(chest); burst(cx, cy, 40); sfx.fanfare();
    void sleep(1300).then(() => { if (alive(tok) && root.isConnected) lock(a, tok, isle); });
  }));
  prompt(a, 'pr_dig');
}

/* ---------- The key that fits ---------- */
export const SHAPE: Record<string, string> = {
  heart: 'M50 88C16 64 6 46 9 30 13 12 38 8 50 28 62 8 87 12 91 30 94 46 84 64 50 88Z', star: 'M50 6 62 37 95 39 69 60 78 92 50 74 22 92 31 60 5 39 38 37Z',
  moon: 'M62 8A43 43 0 1 0 92 66 35 35 0 0 1 62 8Z', flower: 'M50 30a17 17 0 1 1 19 14 17 17 0 1 1-7 23 17 17 0 1 1-24 0 17 17 0 1 1-7-23A17 17 0 1 1 50 30Z',
};
function lock(a: Act, tok: number, isle: Isle) {
  const { root } = scene(a, 'lock', 'beach'), want = rnd(KEYS), chest = el('button', 'prchest', `<span><img alt="" src="${P('chest')}"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="${SHAPE[want.id]}"/></svg></span>`), table = el('div', 'dntable'); let open = false;
  chest.setAttribute('aria-label', 'Treasure chest'); root.appendChild(chest); backButton(a, tok, root); a.test = { game: 'lock', want: want.id, open };
  for (const k of shuffle([want, ...shuffle(KEYS.filter(q => q !== want)).slice(0, isle.keys - 1)])) {
    const b = el('button', 'dnfood', `<img alt="" draggable="false" src="${P('key-' + k.id)}">`); b.dataset.key = k.id; b.setAttribute('aria-label', 'Key: ' + k.id);
    carry(b, {
      target: () => chest, enabled: () => !open && !a.locked, pick: () => sfx.tap(),
      drop: async () => {
        if (open) return; if (k !== want) { act(chest, 'shake'); void miss(a, b, ['pr_no']); return; }
        open = true; a.test.open = true; b.classList.add('gone'); table.classList.add('used'); sfx.click(); act(chest, 'shake'); chest.classList.add('ready'); const [x, y] = centre(chest); burst(x, y, 30); prompt(a, 'pr_open');
      },
    });
    table.appendChild(b);
  }
  onTap(chest, () => { if (!open) { sfx.boing(); act(chest, 'shake'); say('pr_k_' + want.id, { hl: a.pill }); return; } treasure(a, tok, isle); });
  root.appendChild(table); prompt(a, 'pr_k_' + want.id);
}

async function treasure(a: Act, tok: number, isle: Isle) {
  const { root } = scene(a, 'treasure', 'beach'), fresh = !found(isle), box = el('div', 'propen', `<img class="box" alt="" src="${P('chest-open')}"><img class="prize" alt="" src="${P('t-' + isle.prize)}">`), here = () => alive(tok) && root.isConnected;
  root.append(box, Object.assign(el('img', 'prcap'), { src: P('leo'), alt: '' })); a.locked = true; a.test = { game: 'treasure', prize: isle.prize }; sfx.fanfare(); const [x, y] = centre(box); burst(x, y, 70);
  if (fresh) { S.pirate.isles.push(isle.id); save(); }
  const count = S.pirate.isles.length, all = count === ISLES.length, egg = fresh && (count === 3 || all); if (egg) earnEgg();
  await Promise.all([prompt(a, 'pr_t_' + isle.prize), sleep(1500)]); if (!here()) return;
  if (!await celebrate(fresh && all ? 'pr_all' : 'pr_found')) return; if (egg && eggsReady()) { openEgg('pirate'); return; }
  if (here()) { a.at = ISLES.find(i => !found(i))?.id || isle.id; map(a, tok); }
}

/* ---------- Coins for the monkey ---------- */
const ASKS: [number, number][] = [[2, 3], [3, 5], [4, 7], [6, COINS]], ROUNDS = 3;
function coins(a: Act, tok: number, round: number, before = 0) {
  const [lo, hi] = ASKS[S.pirate.level - 1], n = rnd(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter(v => v !== before)), { root } = scene(a, 'coins', 'beach'); let given = 0; a.test = { game: 'coins', want: n, given, round };
  const monkey = el('button', 'dnbig prmonkey', `<img alt="" src="${P('monkey')}">`), bowl = el('div', 'prbowl'), table = el('div', 'dntable prcoins'); monkey.style.setProperty('--size', '1'); monkey.setAttribute('aria-label', 'Monkey');
  onTap(monkey, () => { act(monkey, 'eat'); sfx.boing(); say('pr_c_' + n, { hl: a.pill }); }); root.append(monkey, bowl); backButton(a, tok, root);
  for (let i = 0; i < n + 2; i++) {
    const c = el('button', 'prcoin', `<img alt="" draggable="false" src="${P('coin')}">`); c.setAttribute('aria-label', 'Coin'); let gone = false;
    carry(c, {
      target: () => monkey, enabled: () => !gone && !a.locked && given < n, pick: () => sfx.tap(),
      drop: async () => {
        if (gone || given >= n) return; gone = true; given++; a.test.given = given; c.classList.add('gone'); sfx.ding(); act(monkey, 'eat'); bowl.insertAdjacentHTML('beforeend', `<img alt="" src="${P('coin')}">`);
        const mine = say('n' + given); if (given < n) return; a.locked = true; await Promise.all([mine, sleep(800)]); if (!alive(tok) || !root.isConnected) return;
        const [x, y] = centre(monkey); burst(x, y, 40); act(monkey, 'roar'); sfx.chime(); await Promise.all([prompt(a, 'pr_thanks'), sleep(1000)]); if (!alive(tok) || !root.isConnected) return;
        if (round + 1 < ROUNDS) { coins(a, tok, round + 1, n); return; } S.pirate.level = Math.min(ASKS.length, S.pirate.level + 1); save(); if (await celebrate('pr_count') && root.isConnected) map(a, tok);
      },
    });
    table.appendChild(c);
  }
  root.appendChild(table); prompt(a, 'pr_c_' + n);
}
