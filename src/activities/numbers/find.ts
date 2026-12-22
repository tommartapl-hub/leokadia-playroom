/* Find the number: three floating bubbles, one is the number she hears. */
import { centre, el, range, shuffle } from '../../core/dom';
import { onTap } from '../../core/input';
import { activity, miss, praise, prompt, win } from '../../core/screens';
import { MAX } from '../../core/settings';
import { NUMKEYS } from './counter';

export const BUBBLE = [['#ff8fb0', '#e8346b'], ['#7fdcff', '#2a8df4'], ['#b8f28b', '#2fb54a'], ['#ffd166', '#f08c00'], ['#cdb4ff', '#7b4dff']];

activity({
  id: 'find', key: 't_find', digits: '17', a: '#a5b8ff', b: '#6a5cff', s: '#4436c4',
  keys: () => [...NUMKEYS(), ...range('find', 1, 20), ...range('thats', 1, 20)],
  start() { this.next!(); },
  next() {
    const a = this, max = MAX(); let t: number;
    do { t = 1 + Math.floor(Math.random() * max); } while (t === a.target);
    a.target = t;
    // Distractors she might confuse: ±10 (teens), ±1, ±2 and the reversed digits (12/21).
    const pool = [t + 10, t - 10, t + 1, t - 1, t + 2, t - 2, +String(t).split('').reverse().join('')].filter(n => n >= 1 && n <= max && n !== t);
    const opts = shuffle([...shuffle([...new Set(pool)]).slice(0, 2), t]);
    a.play.innerHTML = '';
    opts.forEach((n, i) => {
      const [c1, c2] = BUBBLE[(i + t) % BUBBLE.length];
      const w = el('div', 'float'); w.style.setProperty('--d', (i * 0.5) + 's');
      const b = el('button', 'bubble'); b.textContent = String(n); b.style.cssText = `--c1:${c1};--c2:${c2};--g:${i * 0.12}s;--bs:min(34vmin,27vw)`;
      onTap(b, () => {
        if (a.locked) return;
        if (n === a.target) { b.classList.add('yes'); win(a, [praise(), 'n' + n], centre(b)); }
        else miss(a, b, ['thats' + n, 'find' + a.target]);
      });
      w.appendChild(b); a.play.appendChild(w);
    });
    prompt(a, 'find' + t);
  },
});
