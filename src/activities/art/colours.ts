/* Colours: balloons float up; pop the ones of the colour she hears. Every pop says its colour. */
import { COLOURS, type Colour } from '../../content/content';
import { centre, el, rnd } from '../../core/dom';
import { burst, flyWord } from '../../core/fx';
import { onTap } from '../../core/input';
import { activity, praise, prompt, stars, win } from '../../core/screens';
import { langs, pick2 } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';

activity({
  id: 'colours', key: 't_colours', art: 'count/balloon', a: '#8fe3ff', b: '#2f9bff', s: '#1a6dc4',
  keys: () => COLOURS.flatMap(c => ['c_' + c.id, 'pop_' + c.id]).concat('fiveballoons'),
  start() {
    const a = this;
    a.field = el('div', 'skyfield'); a.root.appendChild(a.field);
    a.timer = setInterval(() => a.launch(), 1050);
    a.next!(); a.launch();
  },
  leave() { clearInterval(this.timer); if (this.field) this.field.remove(); this.field = null; },
  next() {
    const a = this; let t: Colour; do { t = rnd(COLOURS); } while (t === a.target); a.target = t;
    let sw = a.pillBox.querySelector<HTMLElement>('.swatch'); if (!sw) { sw = el('span', 'swatch'); a.pillBox.insertBefore(sw, a.pill); }
    sw.style.setProperty('--c', t.hex);
    prompt(a, 'pop_' + t.id);
  },
  launch() {
    const a = this; if (!a.field || a.locked) return;
    const col: Colour = Math.random() < 0.42 ? a.target : rnd(COLOURS);
    const w = el('div', 'floatup'); w.style.left = (3 + Math.random() * 84) + '%'; w.style.setProperty('--t', (7.5 + Math.random() * 4) + 's');
    w.dataset.colour = col.id;
    w.innerHTML = `<div style="transform:scale(${(0.8 + Math.random() * 0.45).toFixed(2)})"><div class="balloon" style="--c:${col.hex}"><i></i></div></div>`;
    // Same release rule as every other control: a touch stays attached to the balloon it started on, even as the balloon rises.
    onTap(w, () => a.pop(w, col));
    w.addEventListener('animationend', e => { if (e.target === w) w.remove(); });
    a.field.appendChild(w);
  },
  pop(w: HTMLElement, col: Colour) {
    const a = this; if (a.locked || !w.isConnected) return;
    const [x, y] = centre(w.firstElementChild!); w.remove(); sfx.pop();
    for (let i = 0; i < 12; i++) {
      const s = el('div', 'shard'); s.style.background = col.hex; s.style.left = x + 'px'; s.style.top = y + 'px';
      const an = Math.random() * Math.PI * 2, d = 8 + Math.random() * 14;
      s.style.setProperty('--dx', Math.cos(an) * d + 'vmin'); s.style.setProperty('--dy', Math.sin(an) * d + 'vmin');
      document.body.appendChild(s); setTimeout(() => s.remove(), 700);
    }
    flyWord(langs().map(l => pick2(col.en, col.pl, l)).join(' · '), x, y, col.id === 'yellow' ? '#e09b00' : col.hex);
    if (col === a.target) {
      if (a.score + 1 >= a.goal) { a.field.querySelectorAll('.lift').forEach((l: Element) => l.remove()); win(a, ['c_' + col.id], [x, y], 'fiveballoons'); }
      else { burst(x, y, 24); a.score++; stars(a); say(['c_' + col.id, praise()], { hl: a.pill }); }
    } else say('c_' + col.id);
  },
});
