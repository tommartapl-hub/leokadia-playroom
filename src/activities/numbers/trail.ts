/* Number trail: numbers in a row with one missing. Up by one, then a gap in the middle, then backwards, then in twos. Tapping a number says it. */
import { el } from '../../core/dom';
import { onTap } from '../../core/input';
import { mind } from '../../core/mind';
import { activity, praise, prompt } from '../../core/screens';
import { MAX, langs } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';
import { NUMKEYS } from './counter';
import { from, pickNumber } from './pick';

activity({
  id: 'trail', key: 'nx_title', digits: '4 5 ?', a: '#ffc2e6', b: '#e0559f', s: '#9c2a6b',
  keys: () => ['nx_next', 'nx_gap', ...NUMKEYS()],
  start() { this.next!(); },
  next() {
    const a = this, level = mind('trail').level, step = level === 5 ? 2 : level === 4 ? -1 : 1, top = level === 1 ? 10 : MAX(), count = 4, span = Math.abs(step) * (count - 1);
    let lo: number, nums: number[]; do { lo = from(1, top - span); if (step === 2 && lo % 2) lo = Math.min(top - span, lo + 1); nums = Array.from({ length: count }, (_, i) => step > 0 ? lo + i * step : lo + span + i * step); } while (nums[0] === a.was); a.was = nums[0];
    const hole = level < 3 ? count - 1 : from(1, count - 1), answer = nums[hole], row = el('div', 'nxrow'); let gap: HTMLElement;
    nums.forEach((n, i) => {
      const b = el('button', 'nxcard grow' + (i === hole ? ' gap' : ''), i === hole ? '?' : String(n)); b.style.setProperty('--g', i * 0.12 + 's'); b.setAttribute('aria-label', i === hole ? 'The missing number' : String(n)); if (i === hole) gap = b;
      onTap(b, () => { if (a.locked) return; if (i === hole) { sfx.tap(); say(a.promptKey!, { hl: a.pill }); } else { sfx.step(i + 1); say('n' + n, { only: [langs()[0]] }); } }); row.appendChild(b);
    });
    a.play.innerHTML = ''; a.play.appendChild(row);
    pickNumber(a, answer, top, 5, () => { gap.textContent = String(answer); gap.classList.replace('gap', 'found'); return ['n' + answer, praise()]; }); prompt(a, hole === count - 1 ? 'nx_next' : 'nx_gap');
  },
});