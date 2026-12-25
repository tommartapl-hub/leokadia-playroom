/* Encykleokadia: a picture encyclopedia for someone who can't read yet.
   A map of the world to travel on, twenty countries with real photographs, picture tabs, a picture A to Z, a passport and favourites.
   Everything is spoken; nothing can be got wrong. One activity with pages inside it, so Home and the speaker are always in the same place. */
import { gsap } from 'gsap';
import media from '../../content/encyk/media.json';
import { COUNTRY_SHAPES, LAND_SHAPES } from '../../content/encyk/map-shapes';
import { BY_ID, ENCYK_PHRASES, ITEMS, LANDS, LETTERS, TILES, TOPICS, firstLetter, keyOf, type Item, type Tile } from '../../content/encyk/index';
import { isMuted, setMuted } from '../../core/audio';
import { camera, type Camera } from '../../core/camera';
import { centre, el, esc, reducedMotion, rnd, shuffle } from '../../core/dom';
import { burst, shake } from '../../core/fx';
import { onTap, turned } from '../../core/input';
import { fitGrid } from '../../core/layout';
import { dropPics, hasPics, holdPics, pic } from '../../core/pictures';
import { ACTS, activity, alive, celebrate, currentAct, go, prompt, type Act } from '../../core/screens';
import { S, langs, pick2, save, wordsHTML } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { hush, playFile, sayForeign, say, speaksForeign } from '../../core/voice';
import { isBuilt, sceneState } from '../find/scene';

/* ---------- Photographs: only what has a real one is ever shown ---------- */
const MEDIA = media as Record<string, { n: number; s?: number; f?: number }>;
const BASE = import.meta.env.BASE_URL + 'encyk/';
const photo = (id: string, n = 1) => `${BASE}${id}-${n}.webp`, thumb = (id: string) => `${BASE}${id}-t.webp`;
const has = (i: Item) => (MEDIA[i.id]?.n || 0) > 0;
const shown = ITEMS.filter(has);
const landItems = (land: string, tile?: Tile) => shown.filter(i => i.land === land && (!tile || i.tile === tile));
const openLands = () => LANDS.filter(l => landItems(l.id).length >= 6);
const name = (i: { en: string; pl: string }) => pick2(i.en, i.pl, langs()[0]);

/* ---------- Hand-drawn buttons ---------- */
const K = 'stroke="#3b2a25" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"';
const icon = (body: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
const I = {
  back: icon(`<path d="M14.500 5 7.500 12l7 7" fill="none" ${K} style="stroke-width:3"/>`),
  next: icon(`<path d="M9.500 5l7 7-7 7" fill="none" ${K} style="stroke-width:3"/>`),
  topics: icon(`<rect x="3" y="4" width="8" height="7.500" rx="1.500" fill="#f2a65a" ${K}/><rect x="13" y="4" width="8" height="7.500" rx="1.500" fill="#6bbf59" ${K}/><rect x="3" y="13.500" width="8" height="7" rx="1.500" fill="#5bb8e8" ${K}/><rect x="13" y="13.500" width="8" height="7" rx="1.500" fill="#d9608f" ${K}/>`),
  az: `<b class="ekaz">A<i>Z</i></b>`,
  pass: icon(`<rect x="5" y="3" width="14" height="18" rx="2" fill="#8f2a22" ${K}/><circle cx="12" cy="10" r="3.600" fill="#ffc83d" ${K}/><path d="M8.500 17.300h7" ${K}/>`),
  heart: icon(`<path d="M12 20C5 15 3 11.500 3.500 8.300 4.200 4.500 9.500 3.800 12 7.600 14.500 3.800 19.800 4.500 20.500 8.300 21 11.500 19 15 12 20Z" fill="#f2594b" ${K}/>`),
  gift: icon(`<rect x="4" y="10" width="16" height="10.500" rx="1.500" fill="#7b5ea7" ${K}/><path d="M3 7h18v3.500H3z" fill="#a98bd0" ${K}/><path d="M12 7v13.500M12 7C9 2.500 5.500 4 8 7M12 7c3-4.500 6.500-3 4 0" fill="none" ${K}/>`),
  more: icon(`<path d="M9 17.500c0-3-3.500-4-3.500-8a6.500 6.500 0 0 1 13 0c0 4-3.500 5-3.500 8z" fill="#ffc83d" ${K}/><path d="M9.500 20.500h5" ${K}/>`),
  ear: icon(`<path d="M9 17.500V5.500l10-2v12" fill="none" ${K}/><ellipse cx="6.500" cy="17.500" rx="2.600" ry="2.100" fill="#5bb8e8" ${K}/><ellipse cx="16.500" cy="15.500" rx="2.600" ry="2.100" fill="#5bb8e8" ${K}/>`),
  quiz: icon(`<circle cx="12" cy="12" r="9" fill="#6bbf59" ${K}/><path d="M9 9.500c.2-3.700 6-3.500 6 0 0 2.200-3 2.300-3 4.800M12 17.300v.1" fill="none" ${K} style="stroke-width:2.400"/>`),
  leo: icon(`<circle cx="10" cy="10" r="6.500" fill="#d8f1fb" ${K}/><path d="m15 15 5.500 5.500" ${K} style="stroke-width:3.400"/>`),
  film: icon(`<rect x="3" y="5" width="18" height="14" rx="2.500" fill="#5bb8e8" ${K}/><path d="M10 8.800v6.400l5.500-3.200z" fill="#fffaf0" ${K}/>`),
  on: icon(`<path d="M3 9v6h4l6 5V4L7 9z" fill="#5bb8e8" ${K}/><path d="M16 8.500q2.500 3.500 0 7M18.800 6q4.500 6 0 12" fill="none" ${K}/>`),
  off: icon(`<path d="M3 9v6h4l6 5V4L7 9z" fill="#d8cdbf" ${K}/><path d="m16.500 9.500 5 5m0-5-5 5" fill="none" ${K} style="stroke-width:2.400"/>`),
  plus: `<b>+</b>`, minus: `<b>−</b>`,
};
const btn = (cls: string, inner: string, label: string, fn: (b: HTMLButtonElement) => void) => { const b = el('button', 'round ekbtn ' + cls, inner); b.setAttribute('aria-label', label); onTap(b, () => fn(b)); return b; };

/* ---------- The activity ---------- */
let cam: Camera | null = null, where: () => void = () => {};
const clean = () => { cam?.stop(); cam = null; dropPics('ekland'); };

activity({
  id: 'encyk', key: 'ek_title', art: 'encyk/book', a: '#cfe8f5', b: '#3f9bd1', s: '#25658c', noStars: true,
  keys: () => ['ek_map', ...LANDS.map(l => 'ek_l_' + l.id)],
  ready: () => hasPics(['encyk/book']) && openLands().length > 0,
  prepare: () => holdPics('encyk', ['encyk/book', 'encyk/sea', 'encyk/page', ...LANDS.map(l => `encyk/${l.id}-place`), ...DECOR.map(d => d[0])]),
  leave() { clean(); setMuted(false); dropPics('encyk'); setTimeout(() => { if (currentAct !== this) { this.play.innerHTML = ''; this.foot.innerHTML = ''; } }, 1500); },
  start(tok: number) {
    this.play.addEventListener('error', gone, true);
    page(this, tok, () => map(this, tok, true));
  },
});

/** A photograph that cannot arrive (no internet and not saved) shows our closed book instead of a broken picture. */
const gone = (e: Event) => { const i = e.target as HTMLElement; if (i instanceof HTMLImageElement && !i.dataset.gone && pic('encyk/book')) { i.dataset.gone = '1'; i.classList.add('ekgone'); i.src = pic('encyk/book')!; } };
/** Every page goes through here, so nothing from the last one is left behind. */
function page(a: Act, tok: number, draw: () => void) {
  if (!alive(tok)) return;
  clean(); hush(); a.play.innerHTML = ''; a.foot.innerHTML = ''; a.locked = false; a.repeat = undefined; where = draw; draw();
}
/** The page's name for the tests and the style sheet, and the mute button, which is always there. */
function frame(a: Act, id: string, back?: () => void): HTMLElement {
  turned('encyk ' + id); a.root.dataset.page = id; a.test = { page: id };
  const box = el('div', 'ekpage ek-' + id); a.play.appendChild(box);
  if (id !== 'map' && pic('encyk/page')) box.appendChild(Object.assign(el('img', 'ekpaper'), { src: pic('encyk/page'), alt: '' }));
  if (back) a.foot.appendChild(btn('ekback', I.back, 'Back', () => { sfx.tap(); back(); }));
  a.foot.appendChild(btn('ekmute', isMuted() ? I.off : I.on, 'Sound on or off', b => { setMuted(!isMuted()); if (isMuted()) hush(); else sfx.tap(); b.innerHTML = isMuted() ? I.off : I.on; }));
  return box;
}

/* ---------- The map ---------- */
const TOP = 215, WW = 2000, WH = 1145;     // room for the header above the Arctic; the empty bottom of Antarctica is left off
/** Where each country's picture stands. The European ones step out into the sea, with a line back to their country. */
const STAND: Record<string, [number, number]> = { ie: [850, 205], en: [925, 85], de: [1062, 62], pl: [1200, 105], it: [1000, 325], eg: [1195, 365], ke: [1295, 525], in: [1445, 385], jp: [1790, 270], au: [1713, 672], br: [690, 625], mx: [430, 375],
  fr: [840, 322], es: [885, 450], gr: [1080, 432], no: [1140, -48], us: [512, 262], pe: [520, 560], cn: [1570, 262], za: [1140, 715] };
const DECOR: [string, number, number, number][] = [['encyk/map-ship', 640, 420, 110], ['encyk/map-whale', 260, 640, 130], ['encyk/map-balloon', 1320, 215, 105], ['encyk/map-plane', 700, 190, 105], ['encyk/map-iceberg', 1010, 780, 110], ['encyk/map-polar', 1400, 55, 95], ['encyk/map-turtle', 1480, 720, 90], ['encyk/map-octopus', 1880, 520, 105]];
const COLOUR: Record<string, string> = { Africa: '#f3cf87', Europe: '#cdbce6', Asia: '#f7c39b', 'North America': '#b3dba9', 'South America': '#9bd3ab', Oceania: '#f4b3a8', Antarctica: '#f6f8fa' };
const BRIGHT: Record<string, string> = { pl: '#e8707a', en: '#d9608f', ie: '#6bbf59', de: '#f2a65a', it: '#7b9fe0', eg: '#e8a13c', ke: '#d9713f', in: '#ef8f4c', jp: '#e0607e', au: '#e2725b', br: '#4fb06d', mx: '#59ad5b',
  fr: '#5f8fd8', es: '#e9a23b', gr: '#4aa3c7', no: '#c9605f', us: '#6f86cf', pe: '#dd6f52', cn: '#e25f56', za: '#4c9f78' };
let last: { x: number; y: number; s: number } | null = null;
/** The land and its shadow never change, so they are one ready picture; only the countries of the book are shapes she can touch. */
let landPic = '';
const landPicture = () => landPic ||= 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${-TOP} ${WW} ${WH}" width="${WW}" height="${WH}"><path transform="translate(3 6)" fill="#3b6f8c" stroke="#3b6f8c" stroke-width="1.5" stroke-linejoin="round" opacity=".3" d="${Object.values(LAND_SHAPES).flat().concat(Object.values(COUNTRY_SHAPES).map(c => c.d)).join('')}"/>`
  + Object.entries(LAND_SHAPES).map(([c, list]) => `<path fill="${COLOUR[c] || '#e9d9b8'}" stroke="#fff8ea" stroke-width=".9" stroke-linejoin="round" d="${list.join('')}"/>`).join('') + '</svg>');

function map(a: Act, tok: number, opening = false) {
  const box = frame(a, 'map'), view = el('div', 'fl-view ekmap'), world = el('div', 'ekworld'); view.appendChild(world); box.appendChild(view);
  const lands = openLands(), sea = pic('encyk/sea');
  world.style.width = WW + 'px'; world.style.height = WH + 'px';
  world.innerHTML = (sea ? `<img class="eksea" alt="" src="${sea}">` : '')
    + `<img class="eksea" alt="" src="${landPicture()}"><svg viewBox="0 ${-TOP} ${WW} ${WH}" width="${WW}" height="${WH}" aria-hidden="true">`
    + LANDS.map(l => `<path class="ekcountry" data-land="${l.id}" d="${COUNTRY_SHAPES[l.id].d}" fill="${BRIGHT[l.id]}"/>`).join('')
    + lands.map(l => { const [x, y] = STAND[l.id], [cx, cy] = COUNTRY_SHAPES[l.id].at; return Math.hypot(x - cx, y - cy) > 45 ? `<path class="ekline" d="M${x} ${y + 30}L${cx} ${cy}"/><circle class="ekpin" cx="${cx}" cy="${cy}" r="5"/>` : ''; }).join('') + '</svg>'
    + DECOR.filter(d => pic(d[0])).map(([p, x, y, w], n) => `<i class="ekdecor" data-decor="${p.slice(10)}" style="animation-duration:${2.4 + n * 0.23}s;animation-direction:${n % 2 ? 'alternate' : 'alternate-reverse'};left:${x - w / 2}px;top:${y + TOP - w / 2}px;width:${w}px;height:${w}px"><img alt="" src="${pic(p)}"></i>`).join('')
    + lands.map(l => { const [x, y] = STAND[l.id]; return `<i class="ekland${S.encyk.stamps.includes(l.id) ? ' been' : ''}" data-land="${l.id}" style="left:${x - 65}px;top:${y + TOP - 70}px">${pic(`encyk/${l.id}-place`) ? `<img alt="" src="${pic(`encyk/${l.id}-place`)}">` : ''}<b>${esc(name(l))}</b></i>`; }).join('');
  a.pillBox.classList.remove('small');
  const travel = async (id: string) => {
    if (a.locked) return; a.locked = true; sfx.whoosh();
    const [x, y] = STAND[id]; world.querySelectorAll(`[data-land="${id}"]`).forEach(e => e.classList.add('lift'));
    const spoken = say('ek_l_' + id); a.pill.innerHTML = wordsHTML('ek_l_' + id);
    await cam!.fly(x, y + TOP, Math.max(cam!.min() * 2, 1.7)); await spoken;
    if (alive(tok) && view.isConnected) { last = { x, y: y + TOP, s: cam!.min() * 1.2 }; page(a, tok, () => country(a, tok, id, true)); }
  };
  const c = cam = camera(view, world, WW, WH, (x, y) => {
    const hit = document.elementsFromPoint(x, y).find(e => (e as HTMLElement).dataset?.land || (e as HTMLElement).dataset?.decor) as HTMLElement | undefined;
    const land = hit?.dataset.land; if (land && lands.some(l => l.id === land)) { void travel(land); return; }
    if (hit?.dataset.decor) { react(hit); return; }
    sfx.plop(); const r = view.getBoundingClientRect(), ring = el('i', 'ekripple'); ring.style.left = x - r.left + 'px'; ring.style.top = y - r.top + 'px'; view.appendChild(ring); setTimeout(() => ring.remove(), 900);
  });
  world.style.setProperty('--k', String(Math.max(1, 0.62 / c.min())));
  const tools = el('div', 'ektools'); tools.append(btn('ekplus', I.plus, 'Closer', () => { sfx.tap(); c.zoom(1.5); }), btn('ekminus', I.minus, 'Further away', () => { sfx.tap(); c.zoom(1 / 1.5); })); box.appendChild(tools);
  const to = (draw: () => void) => () => { sfx.chime(); page(a, tok, draw); };
  a.foot.append(btn('ek-t', I.topics, 'Animals, food, space and more', to(() => topics(a, tok))), btn('ek-a', I.az, 'Picture A to Z', to(() => letters(a, tok))), btn('ek-p', I.pass, 'My passport', to(() => passport(a, tok))), btn('ek-f', I.heart, 'My favourites', to(() => favourites(a, tok))),
    btn('ek-s', I.gift, 'A surprise', () => { sfx.fanfare(); const i = rnd(shown); page(a, tok, () => viewer(a, tok, [i], 0, () => page(a, tok, () => map(a, tok)))); }));
  if (last) void c.fly(last.x, last.y, last.s, 0.01); else void c.fly(1090, 330 + TOP, c.min() * 1.02, 0.01);
  if (opening && !reducedMotion() && pic('encyk/book')) {      // the book opens, and we are in the map
    const cover = el('div', 'ekopen', `<img alt="" src="${pic('encyk/book')}">`); box.appendChild(cover); sfx.whoosh();
    gsap.timeline({ onComplete: () => cover.remove() }).from(cover.firstChild, { scale: 0.3, rotation: -8, duration: 0.6, ease: 'back.out(1.6)' }).to(cover.firstChild, { scale: 5, duration: 0.7, ease: 'power2.in' }, '+=.35').to(cover, { opacity: 0, duration: 0.4 }, '-=.35');
  }
  prompt(a, 'ek_map');
}
function react(e: HTMLElement) {
  const what = e.dataset.decor!, img = e.firstElementChild!; if (gsap.isTweening(img)) return;
  ({ ship: sfx.toot, whale: sfx.splash, turtle: sfx.bubble, octopus: sfx.bubble, plane: sfx.whoosh, balloon: sfx.swish, polar: sfx.boing, iceberg: sfx.ding } as Record<string, () => void>)[what]?.();
  const t = gsap.timeline();
  if (what === 'plane') t.to(img, { x: 130, y: -50, duration: 0.9, ease: 'power1.in' }).set(img, { x: -130, y: 50 }).to(img, { x: 0, y: 0, duration: 0.9, ease: 'power2.out' });
  else if (what === 'balloon') t.to(img, { y: -60, duration: 1, ease: 'sine.out' }).to(img, { y: 0, duration: 1.4, ease: 'sine.inOut' });
  else if (what === 'octopus' || what === 'polar') t.to(img, { rotation: 360, duration: 1, ease: 'power1.inOut' }).set(img, { rotation: 0 });
  else t.to(img, { y: -38, rotation: -12, duration: 0.4, ease: 'power2.out' }).to(img, { y: 0, rotation: 0, duration: 0.7, ease: 'bounce.out' });
}

/* ---------- A country ---------- */
const tilesOf = (id: string) => TILES.filter(t => landItems(id, t).length);
function seen(land: string, what: string): 'gold' | '' {
  const k = `${land}:${what}`; if (!S.encyk.seen.includes(k)) S.encyk.seen.push(k);
  const all = ['hello', ...tilesOf(land)].every(t => S.encyk.seen.includes(`${land}:${t}`)), fresh = all && !S.encyk.gold.includes(land);
  if (fresh) S.encyk.gold.push(land); save(); return fresh ? 'gold' : '';
}
function country(a: Act, tok: number, id: string, arriving = false) {
  const l = LANDS.find(x => x.id === id)!, toMap = () => page(a, tok, () => map(a, tok)), box = frame(a, 'country', toMap), here = () => page(a, tok, () => country(a, tok, id)); a.test.land = id;
  void holdPics('ekland', ['place', 'animal', 'move'].map(k => `encyk/${id}-${k}`));
  a.pill.innerHTML = wordsHTML('ek_l_' + id); a.promptKey = 'ek_l_' + id;
  const inner = el('div', 'ekin'), hero = el('div', 'ekhero', ['place', 'animal', 'move'].filter(k => pic(`encyk/${id}-${k}`)).map(k => `<img class="h-${k}" alt="" src="${pic(`encyk/${id}-${k}`)}">`).join('')), wrap = el('div', 'ekwrap'), grid = el('div', 'ekgrid'); wrap.appendChild(grid); inner.append(hero, wrap); box.appendChild(inner);
  onTap(hero, () => { sfx.boing(); hero.classList.remove('wave'); void hero.offsetWidth; hero.classList.add('wave'); say('ek_l_' + id, { hl: a.pill }); });
  const card = (what: string, src: string, words: string, n: number, open: () => void, flag = false) => {
    const b = el('button', 'ekcard grow' + (S.encyk.seen.includes(`${id}:${what}`) ? ' seen' : ''), `<span class="im${flag ? ' flag' : ''}"><img alt="" src="${src}"></span><span class="nm">${words}</span>`); b.dataset.tile = what; b.style.setProperty('--g', n * 0.05 + 's'); grid.appendChild(b);
    onTap(b, () => { sfx.chime(); const [x, y] = centre(b); burst(x, y, 14); open(); });
  };
  card('hello', `${BASE}flag-${id}.svg`, `<b>${esc(l.hello[0].replace('!', ''))}</b>`, 0, () => page(a, tok, () => hello(a, tok, id, here)), true);
  tilesOf(id).forEach((t, n) => { const list = landItems(id, t); card(t, thumb(list[0].id), tileName(t), n + 1, () => page(a, tok, () => viewer(a, tok, list, 0, here, `${id}:${t}`))); });
  const films = landItems(id).filter(i => MEDIA[i.id].f);
  if (films.length) card('watch', thumb(films[0].id), tileName('watch'), 8, () => page(a, tok, () => film(a, tok, films, 0, here)));
  fitGrid(grid, [{ aspect: 0.86, max: 40 }]);
  a.foot.appendChild(btn('ekquiz', I.quiz, 'A picture game', () => { sfx.chime(); page(a, tok, () => quiz(a, tok, landItems(id), here)); }));
  if (l.find && isBuilt(l.find)) a.foot.appendChild(btn('ekfind', I.leo, 'Find Leokadia here', () => { sfx.chime(); sceneState.page = l.find!; void go('findscene'); }));
  const stamp = !S.encyk.stamps.includes(id); if (stamp) { S.encyk.stamps.push(id); save(); }
  if (stamp) { const s = el('div', 'ekstamped', stampHTML(id, false)); box.appendChild(s); sfx.click(); setTimeout(() => s.remove(), 2600); void say('ek_stamp', { hl: a.pill }); }
  else if (!arriving) void say('ek_l_' + id, { hl: a.pill });
}
const tileName = (t: string) => { const p = ENCYK_PHRASES['ek_t_' + t], [x, y] = langs(); return `<b>${esc(pick2(p[0], p[1], x))}</b>${y ? `<small>${esc(pick2(p[0], p[1], y))}</small>` : ''}`; };
const stampHTML = (id: string, gold: boolean) => `<span class="ekstamp${gold ? ' gold' : ''}" style="--c:${BRIGHT[id]}">${pic(`encyk/${id}-place`) ? `<img alt="" src="${pic(`encyk/${id}-place`)}">` : ''}<b>${esc(name(LANDS.find(l => l.id === id)!))}</b></span>`;

/** Hello and thank you in the country's own language. They are spoken only when this device has a voice for that language. */
function hello(a: Act, tok: number, id: string, back: () => void) {
  const l = LANDS.find(x => x.id === id)!, box = frame(a, 'hello', back), can = speaksForeign(l.code), inner = el('div', 'ekhello', `<img class="ekflag" alt="" src="${BASE}flag-${id}.svg">`); box.appendChild(inner); a.test.land = id;
  l.hello.forEach((w, n) => { const b = el('button', 'ekword grow', `<span lang="${l.code}">${esc(w)}</span>${can ? I.on : ''}`); b.style.setProperty('--g', n * 0.12 + 's'); inner.appendChild(b); onTap(b, () => { sfx.pop(); b.classList.remove('no'); shake(b); if (can) void sayForeign(w, l.code); }); });
  const gold = seen(id, 'hello');
  void prompt(a, 'ek_hello').then(ok => { if (ok && alive(tok) && inner.isConnected && can) void sayForeign(l.hello[0], l.code).then(() => { if (gold && alive(tok) && inner.isConnected) void golden(a, tok); }); else if (ok && gold && inner.isConnected) void golden(a, tok); });
}
const golden = async (a: Act, tok: number) => { if (alive(tok) && await celebrate('ek_gold') && alive(tok)) a.repeat?.(); };

/* ---------- One picture, big ---------- */
function viewer(a: Act, tok: number, list: Item[], at: number, back: () => void, tile = '') {
  const box = frame(a, 'viewer', back), i = list[at], m = MEDIA[i.id]; let n = 1, facts = false;
  a.pill.innerHTML = wordsHTML(keyOf('n', i.id)); a.test = { page: 'viewer', item: i.id, at, of: list.length };
  const inner = el('div', 'ekview', `<div class="ekphoto"><img alt="${esc(i.en)}" src="${photo(i.id)}"></div><div class="ekcap words"></div>`); box.appendChild(inner);
  const holder = inner.querySelector<HTMLElement>('.ekphoto')!, cap = inner.querySelector<HTMLElement>('.ekcap')!, big = holder.firstElementChild as HTMLImageElement;
  big.onload = () => holder.classList.add('in'); if (big.complete && big.naturalWidth) holder.classList.add('in');
  const tell = (more: boolean) => { facts = more; const k = keyOf(more ? 'm' : 's', i.id); cap.innerHTML = wordsHTML(k); return say(more ? k : [keyOf('n', i.id), k], { hl: cap }); };
  a.repeat = () => { void tell(facts); };
  onTap(holder, () => { sfx.pop(); if (m.n > 1) { n = n % m.n + 1; big.src = photo(i.id, n); } holder.classList.remove('near'); void holder.offsetWidth; holder.classList.add('near'); });
  if (list.length > 1) for (const [cls, step] of [['ekprev', -1], ['eknext', 1]] as const) inner.appendChild(btn(cls, step < 0 ? I.back : I.next, step < 0 ? 'The one before' : 'The next one', () => { sfx.swish(); page(a, tok, () => viewer(a, tok, list, (at + step + list.length) % list.length, back, tile)); }));
  a.foot.appendChild(btn('ekmore', I.more, 'Tell me more', () => { sfx.ding(); void tell(!facts); }));
  if (m.s) a.foot.appendChild(btn('ekhear', I.ear, 'Hear it', () => { void playFile(`${BASE}${i.id}.m4a`); }));
  if (m.f) a.foot.appendChild(btn('ekwatch', I.film, 'Watch it', () => { sfx.chime(); page(a, tok, () => film(a, tok, [i], 0, () => page(a, tok, () => viewer(a, tok, list, at, back, tile)))); }));
  const fav = () => S.encyk.favs.includes(i.id);
  a.foot.appendChild(btn('ekfav' + (fav() ? ' on' : ''), I.heart, 'Favourite', b => { if (fav()) S.encyk.favs = S.encyk.favs.filter(f => f !== i.id); else { S.encyk.favs.push(i.id); const [x, y] = centre(b); burst(x, y, 22); } save(); sfx.pop(); b.classList.toggle('on', fav()); }));
  // The next photograph is fetched while she looks at this one.
  if (list.length > 1) new Image().src = photo(list[(at + 1) % list.length].id);
  if (tile) { a.viewed = a.viewed?.tile === tile ? a.viewed : { tile, ids: [] }; if (!a.viewed.ids.includes(i.id)) a.viewed.ids.push(i.id); }
  const whole = tile && a.viewed.ids.length === list.length, gold = whole && seen(...(tile.split(':') as [string, string]));
  void tell(false).then(ok => { if (ok && gold && alive(tok) && inner.isConnected) void golden(a, tok); });
}

function film(a: Act, tok: number, list: Item[], at: number, back: () => void) {
  const box = frame(a, 'film', back), i = list[at], inner = el('div', 'ekview', `<div class="ekphoto in"><video playsinline preload="auto" poster="${photo(i.id)}" src="${BASE}${i.id}.mp4"></video></div><div class="ekcap words">${wordsHTML(keyOf('s', i.id))}</div>`), v = inner.querySelector('video')!; box.appendChild(inner);
  a.pill.innerHTML = wordsHTML(keyOf('n', i.id)); a.test = { page: 'film', item: i.id }; v.muted = true;     // the films are pictures only: the words are the sound
  onTap(inner.querySelector('.ekphoto')!, () => { sfx.tap(); if (v.paused) void v.play().catch(() => {}); else v.pause(); });
  if (list.length > 1) inner.append(btn('ekprev', I.back, 'The film before', () => page(a, tok, () => film(a, tok, list, (at - 1 + list.length) % list.length, back))), btn('eknext', I.next, 'The next film', () => page(a, tok, () => film(a, tok, list, (at + 1) % list.length, back))));
  a.repeat = () => { v.currentTime = 0; void v.play().catch(() => {}); void say(keyOf('s', i.id), { hl: inner.querySelector('.ekcap') }); }; a.repeat();
}

/* ---------- Other ways in ---------- */
/** Photo cards, a screenful at a time, each with its name. */
function gallery(a: Act, tok: number, box: HTMLElement, list: Item[], again: (from: number) => void, from = 0) {
  const per = innerWidth > innerHeight ? 10 : 12, wrap = el('div', 'ekwrap'), grid = el('div', 'ekgrid'), part = list.slice(from, from + per); wrap.appendChild(grid); box.appendChild(wrap);
  part.forEach((i, n) => { const b = el('button', 'ekcard grow', `<span class="im"><img alt="" src="${thumb(i.id)}"></span><span class="nm"><b>${esc(name(i))}</b></span>`); b.dataset.item = i.id; b.style.setProperty('--g', n * 0.04 + 's'); grid.appendChild(b); onTap(b, () => { sfx.chime(); page(a, tok, () => viewer(a, tok, list, from + n, () => page(a, tok, () => again(from)))); }); });
  fitGrid(grid, [{ aspect: 0.86, max: 40 }]);
  if (list.length > per) a.foot.appendChild(btn('ekpager', I.next, 'More pictures', () => { sfx.swish(); page(a, tok, () => again(from + per >= list.length ? 0 : from + per)); }));
}
const mapBack = (a: Act, tok: number) => () => page(a, tok, () => map(a, tok));
/** Everything there is a film of, as one tab. */
const filmed = () => shown.filter(i => MEDIA[i.id].f);
interface Group { id: string; key: string; list: Item[] }
const groups = (): Group[] => [...(['animals', 'food', 'music', 'places', 'fun'] as Tile[]).map(t => ({ id: t, key: 'ek_t_' + t, list: shown.filter(i => i.tile === t) })), ...TOPICS.map(t => ({ id: t.id, key: 'ek_o_' + t.id, list: shown.filter(i => i.topic === t.id) })), { id: 'watch', key: 'ek_t_watch', list: filmed() }].filter(g => g.list.length > 2);
function topics(a: Act, tok: number) {
  const box = frame(a, 'topics', mapBack(a, tok)), wrap = el('div', 'ekwrap'), grid = el('div', 'ekgrid'); wrap.appendChild(grid); box.appendChild(wrap);
  groups().forEach((g, n) => { const [x, y] = langs(), p = wordsOf(g.key), b = el('button', 'ekcard grow', `<span class="im"><img alt="" src="${thumb(rnd(g.list).id)}"></span><span class="nm"><b>${esc(pick2(p[0], p[1], x))}</b>${y ? `<small>${esc(pick2(p[0], p[1], y))}</small>` : ''}</span>`); b.dataset.topic = g.id; b.style.setProperty('--g', Math.min(0.3, n * 0.025) + 's'); grid.appendChild(b); onTap(b, () => { sfx.chime(); page(a, tok, () => topic(a, tok, g, 0)); }); });
  fitGrid(grid, [{ aspect: 0.86, max: 40 }]); void prompt(a, 'ek_topics');
}
const wordsOf = (key: string): readonly [string, string] => ENCYK_PHRASES[key] || (() => { const t = TOPICS.find(x => 'ek_o_' + x.id === key)!; return [t.en, t.pl] as const; })();
function topic(a: Act, tok: number, g: Group, from: number) { gallery(a, tok, frame(a, 'topic', () => page(a, tok, () => topics(a, tok))), g.list, f => topic(a, tok, g, f), from); void prompt(a, g.key); }

function letters(a: Act, tok: number) {
  const l = langs()[0], box = frame(a, 'letters', mapBack(a, tok)), wrap = el('div', 'ekwrap'), grid = el('div', 'ekgrid ekletters'); wrap.appendChild(grid); box.appendChild(wrap);
  LETTERS[l].forEach((ch, n) => { const list = shown.filter(i => firstLetter(name(i)) === ch); if (!list.length) return; const b = el('button', 'ekletter', esc(ch)); b.dataset.letter = ch; b.style.setProperty('--b', ['#f2594b', '#f08a2c', '#e3a600', '#5fae4e', '#3f9bd1', '#7b5ea7', '#d9608f'][n % 7]); grid.appendChild(b); onTap(b, () => { sfx.pop(); page(a, tok, () => letter(a, tok, ch, 0)); }); });
  fitGrid(grid, [{ aspect: 1, max: 17 }]); void prompt(a, 'ek_az');
}
function letter(a: Act, tok: number, ch: string, from: number) {
  const list = shown.filter(i => firstLetter(name(i)) === ch).sort((x, y) => name(x).localeCompare(name(y), langs()[0]));
  gallery(a, tok, frame(a, 'letter', () => page(a, tok, () => letters(a, tok))), list, f => letter(a, tok, ch, f), from); a.pill.innerHTML = `<span class="w1 ekbigletter">${esc(ch)}</span>`; a.repeat = () => { void say(keyOf('n', list[from].id)); };
}

function passport(a: Act, tok: number) {
  const box = frame(a, 'passport', mapBack(a, tok)), wrap = el('div', 'ekwrap'), grid = el('div', 'ekgrid ekpass'); wrap.appendChild(grid); box.appendChild(wrap);
  openLands().forEach((l, n) => { const got = S.encyk.stamps.includes(l.id), b = el('button', 'ekvisa grow' + (got ? ' got' : ''), stampHTML(l.id, S.encyk.gold.includes(l.id))); b.dataset.land = l.id; b.style.setProperty('--g', n * 0.012 + 's'); b.style.setProperty('--tilt', [-6, 4, -3, 7][n % 4] + 'deg'); grid.appendChild(b); onTap(b, () => { sfx.chime(); page(a, tok, () => country(a, tok, l.id)); }); });
  fitGrid(grid, [{ aspect: 1, max: 34 }]); void prompt(a, 'ek_pass');
}
function favourites(a: Act, tok: number, from = 0) {
  const list = S.encyk.favs.map(f => BY_ID[f]).filter(i => i && has(i)), box = frame(a, 'favs', mapBack(a, tok));
  if (list.length) { gallery(a, tok, box, list, f => favourites(a, tok, f), Math.min(from, list.length - 1)); void prompt(a, 'ek_favs'); }
  else { box.appendChild(el('div', 'eknofav', I.heart)); void prompt(a, 'ek_nofav'); }
}

/* ---------- Three little questions ---------- */
function quiz(a: Act, tok: number, from: Item[], back: () => void, n = 0, used: string[] = []) {
  const box = frame(a, 'quiz', back), fresh = from.filter(i => !used.includes(i.id)), right = rnd(fresh), others = shuffle(from.filter(i => i.id !== right.id && i.en !== right.en && i.tile === right.tile)), wrong = [...others, ...shuffle(from.filter(i => i.id !== right.id && i.tile !== right.tile))].slice(0, 2);
  const wrap = el('div', 'ekwrap'), grid = el('div', 'ekgrid ekask'); wrap.appendChild(grid); box.appendChild(wrap); a.test = { page: 'quiz', right: right.id, n };
  a.foot.appendChild(el('div', 'ekdots', [0, 1, 2].map(d => `<i class="${d < n ? 'on' : ''}"></i>`).join('')));
  shuffle([right, ...wrong]).forEach((i, k) => { const b = el('button', 'ekcard grow', `<span class="im"><img alt="" src="${thumb(i.id)}"></span>`); b.dataset.item = i.id; b.style.setProperty('--g', k * 0.08 + 's'); grid.appendChild(b);
    onTap(b, async () => {
      if (a.locked) return; if (i !== right) { shake(b); sfx.boing(); void say([keyOf('n', i.id)]); return; }      // not wrong: she hears what that one is
      a.locked = true; b.classList.add('yes'); sfx.chime(); const [x, y] = centre(b); burst(x, y, 40);
      if (!await say(keyOf('s', right.id)) || !alive(tok) || !box.isConnected) { if (box.isConnected) a.locked = false; return; }
      if (n < 2) page(a, tok, () => quiz(a, tok, from, back, n + 1, [...used, right.id])); else if (await celebrate('ek_bravo') && box.isConnected) back();
    }); });
  fitGrid(grid, [{ aspect: 0.75, max: 56 }]);
  a.pill.innerHTML = wordsHTML(keyOf('n', right.id)); a.repeat = () => { void say(n ? keyOf('n', right.id) : ['ek_quiz', keyOf('n', right.id)], { hl: a.pill }); }; a.repeat();
}

addEventListener('resize', () => { if (currentAct === ACTS.encyk && ['topic', 'letter', 'favs'].includes(ACTS.encyk.root.dataset.page || '')) { const a = ACTS.encyk; clearTimeout(a.turned); a.turned = setTimeout(() => { if (currentAct === a) { a.play.innerHTML = ''; a.foot.innerHTML = ''; where(); } }, 250); } });
