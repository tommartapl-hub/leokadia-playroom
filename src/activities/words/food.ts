/* Feeding time: give each animal the food it asks for; the food flies to its mouth. Each guest is happy in its own funny way
   (hop, somersault, puffed cheeks, tummy dance, wagging), and shakes its head at the wrong food. */
import { FEED } from '../../content/content';
import { img } from '../../core/art';
import { centre, el, rnd, shuffle, sleep } from '../../core/dom';
import { onTap } from '../../core/input';
import { activity, alive, miss, praise, prompt, screenToken, win } from '../../core/screens';
import { burst } from '../../core/fx';
import { sfx } from '../../core/sfx';

activity({
  id: 'food', key: 't_food', art: 'food/bunny', a: '#ffe08a', b: '#ffa62b', s: '#d07a00',
  keys: () => [...FEED.flatMap(f => ['feed_' + f.id, 'f_' + f.food]), 'yum'],
  start() { this.next!(); },
  next() {
    const a = this; let t: typeof FEED[number]; do { t = rnd(FEED); } while (t === a.target); a.target = t;
    a.play.innerHTML = `<div class="diner grow">${img(t.art)}</div>`;
    a.foot.innerHTML = '';
    shuffle([t, ...shuffle(FEED.filter(f => f !== t)).slice(0, 2)]).forEach((f, i) => {
      const b = el('button', 'food grow', img(f.foodArt)); b.style.setProperty('--g', (i * 0.1) + 's'); b.setAttribute('aria-label', f.food);
      onTap(b, async () => {
        if (a.locked) return;
        if (f === t) {
          a.locked = true; const tok = screenToken;
          const d = a.play.querySelector('.diner')!, [dx, dy] = centre(d), [bx, by] = centre(b);
          b.style.animation = 'none'; b.style.zIndex = '20'; b.style.transform = `translate(${dx - bx}px,${dy - by}px) scale(.55)`;
          await sleep(620); if (!alive(tok)) return;
          b.style.opacity = '0'; d.classList.remove('noway'); d.classList.add('munch'); sfx.pop(); burst(dx, dy, 16, 0.6);
          setTimeout(() => { if (alive(tok) && d.isConnected) { d.classList.remove('munch'); d.classList.add('glad-' + t.id); sfx.boing(); } }, 800);
          win(a, ['yum', praise()], [dx, dy]);
        } else { const d = a.play.querySelector<HTMLElement>('.diner')!; d.classList.remove('noway'); void d.offsetWidth; d.classList.add('noway'); miss(a, b, ['f_' + f.food, 'feed_' + t.id]); }
      });
      a.foot.appendChild(b);
    });
    prompt(a, 'feed_' + t.id);
  },
});
