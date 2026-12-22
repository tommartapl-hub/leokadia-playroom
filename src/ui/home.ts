/* Home: Leokadia's name, the tabs and a tile per activity. Tabs and tiles are ordinary taps; the gear is press-and-hold. */
import { img } from '../core/art';
import { $, centre, el, esc } from '../core/dom';
import { burst } from '../core/fx';
import { onTap } from '../core/input';
import { fitGrid } from '../core/layout';
import { ACTS, go, registerScreen } from '../core/screens';
import { S, label, save } from '../core/settings';
import { sfx } from '../core/sfx';
import { say } from '../core/voice';
import { pic } from '../core/pictures';
import { eggsReady, nextFoil } from '../activities/eggs/basket';

export const TABS = [
  { id: 'numbers', key: 'tab_numbers', art: '1f522', games: ['count', 'find', 'howmany', 'train', 'bubbles'] },
  { id: 'words', key: 'tab_words', art: '1f4ac', games: ['animals', 'vehicles', 'body', 'food', 'opposites'] },
  { id: 'art', key: 'tab_art', art: '1f3a8', games: ['colours', 'shapes', 'paint', 'memory'] },
  { id: 'explore', key: 'fl_tab', art: '1f5fa', games: ['findmap', 'football', 'cook', 'swim'] },
  { id: 'family', key: 'tab_family', art: '1f46a', games: ['family'] },
  { id: 'stickers', key: 't_stickers', art: '1f31f', games: [] as string[] },
];

export function initHome() {
  'Leokadia'.split('').forEach((ch, i) => {
    const s = el('span'); s.textContent = ch; s.style.animationDelay = (i * 0.12) + 's';
    s.style.setProperty('--c', ['#ff3b6b', '#ff8a1f', '#e0a800', '#2fb54a', '#2f7bff', '#6a4dff', '#ff4fb8', '#ff3b6b'][i]);
    $('name').appendChild(s);
  });
  onTap($('stkChip'), () => { sfx.tap(); go('stickers').then(() => say('t_stickers')); });
  const toys = el('button', 'stkchip eggchip'); toys.id = 'toyChip'; toys.hidden = true;
  onTap(toys, () => { sfx.tap(); go('toys'); }); $('stkChip').before(toys);
  registerScreen('home', { keys: () => ['hello', 'home', ...TABS.map(t => t.key)], draw: drawHome });
}

export function drawHome() {
  const tabs = $('tabs'); tabs.innerHTML = '';
  TABS.forEach(t => {
    const b = el('button', 'tab'); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(S.tab === t.id)); b.dataset.tab = t.id;
    const [l1, l2] = label(t.key);
    b.innerHTML = `${img(t.art)}<span class="tl">${esc(l1)}${l2 ? `<small>${esc(l2)}</small>` : ''}</span>`;
    onTap(b, () => {
      sfx.tap();
      if (t.id === 'stickers') { go('stickers').then(() => say('t_stickers')); return; }
      if (S.tab === t.id) { say(t.key); return; }
      S.tab = t.id; save(); drawHome(); say(t.key);
    });
    tabs.appendChild(b);
  });
  const tab = TABS.find(t => t.id === S.tab) || TABS[0];
  const tiles = $('tiles'); tiles.innerHTML = ''; tiles.removeAttribute('style');
  // A game appears once all its pictures are there.
  tab.games.filter(g => !ACTS[g].ready || ACTS[g].ready()).forEach((gid, i) => {
    const g = ACTS[gid];
    const b = el('button', 'tile grow'); b.style.cssText = `--a:${g.a};--b:${g.b};--s:${g.s};--d:${i * 0.35}s;--g:${i * 0.06}s`; b.dataset.game = gid;
    const [l1, l2] = label(g.key);
    b.innerHTML = `<span class="art ${g.digits ? 'digits' : ''}">${g.digits || img(g.art!)}</span><span class="txt"><span class="t1">${esc(l1)}</span>${l2 ? `<span class="t2">${esc(l2)}</span>` : ''}</span>`;
    onTap(b, () => { sfx.chime(); const [x, y] = centre(b); burst(x, y, 24); go(gid); });
    tiles.appendChild(b);
  });
  fitGrid(tiles, [{ cls: 'lay-row', aspect: 0.42, max: 72 }, { cls: 'lay-col', aspect: 1.05, max: 44, weight: 0.9 }]);
  $('stkCount').textContent = String(S.stickers);
  $('stkLabel').textContent = label('t_stickers')[0];
  // The toy shelf appears with her first egg.
  const chip = $('toyChip'), { waiting, toys } = S.eggs; chip.hidden = !eggsReady() || !(waiting || toys.length);
  if (!chip.hidden) chip.innerHTML = `<img alt="" src="${pic('egg/foil-' + nextFoil())}"><span>${esc(label('eg_toys')[0])}</span><span class="count">${toys.length}</span>`;
}
