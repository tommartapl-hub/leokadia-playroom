/* Hide and seek: in, on, under, next to, behind. She hears where somebody is hiding and finds that picture. */
import { HIDERS, SPOTS } from '../../content/think-words';
import { centre, el, rnd, shuffle } from '../../core/dom';
import { onTap } from '../../core/input';
import { learn, mind } from '../../core/mind';
import { hasPics, holdPics, dropPics, pic } from '../../core/pictures';
import { activity, miss, praise, prompt, win } from '../../core/screens';

const PICS = ['egg/basket', 'pirate/chest', 'abc/umbrella', ...HIDERS.map(h => h.art)];
/** One small scene: the friend, and the thing it is hiding by. The basket is drawn twice, so that its front covers the friend. */
export function hideScene(who: typeof HIDERS[number], spot: string) {
  const im = (src: string, cls: string) => `<img alt="" class="${cls}" src="${pic(src)}">`, friend = im(who.art, 'who'), prop = spot === 'in' ? 'egg/basket' : spot === 'under' ? 'abc/umbrella' : 'pirate/chest';
  const inner = spot === 'behind' ? friend + im(prop, 'prop') : spot === 'in' ? im(prop, 'prop') + friend + im(prop, 'prop front') : im(prop, 'prop') + friend;
  return `<span class="hdscene ${spot}">${inner}</span>`;
}

activity({
  id: 'hide', key: 'hd_title', art: 'egg/basket', a: '#a9e8f5', b: '#35a3c9', s: '#176a8a',
  keys: () => HIDERS.flatMap(h => SPOTS.flatMap(s => [`hd_find_${h.id}_${s.id}`, `hd_is_${h.id}_${s.id}`])),
  ready: () => hasPics(PICS),
  prepare: () => holdPics('hide', PICS),
  leave() { setTimeout(() => { if (!this.root.classList.contains('on')) dropPics('hide'); }, 1500); },
  start() { this.next!(); },
  next() {
    const a = this, level = mind('hide').level, n = Math.min(4, level + 1); let who: typeof HIDERS[number], spot: typeof SPOTS[number]; do { who = rnd(HIDERS); spot = rnd(SPOTS); } while (who.id + spot.id === a.want); a.want = who.id + spot.id;
    // First only the place differs. At the top, somebody else may be hiding in the right place too, so both words matter.
    const near = SPOTS.filter(s => s !== spot).map(s => ({ who, s })), cards = [{ who, s: spot }]; if (level > 3) cards.push({ who: rnd(HIDERS.filter(h => h !== who)), s: spot }); cards.push(...shuffle(near).slice(0, n - cards.length));
    const row = el('div', 'hdrow'), ask = `hd_find_${who.id}_${spot.id}`; row.style.setProperty('--n', String(n)); let first = true;
    shuffle(cards).forEach((c, i) => {
      const b = el('button', 'hdcard grow', hideScene(c.who, c.s.id)); b.style.setProperty('--g', i * 0.1 + 's'); b.dataset.pick = c.who.id + c.s.id; b.setAttribute('aria-label', `${c.who.en} ${c.s.en}`); row.appendChild(b);
      onTap(b, () => {
        if (a.locked) return;
        if (b.dataset.pick !== a.want) { if (first) { first = false; learn('hide', false, 4); } miss(a, b, [`hd_is_${c.who.id}_${c.s.id}`, ask]); return; }
        if (first) learn('hide', true, 4); b.classList.add('pop'); win(a, [`hd_is_${who.id}_${spot.id}`, praise()], centre(b));
      });
    });
    a.play.innerHTML = ''; a.play.appendChild(row); a.foot.innerHTML = ''; prompt(a, ask);
  },
});