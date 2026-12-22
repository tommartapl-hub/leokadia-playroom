/* Big and small: which one is big / small? */
import { BIGSMALL } from '../../content/content';
import { img } from '../../core/art';
import { centre, el, rnd } from '../../core/dom';
import { onTap } from '../../core/input';
import { activity, miss, praise, prompt, win } from '../../core/screens';

activity({
  id: 'opposites', key: 't_opposites', art: 'size/elephant', a: '#d3c1ff', b: '#8a63e8', s: '#5f3fc4',
  keys: () => ['which_big', 'which_small', 'big', 'small'],
  start() { this.next!(); },
  next() {
    const a = this, thing = rnd(BIGSMALL), bigFirst = Math.random() < 0.5;
    a.askBig = Math.random() < 0.5;
    const make = (big: boolean) => {
      const b = el('button', 'sizecard grow', img(thing)); b.style.setProperty('--sz', big ? '90%' : '36%'); b.dataset.big = String(big);
      onTap(b, () => {
        if (a.locked) return;
        if (big === a.askBig) { b.classList.add('pop'); win(a, [big ? 'big' : 'small', praise()], centre(b)); }
        else miss(a, b, [big ? 'big' : 'small', a.askBig ? 'which_big' : 'which_small']);
      });
      return b;
    };
    const pair = el('div', 'pair'); pair.append(make(bigFirst), make(!bigFirst));
    a.play.innerHTML = ''; a.play.appendChild(pair);
    prompt(a, a.askBig ? 'which_big' : 'which_small');
  },
});
