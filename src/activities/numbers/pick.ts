/* Three number buttons under a question. Only the first try counts towards her level. */
import { centre, el, shuffle } from '../../core/dom';
import { onTap } from '../../core/input';
import { learn } from '../../core/mind';
import { miss, win, type Act } from '../../core/screens';

const NUMBTN = [['#ff8fb0', '#ff3b6b', '#c4194a'], ['#8fe3ff', '#2f9bff', '#1a6dc4'], ['#a6ef6a', '#2fb862', '#18884a']];
export const from = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1));

/** right: what is said, and anything to show, when she finds it. wrong: a hint on the screen before she tries again. */
export function pickNumber(a: Act, answer: number, hi: number, top: number, right: () => string[], wrong?: () => void) {
  let first = true; a.answer = answer; a.foot.innerHTML = '';
  const near = [answer - 1, answer + 1, answer + 2, answer - 2].filter(v => v >= 1 && v <= Math.max(hi, 3));
  shuffle([answer, ...shuffle(near).slice(0, 2)]).forEach((v, i) => {
    const b = el('button', 'numbtn grow'), [c1, c2, c3] = NUMBTN[i]; b.textContent = String(v); b.dataset.n = String(v); b.style.cssText = `--c1:${c1};--c2:${c2};--c3:${c3};--g:${0.25 + i * 0.1}s`;
    onTap(b, () => {
      if (a.locked) return;
      if (v === answer) { if (first) learn(a.id, true, top); b.classList.add('pop'); win(a, right(), centre(b)); return; }
      if (first) { first = false; learn(a.id, false, top); } wrong?.(); miss(a, b, ['n' + v, 'tryagain', a.promptKey!]);
    });
    a.foot.appendChild(b);
  });
}