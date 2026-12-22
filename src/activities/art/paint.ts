/* Finger painting: free play, no stars. One finger paints; palms and many-finger presses are ignored. */
import { COLOURS, type Colour } from '../../content/content';
import { img } from '../../core/art';
import { el } from '../../core/dom';
import { DPR } from '../../core/fx';
import { isRejected, onHold, onTap } from '../../core/input';
import { activity, prompt } from '../../core/screens';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';

const crayonSVG = (c: string) => `<svg viewBox="0 0 60 90" aria-hidden="true"><path d="M14 30 L30 4 L46 30 Z" fill="${c}"/><path d="M24 14 L30 4 L36 14 Z" fill="#27264a" opacity=".35"/><rect x="12" y="28" width="36" height="58" rx="6" fill="${c}"/><rect x="12" y="44" width="36" height="12" fill="#fff" opacity=".45"/><rect x="16" y="32" width="6" height="50" rx="3" fill="#fff" opacity=".3"/></svg>`;

activity({
  id: 'paint', key: 't_paint', art: 'home/art', a: '#ffb3e6', b: '#d64dd1', s: '#9a2f99', noStars: true,
  keys: () => [...COLOURS.map(c => 'c_' + c.id), 'c_rainbow', 'paint_go'],
  start() {
    const a = this; a.colour = COLOURS[1]; a.hue = 0;
    a.play.innerHTML = '<div class="easel"><canvas></canvas></div>';
    const easel = a.play.querySelector<HTMLElement>('.easel')!, canvas = easel.querySelector('canvas')!, g = canvas.getContext('2d')!;
    const fit = () => {
      const r = easel.getBoundingClientRect(); if (!r.width) return;
      const old = canvas.width > 1 ? g.getImageData(0, 0, canvas.width, canvas.height) : null;
      canvas.width = r.width * DPR; canvas.height = r.height * DPR; if (old) g.putImageData(old, 0, 0);
    };
    fit(); a.onResize = fit; addEventListener('resize', fit);
    let pen: { id: number; last: [number, number] } | null = null;   // one finger at a time
    const pos = (e: PointerEvent): [number, number] => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * DPR, (e.clientY - r.top) * DPR]; };
    const ink = () => a.colour === 'rainbow' ? `hsl(${(a.hue = (a.hue + 5) % 360)},90%,55%)` : (a.colour as Colour).hex;
    canvas.addEventListener('pointerdown', e => {
      if (pen || isRejected(e)) return;
      try { canvas.setPointerCapture(e.pointerId); } catch { /* fine */ }
      pen = { id: e.pointerId, last: pos(e) }; g.fillStyle = ink(); g.beginPath(); g.arc(pen.last[0], pen.last[1], 14 * DPR, 0, 7); g.fill();
    });
    canvas.addEventListener('pointermove', e => {
      if (!pen || e.pointerId !== pen.id) return;
      if (isRejected(e)) { pen = null; return; }   // a palm landed or many fingers went down: stop the stroke
      const p = pos(e); g.strokeStyle = ink(); g.lineWidth = 28 * DPR; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(pen.last[0], pen.last[1]); g.lineTo(p[0], p[1]); g.stroke(); pen.last = p;
    });
    ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, e => { if (pen && (e as PointerEvent).pointerId === pen.id) pen = null; }));
    a.foot.innerHTML = '';
    ([...COLOURS, 'rainbow'] as (Colour | 'rainbow')[]).forEach(c => {
      const b = el('button', 'crayon', crayonSVG(c === 'rainbow' ? 'url(#rb)' : c.hex));
      b.setAttribute('aria-pressed', String(c === a.colour)); b.setAttribute('aria-label', c === 'rainbow' ? 'Rainbow' : c.en);
      onTap(b, () => { a.colour = c; a.foot.querySelectorAll('.crayon').forEach((x: Element) => x.setAttribute('aria-pressed', String(x === b))); sfx.tap(); say(c === 'rainbow' ? 'c_rainbow' : 'c_' + c.id); });
      a.foot.appendChild(b);
    });
    const clr = el('button', 'clearbtn', `${img('1f5d1')}<span>Hold to clear</span>`);
    onHold(clr, 1200, () => { g.clearRect(0, 0, canvas.width, canvas.height); sfx.whoosh(); });
    a.foot.appendChild(clr);
    prompt(a, 'paint_go');
  },
  leave() { if (this.onResize) removeEventListener('resize', this.onResize); },
});
