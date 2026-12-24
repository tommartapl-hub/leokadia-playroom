/* Sticker book: 32 stickers on two pages. The newest sticker does a little spin when the book opens. */
import { STICKERS } from '../content/content';
import { img } from '../core/art';
import { $, centre, el } from '../core/dom';
import { burst } from '../core/fx';
import { onHold, onTap } from '../core/input';
import { fitGrid } from '../core/layout';
import { homeButtonHTML, registerScreen, stickerState, wireHome } from '../core/screens';
import { S, save, wordsHTML } from '../core/settings';
import { sfx } from '../core/sfx';

export const book = { page: 0 };
const RESET_MS = 1800;      // long enough that Leokadia can't do it by accident
let stage: HTMLElement;

export function initStickers() {
  const s = el('section', 'stage'); s.id = 'stickers'; s.setAttribute('aria-label', 'Sticker book');
  const arrow = (d: string) => `<svg viewBox="0 0 24 24"><path d="${d}" stroke="#27264a" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  s.innerHTML = `<div class="bar">${homeButtonHTML()}<div class="pill"><span class="badge">${img('stickers/star')}</span><div class="words"></div></div><button class="round ghost" tabindex="-1" aria-hidden="true"></button></div>
    <div class="progress"></div><div class="play"><div class="book"></div></div>
    <div class="foot"><div class="pager"><button class="round" data-p="-1" aria-label="Previous page">${arrow('M15 5 L8 12 L15 19')}</button><span data-count></span><button class="round" data-p="1" aria-label="Next page">${arrow('M9 5 L16 12 L9 19')}</button></div>
      <button class="holdbtn stkreset" id="stkReset" aria-label="Reset stickers: press and hold"><i></i><span>Reset stickers<small>grown-ups: press and hold</small></span></button></div>`;
  $('stages').appendChild(s); wireHome(s); stage = s;
  s.querySelectorAll<HTMLButtonElement>('[data-p]').forEach(b => onTap(b, () => {
    if (b.disabled) return;
    book.page = Math.max(0, Math.min(1, book.page + +b.dataset.p!)); sfx.tap(); drawStickers();
  }));
  onHold(s.querySelector<HTMLElement>('#stkReset')!, RESET_MS, () => { resetStickers(); sfx.whoosh(); drawStickers(); });
  registerScreen('stickers', { keys: () => ['t_stickers'], draw: drawStickers });
}

/** Back to an empty book. Only the sticker count changes: photos, recordings, settings and every game's progress stay as they are. */
export function resetStickers() { S.stickers = 0; stickerState.fresh = -1; book.page = 0; save(); }

export function drawStickers() {
  const s = stage, bk = s.querySelector<HTMLElement>('.book')!; s.querySelector('.words')!.innerHTML = wordsHTML('t_stickers');
  if (stickerState.fresh >= 0) book.page = Math.floor(stickerState.fresh / 16);
  const have = Math.min(S.stickers, STICKERS.length); bk.innerHTML = '';
  STICKERS.slice(book.page * 16, book.page * 16 + 16).forEach((code, k) => {
    const i = book.page * 16 + k, got = i < have;
    const b = el('button', 'slot ' + (got ? 'got' : 'empty') + (got && i === stickerState.fresh ? ' fresh' : ''), img(code));
    b.style.setProperty('--d', (k * 0.2 % 3) + 's'); b.setAttribute('aria-label', got ? 'Sticker' : 'Empty space');
    if (got) onTap(b, () => { sfx.chime(); const [x, y] = centre(b); burst(x, y, 20, 0.7); b.classList.remove('fresh'); void b.offsetWidth; b.classList.add('fresh'); });
    bk.appendChild(b);
  });
  stickerState.fresh = -1; $('stkReset').classList.toggle('none', S.stickers === 0);
  fitGrid(bk, [{ aspect: 1, max: 17 }]);
  s.querySelector<HTMLButtonElement>('[data-p="-1"]')!.disabled = book.page === 0;
  s.querySelector<HTMLButtonElement>('[data-p="1"]')!.disabled = book.page === 1;
  s.querySelector('[data-count]')!.textContent = `${have} / ${STICKERS.length}` + (S.stickers > STICKERS.length ? ` · ${S.stickers}` : '');
}
