/* Let's talk: a phrase book to touch and repeat, a listening game with the same phrases, and sentences she makes
   herself by putting an animal in, on or under something. First anything goes; then she does what the sentence says. */
import { PHRASES, PLACES, WHO } from '../../content/phrase-words';
import { carry } from '../../core/carry';
import { centre, el, rnd, shuffle, sleep } from '../../core/dom';
import { burst } from '../../core/fx';
import { onTap, turned } from '../../core/input';
import { dropPics, hasPics, holdPics, pic } from '../../core/pictures';
import { activity, alive, currentAct, miss, prompt, stars, win, type Act } from '../../core/screens';
import { S, save, wordsHTML } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';

const PICS = [...PHRASES.map(p => p.pic), ...WHO.map(w => w.pic), ...PLACES.map(p => p.pic), 'home/phrases'];
const arrow = (d: string) => `<svg viewBox="0 0 24 24"><path d="${d}" stroke="#3b2a25" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
activity({
  id: 'phrases', key: 'ph_title', art: 'home/phrases', a: '#d8f3ea', b: '#3aa6a0', s: '#1f6a66', noStars: true,
  keys: () => ['ph_pick', 'ph_book', 'ph_find', 'ph_put', 'ph_do', ...PHRASES.map(p => 'ph_p_' + p.id), ...WHO.flatMap(w => PLACES.map(p => `ph_s_${w.id}_${p.id}`))],
  ready: () => hasPics(PICS),
  prepare: () => holdPics('phrases', PICS),
  leave() { dropPics('phrases'); setTimeout(() => { if (currentAct !== this) this.play.innerHTML = ''; }, 1500); },
  start(tok: number) { menu(this, tok); },
});

function scene(a: Act, cls: string, counted = false) { a.repeat = undefined; a.locked = false; a.score = 0; a.noStars = !counted; stars(a); turned('phrases ' + cls); a.play.innerHTML = ''; const r = el('div', 'phr ' + cls); a.play.appendChild(r); return r; }
function back(a: Act, tok: number, root: HTMLElement) { const b = el('button', 'muscorner back', `<img alt="" src="${pic('home/phrases')}">`); b.setAttribute('aria-label', 'All the talking games'); onTap(b, () => { if (a.locked) return; sfx.tap(); menu(a, tok); }); root.appendChild(b); }

function menu(a: Act, tok: number) {
  const root = scene(a, 'musmenu'); a.test = { game: 'menu' };
  ([['book', 'phrase/hug', 'Phrases', book], ['find', 'phrase/gift', 'Listen and find', find], ['put', 'cook/basket', 'Sentences', put]] as const).forEach(([id, src, name, fn], i) => {
    const b = el('button', 'muscard grow c-ph-' + id, `<img alt="" src="${pic(src)}">${id === 'put' ? `<img class="over" alt="" src="${pic('animals/cat')}">` : ''}`); b.dataset.talk = id; b.setAttribute('aria-label', name); b.style.setProperty('--g', i * 0.08 + 's');
    onTap(b, () => { sfx.chime(); const [x, y] = centre(b); burst(x, y, 20); fn(a, tok); }); root.appendChild(b);
  });
  prompt(a, 'ph_pick');
}

/* ---------- Phrase book ---------- */
function book(a: Act, tok: number) {
  const root = scene(a, 'pbook'); let n = 0; const card = el('button', 'pcard'), prev = el('button', 'round turn prev', arrow('M15 5 L8 12 L15 19')), next = el('button', 'round turn next', arrow('M9 5 L16 12 L9 19'));
  prev.setAttribute('aria-label', 'Phrase before'); next.setAttribute('aria-label', 'Next phrase'); root.append(card, prev, next); back(a, tok, root);
  const show = (dir: number) => { const p = PHRASES[n]; a.test = { game: 'book', id: p.id }; card.innerHTML = `<img alt="" src="${pic(p.pic)}"><span class="words">${wordsHTML('ph_p_' + p.id)}</span>`; card.setAttribute('aria-label', p.en); card.classList.remove('fwd', 'bwd', 'do'); void card.offsetWidth; if (dir) card.classList.add(dir > 0 ? 'fwd' : 'bwd'); };
  const speak = () => { say('ph_p_' + PHRASES[n].id, { hl: card.querySelector<HTMLElement>('.words')! }); card.classList.remove('do', 'fwd', 'bwd'); void card.offsetWidth; card.classList.add('do'); };
  a.repeat = speak; onTap(card, () => { sfx.tap(); speak(); });
  const turn = (d: number) => { sfx.swish(); n = (n + d + PHRASES.length) % PHRASES.length; show(d); say('ph_p_' + PHRASES[n].id, { hl: card.querySelector<HTMLElement>('.words')! }); };
  onTap(prev, () => turn(-1)); onTap(next, () => turn(1)); show(0); prompt(a, 'ph_book');
}

/* ---------- Listen and find ---------- */
function levels(a: Act, st: { slips: number; played: boolean }) { if (a.score === 0 && st.played) { const t = S.talk; t.level = st.slips === 0 ? Math.min(5, t.level + 1) : st.slips > 4 ? Math.max(1, t.level - 1) : t.level; save(); st.slips = 0; } st.played = true; }
function find(a: Act, tok: number) {
  const root = scene(a, 'pfind', true), row = el('div', 'earrow'), st = { slips: 0, played: false }; let last = ''; root.appendChild(row); back(a, tok, root);
  a.next = () => {
    if (!root.isConnected) return; levels(a, st); const n = [2, 3, 4, 4, 6][S.talk.level - 1], options = shuffle(PHRASES).slice(0, n), it = rnd(options.filter(o => o.id !== last)); last = it.id; row.innerHTML = ''; row.classList.toggle('many', n > 4); a.test = { game: 'find', want: it.id, level: S.talk.level };
    options.forEach((o, k) => { const b = el('button', 'earpick grow', `<img alt="" src="${pic(o.pic)}">`); b.dataset.what = o.id; b.setAttribute('aria-label', o.en); b.style.setProperty('--g', k * 0.07 + 's'); row.appendChild(b);
      onTap(b, () => { if (a.locked) return; if (o !== it) { st.slips++; miss(a, b, ['tryagain']); return; } b.classList.add('right'); win(a, ['ph_p_' + o.id], centre(b)); }); });
    a.pill.innerHTML = wordsHTML('ph_find'); a.promptKey = 'ph_p_' + it.id; const hear = () => say('ph_p_' + it.id); a.repeat = hear;
    if (a.score === 0) say('ph_find', { hl: a.pill }).then(ok => { if (ok && alive(tok) && root.isConnected && !a.locked && a.test.want === it.id) hear(); }); else hear();
  };
  a.next();
}

/* ---------- Put it there ---------- */
function put(a: Act, tok: number) {
  const root = scene(a, 'pput'), places = el('div', 'places'), pets = el('div', 'pets'), st = { slips: 0, played: false }; root.append(places, pets); back(a, tok, root);
  let free = 0, want: [string, string] | null = null; const at: Record<string, HTMLElement | null> = {}, home: Record<string, HTMLElement> = {};
  const seats = PLACES.map(p => {
    const e = el('div', 'place p-' + p.id, `<img alt="" src="${pic(p.pic)}"><span class="petspot"></span>${p.front ? `<span class="rim"><img alt="" src="${pic(p.pic)}"></span>` : ''}`); e.dataset.place = p.id; e.style.setProperty('--sx', p.seat[0] + '%'); e.style.setProperty('--sy', p.seat[1] + '%'); e.style.setProperty('--sh', p.h + '%'); places.appendChild(e); at[p.id] = null; return e;
  });
  a.test = { game: 'put', free: true, want: null };
  const pets2 = WHO.map(w => {
    const slot = el('div', 'petslot'), b = el('button', 'pet', `<img alt="" src="${pic(w.pic)}">`); b.dataset.pet = w.id; b.setAttribute('aria-label', w.en); slot.appendChild(b); pets.appendChild(slot); home[w.id] = slot;
    let over = PLACES[0].id;
    /* A finger lands on whichever thing is nearest; a plain tap chooses the next free place (or the right one, once asked). */
    const nearest = () => { const [x, y] = centre(b); let best = seats[0], d = 1e9; for (const s of seats) { const r = s.getBoundingClientRect(), q = Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2); if (q < d) { d = q; best = s; } } return best; };
    carry(b, {
      target: () => { const s = b.classList.contains('held') ? nearest() : seats.find(e => want ? e.dataset.place === want[1] : !at[e.dataset.place!]) || seats[0]; over = s.dataset.place!; return s; },
      enabled: () => !a.locked, pick: () => sfx.tap(), drop: () => settle(w.id, over, b),
    });
    return b;
  });
  const go = (pet: HTMLElement, to: HTMLElement) => { pet.style.transform = ''; pet.style.left = pet.style.top = ''; to.appendChild(pet); pet.classList.remove('do'); void pet.offsetWidth; pet.classList.add('do'); };
  const clear = () => { for (const p of PLACES) { const q = at[p.id]; if (q) { go(q, home[q.dataset.pet!]); at[p.id] = null; } } };
  const settle = (who: string, where: string, b: HTMLElement) => {
    if (a.locked) return; const key = `ph_s_${who}_${where}`;
    if (want && (who !== want[0] || where !== want[1])) { st.slips++; b.style.transform = ''; miss(a, b, ['tryagain']).then(() => { if (root.isConnected && !a.locked) say(a.promptKey!); }); return; }
    for (const p of PLACES) if (at[p.id] === b) at[p.id] = null; const sat = at[where]; if (sat && sat !== b) go(sat, home[sat.dataset.pet!]);
    at[where] = b; go(b, seats.find(s => s.dataset.place === where)!.querySelector('.petspot')!); sfx.plop(); a.test.last = key; const [x, y] = centre(b);
    if (want) { a.pill.innerHTML = wordsHTML(key); win(a, [key], [x, y]); return; }
    burst(x, y, 12); a.pill.innerHTML = wordsHTML(key); const done = ++free >= 4; if (done) a.locked = true;
    say(key, { hl: a.pill }).then(async () => { if (!done || !alive(tok) || !root.isConnected) return; await sleep(700); if (!root.isConnected) return; a.locked = false; a.noStars = false; stars(a); a.next!(); });
  };
  let last = '';
  a.next = () => {
    if (!root.isConnected) return; clear(); levels(a, st); let w: string, p: string, key: string; do { w = rnd(WHO).id; p = rnd(PLACES).id; key = `ph_s_${w}_${p}`; } while (key === last); last = key; want = [w, p]; a.test = { game: 'put', free: false, want }; a.promptKey = key; a.pill.innerHTML = wordsHTML('ph_do');
    const hear = () => { a.pill.innerHTML = wordsHTML(key); return say(key, { hl: a.pill }); }; a.repeat = hear; if (a.score === 0) say('ph_do', { hl: a.pill }).then(ok => { if (ok && root.isConnected && !a.locked && last === key) hear(); }); else hear();
  };
  prompt(a, 'ph_put'); void pets2;
}
