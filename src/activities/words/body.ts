/* My face: the painted Leokadia looks into a mirror, and every part of her face can be tapped. Whatever is tapped answers in its own
   funny way: eyes squeeze shut, the nose sneezes, the mouth laughs, ears wiggle, hair bounces. After two misses the right part gently glows.
   The faces are separate paintings; NOSE says where the nose is in each, so they lie exactly over one another. */
import { BODY } from '../../content/content';
import { art } from '../../core/art';
import { centre, rnd, sleep } from '../../core/dom';
import { onTap } from '../../core/input';
import { dropPics, holdPics } from '../../core/pictures';
import { activity, alive, miss, praise, prompt, screenToken, win, type Act } from '../../core/screens';
import { sfx } from '../../core/sfx';

type Look = 'happy' | 'laughing' | 'proud' | 'sleepy' | 'surprised';
/** The nose in each painting: across and down, as a share of the picture; and the picture's width for a height of 1. */
const NOSE: Record<Look, [number, number, number]> = { happy: [0.520, 0.422, 0.720], laughing: [0.521, 0.434, 0.777], proud: [0.509, 0.372, 0.694], sleepy: [0.530, 0.422, 0.752], surprised: [0.514, 0.441, 0.808] };
const TALL = 145, AT = [50, 68];      // in percent of the mirror: how tall a painting is drawn, and where the nose goes
/** Where a finger may land, in percent of the mirror: left, top, width, height. */
const ZONES: Record<string, [number, number, number, number][]> = {
  hair: [[4, 3, 92, 49]], ears: [[8, 60, 18, 21], [74, 60, 18, 21]], eyes: [[26, 53, 17, 15], [57, 53, 17, 15]], nose: [[43, 60, 14, 13]], mouth: [[33, 73, 34, 14]],
};
const LOOKS = Object.keys(NOSE) as Look[], pics = LOOKS.map(l => 'leokadia/face-' + l);
let turn = 0;
const show = (a: Act, look: Look) => { a.play.querySelectorAll<HTMLElement>('.mirror img').forEach(i => i.classList.toggle('on', i.dataset.look === look)); };
const move = (a: Act, how: string) => { const h = a.play.querySelector<HTMLElement>('.mirror .head'); if (!h) return; h.className = 'head'; void h.offsetWidth; h.classList.add(how); };

async function react(a: Act, part: string) {
  const mine = ++turn, tok = screenToken, on = () => mine === turn && alive(tok);
  const step = async (look: Look, how: string, ms: number) => { if (!on()) return; show(a, look); if (how) move(a, how); await sleep(ms); };
  if (part === 'nose') { await step('surprised', 'breathe', 520); if (on()) sfx.whoosh(); await step('sleepy', 'sneeze', 700); await step('laughing', '', 500); }
  else if (part === 'eyes') { for (let i = 0; i < 3; i++) { await step('proud', i ? '' : 'nod', 210); await step('happy', '', 150); } }
  else if (part === 'mouth') await step('laughing', 'laugh', 1300);
  else if (part === 'ears') await step('surprised', 'wiggle', 1100);
  else await step('proud', 'bounce', 1200);
  if (on()) show(a, 'happy');
}

activity({
  id: 'body', key: 't_body', art: 'leokadia/face-happy', a: '#ffd6c2', b: '#ff9a76', s: '#d86a45',
  keys: () => BODY.flatMap(b => ['b_' + b.id, 'where_b_' + b.id]),
  prepare: () => holdPics('body', pics),
  leave() { turn++; dropPics('body'); },
  start() {
    const a = this;
    const faces = LOOKS.map(l => { const [x, y, w] = NOSE[l]; return `<img alt="" draggable="false" data-look="${l}" class="${l === 'happy' ? 'on' : ''}" src="${art('leokadia/face-' + l)}" style="height:${TALL}%;width:${(TALL * w).toFixed(1)}%;left:${(AT[0] - x * w * TALL).toFixed(1)}%;top:${(AT[1] - y * TALL).toFixed(1)}%">`; }).join('');
    const parts = Object.entries(ZONES).map(([id, z]) => `<div class="part" data-part="${id}">${z.map(([l, t, w, h]) => `<i style="left:${l}%;top:${t}%;width:${w}%;height:${h}%"></i>`).join('')}</div>`).join('');
    a.play.innerHTML = `<div class="face mirror" role="img" aria-label="Face"><div class="head">${faces}</div>${parts}</div>`;
    a.play.querySelectorAll<HTMLElement>('.part').forEach(p => onTap(p, () => {
      if (a.locked) return;
      const id = p.dataset.part!, at = centre(p.firstElementChild!);
      p.classList.remove('lit'); void p.offsetWidth; p.classList.add('lit'); void react(a, id);
      if (id === a.target.id) { a.play.querySelectorAll('.hint').forEach(h => h.classList.remove('hint')); win(a, ['b_' + id, praise()], at); }
      else { a.misses++; miss(a, null, ['b_' + id, 'where_b_' + a.target.id]); if (a.misses >= 2) a.play.querySelector(`[data-part="${a.target.id}"]`)!.classList.add('hint'); }
    }));
    a.next!();
  },
  next() { const a = this; let t; do { t = rnd(BODY); } while (t === a.target); a.target = t; a.misses = 0; prompt(a, 'where_b_' + t.id); },
});
