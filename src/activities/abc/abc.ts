/* Letters: a wall of blocks (English and Polish alphabets kept apart), and for every letter a picture, its word and a letter to draw.
   Two more games on the same blocks: find the little letter that goes with the big one, and build words, starting with her own name. */
import { ABC, BUILDS, letterKey, type AbcLang, type Letter } from '../../content/abc-words';
import { centre, el, rnd, shuffle, sleep } from '../../core/dom';
import { burst, shake } from '../../core/fx';
import { carry } from '../../core/carry';
import { isRejected, onTap, turned } from '../../core/input';
import { fitGrid } from '../../core/layout';
import { dropPics, hasPics, holdPics, pic } from '../../core/pictures';
import { activity, alive, celebrate, currentAct, miss, prompt, stars, win, type Act } from '../../core/screens';
import { S, T, langs, save, type Lang } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';
import { earnEgg, eggsReady, openEgg } from '../eggs/basket';
import { tracer } from './strokes';

const PICS = [...new Set(['home/letters', ...ABC.en.map(l => l.pic), ...ABC.pl.map(l => l.pic), ...BUILDS.map(b => b.pic)])];
const BLOCKS = ['#f2594b', '#f6b73c', '#6bbf59', '#4aa7d8', '#9b78cc', '#ea7ba6', '#f08a2c'];
const colour = (i: number) => BLOCKS[i % BLOCKS.length];
const lang = (): AbcLang => S.abc.lang || langs()[0];
const known = () => S.abc[lang()];

activity({
  id: 'abc', key: 'ab_title', art: 'home/letters', a: '#ffe3b0', b: '#f08a2c', s: '#8a4a12', noStars: true,
  keys: () => ['ab_pick', 'ab_trace', 'ab_five', 'ab_all', 'ab_pair', 'ab_build', 'ab_name', ...ABC[lang()].map(l => letterKey(lang(), l.id)), ...BUILDS.map(b => b.key)],
  ready: () => hasPics([...PICS, 'abc/desk']),
  prepare: () => holdPics('abc', PICS, ['home/letters']),
  leave() { this.stop?.(); this.stop = undefined; dropPics('abc'); setTimeout(() => { if (currentAct !== this) this.play.innerHTML = ''; }, 1500); },
  start(tok: number) { wall(this, tok); prompt(this, 'ab_pick'); },
});

function scene(a: Act, cls: string, html: string, counted = false) {
  a.stop?.(); a.stop = undefined; a.repeat = undefined; a.locked = false; a.score = 0; a.noStars = !counted; stars(a);
  turned('abc ' + cls); a.play.innerHTML = ''; const root = el('div', 'abc ' + cls, html); a.play.appendChild(root); return root;
}
/** A letter's own line first in its alphabet's language, then what the word is in the other one. */
const order = (): Lang[] => { const l = lang(); return S.mode === 'both' ? [l, l === 'en' ? 'pl' : 'en'] : [l]; };
function tell(a: Act, l: Letter) {
  const [en, pl] = T[letterKey(lang(), l.id)];
  a.pill.innerHTML = order().map((o, i) => `<span class="${i ? 'w2' : 'w1'}" data-l="${o}">${o === 'en' ? en : pl}</span>`).join('');
  return say(letterKey(lang(), l.id), { hl: a.pill, only: order() });
}
function tool(cls: string, name: string, html: string, fn: () => void) { const b = el('button', 'abtool ' + cls, html); b.setAttribute('aria-label', name); onTap(b, () => { sfx.tap(); fn(); }); return b; }
const ARROW = (d: number) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d > 0 ? 'M5 12h12M11.500 5.500 18 12l-6.500 6.500' : 'M19 12H7M12.500 5.500 6 12l6.500 6.500'}"/></svg>`;

/* ---------- The wall of blocks ---------- */
const FLAG: Record<AbcLang, string> = {
  pl: '<svg viewBox="0 0 30 20" aria-hidden="true"><path fill="#fff" d="M0 0h30v20H0z"/><path fill="#d8324a" d="M0 10h30v10H0z"/></svg>',
  en: '<svg viewBox="0 0 30 20" aria-hidden="true"><path fill="#28437c" d="M0 0h30v20H0z"/><path stroke="#fff" stroke-width="4.500" d="M0 0l30 20M30 0L0 20"/><path stroke="#d8324a" stroke-width="1.600" d="M0 0l30 20M30 0L0 20"/><path stroke="#fff" stroke-width="7" d="M15 0v20M0 10h30"/><path stroke="#d8324a" stroke-width="4" d="M15 0v20M0 10h30"/></svg>',
};
function wall(a: Act, tok: number) {
  const root = scene(a, 'wall', '<div class="abhost"><div class="abgrid"></div></div><div class="abtools"></div>'), grid = root.querySelector<HTMLElement>('.abgrid')!, bar = root.querySelector('.abtools')!;
  a.test = { game: 'wall', lang: lang() }; a.promptKey = 'ab_pick';
  ABC[lang()].forEach((l, i) => {
    const b = el('button', 'abblock grow', `<b>${l.up}</b><i>${l.low}</i>${known().includes(l.id) ? '<span class="abstar"></span>' : ''}`);
    b.style.cssText = `--b:${colour(i)};--g:${(i % 8) * 0.03}s`; b.dataset.letter = l.id; b.setAttribute('aria-label', l.up);
    onTap(b, () => { sfx.pop(); const [x, y] = centre(b); burst(x, y, 14, 0.7); draw(a, tok, l); }); grid.appendChild(b);
  });
  for (const f of ['pl', 'en'] as const) { const b = tool('flag' + (f === lang() ? ' on' : ''), f === 'pl' ? 'Polski alfabet' : 'English alphabet', FLAG[f], () => { if (f === lang()) return; S.abc.lang = f; save(); wall(a, tok); say('ab_pick', { only: [f] }); }); b.dataset.lang = f; bar.appendChild(b); }
  bar.append(tool('pairs', 'Big and little letters', '<b>A</b><i>a</i>', () => pairs(a, tok)), tool('build', 'Build words', `<img alt="" src="${pic('home/letters')}">`, () => build(a, tok)));
  fitGrid(grid, [{ aspect: 1, max: 19 }]);
}

/* ---------- One letter ---------- */
function draw(a: Act, tok: number, l: Letter) {
  const all = ABC[lang()], i = all.indexOf(l);
  const root = scene(a, 'one', `<button class="abpic"><img alt="" src="${pic(l.pic)}"></button><div class="abboard"><svg viewBox="-8 -30 116 170"></svg><span class="absmall">${l.low}</span></div>`);
  root.style.setProperty('--b', colour(i));
  a.test = { game: 'draw', letter: l.id, strokes: 0, done: false }; let told = false;
  const face = root.querySelector<HTMLElement>('.abpic')!; face.setAttribute('aria-label', l.word);
  const hop = () => { face.classList.remove('do'); void face.offsetWidth; face.classList.add('do'); };
  onTap(face, () => { sfx.boing(); hop(); tell(a, l); });
  const to = (d: number) => draw(a, tok, all[(i + d + all.length) % all.length]);
  const next = tool('next', 'Next letter', ARROW(1), () => to(1));
  const back = tool('back', 'All the letters', `<img alt="" src="${pic('home/letters')}">`, () => { wall(a, tok); prompt(a, 'ab_pick'); });
  root.append(back, next);
  const t = tracer(root.querySelector('svg')!, l.up, {
    rejected: isRejected,
    step: n => { a.test.strokes = n; sfx.step(n + 6); },
    done: async () => {
      a.test.done = true; root.classList.add('won'); sfx.chime(); const [x, y] = centre(root.querySelector('.abboard')!); burst(x, y, 44); hop();
      const fresh = !known().includes(l.id); if (fresh) { known().push(l.id); }
      const n = known().length, whole = fresh && n === all.length, egg = fresh && (whole || n % 10 === 0); if (egg) earnEgg(); save();
      await tell(a, l); if (!alive(tok) || !root.isConnected) return;
      if (fresh && (whole || n % 5 === 0)) { a.locked = true; const on = await celebrate(whole ? 'ab_all' : 'ab_five'); a.locked = false; if (!on) return; if (egg && eggsReady()) { openEgg('abc'); return; } }
      if (root.isConnected) next.classList.add('nudge');
    },
  });
  a.stop = () => t.stop(); a.test.auto = undefined; (root as HTMLElement & { _auto?: () => void })._auto = t.auto;
  a.repeat = () => tell(a, l);
  (async () => { await sleep(350); if (!alive(tok) || !root.isConnected) return; hop(); told = await tell(a, l); if (told && root.isConnected && alive(tok) && !a.test.done && known().length < 3) say('ab_trace'); })();
}

/* ---------- Big and little ---------- */
/** Little letters that are easy to muddle; never offered together until she is good at this. */
const TWINS = ['bdpq', 'nuńh', 'aą', 'cć', 'eę', 'lłi', 'oó', 'sś', 'zźż', 'mw', 'vwy'];
const twins = (x: string, y: string) => TWINS.some(t => t.includes(x) && t.includes(y));
function pairs(a: Act, tok: number) {
  const root = scene(a, 'match', '<div class="abbig"></div><div class="ablittle"></div>', true); let slips = 0, seen: string[] = [];
  root.append(tool('back', 'All the letters', `<img alt="" src="${pic('home/letters')}">`, () => { if (a.locked) return; wall(a, tok); prompt(a, 'ab_pick'); }));
  const all = ABC[lang()];
  a.next = () => {
    if (!root.isConnected) return;
    if (a.score === 0 && seen.length) { S.abc.level = slips === 0 ? Math.min(5, S.abc.level + 1) : slips > 4 ? Math.max(1, S.abc.level - 1) : S.abc.level; save(); slips = 0; seen = []; }
    const lvl = S.abc.level, pool = all.filter(l => !seen.includes(l.id)), l = rnd(pool); seen.push(l.id);
    const others = shuffle(all.filter(x => x !== l && (lvl > 3 || !twins(x.low, l.low)))), pick: Letter[] = [];
    if (lvl > 3) { const tw = others.find(x => twins(x.low, l.low)); if (tw) pick.push(tw); }
    for (const x of others) { if (pick.length >= Math.min(5, lvl + 1)) break; if (!pick.includes(x) && (lvl > 3 || !pick.some(p => twins(p.low, x.low)))) pick.push(x); }
    a.test = { game: 'pairs', letter: l.id, level: lvl };
    const big = root.querySelector<HTMLElement>('.abbig')!, row = root.querySelector<HTMLElement>('.ablittle')!;
    big.innerHTML = `<div class="abblock big grow" style="--b:${colour(all.indexOf(l))}"><b>${l.up}</b></div><img class="grow" alt="" src="${pic(l.pic)}">`; row.innerHTML = '';
    shuffle([l, ...pick]).forEach((o, k) => {
      const b = el('button', 'abblock little grow', `<i>${o.low}</i>`); b.style.cssText = `--b:${colour(k + 2)};--g:${k * 0.07}s`; b.dataset.low = o.id; b.setAttribute('aria-label', o.low);
      onTap(b, () => {
        if (a.locked) return;
        if (o !== l) { slips++; b.classList.add('out'); miss(a, b, ['tryagain']); return; }
        b.classList.add('yes'); big.querySelector('.abblock')!.insertAdjacentHTML('beforeend', `<i>${l.low}</i>`); win(a, [letterKey(lang(), l.id)], centre(b));
      });
      row.appendChild(b);
    });
    prompt(a, 'ab_pair');
  };
  a.next();
}

/* ---------- Building words ---------- */
function build(a: Act, tok: number) {
  const root = scene(a, 'make', '<div class="abthing"></div><div class="abslots"></div><div class="abpile"></div>', true); let last = '';
  root.append(tool('back', 'All the letters', `<img alt="" src="${pic('home/letters')}">`, () => { if (a.locked) return; wall(a, tok); prompt(a, 'ab_pick'); }));
  a.next = () => {
    if (!root.isConnected) return;
    const list = [...BUILDS.slice(0, 2), ...BUILDS.slice(2).sort((x, y) => x[lang()].length - y[lang()].length)];
    const w = S.abc.words < list.length ? list[S.abc.words] : rnd(list.filter(x => x.key !== last)); last = w.key;
    const chars = [...w[lang()]], easy = S.abc.words < 8; let at = 0, wrong = 0;
    a.test = { game: 'build', word: chars.join(''), at };
    const slots = root.querySelector<HTMLElement>('.abslots')!, pile = root.querySelector<HTMLElement>('.abpile')!, thing = root.querySelector<HTMLElement>('.abthing')!;
    root.style.setProperty('--n', String(chars.length));
    thing.innerHTML = `<img class="grow" alt="" src="${pic(w.pic)}">`;
    slots.innerHTML = chars.map((c, i) => `<span class="abslot${i ? '' : ' now'}">${easy ? `<em>${c}</em>` : ''}</span>`).join(''); pile.innerHTML = '';
    const order2 = shuffle(chars.map((_, i) => i)); if (chars.length > 2 && order2.every((v, i) => v === i)) order2.reverse();
    order2.forEach((ci, k) => {
      const c = chars[ci], b = el('button', 'abblock piece grow', `<b>${c}</b>`); b.style.cssText = `--b:${colour(ci)};--g:${k * 0.06}s`; b.dataset.piece = c; b.dataset.tap = '320'; b.setAttribute('aria-label', c);
      carry(b, {
        enabled: () => !a.locked && !b.classList.contains('used'), target: () => slots.children[at] || null, pick: () => sfx.tap(),
        drop: () => {
          if (a.locked || b.classList.contains('used')) return;
          if (chars[at] !== c) { wrong++; shake(b); sfx.boing(); if (wrong % 2 === 0) { const h = [...pile.children].find(x => (x as HTMLElement).dataset.piece === chars[at] && !x.classList.contains('used')); h?.classList.remove('hey'); void (h as HTMLElement)?.offsetWidth; h?.classList.add('hey'); } return; }
          b.classList.add('used'); const s = slots.children[at] as HTMLElement; s.innerHTML = `<div class="abblock in" style="--b:${colour(ci)}"><b>${c}</b></div>`; s.classList.remove('now'); at++; a.test.at = at; sfx.click(); sfx.step(at + 4);
          slots.children[at]?.classList.add('now'); if (at < chars.length) return;
          a.locked = true; root.classList.add('cheerup'); [...slots.children].forEach((x, i) => (x as HTMLElement).style.setProperty('--d', i * 0.09 + 's'));
          const first = S.abc.words === 0; S.abc.words++; if (first) earnEgg(); save();
          setTimeout(() => { if (!alive(tok) || !root.isConnected) return; win(a, [w.key], centre(thing)).then(() => root.classList.remove('cheerup')); }, chars.length * 90 + 250);
        },
      });
      pile.appendChild(b);
    });
    prompt(a, S.abc.words === 0 ? 'ab_name' : 'ab_build');
  };
  a.next();
}
