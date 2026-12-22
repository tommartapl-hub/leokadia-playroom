/* Shapes: a hole in the board; pick the shape that fits and it flies in. */
import { COLOURS, SHAPES, type Shape } from '../../content/content';
import { centre, el, rnd, shuffle, sleep } from '../../core/dom';
import { onTap } from '../../core/input';
import { activity, alive, miss, praise, prompt, screenToken, win } from '../../core/screens';
import { sfx } from '../../core/sfx';

function starPts(cx0: number, cy0: number, R: number, r: number) {
  const p: string[] = [];
  for (let i = 0; i < 10; i++) { const an = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r : R; p.push((cx0 + Math.cos(an) * rad).toFixed(1) + ',' + (cy0 + Math.sin(an) * rad).toFixed(1)); }
  return p.join(' ');
}
const SHAPE_D: Record<string, string> = {
  circle: '<circle cx="50" cy="50" r="44"/>',
  square: '<rect x="8" y="8" width="84" height="84" rx="12"/>',
  triangle: '<path d="M50 7 Q53 7 55 11 L94 86 Q96 92 89 92 L11 92 Q4 92 6 86 L45 11 Q47 7 50 7 Z"/>',
  star: `<polygon stroke-linejoin="round" points="${starPts(50, 53, 47, 21)}"/>`,
  heart: '<path d="M50 90 C22 70 4 54 4 32 C4 15 16 5 30 5 C40 5 47 11 50 19 C53 11 60 5 70 5 C84 5 96 15 96 32 C96 54 78 70 50 90 Z"/>',
  moon: '<path d="M60 5 A45 45 0 1 0 95 68 A37 37 0 1 1 60 5 Z"/>',
};
const shapeSVG = (id: string, fill: string) => `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="${fill}">${SHAPE_D[id]}</g><g fill="url(#shine)">${SHAPE_D[id]}</g></svg>`;
const holeSVG = (id: string) => `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="#8a3f0f" fill-opacity=".38" stroke="#fff" stroke-opacity=".6" stroke-width="2.5" stroke-dasharray="5 4">${SHAPE_D[id]}</g></svg>`;

activity({
  id: 'shapes', key: 't_shapes', art: 'count/star', a: '#ffc58a', b: '#ff7a3d', s: '#c9501b',
  keys: () => SHAPES.flatMap(s => ['s_' + s.id, 'where_s_' + s.id]),
  start() { this.next!(); },
  next() {
    const a = this; let t: Shape; do { t = rnd(SHAPES); } while (t === a.target); a.target = t;
    a.play.innerHTML = `<div class="board grow"><div class="hole">${holeSVG(t.id)}</div></div>`;
    const cols = shuffle(COLOURS); a.foot.innerHTML = '';
    shuffle([t, ...shuffle(SHAPES.filter(s => s !== t)).slice(0, 2)]).forEach((s, i) => {
      const b = el('button', 'piece grow', shapeSVG(s.id, cols[i].hex)); b.style.setProperty('--g', (i * 0.1) + 's'); b.setAttribute('aria-label', s.en);
      onTap(b, async () => {
        if (a.locked) return;
        if (s === a.target) {
          a.locked = true; sfx.whoosh(); const tok = screenToken;
          const h = a.play.querySelector('.hole')!, hr = h.getBoundingClientRect(), r = b.getBoundingClientRect();
          b.style.animation = 'none'; b.classList.add('fly');
          b.style.transform = `translate(${hr.left + hr.width / 2 - (r.left + r.width / 2)}px,${hr.top + hr.height / 2 - (r.top + r.height / 2)}px) scale(${hr.width / r.width})`;
          await sleep(680); if (!alive(tok)) return;
          sfx.pop();
          win(a, ['s_' + s.id, praise()], centre(h));
        } else miss(a, b, ['s_' + s.id, 'where_s_' + a.target.id]);
      });
      a.foot.appendChild(b);
    });
    prompt(a, 'where_s_' + t.id);
  },
});
