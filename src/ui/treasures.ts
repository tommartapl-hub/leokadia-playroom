/* My treasures: one page with everything she collects. Up to three stars for each, and a crown when she has them all. A tap opens that game.
   It only reads what the games have saved. Nothing here can be lost, and an empty collection is simply waiting. */
import { RECIPES } from '../content/cook-words';
import { DINOS } from '../content/dino-words';
import { TOYS } from '../content/egg-words';
import { LANDS } from '../content/encyk/index';
import { FIND_PAGES } from '../content/find-words';
import { GEMS } from '../content/gem-words';
import { DEEDS } from '../content/kind-words';
import { FISH, ISLES } from '../content/sea-words';
import { STOPS } from '../content/space-words';
import { STORIES } from '../content/story-words';
import { isBuilt, progressOf } from '../activities/find/scene';
import { art, img } from '../core/art';
import { centre, el, esc } from '../core/dom';
import { burst, shower } from '../core/fx';
import { onTap } from '../core/input';
import { fitGrid } from '../core/layout';
import { hasPics, holdPics, dropPics, pic } from '../core/pictures';
import { ACTS, activity, go, prompt } from '../core/screens';
import { S, label } from '../core/settings';
import { sfx } from '../core/sfx';
import { say } from '../core/voice';

interface Chest { game: string; pic: string; have: () => number; of: () => number }
const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);
export const CHESTS: Chest[] = [
  { game: 'encyk', pic: 'rewards/passport', have: () => S.encyk.stamps.length, of: () => LANDS.length },
  { game: 'findmap', pic: 'home/find', have: () => FIND_PAGES.filter(p => isBuilt(p.id) && progressOf(p.id).done).length, of: () => FIND_PAGES.filter(p => isBuilt(p.id)).length },
  { game: 'dino', pic: 'dino/tile', have: () => S.dino.woken.length, of: () => DINOS.length },
  { game: 'pirate', pic: 'pirate/chest', have: () => S.pirate.isles.length, of: () => ISLES.length },
  { game: 'ocean', pic: 'ocean/tile', have: () => S.ocean.met.length, of: () => FISH.length },
  { game: 'gems', pic: 'gem/tile', have: () => S.gems.found.length, of: () => GEMS.length },
  { game: 'space', pic: 'home/rocket', have: () => S.space.stamps.length, of: () => STOPS.length },
  { game: 'kind', pic: 'kind/tile', have: () => S.kind.length, of: () => DEEDS.length },
  { game: 'cook', pic: 'cook/pot', have: () => S.cook.made.length, of: () => RECIPES.length },
  { game: 'swim', pic: 'swim/duck', have: () => sum(S.swim), of: () => 15 },
  { game: 'stories', pic: 'home/stories', have: () => S.stories.length, of: () => STORIES.length },
  { game: 'toys', pic: 'egg/basket', have: () => S.eggs.toys.length, of: () => TOYS.length },
];
/** None, then one star for the first, two from half, three when only a few are missing or none. */
export const starsOf = (have: number, of: number) => have <= 0 ? 0 : have >= of * 0.8 ? 3 : have >= of / 2 ? 2 : 1;
const PICS = [...CHESTS.map(c => c.pic), 'stickers/crown', 'football/medal-gold'];

activity({
  id: 'treasures', key: 'tr_title', art: 'football/medal-gold', a: '#ffe9a8', b: '#f2b632', s: '#a87400', noStars: true,
  keys: () => ['tr_all'],
  ready: () => hasPics(PICS),
  prepare: () => holdPics('treasures', PICS),
  leave() { setTimeout(() => { if (!this.root.classList.contains('on')) dropPics('treasures'); }, 1500); },
  start() {
    const a = this, grid = el('div', 'trgrid'), open = CHESTS.filter(c => ACTS[c.game] && (!ACTS[c.game].ready || ACTS[c.game].ready()) && c.of() > 0);
    open.forEach((c, i) => {
      const of = c.of(), have = Math.min(of, c.have()), all = have >= of, st = starsOf(have, of), b = el('button', 'trcard grow' + (have ? '' : ' waiting') + (all ? ' all' : ''));
      b.innerHTML = `<img class="what" alt="" src="${pic(c.pic)}">${all ? `<img class="crown" alt="" src="${pic('stickers/crown')}">` : ''}<span class="trname">${esc(label(ACTS[c.game].key)[0])}</span><span class="trstars">${[0, 1, 2].map(k => `<img alt="" class="${k < st ? 'got' : ''}" src="${art('2b50')}">`).join('')}</span><span class="trcount">${have} / ${of}</span>`;
      b.style.setProperty('--g', i * 0.05 + 's'); b.dataset.chest = c.game; b.setAttribute('aria-label', `${label(ACTS[c.game].key)[0]}: ${have} / ${of}`);
      onTap(b, () => { sfx.chime(); const [x, y] = centre(b); burst(x, y, 26); go(c.game); }); grid.appendChild(b);
    });
    a.play.innerHTML = ''; a.play.appendChild(grid); a.foot.innerHTML = ''; fitGrid(grid, [{ aspect: 1.12, max: 34 }]);
    const every = open.every(c => c.have() >= c.of()); if (every) shower(); void prompt(a, 'tr_title').then(() => { if (every && grid.isConnected && a.root.classList.contains('on')) say('tr_all'); });
  },
});
export const medal = () => img('football/medal-gold');