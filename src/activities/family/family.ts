/* Who's this? Photos a grown-up adds in the grown-ups' corner, kept on this device (IndexedDB). */
import { FAMILY } from '../../content/content';
import { img } from '../../core/art';
import { $, centre, el, esc, sleep } from '../../core/dom';
import { burst } from '../../core/fx';
import { onTap } from '../../core/input';
import { fitGrid } from '../../core/layout';
import { activity, prompt, type Act } from '../../core/screens';
import { T, label, langs, pick2, wordsHTML } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { Photos, type PhotoRec } from '../../core/store';
import { say, sayText } from '../../core/voice';
import { spot } from '../words/deck';

const ROLE = Object.fromEntries(FAMILY.map(f => [f.id, f]));
export function famLabel(p: PhotoRec): [string, string] {
  if (p.role === 'me') return ['Leokadia', 'Leokadia'];
  if (p.role === 'other' || p.name) return [p.name || 'Friend', p.name || 'Przyjaciel'];
  return [ROLE[p.role].en.replace(/!$/, ''), ROLE[p.role].pl.replace(/!$/, '')];
}

activity({
  id: 'family', key: 't_family', art: 'home/family', a: '#ffd6a5', b: '#ff9f5a', s: '#d0702a', noStars: true,
  keys: () => FAMILY.map(f => 'fam_' + f.id),
  async prepare() {
    const a = this as unknown as Act;
    a.photos = await Photos.all();
    // Decode every photo before the screen appears, so none of them pops in.
    await Promise.all((a.photos as PhotoRec[]).map(p => { const i = new Image(); i.src = p.data; return i.decode ? i.decode().catch(() => {}) : null; }));
  },
  start() {
    const a = this, photos: PhotoRec[] = a.photos || [];
    const d = el('div', 'deck');
    if (!photos.length) d.innerHTML = `<div class="empty-note">${img('home/family')}<span>${esc(label('t_family').join(' · '))}</span><small>Grown-ups: press and hold the gear on the home screen, then add photos of Mama, Tata and the family. They stay on this device only.</small></div>`;
    photos.forEach(p => {
      const [en, pl] = famLabel(p);
      const b = el('button', 'card photo', `<img alt="" draggable="false" class="ph" src="${p.data}"><span class="lbl">${esc(pick2(en, pl, langs()[0]))}</span>`);
      onTap(b, () => a.show(p, b)); d.appendChild(b);
    });
    a.play.innerHTML = ''; a.play.appendChild(d);
    if (photos.length) fitGrid(d, [{ aspect: 1, max: 44 }]);
    prompt(a, a.key);
  },
  async show(p: PhotoRec, from: Element) {
    sfx.chime(); const [x, y] = centre(from); burst(x, y, 20);
    const [en, pl] = famLabel(p), sc = $('spotcard'); sc.style.setProperty('--a', '#ffd6a5');
    sc.innerHTML = `<img alt="" draggable="false" class="ph" src="${p.data}"><div class="words">${wordsHTML(null, p.role === 'me' ? T.fam_me : [en, pl])}</div>`;
    $('spot').hidden = false; const mine = ++spot.gen, hl = sc.querySelector('.words');
    const ok = (p.role !== 'other' && !p.name) ? await say('fam_' + p.role, { hl }) : await sayText(langs().map(l => [l, pick2(en, pl, l)]), hl);
    if (ok && mine === spot.gen) { await sleep(1000); if (mine === spot.gen) $('spot').hidden = true; }
  },
});

export function shrinkImage(file: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {
        const k = Math.min(1, 720 / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.85));
      };
      im.onerror = rej; im.src = r.result as string;
    };
    r.onerror = rej; r.readAsDataURL(file);
  });
}
