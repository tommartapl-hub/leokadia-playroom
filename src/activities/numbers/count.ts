/* Let's count: tap every critter in one or two ten-frames. Free counting, no stars. */
import { CRITTERS, NUM_EN, NUM_PL } from '../../content/content';
import { img } from '../../core/art';
import { centre, el, esc, rnd } from '../../core/dom';
import { burst } from '../../core/fx';
import { onTap } from '../../core/input';
import { activity, celebrate } from '../../core/screens';
import { MAX, langs, pick2, wordsHTML } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';
import { NUMKEYS, counter } from './counter';

activity({
  id: 'count', key: 't_count', art: 'count/chick', a: '#ffd166', b: '#ff9f1c', s: '#d37a00', noStars: true,
  keys: () => [...NUMKEYS(), 'tapcount', 'count10', 'count20'],
  start() {
    const a = this; a.n = 0; a.finished = false; a.finishing = false;
    a.target = MAX() >= 15 ? 20 : 10;
    const critter = rnd(CRITTERS)[1];
    a.play.innerHTML = `<div class="countwrap"><div class="readout"><div class="idle">${img('1f446')}</div></div><div class="frames ${a.target === 10 ? 'one' : ''}"></div></div>`;
    const frames = a.play.querySelector('.frames')!, readout = a.play.querySelector('.readout')!;
    const sayNum = counter(a, async () => { if (await celebrate(a.target === 20 ? 'count20' : 'count10')) a.start(0); });
    for (let f = 0; f < a.target / 10; f++) {
      const fr = el('div', 'frame');
      for (let i = 0; i < 10; i++) {
        const c = el('button', 'cell', img(critter) + '<span class="tag"></span>'); c.setAttribute('aria-label', 'Count me');
        c.querySelector('img')!.style.setProperty('--d', (Math.random() * 2) + 's');
        onTap(c, () => {
          if (a.finished) return;
          if (c.classList.contains('done')) { c.classList.remove('wobble'); void c.offsetWidth; c.classList.add('wobble'); sfx.boing(); return; }
          const n = ++a.n;
          c.classList.add('done', 'hop'); c.querySelector('.tag')!.textContent = String(n); setTimeout(() => c.classList.remove('hop'), 650);
          readout.innerHTML = `<div class="big pop">${n}</div><div class="say">${langs().map(l => esc(pick2(NUM_EN[n], NUM_PL[n], l))).join(' · ')}</div>`;
          a.foot.querySelector('.track')!.children[n - 1].classList.add('lit');
          sfx.step(n); const [x, y] = centre(c); burst(x, y, 12, 0.6);
          if (n === a.target) a.finished = true;
          sayNum(n);
        });
        fr.appendChild(c);
      }
      frames.appendChild(fr);
    }
    a.foot.innerHTML = `<div class="track">${Array.from({ length: a.target }, (_, i) => `<span class="${i >= 10 ? 'teen' : ''}">${i + 1}</span>`).join('')}</div>`;
    a.promptKey = 'tapcount'; a.pill.innerHTML = wordsHTML('tapcount');
    say(['t_count', 'tapcount'], { hl: a.pill });
  },
});
