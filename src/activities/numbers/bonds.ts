/* Make five and ten: a tray with some places empty. How many more are needed? A wrong answer lights up the empty places, so that she can count them. */
import { CRITTERS } from '../../content/content';
import { img } from '../../core/art';
import { el, rnd } from '../../core/dom';
import { mind } from '../../core/mind';
import { activity, prompt } from '../../core/screens';
import { NUMKEYS } from './counter';
import { from, pickNumber } from './pick';

activity({
  id: 'bonds', key: 'bd_title', art: 'count/star', a: '#c9c4ff', b: '#7568e8', s: '#4238a8',
  keys: () => ['bd_ask5', 'bd_ask10', ...NUMKEYS().slice(0, 10), ...[5, 10].flatMap(t => Array.from({ length: t - 1 }, (_, i) => `bd_${t}_${i + 1}`))],
  start() { this.next!(); },
  next() {
    const a = this, level = mind('bonds').level, all = level < 3 ? 5 : 10; let have: number; do { have = level === 1 ? from(2, 4) : level === 3 ? from(5, 9) : from(1, all - 1); } while (have === a.have && a.all === all); a.have = have; a.all = all;
    const thing = rnd(CRITTERS)[1], tray = el('div', 'tray bdtray'); for (let i = 0; i < all; i++) tray.appendChild(el('span', 'bdcell' + (i < have ? '' : ' empty'), img(thing)));
    a.play.innerHTML = ''; a.play.appendChild(tray);
    pickNumber(a, all - have, all, 4, () => { tray.querySelectorAll<HTMLElement>('.empty').forEach((c, i) => { c.style.setProperty('--g', i * 0.12 + 's'); c.classList.replace('empty', 'filled'); }); return [`bd_${all}_${have}`]; }, () => { tray.classList.remove('look'); void tray.offsetWidth; tray.classList.add('look'); });
    prompt(a, 'bd_ask' + all);
  },
});