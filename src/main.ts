/* Leokadia's Playroom: start-up. */
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import './styles/polish-font.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import './styles/base.css';
import './styles/home.css';
import './styles/activities.css';
import './styles/grownups.css';
import './styles/guard.css';
import './styles/intro.css';
import './styles/find.css';
import './styles/football.css';
import './styles/eggs.css';
import './styles/cook.css';
import './styles/swim.css';
import './styles/space.css';
import './styles/dino.css';
import './styles/sea.css';
import './styles/kind.css';
import './styles/abc.css';
import './styles/puzzles.css';
import './styles/guess.css';
import './styles/music.css';
import './styles/stories.css';
import './styles/calm.css';
import './styles/phrases.css';
import './styles/encyk.css';
import './styles/think.css';
import './styles/painted.css';

import './activities/numbers/count';
import './activities/numbers/find';
import './activities/numbers/howmany';
import './activities/numbers/train';
import './activities/numbers/bubbles';
import './activities/numbers/dice';
import './activities/numbers/more';
import './activities/numbers/trail';
import './activities/numbers/bonds';
import './activities/words/hide';
import './activities/art/mix';
import './ui/treasures';
import './activities/words/animals';
import './activities/words/vehicles';
import './activities/words/body';
import './activities/words/food';
import './activities/words/opposites';
import './activities/art/colours';
import './activities/art/shapes';
import './activities/art/paint';
import './activities/art/memory';
import './activities/family/family';
import './activities/find/scene';
import './activities/find/pages-screen';
import './activities/sport/football';
import './activities/eggs/egg';
import './activities/eggs/shelf';
import './activities/cook/cook';
import './activities/swim/swim';
import './activities/space/space';
import './activities/dino/dino';
import './activities/pirate/pirate';
import './activities/ocean/ocean';
import './activities/gems/gems';
import './activities/kind/kind';
import './activities/abc/abc';
import './activities/puzzles/puzzles';
import './activities/eggs/guess';
import './activities/music/music';
import './activities/stories/stories';
import './activities/calm/calm';
import './activities/phrases/phrases';
import './activities/encyk/encyk';

import { art, warmArt } from './core/art';
import { audio } from './core/audio';
import { $, centre } from './core/dom';
import { burst, initFx } from './core/fx';
import { goFullscreen, installGuards, onTap } from './core/input';
import { ACTS, go, scaffold } from './core/screens';
import { S } from './core/settings';
import { prepareLook, showLook } from './core/skin';
import { sfx } from './core/sfx';
import { keepStorage } from './core/store';
import { preload, say } from './core/voice';
import { initSpot } from './activities/words/deck';
import { initGrownups } from './ui/grownups';
import { TABS, initHome, arriveHome } from './ui/home';
import { initPacks } from './ui/packs';
import { initPWA } from './ui/pwa';
import { playIntro } from './ui/intro';
import { loadRecordings } from './ui/recorder';
import { initSession, session } from './ui/session';
import { initStickers } from './ui/stickers';
import { exposeForTests } from './testing';

installGuards();
initFx();
document.querySelectorAll<HTMLImageElement>('img[data-art]').forEach(i => { i.src = art(i.dataset.art!); });
Object.values(ACTS).forEach(scaffold);
initHome(); initStickers(); initSession(); initSpot(); initGrownups();
initPWA(); setTimeout(() => void initPacks(), 4000);      // after the first screen has settled
keepStorage();
exposeForTests();

/* Get the start screen ready: fonts, pictures, family recordings and the first voice lines. */
const ring = $('loadRing'), note = $('loadNote');
const progress = (p: number) => { ring.style.strokeDashoffset = String(295 - 295 * p); note.textContent = `Loading voices… ${Math.round(p * 100)}%`; };
let ready = false;
S.tab = '';   // every visit begins in the playroom
const startUp = (async () => {
  prepareLook('start').then(() => { if (document.getElementById('start')!.classList.contains('on')) showLook('start'); });
  await Promise.all([document.fonts ? document.fonts.ready : null, warmArt(), loadRecordings()]);
  document.body.classList.add('ready');
  // Decoding needs an AudioContext; creating one before a tap is allowed (it just starts suspended).
  audio();
  await preload(['hello', 'home', ...TABS.map(t => t.key)], progress);
  progress(1); note.textContent = 'Voices ready · Głosy gotowe'; ready = true;
})();

onTap($('goBtn'), async () => {
  audio(); sfx.chime(); goFullscreen();
  const [x, y] = centre($('goBtn')); burst(x, y, 70);
  session.start = Date.now();
  if (!ready) await startUp;
  // Home is drawn underneath while the intro plays, so the intro opens straight onto it.
  await Promise.all([playIntro(arriveHome), go('home')]);
  say('hello');
});
