/* Find Leokadia: the start screen, with ten big picture buttons (a star count on each, and a stamp when a page is done).
   It becomes a layer of the shared world map once the map is built; pages not built yet say "coming soon". */
import { img } from '../../core/art';
import { centre, el, esc } from '../../core/dom';
import { burst } from '../../core/fx';
import { onTap } from '../../core/input';
import { activity, go, prompt, type Act } from '../../core/screens';
import { langs, pick2 } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';
import { FIND_PAGES } from '../../content/find-words';
import { isBuilt, progressOf, sceneState, starsFor } from './scene';

activity({
  id: 'findmap', key: 'fl_title', art: 'home/find', a: '#ffd166', b: '#ff9f1c', s: '#d37a00', noStars: true,
  keys: () => ['fl_title', 'fl_soon', ...FIND_PAGES.map(p => `fl_p_${p.id}`)],
  start() {
    const a = this as Act;
    const grid = el('div', 'fl-pages');
    FIND_PAGES.forEach((p, i) => {
      const ready = isBuilt(p.id), pr = progressOf(p.id), st = starsFor(pr, p.items.length);
      const b = el('button', 'fl-page' + (ready ? '' : ' soon') + (pr.done ? ' done' : ''));
      b.style.setProperty('--d', (i * 0.05) + 's');
      b.innerHTML = `<span class="pic">${img(p.art)}${ready ? '' : `<span class="lock">${img('1f512')}</span>`}${pr.done ? '<span class="stamp">✓</span>' : ''}</span>`
        + `<span class="nm">${langs().map((l, j) => `<${j ? 'small' : 'span'}>${esc(pick2(p.en, p.pl, l))}</${j ? 'small' : 'span'}>`).join('')}</span>`
        + `<span class="st">${[0, 1, 2].map(k => `<i class="${k < st ? 'on' : ''}">★</i>`).join('')}</span>`;
      onTap(b, () => {
        if (!ready) { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); sfx.toot(); say([`fl_p_${p.id}`, 'fl_soon'], { hl: a.pill }); return; }
        sfx.chime(); const [x, y] = centre(b); burst(x, y, 30);
        sceneState.page = p.id; go('findscene');
      });
      grid.appendChild(b);
    });
    a.play.innerHTML = ''; a.play.appendChild(grid);
    prompt(a, 'fl_title');
  },
});
