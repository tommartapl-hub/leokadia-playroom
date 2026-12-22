/* Listen / Find decks: animals and vehicles share one engine.
   Listen: tap any card to see it big and hear its name and sound. Find: "Where is the cow?" from three cards. */
import { img } from '../../core/art';
import { $, centre, el, esc, rnd, shuffle, sleep } from '../../core/dom';
import { burst } from '../../core/fx';
import { onTap } from '../../core/input';
import { fitGrid } from '../../core/layout';
import { activity, miss, praise, prompt, stars, win, type Act } from '../../core/screens';
import { label, langs, pick2, wordsHTML } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { hush, say } from '../../core/voice';

export interface DeckItem { id: string; art: string; en: string; pl: string; soundEn: string; soundPl: string }
const TINT: Record<string, [string, string]> = {
  dog: ['#ffd166', '#e0a800'], cat: ['#ffb3d1', '#e5739b'], cow: ['#b8f28b', '#6cc95a'], duck: ['#8fe3ff', '#2a9df4'], pig: ['#ffc8dd', '#e5739b'], sheep: ['#e6e8f5', '#a9adc6'], frog: ['#a6ef6a', '#38b000'], horse: ['#f6b37f', '#c76b29'], chicken: ['#ffe08a', '#e0a800'], owl: ['#d3c1ff', '#8a63e8'],
  car: ['#ffb3c1', '#e5397b'], train: ['#8fe3ff', '#2a8df4'], plane: ['#cfe6ff', '#6a9fe0'], boat: ['#a8f0ff', '#2fb5d4'], bus: ['#ffe08a', '#e0a800'], fire: ['#ffb3a3', '#e04a2f'], tractor: ['#b8f28b', '#4fae3a'], heli: ['#d3c1ff', '#8a63e8'],
};

/* The big "spotlight" card is shared by the decks and the family photos. Tapping it closes it. */
export const spot = { gen: 0 };
export function initSpot() {
  onTap($('spot'), () => { spot.gen++; $('spot').hidden = true; hush(); sfx.tap(); });
}

export function deckActivity(cfg: { id: string; key: string; art: string; a: string; b: string; s: string; items: DeckItem[]; say: (it: DeckItem) => string; where: (it: DeckItem) => string }) {
  return activity({
    ...cfg, mode: 'listen',
    keys: () => cfg.items.flatMap(it => [cfg.say(it), cfg.where(it)]).concat('listen', 'whereis'),
    start() {
      const a = this;
      a.foot.innerHTML = `<div class="modeswitch" role="group" aria-label="Mode"><button data-m="listen">${img('1f442')}<span>${esc(label('listen')[0])}</span></button><button data-m="find">${img('1f50d')}<span>${esc(label('whereis')[0])}</span></button></div>`;
      a.foot.querySelectorAll<HTMLElement>('[data-m]').forEach(b => onTap(b, () => { sfx.tap(); a.setMode(b.dataset.m); }));
      a.setMode(a.mode);
    },
    setMode(m: 'listen' | 'find') {
      const a = this as Act; a.mode = m; a.score = 0; a.locked = false;
      a.foot.querySelectorAll<HTMLElement>('[data-m]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === m)));
      a.noStars = m === 'listen'; stars(a);
      if (m === 'listen') { a.drawDeck(cfg.items, false); prompt(a, a.key); } else { a.target = null; a.next!(); }
    },
    drawDeck(list: DeckItem[], pick: boolean) {
      const a = this as Act, d = el('div', 'deck');
      list.forEach(it => {
        const [tint, shade] = TINT[it.id] || ['#eceafd', '#d8d6f0'];
        const b = el('button', 'card' + (pick ? ' grow' : '')); b.style.cssText = `--a:${tint};--s:${shade};--d:${Math.random() * 2}s`;
        b.innerHTML = img(it.art) + (pick ? '' : `<span class="lbl">${esc(pick2(it.en, it.pl, langs()[0]))}</span>`);
        b.setAttribute('aria-label', it.en); b.dataset.id = it.id;
        onTap(b, () => pick ? a.pick(it, b) : a.show(it, b));
        d.appendChild(b);
      });
      a.play.innerHTML = ''; a.play.appendChild(d);
      fitGrid(d, [{ aspect: 1.02, max: pick ? 40 : 34 }]);
    },
    async show(it: DeckItem, from: Element) {
      sfx.chime(); const [x, y] = centre(from); burst(x, y, 20);
      const sc = $('spotcard'); sc.style.setProperty('--a', (TINT[it.id] || ['#eceafd'])[0]);
      sc.innerHTML = img(it.art) + `<div class="words">${wordsHTML(null, [it.en, it.pl])}</div><div class="s3">${langs().map(l => esc(pick2(it.soundEn, it.soundPl, l))).join(' · ')}</div>`;
      $('spot').hidden = false; const mine = ++spot.gen;
      const ok = await say(cfg.say(it), { hl: sc.querySelector('.words') });
      if (ok && mine === spot.gen) { await sleep(900); if (mine === spot.gen) $('spot').hidden = true; }
    },
    next() {
      const a = this; let t: DeckItem;
      do { t = rnd(cfg.items); } while (t === a.target);
      a.target = t;
      a.drawDeck(shuffle([t, ...shuffle(cfg.items.filter(i => i !== t)).slice(0, 2)]), true);
      prompt(a, cfg.where(t));
    },
    pick(it: DeckItem, b: Element) {
      const a = this as Act; if (a.locked) return;
      if (it === a.target) { b.classList.add('pop'); win(a, [cfg.say(it), praise()], centre(b)); }
      else miss(a, b, [cfg.say(it), cfg.where(a.target)]);
    },
  });
}
