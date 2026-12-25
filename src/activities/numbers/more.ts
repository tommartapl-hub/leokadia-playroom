/* More or less: two trays of the same thing. Which one has more, or fewer? The numbers appear on both once she has found it. */
import { CRITTERS } from '../../content/content';
import { img } from '../../core/art';
import { centre, el, rnd } from '../../core/dom';
import { onTap } from '../../core/input';
import { learn, mind } from '../../core/mind';
import { activity, miss, prompt, win } from '../../core/screens';
import { from } from './pick';

/** By level: the most on a tray, how far apart the two are, and whether she may be asked for fewer. */
const LEVELS = [{ top: 5, gap: 3, less: false }, { top: 7, gap: 2, less: true }, { top: 9, gap: 2, less: true }, { top: 10, gap: 1, less: true }];

activity({
  id: 'more', key: 'mr_title', art: 'count/apple', a: '#b6f0a0', b: '#43b85c', s: '#1f7d3a',
  keys: () => ['mr_more', 'mr_less', 'mr_yes_more', 'mr_yes_less'],
  start() { this.next!(); },
  next() {
    const a = this, L = LEVELS[mind('more').level - 1], few = from(1, L.top - L.gap), many = few + L.gap, less = L.less && Math.random() < 0.5, thing = rnd(CRITTERS)[1], ask = less ? 'mr_less' : 'mr_more';
    const pair = el('div', 'mrpair'), cards: HTMLElement[] = []; let first = true; a.want = less ? few : many;
    for (const n of Math.random() < 0.5 ? [few, many] : [many, few]) {
      const cols = n < 5 ? 2 : 3, b = el('button', 'mrtray grow', `<span class="mrgrid" style="--cols:${cols};--rows:${Math.ceil(L.top / 3) + (L.top < 6 ? 1 : 0)}">${img(thing).repeat(n)}</span><b class="mrnum">${n}</b>`); b.dataset.n = String(n); b.setAttribute('aria-label', 'Tray'); cards.push(b); pair.appendChild(b);
      onTap(b, () => {
        if (a.locked) return;
        if (n !== a.want) { if (first) { first = false; learn('more', false, 4); } miss(a, b, ['tryagain', ask]); return; }
        if (first) learn('more', true, 4); cards.forEach(c => c.classList.add('shown')); b.classList.add('pop'); win(a, [less ? 'mr_yes_less' : 'mr_yes_more'], centre(b));
      });
    }
    a.play.innerHTML = ''; a.play.appendChild(pair); prompt(a, ask);
  },
});