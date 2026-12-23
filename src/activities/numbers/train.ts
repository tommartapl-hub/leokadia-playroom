/* Number train: fill exactly N seats, one passenger per tap, then the train leaves. */
import { CRITTERS } from '../../content/content';
import { img } from '../../core/art';
import { centre, el, range, rnd, sleep } from '../../core/dom';
import { burst } from '../../core/fx';
import { onTap } from '../../core/input';
import { activity, alive, celebrate, prompt, screenToken, stars } from '../../core/screens';
import { MAX, wordsHTML } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';
import { NUMKEYS, counter } from './counter';

const WAGON = [['#ff8fb0', '#ff3b6b'], ['#8fe3ff', '#2f9bff'], ['#a6ef6a', '#2fb862'], ['#ffd166', '#ff9f1c']];
export const trainTest: { force?: number } = {};

activity({
  id: 'train', key: 't_train', art: 'train/engine', a: '#8fe3ff', b: '#2f7bff', s: '#1a5bc4', goal: 3,
  keys: () => [...NUMKEYS(), ...range('countto', 3, 20), 'train_go'],
  start() { this.next!(); },
  next() {
    const a = this, max = MAX(); let n: number;
    do { n = 3 + Math.floor(Math.random() * (max - 2)); } while (n === a.n);
    if (trainTest.force) n = trainTest.force;
    a.n = n; a.k = 0; a.finished = false; a.finishing = false;
    const wagons = Math.ceil(n / 5), rider = rnd(CRITTERS)[1], vmin = Math.min(innerWidth, innerHeight) / 100;
    const W = a.play.clientWidth || innerWidth * 0.94, avail = (a.play.clientHeight || innerHeight * 0.6) - 33 * vmin;
    const fitSeat = (k: number) => Math.min(innerHeight * 0.1, (W - k * 2 * vmin) / (k * 6 + 3.4));
    /* One long train, or two shorter trains on two tracks when that gives clearly bigger seats and the height allows it. */
    const one = Math.min(fitSeat(wagons), avail / 3.8), two = Math.min(fitSeat(Math.ceil(wagons / 2)), (avail - 4 * vmin) / 7.6);
    const split = wagons > 1 && two > one * 1.15;
    const perRow = split ? [Math.ceil(wagons / 2), Math.floor(wagons / 2)] : [wagons];
    const seat = split ? two : one;
    const plat = el('div', 'platform'); plat.style.setProperty('--seat', seat + 'px');
    const trains: HTMLElement[] = []; let ix = 0, wix = 0;
    perRow.forEach((count, r) => {
      const rail = el('div', 'rail'), train = el('div', 'train arrive');
      train.innerHTML = `<div class="engine">${img('train/engine')}${r === 0 ? `<span class="goal">${n}</span>` : ''}</div>`;
      for (let w = 0; w < count; w++, wix++) {
        const wg = el('div', 'wagon'); const [w1, w2] = WAGON[wix % WAGON.length]; wg.style.setProperty('--w1', w1); wg.style.setProperty('--w2', w2);
        const here = Math.min(5, n - ix); wg.style.gridTemplateColumns = `repeat(${here}, var(--seat))`;
        for (let s = 0; s < here; s++, ix++) wg.appendChild(el('div', 'seat'));
        train.appendChild(wg);
      }
      rail.appendChild(train); plat.appendChild(rail); trains.push(train);
    });
    const queue = el('div', 'queue'), btn = el('button', '', img(rider)); btn.setAttribute('aria-label', 'Next passenger');
    queue.appendChild(btn); plat.appendChild(queue);
    a.play.innerHTML = ''; a.play.appendChild(plat);
    const seats = trains.flatMap(t => [...t.querySelectorAll<HTMLElement>('.seat')]).slice(0, n);
    const sayNum = counter(a, async () => {
      const tok = screenToken; sfx.toot();
      await say('train_go', { hl: a.pill }); if (!alive(tok)) return;
      trains.forEach(t => { t.classList.remove('arrive'); t.classList.add('away'); }); sfx.whoosh();
      await sleep(1700); if (!alive(tok)) return;
      a.score++; stars(a);
      if (a.score >= a.goal) { if (!await celebrate('fivestars')) return; a.score = 0; stars(a); }
      if (alive(tok)) a.next!();
    });
    // The passenger button is tapped over and over on purpose, so it uses a shorter debounce than other controls.
    onTap(btn, () => {
      if (a.finished) return;
      const s = seats[a.k++]; s.innerHTML = img(rider) + `<span class="tag">${a.k}</span>`; s.classList.add('done');
      sfx.step(a.k); const [x, y] = centre(s); burst(x, y, 10, 0.5);
      if (a.k === n) { a.finished = true; a.promptKey = 'train_go'; a.pill.innerHTML = wordsHTML('train_go'); }
      sayNum(a.k);
    }, { debounce: 180 });
    prompt(a, 'countto' + n);
  },
});
