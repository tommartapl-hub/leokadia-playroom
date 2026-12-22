/* How many? Count the things on the tray (tapping counts them aloud), then pick the number. */
import { CRITTERS } from '../../content/content';
import { img } from '../../core/art';
import { centre, el, rnd, shuffle } from '../../core/dom';
import { onTap } from '../../core/input';
import { activity, miss, praise, prompt, win } from '../../core/screens';
import { MAX, langs } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';
import { NUMKEYS } from './counter';

const NUMBTN = [['#ff8fb0', '#ff3b6b', '#c4194a'], ['#8fe3ff', '#2f9bff', '#1a6dc4'], ['#a6ef6a', '#2fb862', '#18884a']];

activity({
  id: 'howmany', key: 't_howmany', art: 'count/strawberry', a: '#ffa3b8', b: '#ff4f7b', s: '#c4194a',
  keys: () => NUMKEYS().slice(0, 12),
  start() { this.next!(); },
  next() {
    const a = this, top = Math.min(10, MAX()); let n: number;
    do { n = 1 + Math.floor(Math.random() * top); } while (n === a.n);
    a.n = n; a.tapped = 0;
    const thing = rnd(CRITTERS)[1], cols = Math.min(5, n);
    const tray = el('div', 'tray'); tray.style.setProperty('--cz', 'min(15vmin,15vw)'); tray.style.gridTemplateColumns = `repeat(${cols}, var(--cz))`;
    for (let i = 0; i < n; i++) {
      const t = el('button', 'thing grow', img(thing) + '<span class="tag"></span>'); t.style.setProperty('--g', (i * 0.07) + 's');
      onTap(t, () => {
        if (t.classList.contains('done') || a.locked) return;
        a.tapped++; t.classList.add('done'); t.querySelector('.tag')!.textContent = String(a.tapped); sfx.step(a.tapped);
        say('n' + a.tapped, { only: [langs()[0]], gap: 0.1 });
      });
      tray.appendChild(t);
    }
    a.play.innerHTML = ''; a.play.appendChild(tray);
    const opts = shuffle([...shuffle([n - 1, n + 1, n + 2, n - 2].filter(v => v >= 1 && v <= Math.max(top, 3))).slice(0, 2), n]);
    a.foot.innerHTML = '';
    opts.forEach((v, i) => {
      const b = el('button', 'numbtn grow'); b.textContent = String(v);
      const [c1, c2, c3] = NUMBTN[i]; b.style.cssText = `--c1:${c1};--c2:${c2};--c3:${c3};--g:${0.25 + i * 0.1}s`;
      onTap(b, () => {
        if (a.locked) return;
        if (v === a.n) {
          tray.querySelectorAll('.thing').forEach((t, k) => { t.classList.add('done'); t.querySelector('.tag')!.textContent = String(k + 1); });
          b.classList.add('pop'); win(a, ['n' + v, praise()], centre(b));
        } else miss(a, b, ['tryagain', 't_howmany']);
      });
      a.foot.appendChild(b);
    });
    prompt(a, 't_howmany');
  },
});
