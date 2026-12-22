/* My face: an SVG face whose parts can be tapped. Each part carries a generous invisible hit area.
   After two misses the right part gently glows. */
import { BODY } from '../../content/content';
import { centre, rnd } from '../../core/dom';
import { onTap } from '../../core/input';
import { activity, miss, praise, prompt, win } from '../../core/screens';

const FACE = `<svg class="face" viewBox="0 0 200 200" role="img" aria-label="Face">
  <g class="part" data-part="ears"><ellipse cx="34" cy="108" rx="16" ry="22" fill="url(#skin)"/><ellipse cx="166" cy="108" rx="16" ry="22" fill="url(#skin)"/><ellipse cx="36" cy="108" rx="7" ry="11" fill="#eaa98a"/><ellipse cx="164" cy="108" rx="7" ry="11" fill="#eaa98a"/><rect x="14" y="80" width="26" height="56" fill="#fff" fill-opacity="0"/><rect x="160" y="80" width="26" height="56" fill="#fff" fill-opacity="0"/></g>
  <circle cx="100" cy="108" r="68" fill="url(#skin)"/>
  <ellipse cx="56" cy="132" rx="12" ry="7" fill="#ff8fb0" opacity=".5"/><ellipse cx="144" cy="132" rx="12" ry="7" fill="#ff8fb0" opacity=".5"/>
  <g class="part" data-part="hair"><path d="M34 96 C30 40 70 22 100 24 C140 22 172 44 166 96 C150 70 132 58 112 60 C118 50 116 44 110 40 C104 54 88 62 66 64 C52 70 42 80 34 96 Z" fill="#f2c94f"/><path d="M100 24 C110 12 126 12 128 22" stroke="#f2c94f" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M148 50 l-15 -10 v20 z M148 50 l15 -10 v20 z" fill="#7d2340" stroke="#3b2a25" stroke-width="2.500" stroke-linejoin="round"/><circle cx="148" cy="50" r="4.500" fill="#7d2340" stroke="#3b2a25" stroke-width="2"/></g>
  <g class="part" data-part="eyes"><rect x="56" y="84" width="88" height="34" rx="14" fill="#fff" fill-opacity="0"/><ellipse cx="74" cy="102" rx="11" ry="13" fill="#27264a"/><ellipse cx="126" cy="102" rx="11" ry="13" fill="#27264a"/><circle cx="78" cy="97" r="4" fill="#fff"/><circle cx="130" cy="97" r="4" fill="#fff"/></g>
  <g class="part" data-part="nose"><rect x="86" y="112" width="28" height="26" rx="10" fill="#fff" fill-opacity="0"/><path d="M100 112 C92 126 92 133 100 134 C108 133 108 126 100 112 Z" fill="#eaa98a"/></g>
  <g class="part" data-part="mouth"><rect x="72" y="140" width="56" height="28" rx="12" fill="#fff" fill-opacity="0"/><path d="M78 146 Q100 168 122 146 Q100 156 78 146 Z" fill="#d94a6e"/><path d="M90 154 Q100 162 110 154" stroke="#ff9fb5" stroke-width="4" fill="none" stroke-linecap="round"/></g>
</svg>`;

activity({
  id: 'body', key: 't_body', art: 'leokadia/face-happy', a: '#ffd6c2', b: '#ff9a76', s: '#d86a45',
  keys: () => BODY.flatMap(b => ['b_' + b.id, 'where_b_' + b.id]),
  start() {
    const a = this; a.play.innerHTML = FACE;
    a.play.querySelectorAll<SVGGElement>('.part').forEach(p => onTap(p, () => {
      if (a.locked) return;
      const id = p.dataset.part!, at = centre(p);
      p.classList.remove('lit'); void p.getBBox(); p.classList.add('lit');
      if (id === a.target.id) { a.play.querySelectorAll('.hint').forEach(h => h.classList.remove('hint')); win(a, ['b_' + id, praise()], at); }
      else { a.misses++; miss(a, null, ['b_' + id, 'where_b_' + a.target.id]); if (a.misses >= 2) a.play.querySelector(`[data-part="${a.target.id}"]`)!.classList.add('hint'); }
    }));
    a.next!();
  },
  next() { const a = this; let t; do { t = rnd(BODY); } while (t === a.target); a.target = t; a.misses = 0; prompt(a, 'where_b_' + t.id); },
});
