/* Dot dice: how many dots, seen at a glance? One die first, then two. Tapping a die says what it shows. */
import { el } from '../../core/dom';
import { onTap } from '../../core/input';
import { mind } from '../../core/mind';
import { activity, praise, prompt } from '../../core/screens';
import { langs } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';
import { NUMKEYS } from './counter';
import { from, pickNumber } from './pick';

/** Which of the nine places on a face have a dot. */
const FACES = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]], TINT = ['#ff6f7f', '#4b9bff'];

activity({
  id: 'dice', key: 'dc_title', art: 'count/ladybird', a: '#ffe08a', b: '#ffb020', s: '#b87400',
  keys: () => ['dc_ask', ...NUMKEYS().slice(0, 12)],
  start() { this.next!(); },
  next() {
    const a = this, level = mind('dice').level, top = [4, 6, 8, 10][level - 1]; let n: number; do { n = from(level > 2 ? 3 : 1, top); } while (n === a.n); a.n = n;
    const first = level < 3 ? n : from(Math.max(1, n - 6), Math.min(6, n - 1)), row = el('div', 'dcrow');
    for (const [i, v] of (level < 3 ? [n] : [first, n - first]).entries()) {
      const d = el('button', 'dcdie grow', Array.from({ length: 9 }, (_, k) => `<i class="${FACES[v].includes(k) ? 'on' : ''}"></i>`).join('')); d.style.setProperty('--g', i * 0.15 + 's'); d.style.setProperty('--c', TINT[i]); d.style.setProperty('--turn', (i ? 1 : -1) * from(3, 9) + 'deg'); d.dataset.v = String(v); d.setAttribute('aria-label', 'Die');
      onTap(d, () => { if (a.locked) return; sfx.step(v); say('n' + v, { only: [langs()[0]] }); }); row.appendChild(d);
    }
    a.play.innerHTML = ''; a.play.appendChild(row); pickNumber(a, n, top, 4, () => ['n' + n, praise()]); prompt(a, 'dc_ask');
  },
});