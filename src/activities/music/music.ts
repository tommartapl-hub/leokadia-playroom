/* The music room. The band: tap an animal and it joins in, always in time. The xylophone: play anything, or follow the
   shining bars through a real tune at her own speed. The listening game: which instrument is that? */
import { BAND, BARS, INSTRUMENTS, TUNES, type Sound, type Tune } from '../../content/music-words';
import { note, sample } from '../../core/band';
import { centre, el, rnd, shuffle, sleep } from '../../core/dom';
import { burst } from '../../core/fx';
import { onTap, turned } from '../../core/input';
import { dropPics, hasPics, holdPics, pic } from '../../core/pictures';
import { activity, alive, celebrate, currentAct, miss, prompt, stars, win, type Act } from '../../core/screens';
import { S, save } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';

const PICS = [...BAND.map(b => b.pic), ...INSTRUMENTS.map(i => 'music/' + i.id), 'home/music', 'music/stage'];
activity({
  id: 'music', key: 'mu_title', art: 'home/music', a: '#ffe1d6', b: '#d9483b', s: '#8f2a22', noStars: true,
  keys: () => ['mu_pick', 'mu_band', 'mu_all', 'mu_xylo', 'mu_bravo', 'mu_ear', ...BAND.map(b => 'mb_' + b.id), ...INSTRUMENTS.map(i => 'mi_' + i.id), ...TUNES.map(t => 'mt_' + t.id)],
  ready: () => hasPics(PICS),
  prepare: () => holdPics('music', [...PICS, ...TUNES.map(t => t.pic)]),
  leave() { this.stop?.(); this.stop = undefined; dropPics('music'); setTimeout(() => { if (currentAct !== this) this.play.innerHTML = ''; }, 1500); },
  start(tok: number) { menu(this, tok); },
});

function scene(a: Act, cls: string, counted = false) {
  a.stop?.(); a.stop = undefined; a.repeat = undefined; a.locked = false; a.score = 0; a.noStars = !counted; stars(a);
  turned('music ' + cls); a.play.innerHTML = ''; const root = el('div', 'mus ' + cls); a.play.appendChild(root); return root;
}
function corner(root: HTMLElement, cls: string, name: string, src: string, fn: () => void) {
  const b = el('button', 'muscorner ' + cls, `<img alt="" src="${pic(src)}">`); b.setAttribute('aria-label', name); onTap(b, fn); root.appendChild(b); return b;
}
const home = (a: Act, tok: number, root: HTMLElement) => corner(root, 'back', 'All the music', 'home/music', () => { if (a.locked) return; sfx.tap(); menu(a, tok); });

function menu(a: Act, tok: number) {
  const root = scene(a, 'musmenu'); a.test = { game: 'menu' };
  ([['band', 'music/bear-drum', 'The band', band], ['xylo', 'music/xylophone', 'The xylophone', xylo], ['ear', 'music/trumpet', 'Listen', ear]] as const).forEach(([id, src, name, fn], i) => {
    const b = el('button', 'muscard grow c-' + id, `<img alt="" src="${pic(src)}">`); b.dataset.music = id; b.setAttribute('aria-label', name); b.style.setProperty('--g', i * 0.08 + 's');
    onTap(b, () => { sample((['drum', 'xylophone', 'trumpet'] as Sound[])[i]); const [x, y] = centre(b); burst(x, y, 20); fn(a, tok); }); root.appendChild(b);
  });
  prompt(a, 'mu_pick');
}

/* ---------- The band ---------- */
function band(a: Act, tok: number) {
  const root = scene(a, 'band'), on = new Set<string>(), row = el('div', 'bandrow'); root.appendChild(row); a.test = { game: 'band', on: [], beats: 0 };
  let step = 0, next = 0, timer = 0, cheered = false; const len = 0.21;
  const show = BAND.map(p => {
    const b = el('button', 'player', `<img alt="" src="${pic(p.pic)}">`); b.dataset.player = p.id; b.setAttribute('aria-label', p.en); b.setAttribute('aria-pressed', 'false'); row.appendChild(b);
    onTap(b, () => {
      const play = !on.has(p.id); if (play) on.add(p.id); else on.delete(p.id); b.classList.toggle('on', play); b.setAttribute('aria-pressed', String(play)); a.test.on = [...on];
      if (play) { const [x, y] = centre(b); burst(x, y, 16); if (on.size === 1) begin(); if (on.size === BAND.length && !cheered) { cheered = true; say('mu_all', { hl: a.pill }); } else say('mb_' + p.id); } else if (!on.size) halt();
    });
    return b;
  });
  /* Notes are put in the queue a little before they are due, so they never stumble even when the picture does. */
  const begin = () => { step = 0; next = performance.now() / 1000 + 0.08; clearInterval(timer); timer = window.setInterval(tick, 45); };
  const halt = () => { clearInterval(timer); };
  const tick = () => {
    const now = performance.now() / 1000; if (next < now - 0.6) next = now + 0.05;   // the app was asleep
    while (next < now + 0.16) {
      BAND.forEach((p, i) => { if (!on.has(p.id)) return; const n = p.parts[Math.floor(step / 16) % p.parts.length][step % 16]; if (n == null) return; const at = Math.max(0, next - now); note(p.sound, n, at, p.sound === 'trumpet' ? 0.75 : 0.85, 0.24);
        setTimeout(() => { if (!show[i].isConnected) return; const e = show[i].firstElementChild as HTMLElement; e.style.transform = `translateY(${-3 - (step % 2) * 2}%) scale(1.03,.98) rotate(${step % 4 < 2 ? -2.5 : 2.5}deg)`; setTimeout(() => { e.style.transform = ''; }, 110); }, at * 1000); });
      step++; next += len; a.test.beats++;
    }
  };
  a.stop = halt; home(a, tok, root); prompt(a, 'mu_band');
}

/* ---------- The xylophone ---------- */
const COLOURS = ['#e8453c', '#f08a2c', '#ffc83d', '#5fae4e', '#3aa6a0', '#3f8fd1', '#7b5ea7', '#d9608f'];
function xylo(a: Act, tok: number) {
  const root = scene(a, 'xylo'); let tune: Tune | null = null, at = 0, idle = 0; a.test = { game: 'xylo', tune: '', at: 0 };
  const songs = el('div', 'songs'), bars = el('div', 'bars'); root.append(songs, bars);
  const keys = BARS.map((semi, i) => { const b = el('button', 'xbar', '<i></i><i></i>'); b.style.setProperty('--c', COLOURS[i]); b.style.setProperty('--i', String(i)); b.setAttribute('aria-label', 'Bar ' + (i + 1)); bars.appendChild(b);
    onTap(b, () => { note('xylophone', semi); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); const [x, y] = centre(b); burst(x, y, 5, 0.4); played(i + 1); }, { debounce: 70 }); return b; });   // quick repeats are music here
  const light = () => { clearTimeout(idle); keys.forEach(k => k.classList.remove('lit', 'soon')); if (!tune || a.locked) return; keys[tune.notes[at][0] - 1].classList.add('lit'); };
  const played = (bar: number) => {
    if (!tune || a.locked || bar !== tune.notes[at][0]) return;    // any other bar is just music, never a mistake
    at++; a.test.at = at; drops(); if (at < tune.notes.length) { light(); return; }
    a.locked = true; light(); const t = tune; S.music.tunes = [...new Set([...S.music.tunes, t.id])]; save();
    sleep(650).then(async () => { if (!alive(tok) || !root.isConnected) return; await play(t); if (!alive(tok) || !root.isConnected) return; await celebrate('mu_bravo'); a.locked = false; if (!root.isConnected) return; tune = null; a.test.tune = ''; choose(null); });
  };
  /** The whole tune once, in time, with every bar shining. */
  const play = async (t: Tune) => { for (const [bar, beats] of t.notes) { if (!alive(tok) || !root.isConnected) return; const k = keys[bar - 1]; note('xylophone', BARS[bar - 1]); k.classList.remove('hit'); void k.offsetWidth; k.classList.add('hit'); await sleep(beats * 330); } };
  const line = el('div', 'tuneline'); root.insertBefore(line, bars);
  const drops = () => { line.innerHTML = tune ? tune.notes.slice(at, at + 8).map(([b], i) => `<i style="background:${COLOURS[b - 1]}" class="${i ? '' : 'now'}"></i>`).join('') : ''; };
  const choose = (t: Tune | null) => { tune = t; at = 0; a.test.tune = t?.id || ''; a.test.at = 0; songs.querySelectorAll<HTMLElement>('button').forEach(b => { b.classList.toggle('on', b.dataset.tune === t?.id); b.classList.toggle('done', S.music.tunes.includes(b.dataset.tune!)); }); drops(); light(); };
  for (const t of TUNES) { const b = el('button', 'song', `<img alt="" src="${pic(t.pic)}">`); b.dataset.tune = t.id; b.setAttribute('aria-label', t.en); songs.appendChild(b); onTap(b, () => { if (a.locked) return; sfx.tap(); choose(t); say(['mt_' + t.id, 'mu_xylo']); a.promptKey = 'mu_xylo'; }); }
  home(a, tok, root); choose(TUNES[S.music.tunes.length % TUNES.length]); prompt(a, 'mu_xylo');
}

/* ---------- What is playing? ---------- */
function ear(a: Act, tok: number) {
  const root = scene(a, 'ear', true); let slips = 0, played = false, last = ''; const big = el('button', 'earbtn', `<img alt="" src="${pic('home/music')}">`), row = el('div', 'earrow'); big.setAttribute('aria-label', 'Listen again'); root.append(big, row); home(a, tok, root);
  let want: Sound = 'drum'; const hear = () => { sample(want); big.classList.remove('sing'); void big.offsetWidth; big.classList.add('sing'); }; onTap(big, () => { if (!a.locked) hear(); });
  a.repeat = async () => { await prompt(a, 'mu_ear'); if (alive(tok) && root.isConnected && !a.locked) hear(); };
  a.next = async () => {
    if (!root.isConnected) return; const m = S.music; if (a.score === 0 && played) { m.level = slips === 0 ? Math.min(5, m.level + 1) : slips > 4 ? Math.max(1, m.level - 1) : m.level; save(); slips = 0; } played = true;
    // The first ones sound very different from each other; the jingly ones come together only later.
    const n = Math.min(5, m.level + 1), pool = m.level < 3 ? INSTRUMENTS.slice(0, 5) : INSTRUMENTS, options = shuffle(pool).slice(0, n), it = rnd(options.filter(o => o.id !== last)); last = want = it.id; row.innerHTML = '';
    a.test = { game: 'ear', want, level: m.level };
    options.forEach((o, k) => { const b = el('button', 'earpick grow', `<img alt="" src="${pic('music/' + o.id)}">`); b.style.setProperty('--g', k * 0.07 + 's'); b.dataset.what = o.id; b.setAttribute('aria-label', o.en); row.appendChild(b);
      onTap(b, () => { if (a.locked) return; if (o !== it) { slips++; miss(a, b, ['tryagain']); setTimeout(() => { if (b.isConnected && !a.locked) sample(o.id); }, 420); return; } b.classList.add('right'); sample(o.id); win(a, ['mi_' + o.id], centre(b)); }); });
    await prompt(a, 'mu_ear'); if (alive(tok) && root.isConnected && !a.locked) hear();
  };
  a.next();
}
