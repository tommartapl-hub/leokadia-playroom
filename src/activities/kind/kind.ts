/* Kind hearts: a garden of twelve buds. Behind each is a small story: something happens, and she picks the kind thing to do from two pictures.
   The other picture is never called wrong: she hears how the friend feels, and can choose again. Every kind deed grows a flower. */
import { DEEDS, type Deed } from '../../content/kind-words';
import { centre, el, esc, shuffle, sleep } from '../../core/dom';
import { burst } from '../../core/fx';
import { onTap } from '../../core/input';
import { dropPics, hasPics, holdPics, pic } from '../../core/pictures';
import { act, scene as playScene } from '../../core/playscene';
import { activity, alive, celebrate, currentAct, prompt, type Act } from '../../core/screens';
import { S, label, save } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';
import { earnEgg, eggsReady, openEgg } from '../eggs/basket';

const P = (n: string) => pic('kind/' + n), FLOWERS = ['flower-red', 'flower-yellow', 'flower-violet'];
export const KIND_PICS = ['garden', 'bud', 'tile', ...FLOWERS, ...DEEDS.flatMap(d => ['a', 'b', 'c'].map(k => `${d.id}-${k}`))].map(n => 'kind/' + n);
const grown = (d: Deed) => S.kind.includes(d.id);

activity({
  id: 'kind', key: 'kh_title', art: 'kind/tile', a: '#ffd9dc', b: '#e2607a', s: '#9c3049', noStars: true,
  keys: () => ['kh_garden', 'kh_grown', 'kh_all', ...DEEDS.flatMap(d => ['n', 'a', 's', 'y', 'f'].map(k => `kh_${k}_${d.id}`))],
  ready: () => hasPics(KIND_PICS),
  prepare: () => holdPics('kind', KIND_PICS),
  leave() { this.stop?.(); this.stop = undefined; dropPics('kind'); setTimeout(() => { if (currentAct !== this) this.play.innerHTML = ''; }, 1500); },
  start(tok: number) { garden(this, tok); },
});
const scene = (a: Act, cls: string) => playScene(a, 'kind', cls, P('garden'));
function backButton(a: Act, tok: number, root: HTMLElement) {
  const b = el('button', 'dntool back', `<img alt="" src="${P('tile')}">`); b.setAttribute('aria-label', 'Back to the garden');
  onTap(b, () => { if (a.locked) return; sfx.whoosh(); garden(a, tok); }); root.appendChild(b);
}

function garden(a: Act, tok: number, fresh = '') {
  const { root } = scene(a, 'garden'), next = DEEDS.find(d => !grown(d)), bed = el('div', 'khbed'); a.test = { game: 'garden', next: next?.id || '' };
  DEEDS.forEach((d, i) => {
    const up = grown(d), b = el('button', 'khplant' + (up ? ' up' : '') + (d === next ? ' next' : '') + (d.id === fresh ? ' fresh' : ''), `<img alt="" src="${P(up ? FLOWERS[i % 3] : 'bud')}">${up ? `<span class="sign">${esc(label('kh_n_' + d.id)[0])}</span>` : ''}`);
    b.dataset.deed = d.id; b.style.setProperty('--d', i * -0.4 + 's'); b.setAttribute('aria-label', d.name[0]);
    onTap(b, () => { sfx.chime(); const [x, y] = centre(b); burst(x, y, 14); story(a, tok, d); }); bed.appendChild(b);
  });
  root.appendChild(bed); prompt(a, 'kh_garden');
}

function story(a: Act, tok: number, d: Deed) {
  const { root } = scene(a, 'tale'), here = () => alive(tok) && root.isConnected, page = el('div', 'khpage', `<img alt="" src="${P(d.id + '-a')}">`), row = el('div', 'khrow'); let done = false;
  a.test = { game: 'story', deed: d.id }; root.append(page, row); backButton(a, tok, root); onTap(page, () => { sfx.tap(); say('kh_a_' + d.id, { hl: a.pill }); });
  for (const k of shuffle(['b', 'c'])) {
    const b = el('button', 'khpick', `<img alt="" src="${P(`${d.id}-${k}`)}">`); b.dataset.pick = k === 'b' ? 'kind' : 'other'; b.setAttribute('aria-label', k === 'b' ? d.say[0] : 'Something else'); row.appendChild(b);
    onTap(b, async () => {
      if (done || a.locked) return;
      if (k === 'c') { sfx.boing(); act(b, 'wait'); say('kh_f_' + d.id, { hl: a.pill }); return; }
      done = true; a.locked = true; sfx.chime(); const [x, y] = centre(b); burst(x, y, 40); act(b, 'yes'); await sleep(450); if (here()) void deed(a, tok, d);
    });
  }
  prompt(a, 'kh_a_' + d.id);
}

/** The kind picture, big: she hears the kind words, then what they are good for. */
async function deed(a: Act, tok: number, d: Deed) {
  const { root } = scene(a, 'deed'), here = () => alive(tok) && root.isConnected, page = el('div', 'khpage big', `<img alt="" src="${P(d.id + '-b')}">`), fresh = !grown(d);
  root.appendChild(page); a.locked = true; a.test = { game: 'deed', deed: d.id }; sfx.fanfare(); if (fresh) { S.kind.push(d.id); save(); }
  const count = S.kind.length, all = count === DEEDS.length, egg = fresh && (count === 6 || all); if (egg) earnEgg();
  await Promise.all([prompt(a, 'kh_s_' + d.id), sleep(1600)]); if (!here()) return; await Promise.all([prompt(a, 'kh_y_' + d.id), sleep(1600)]); if (!here()) return;
  if (!await celebrate(all && fresh ? 'kh_all' : 'kh_grown')) return; if (egg && eggsReady()) { openEgg('kind'); return; } if (here()) garden(a, tok, d.id);
}
