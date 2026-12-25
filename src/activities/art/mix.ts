/* Mix the colours: two drops of paint and a bowl. First she pours both and sees what they make; later she guesses first. */
import { MIXES, PAINTS } from '../../content/think-words';
import { img } from '../../core/art';
import { centre, el, rnd, shuffle, sleep } from '../../core/dom';
import { onTap } from '../../core/input';
import { learn, mind } from '../../core/mind';
import { activity, alive, miss, prompt, screenToken, win } from '../../core/screens';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';

activity({
  id: 'mix', key: 'mx_title', art: 'home/art', a: '#ffd0a0', b: '#f07d3a', s: '#a84a12',
  keys: () => ['mx_pour', ...Object.keys(PAINTS).map(p => 'c_' + p), ...MIXES.flatMap(m => ['mx_ask_' + m[2], 'mx_is_' + m[2]])],
  start() { this.next!(); },
  next() {
    const a = this, level = mind('mix').level, pool = MIXES.slice(0, level < 2 ? 3 : 5); let mix: typeof MIXES[number]; do { mix = rnd(pool); } while (mix[2] === a.made); a.made = mix[2];
    const guess = level > 1, box = el('div', 'mxbox'), bowl = el('div', 'mxbowl', `${img('cook/bowl')}<i class="mxpaint"></i>`), paint = bowl.querySelector<HTMLElement>('.mxpaint')!, poured: string[] = [], tok = screenToken;
    const drops = [mix[0], mix[1]].map((id, i) => {
      const b = el('button', 'mxdrop ' + (i ? 'right' : 'left')); b.style.setProperty('--c', PAINTS[id].hex); b.dataset.paint = id; b.setAttribute('aria-label', PAINTS[id].en);
      onTap(b, () => { if (a.locked || b.classList.contains('in')) return; if (guess) { sfx.tap(); say('c_' + id); return; } pour(id, b); if (poured.length < 2) say('c_' + id); else void done(b); }); return b;
    });
    const pour = (id: string, b: HTMLElement) => { b.classList.add('in'); sfx.plop(); poured.push(id); setTimeout(() => { paint.classList.add('on'); paint.classList.toggle('swirl', poured.length > 1); paint.style.setProperty('--c', PAINTS[poured.length > 1 ? mix[2] : id].hex); }, 420); };
    const done = async (at: HTMLElement) => { a.locked = true; if (!guess) learn('mix', true, 3); const spot = centre(at); await sleep(750); if (alive(tok) && box.isConnected) win(a, ['mx_is_' + mix[2]], spot); };
    box.append(drops[0], drops[1], bowl); a.play.innerHTML = ''; a.play.appendChild(box); a.foot.innerHTML = ''; a.mix = mix;
    if (guess) {
      let first = true; const others = shuffle(MIXES.map(m => m[2]).filter(c => c !== mix[2])).slice(0, level > 2 ? 3 : 2);
      for (const c of shuffle([mix[2], ...others])) {
        const b = el('button', 'mxpick grow'); b.style.setProperty('--c', PAINTS[c].hex); b.dataset.pick = c; b.setAttribute('aria-label', PAINTS[c].en); a.foot.appendChild(b);
        onTap(b, () => {
          if (a.locked) return;
          if (c !== mix[2]) { if (first) { first = false; learn('mix', false, 3); } miss(a, b, ['c_' + c, 'mx_ask_' + mix[2]]); return; }
          if (first) learn('mix', true, 3); a.locked = true; b.classList.add('pop'); drops.forEach((d, i) => setTimeout(() => { if (box.isConnected) pour(mix[i], d); }, i * 260)); void sleep(260).then(() => done(b));
        });
      }
    }
    prompt(a, guess ? 'mx_ask_' + mix[2] : 'mx_pour');
  },
});