/* What the automated tests can reach (window.__app). The app never reads this itself. */
import { ACTS, celebrate, go, stickerState } from './core/screens';
import * as screens from './core/screens';
import { hooks } from './core/hooks';
import { S, save, wordsHTML } from './core/settings';
import { Photos } from './core/store';
import { isSpeaking } from './core/voice';
import { book, drawStickers } from './ui/stickers';
import { openSheet } from './ui/grownups';
import { walk } from './ui/home';
import { times } from './ui/visitors';
import { trainTest } from './activities/numbers/train';
import { img } from './core/art';

export function exposeForTests() {
  (window as unknown as { __app: object }).__app = {
    S, save, ACTS, go, hooks, Photos, celebrate, wordsHTML, img, book, drawStickers, openSheet, walk, trainTest, stickerState, isSpeaking, times,
    get current() { return screens.current; },
    get currentAct() { return screens.currentAct; },
  };
}
