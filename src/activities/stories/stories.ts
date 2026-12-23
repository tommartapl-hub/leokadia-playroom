/* Stories: a picture book that is read aloud. On every page one friend shines; she touches it, the page comes to life,
   and then the arrow turns the page. She can go back, hear a page again, or just look for as long as she likes. */
import { STORIES, type Page, type Story } from '../../content/story-words';
import { centre, el } from '../../core/dom';
import { burst } from '../../core/fx';
import { onTap, turned } from '../../core/input';
import { dropPics, hasPics, holdPics, pic } from '../../core/pictures';
import { activity, alive, celebrate, currentAct, prompt, type Act } from '../../core/screens';
import { S, save, wordsHTML } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';

const picsOf = (s: Story) => [...new Set(s.pages.flatMap(p => [p.scene, ...p.who.map(w => w[0]), ...(p.then ? [p.then] : [])]))];
const ready = () => STORIES.filter(s => hasPics([s.pic, ...picsOf(s)]));
const arrow = (d: string) => `<svg viewBox="0 0 24 24"><path d="${d}" stroke="#3b2a25" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

activity({
  id: 'stories', key: 'st_title', art: 'home/stories', a: '#e8dcff', b: '#7b5ea7', s: '#4a3570', noStars: true,
  keys: () => ['st_pick', 'st_end', ...STORIES.map(s => 'st_' + s.id)],
  ready: () => hasPics(['home/stories']) && ready().length > 0,
  prepare: () => holdPics('stories', ['home/stories', ...STORIES.map(s => s.pic)]),
  leave() { dropPics('stories'); dropPics('story'); setTimeout(() => { if (currentAct !== this) this.play.innerHTML = ''; }, 1500); },
  start(tok: number) { shelf(this, tok); },
});

function shelf(a: Act, tok: number) {
  a.repeat = undefined; a.locked = false; dropPics('story'); turned('stories shelf'); a.play.innerHTML = ''; a.test = { page: 'shelf' }; a.pillBox.classList.remove('small');
  const root = el('div', 'storyshelf'); a.play.appendChild(root);
  ready().forEach((s, i) => {
    const b = el('button', 'storybook grow b' + i, `<img alt="" src="${pic(s.pic)}"><span>${wordsHTML('st_' + s.id)}</span>`); b.dataset.story = s.id; b.setAttribute('aria-label', s.en); b.style.setProperty('--g', i * 0.08 + 's');
    if (S.stories.includes(s.id)) b.classList.add('read'); root.appendChild(b);
    onTap(b, async () => { if (a.locked) return; a.locked = true; sfx.chime(); const [x, y] = centre(b); burst(x, y, 20); await holdPics('story', picsOf(s)); a.locked = false; if (alive(tok) && root.isConnected) read(a, tok, s, 0, 1); });
  });
  prompt(a, 'st_pick');
}

function read(a: Act, tok: number, s: Story, n: number, dir: number) {
  const p: Page = s.pages[n], last = n === s.pages.length - 1, key = `st_${s.id}_${n}`; turned('stories page'); a.play.innerHTML = '';
  const root = el('div', 'story'), book = el('div', 'book3 ' + (dir > 0 ? 'fwd' : 'bwd'), `<div class="page"><img class="bg" alt="" src="${pic(p.scene)}"></div>`), cap = el('div', 'caption words', wordsHTML(key)); root.append(book, cap); a.play.appendChild(root);
  a.pill.innerHTML = wordsHTML('st_' + s.id); a.promptKey = key; a.repeat = () => { say(key, { hl: cap }); }; a.test = { page: n, of: s.pages.length, story: s.id, done: false };
  const page = book.firstElementChild as HTMLElement;
  const friends = p.who.map(([name, x, y, h, flip], i) => {
    const e = el(i === p.tap ? 'button' : 'span', 'friend' + (i === p.tap ? ' star' : ''), `<img alt="" src="${pic(name)}"${flip ? ' style="transform:scaleX(-1)"' : ''}>`);
    e.style.cssText = `left:${x}%;bottom:${100 - y}%;height:${h}%;--d:${i * 0.12}s`; page.appendChild(e); return e;
  });
  const nav = (cls: string, name: string, d: string, fn: () => void) => { const b = el('button', 'round turn ' + cls, arrow(d)); b.setAttribute('aria-label', name); onTap(b, () => { if (a.locked) return; sfx.swish(); fn(); }); root.appendChild(b); return b; };
  nav('prev', n ? 'Page before' : 'All the stories', 'M15 5 L8 12 L15 19', () => n ? read(a, tok, s, n - 1, -1) : shelf(a, tok));
  const next = nav('next', last ? 'The end' : 'Next page', last ? 'M5 13 L10 18 L19 7' : 'M9 5 L16 12 L9 19', async () => {
    if (!last) { read(a, tok, s, n + 1, 1); return; }
    a.locked = true; if (!S.stories.includes(s.id)) { S.stories.push(s.id); save(); } if (await celebrate('st_end')) shelf(a, tok);
  });
  const star = friends[p.tap], img = star.querySelector('img')!; star.setAttribute('aria-label', 'Touch me');
  onTap(star, () => {
    if (p.sound) sfx[p.sound](); const [x, y] = centre(star); burst(x, y, 18); star.classList.remove('star', 'm-' + p.move); void star.offsetWidth; star.classList.add('m-' + p.move);
    if (p.then) setTimeout(() => { img.src = pic(p.then!); }, 260); a.test.done = true; next.classList.add('glow');
  });
  // The arrow is always there; it starts to glow when she has touched the page or the reading has finished.
  say(key, { hl: cap }).then(() => { if (root.isConnected) next.classList.add('glow'); });
}
