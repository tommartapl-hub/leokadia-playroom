/* Memory pairs: 2 pairs, then 3, then 3. Turning a card says the animal's name. */
import { ANIMALS, type Animal } from '../../content/content';
import { img } from '../../core/art';
import { centre, el, shuffle, sleep } from '../../core/dom';
import { burst } from '../../core/fx';
import { onTap } from '../../core/input';
import { fitGrid } from '../../core/layout';
import { activity, alive, praise, prompt, screenToken, win, type Act } from '../../core/screens';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';

activity({
  id: 'memory', key: 't_memory', art: 'animals/owl', a: '#cdb4ff', b: '#7b4dff', s: '#4f2fc4', goal: 3,
  keys: () => [...ANIMALS.map(x => 'an_' + x.id), 'memory_go', 'match'],
  start() { this.round = this.forceRound ?? 0; this.next!(); },
  next() {
    const a = this, pairs = [2, 3, 3][Math.min(a.round++, 2)];
    const chosen = shuffle(ANIMALS).slice(0, pairs), cards = shuffle([...chosen, ...chosen]);
    a.open = []; a.left = pairs; a.locked = false;
    const grid = el('div', 'mem');
    cards.forEach((an, i) => {
      const c = el('button', 'mcard grow', `<div class="in"><div class="f">${img('2b50')}</div><div class="b">${img(an.art)}</div></div>`);
      c.style.setProperty('--g', (i * 0.05) + 's'); c.dataset.id = an.id;
      onTap(c, () => a.flip(c, an));
      grid.appendChild(c);
    });
    a.play.innerHTML = ''; a.play.appendChild(grid);
    fitGrid(grid, [{ aspect: 1.1, max: 34 }]);
    prompt(a, 'memory_go');
  },
  async flip(c: HTMLElement, an: Animal) {
    const a = this as Act;
    if (a.locked || c.classList.contains('up')) return;
    c.classList.add('up'); sfx.tap(); a.open.push([c, an]);
    if (a.open.length === 1) { say('an_' + an.id, { hl: a.pill }); return; }
    a.locked = true; const tok = screenToken;
    const [[c1, a1], [c2, a2]] = a.open as [HTMLElement, Animal][]; a.open = [];
    if (a1 === a2) {
      c1.classList.add('matched'); c2.classList.add('matched'); const at = centre(c2); burst(at[0], at[1], 24);
      if (--a.left === 0) { win(a, ['an_' + an.id, 'match', praise()], at); return; }
      sfx.chime(); await say(['an_' + an.id, 'match']); if (alive(tok)) a.locked = false;
    } else {
      await say('an_' + an.id); if (!alive(tok)) return;
      await sleep(450); c1.classList.remove('up'); c2.classList.remove('up'); a.locked = false;
    }
  },
});
