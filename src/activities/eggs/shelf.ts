/* The toy shelf: every toy she has found, one family of six at a time. Tap a toy and it does its trick and says its name.
   Toys still to be found are soft shadows. Eggs waiting to be opened sit in the basket underneath. */
import { TOYS, TOY_FAMILIES, type ToyFamily } from '../../content/egg-words';
import { el } from '../../core/dom';
import { onTap } from '../../core/input';
import { fitGrid } from '../../core/layout';
import { dropPics, holdPics, pic } from '../../core/pictures';
import { activity, prompt, type Act } from '../../core/screens';
import { S } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';
import { FOILS, nextFoil, openEgg, owns, toyPic } from './basket';
import { doTrick } from './tricks';

const arrow = (d: string) => `<svg viewBox="0 0 24 24"><path d="${d}" stroke="#3b2a25" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

activity({
  id: 'toys', key: 'eg_toys', art: 'egg/shelf', a: '#ffe0a3', b: '#e39a3b', s: '#a8671a', noStars: true,
  keys: () => [...TOY_FAMILIES.map(f => 'eg_f_' + f), ...TOYS.map(t => 'eg_t_' + t.id)],
  prepare: () => holdPics('toys', ['egg/shelf', 'egg/basket', ...FOILS.map(f => 'egg/foil-' + f), ...TOYS.map(t => toyPic(t.id))]),
  leave() { dropPics('toys'); },
  start() {
    const first: ToyFamily = this.show || TOYS.find(t => owns(t.id))?.family || 'farm'; this.show = '';
    draw(this, first); say(['eg_toys', 'eg_f_' + first], { hl: this.pill });
  },
});

function draw(a: Act, family: ToyFamily) {
  const page = TOY_FAMILIES.indexOf(family), mine = TOYS.filter(t => t.family === family);
  a.promptKey = 'eg_f_' + family;
  const grid = el('div', 'toyshelf fam-' + family); a.play.innerHTML = ''; a.play.appendChild(grid);
  for (const t of mine) {
    const got = owns(t.id), b = el('button', 'toyslot ' + (got ? 'got' : 'empty'), `<img alt="" src="${pic(toyPic(t.id))}">`);
    b.setAttribute('aria-label', got ? t.en : 'A toy still to find'); b.dataset.toy = t.id;
    if (got) onTap(b, () => { doTrick(b, t); say('eg_t_' + t.id); }); else b.disabled = true;
    grid.appendChild(b);
  }

  a.foot.innerHTML = `<div class="pager"><button class="round" data-p="-1" aria-label="Previous toys">${arrow('M15 5 L8 12 L15 19')}</button><span>${mine.filter(t => owns(t.id)).length} / ${mine.length}</span><button class="round" data-p="1" aria-label="More toys">${arrow('M9 5 L16 12 L9 19')}</button></div>`;
  a.foot.querySelectorAll<HTMLElement>('[data-p]').forEach(b => onTap(b, () => {
    const next = TOY_FAMILIES[(page + +b.dataset.p! + TOY_FAMILIES.length) % TOY_FAMILIES.length];
    sfx.tap(); draw(a, next); prompt(a, 'eg_f_' + next);
  }));
  if (S.eggs.waiting) {
    const b = el('button', 'round eggnav eggwait', `<img alt="" src="${pic('egg/foil-' + nextFoil())}"><b>${S.eggs.waiting}</b>`);
    b.setAttribute('aria-label', 'Open a surprise egg'); onTap(b, () => { sfx.chime(); openEgg('toys'); }); a.foot.appendChild(b);
  }
  fitGrid(grid, [{ aspect: 1, max: 40 }]);   // last, once the footer has taken its space
}
