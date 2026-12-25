/* Gems and rocks: she digs up a plain stone, cracks it open with a hammer (counting the taps), rubs it until it shines, and hears what it is.
   Every stone goes into her own collection of twelve. With three of them she can play "Where is...?". */
import { GEMS, TAPS, type Gem } from '../../content/gem-words';
import { askGame } from '../../core/askgame';
import { rub } from '../../core/carry';
import { centre, el, esc, rnd, sleep, vmin } from '../../core/dom';
import { burst } from '../../core/fx';
import { onTap } from '../../core/input';
import { dropPics, hasPics, holdPics, pic } from '../../core/pictures';
import { act, dug, sandpit, scene as playScene } from '../../core/playscene';
import { activity, alive, celebrate, currentAct, prompt, type Act } from '../../core/screens';
import { S, label, save } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';
import { earnEgg, eggsReady, openEgg } from '../eggs/basket';

const P = (n: string) => pic('gem/' + n);
export const GEM_PICS = ['cave', 'rock-a', 'rock-b', 'hammer', 'cloth', 'tile', ...GEMS.map(g => g.id)].map(n => 'gem/' + n);
const have = (g: Gem) => S.gems.found.includes(g.id), ASK_FROM = 3;

activity({
  id: 'gems', key: 'gm_title', art: 'gem/tile', a: '#e3d3f7', b: '#8b63c4', s: '#573a86', noStars: true,
  keys: () => ['gm_shelf', 'gm_full', 'gm_dig', 'gm_crack', 'gm_polish', 'gm_found', 'gm_all', 'gm_know', ...Array.from({ length: TAPS }, (_, i) => 'n' + (i + 1)), ...GEMS.flatMap(g => ['gm_n_' + g.id, 'gm_w_' + g.id, 'gm_f_' + g.id])],
  ready: () => hasPics(GEM_PICS),
  prepare: () => holdPics('gems', GEM_PICS),
  leave() { this.stop?.(); this.stop = undefined; dropPics('gems'); setTimeout(() => { if (currentAct !== this) this.play.innerHTML = ''; }, 1500); },
  start(tok: number) { shelf(this, tok); },
});
const scene = (a: Act, cls: string) => playScene(a, 'gems', cls, P('cave'));
const back = (a: Act, tok: number) => (root: HTMLElement) => { const b = el('button', 'dntool back', `<img alt="" src="${P('tile')}">`); b.setAttribute('aria-label', 'Back to my collection'); onTap(b, () => { if (a.locked) return; sfx.whoosh(); shelf(a, tok); }); root.appendChild(b); };

/* ---------- Her collection ---------- */
function shelf(a: Act, tok: number, fresh = '') {
  const { root } = scene(a, 'shelf'), next = GEMS.find(g => !have(g)), box = el('div', 'gmshelf'); a.test = { game: 'shelf', next: next?.id || '' };
  GEMS.forEach((g, i) => {
    const b = el('button', 'gmslot' + (have(g) ? ' has' : '') + (g.id === fresh ? ' fresh' : ''), have(g) ? `<img alt="" src="${P(g.id)}"><span class="sign">${esc(label('gm_n_' + g.id)[0])}</span>` : ''); b.dataset.gem = g.id; b.style.setProperty('--d', i * 0.35 + 's'); b.setAttribute('aria-label', have(g) ? g.name[0] : 'An empty place');
    onTap(b, () => { if (have(g)) { sfx.chime(); void meet(a, tok, g); } else { sfx.swish(); act(b, 'shake'); if (next) dig(a, tok, next); } }); box.appendChild(b);
  });
  root.appendChild(box);
  if (next) { const d = el('button', 'dntool dig', `<img alt="" src="${P('hammer')}">`); d.setAttribute('aria-label', 'Dig for a stone'); onTap(d, () => { sfx.swish(); dig(a, tok, next); }); root.appendChild(d); }
  if (S.gems.found.length >= ASK_FROM) { const q = el('button', 'dntool ask', '<b>?</b>'); q.setAttribute('aria-label', 'Where is the stone?'); onTap(q, () => { sfx.chime(); askGame(a, tok, { name: 'gems', bg: P('cave'), ids: S.gems.found, src: P, where: i => 'gm_w_' + i, called: i => 'gm_n_' + i, praise: 'gm_know', mind: S.gems, tool: back(a, tok), done: () => shelf(a, tok) }); }); root.appendChild(q); }
  prompt(a, next ? 'gm_shelf' : 'gm_full');
}

/* ---------- Digging ---------- */
function dig(a: Act, tok: number, g: Gem) {
  const { root, off } = scene(a, 'dig'), pit = el('div', 'dnpit'), n = GEMS.indexOf(g), stone = el('div', 'prburied stone', `<img alt="" src="${P(n % 2 ? 'rock-b' : 'rock-a')}">`), seen = new Set<number>(); let out = false; a.test = { game: 'dig', gem: g.id };
  const [x, y] = rnd([[24, 36], [76, 38], [50, 62], [28, 66], [74, 66]]); stone.style.left = x + '%'; stone.style.top = y + '%'; pit.appendChild(stone); root.appendChild(pit); back(a, tok)(root);
  off.push(sandpit(pit, () => !out, (px, py, r) => {
    if (out || !dug(stone, seen, px, py, r)) return; out = true; a.locked = true; stone.classList.add('out'); const [cx, cy] = centre(stone); burst(cx, cy, 30); sfx.pop();
    void sleep(1100).then(() => { if (alive(tok) && root.isConnected) crack(a, tok, g); });
  }));
  prompt(a, 'gm_dig');
}

/* ---------- The hammer: count the taps ---------- */
function crack(a: Act, tok: number, g: Gem) {
  const { root } = scene(a, 'crack'), n = GEMS.indexOf(g), b = el('button', 'dnbig gmrock', `<img alt="" src="${P(n % 2 ? 'rock-b' : 'rock-a')}">`), hammer = el('img', 'gmhammer'); hammer.alt = ''; hammer.src = P('hammer')!; b.style.setProperty('--size', '.8'); b.setAttribute('aria-label', 'Stone');
  let hits = 0; a.test = { game: 'crack', gem: g.id, hits }; root.append(b, hammer); back(a, tok)(root);
  onTap(b, async () => {
    if (hits >= TAPS) return; hits++; a.test.hits = hits; sfx.crack(); act(hammer, 'hit'); act(b, 'shake'); const [x, y] = centre(b); burst(x, y, 6 + hits * 4, 0.5); const mine = say('n' + hits); if (hits < TAPS) return;
    a.locked = true; await Promise.all([mine, sleep(500)]); if (!alive(tok) || !root.isConnected) return; sfx.fanfare(); burst(x, y, 60); polish(a, tok, g);
  }, { debounce: 150 });      // quick little hammer taps all count
  prompt(a, 'gm_crack');
}

/* ---------- Rubbing it until it shines ---------- */
function polish(a: Act, tok: number, g: Gem) {
  const { root, off } = scene(a, 'polish'), b = el('div', 'dnbig gmstone', `<img alt="" src="${P(g.id)}">`), cloth = el('img', 'gmcloth'); cloth.alt = ''; cloth.src = P('cloth')!; b.style.setProperty('--size', '.86'); let shine = 0, heard = 0, done = false; a.test = { game: 'polish', gem: g.id, shine };
  const show = () => { b.style.setProperty('--shine', shine.toFixed(2)); }; show(); root.append(b, cloth); back(a, tok)(root);
  off.push(rub(b, (px, x, y) => {
    if (done) return; const r = root.getBoundingClientRect(); cloth.classList.add('on'); cloth.style.left = x - r.left + 'px'; cloth.style.top = y - r.top + 'px';
    shine = Math.min(1, shine + px / (105 * vmin())); a.test.shine = shine; show(); const t = performance.now(); if (t - heard > 190) { heard = t; sfx.swish(); if (Math.random() < 0.4) burst(x, y, 4, 0.4); }
    if (shine < 1) return; done = true; a.locked = true; cloth.classList.remove('on'); act(b, 'roar'); sfx.chime(); const [cx, cy] = centre(b); burst(cx, cy, 60); void sleep(900).then(() => { if (alive(tok) && root.isConnected) void meet(a, tok, g); });
  }, 11 * vmin()));
  prompt(a, 'gm_polish');
}

/* ---------- What it is ---------- */
async function meet(a: Act, tok: number, g: Gem) {
  const fresh = !have(g), { root } = scene(a, 'meet'), here = () => alive(tok) && root.isConnected, b = el('button', 'dnbig gmstone shines', `<img alt="" src="${P(g.id)}">`); b.style.setProperty('--size', '.9'); b.style.setProperty('--shine', '1'); b.setAttribute('aria-label', g.name[0]);
  a.test = { game: 'meet', gem: g.id }; onTap(b, () => { act(b, 'roar'); sfx.ding(); const [x, y] = centre(b); burst(x, y, 20); }); root.appendChild(b); back(a, tok)(root); a.repeat = () => say(['gm_n_' + g.id, 'gm_f_' + g.id], { hl: a.pill });
  if (fresh) { S.gems.found.push(g.id); save(); }
  await prompt(a, 'gm_n_' + g.id); if (!here()) return; await sleep(200); if (!here()) return; await Promise.all([prompt(a, 'gm_f_' + g.id), sleep(1500)]); if (!here() || !fresh) return;
  const count = S.gems.found.length, all = count === GEMS.length, egg = count === 5 || all; if (egg) earnEgg(); a.locked = true; await sleep(500); if (!here()) return;
  if (!await celebrate(all ? 'gm_all' : 'gm_found')) return; if (egg && eggsReady()) { openEgg('gems'); return; } if (here()) shelf(a, tok, g.id);
}
