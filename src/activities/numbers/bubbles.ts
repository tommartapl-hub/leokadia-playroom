/* Pop in order: pop the bubbles 1, 2, 3… The next one to pop glows. Rounds grow 5 → 8 → 10 → 12 → 15. */
import { centre, el, range, shuffle } from '../../core/dom';
import { burst, shake } from '../../core/fx';
import { onTap } from '../../core/input';
import { activity, praise, win } from '../../core/screens';
import { MAX, wordsHTML } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';
import { NUMKEYS } from './counter';

activity({
  id: 'bubbles', key: 't_bubbles', art: 'count/fish', a: '#cfe9ff', b: '#7fb8ff', s: '#4d7fd1', goal: 3,
  keys: () => [...NUMKEYS(), 'bubbles_go', ...range('thats', 1, 20)],
  start() { this.round = this.forceRound ?? 0; this.next!(); },
  next() {
    const a = this, sizes = [5, 8, 10, 12, 15], n = Math.min(MAX(), sizes[Math.min(a.round++, sizes.length - 1)]);
    a.want = 1;
    a.promptKey = 'bubbles_go'; a.pill.innerHTML = wordsHTML('bubbles_go');   // header settles before we measure
    const box = el('div', 'soapbox'); a.play.innerHTML = ''; a.play.appendChild(box);
    const W = box.clientWidth, H = box.clientHeight * 0.96;
    const bs = Math.max(60, Math.min(H / 3.3, W / 5.6, Math.sqrt((W * H) / (n * 2.6))));
    const cols = Math.max(2, Math.floor(W / (bs * 1.18))), rows = Math.max(1, Math.floor(H / (bs * 1.12)));
    const cw = W / cols, ch = H / rows;
    const cells = shuffle(Array.from({ length: cols * rows }, (_, i) => i)).slice(0, n);
    cells.forEach((cell, i) => {
      const num = i + 1, c = cell % cols, r = Math.floor(cell / cols);
      const x = c * cw + (cw - bs) / 2 + (Math.random() - 0.5) * (cw - bs) * 0.7, y = r * ch + (ch - bs) / 2 + (Math.random() - 0.5) * (ch - bs) * 0.7;
      const b = el('button', 'soap' + (num === 1 ? ' next' : ''), `<span>${num}</span>`);
      b.style.cssText = `--bs:${bs}px;left:${(x / W * 100).toFixed(2)}%;top:${(y / box.clientHeight * 100).toFixed(2)}%;--g:${i * 0.05}s;--d:${Math.random() * 2}s`;
      onTap(b, () => {
        if (a.locked || b.classList.contains('yes')) return;
        if (num === a.want) {
          a.want++; sfx.pop(); const at = centre(b); burst(at[0], at[1], 14, 0.6); b.classList.add('yes'); b.classList.remove('next');
          const nx = [...box.children].find(e => +(e.textContent || 0) === a.want); if (nx) nx.classList.add('next');
          if (num === n) win(a, ['n' + num, praise()], at); else say('n' + num, { gap: 0.12 });
        } else { shake(b); sfx.boing(); say('thats' + num); }
      });
      box.appendChild(b);
    });
    say('bubbles_go', { hl: a.pill });
  },
});
