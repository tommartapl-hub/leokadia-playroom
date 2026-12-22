/* The opening: "Leokadia's Play Room".
   Plays after the first tap (browsers allow sound only after a tap). The room glows, 3D toys fly in on a ring,
   her name drops in letter by letter, Leokadia pops up and waves, then the room opens onto Home.
   Full version (about 6 s) on the first start of the day, a 2 s version after that. One tap skips. */
import { gsap } from 'gsap';
import { img } from '../core/art';
import { pic } from '../core/pictures';
import { el, reducedMotion } from '../core/dom';
import { hooks } from '../core/hooks';
import { burst } from '../core/fx';
import { onTap, quiet } from '../core/input';
import { S, langs, save } from '../core/settings';
import { sfx } from '../core/sfx';

const TOYS = ['count/balloon', 'size/teddy', 'stickers/rocket', 'stickers/unicorn', 'vehicles/train', 'stickers/star', 'count/butterfly', 'stickers/crown', 'stickers/cake', 'stickers/dolphin'];
const NAME_COLOURS = ['#f2594b', '#f08a2c', '#ffc83d', '#6bbf59', '#5bb8e8', '#7b5ea7', '#e2789f', '#f2594b'];
const SUB = { en: 'Play Room', pl: 'Pokój zabaw' };

export function playIntro(): Promise<void> {
  if (hooks.skipIntro) return Promise.resolve();
  const today = new Date().toDateString();
  const full = S.introDay !== today;
  S.introDay = today; save();

  const box = el('div', 'intro');
  box.innerHTML = `
    <img class="i-door" alt="" src="${pic('screens/home-door')}"><div class="i-glow"></div><div class="i-rays"></div>
    <div class="i-toys">${TOYS.map(t => `<div class="i-toy">${img(t)}</div>`).join('')}</div>
    <div class="i-title">
      <div class="i-name">${'Leokadia'.split('').map((c, i) => `<span style="--c:${NAME_COLOURS[i]}">${c}</span>`).join('')}</div>
      <div class="i-sub">${langs().map((l, i) => `<span class="${i ? 's2' : 's1'}">${SUB[l]}</span>`).join('')}</div>
    </div>
    <div class="i-girl"><img alt="" src="${pic('leokadia/jumping')}"></div>
    <div class="i-sparks">${Array.from({ length: 18 }, () => `<i></i>`).join('')}</div>`;
  document.body.appendChild(box);

  return new Promise<void>(resolve => {
    const W = innerWidth, H = innerHeight, R = Math.min(W, H);
    const toys = [...box.querySelectorAll<HTMLElement>('.i-toy')];
    const letters = [...box.querySelectorAll<HTMLElement>('.i-name span')];
    const girl = box.querySelector<HTMLElement>('.i-girl')!;
    const sparks = [...box.querySelectorAll<HTMLElement>('.i-sparks i')];
    let finished = false;
    const finish = () => { if (finished) return; finished = true; ctx.kill(); box.remove(); quiet(); resolve(); };
    let tl!: gsap.core.Timeline;
    const ctx = gsap.context(() => {

    // Toys settle around the title, each tilted a little, then keep bobbing. Landscape: an ellipse.
    // Portrait: fixed spots above and below the name, clear of Leokadia at the bottom.
    const PORTRAIT: [number, number][] = [[-0.30, -0.38], [0, -0.43], [0.30, -0.37], [-0.33, -0.22], [0.33, -0.23], [0, -0.24], [-0.33, 0.13], [0.33, 0.15], [-0.31, 0.31], [0.31, 0.33]];
    const ring = toys.map((_, i) => {
      const a = (i / toys.length) * Math.PI * 2 - Math.PI / 2;
      const [px, py] = H > W ? PORTRAIT[i] : [Math.cos(a) * 0.40, Math.sin(a) * 0.36];
      return { x: px * W, y: py * H, r: (i % 2 ? 1 : -1) * (8 + (i * 7) % 14) };
    });
    gsap.set(toys, { xPercent: -50, yPercent: -50, left: '50%', top: '50%', width: R * 0.15, height: R * 0.15 });
    gsap.set(letters, { y: -H * 0.7, rotation: () => gsap.utils.random(-40, 40), opacity: 0 });
    gsap.set('.intro .i-sub', { opacity: 0, scale: 0.6 });
    gsap.set(girl, { yPercent: 120 });
    sparks.forEach(s => gsap.set(s, { left: gsap.utils.random(5, 95) + '%', top: gsap.utils.random(5, 95) + '%', scale: 0 }));

    const k = full && !reducedMotion() ? 1 : 0.38;      // the short version runs the same story faster
    tl = gsap.timeline({ onComplete: finish });
    tl.from('.intro .i-glow', { opacity: 0, scale: 0.4, duration: 0.9 * k, ease: 'power2.out' })
      .from('.intro .i-rays', { opacity: 0, rotation: -40, duration: 1.4 * k, ease: 'power2.out' }, 0)
      .add(() => sfx.whoosh(), 0.1 * k);
    toys.forEach((t, i) => {
      const from = { x: (i % 2 ? 1 : -1) * W * 0.8, y: gsap.utils.random(-H * 0.6, H * 0.6), rotation: (i % 2 ? 1 : -1) * 540, scale: 0.2 };
      tl.fromTo(t, from, { x: ring[i].x, y: ring[i].y, rotation: ring[i].r, scale: 1, duration: 0.9 * k, ease: 'back.out(1.6)' }, (0.35 + i * 0.09) * k)
        .add(() => sfx.step(i * 2 + 1), (0.75 + i * 0.09) * k);
    });
    tl.to(letters, { y: 0, rotation: 0, opacity: 1, duration: 0.75 * k, ease: 'bounce.out', stagger: 0.07 * k }, 1.2 * k)
      .add(() => [0, 1, 2, 3, 4, 5, 6, 7].forEach(i => setTimeout(() => sfx.step(8 + i), i * 70 * k)), 1.45 * k)
      .to('.intro .i-sub', { opacity: 1, scale: 1, duration: 0.6 * k, ease: 'elastic.out(1, 0.5)' }, 2.1 * k)
      .to(sparks, { scale: () => gsap.utils.random(0.6, 1.4), duration: 0.4 * k, stagger: { each: 0.05 * k, from: 'random' }, ease: 'back.out(3)' }, 2.1 * k)
      .to(girl, { yPercent: 0, duration: 0.8 * k, ease: 'back.out(1.4)' }, 2.4 * k)
      .add(() => { sfx.chime(); const r = girl.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height * 0.3, 50); }, 2.8 * k)
      .to(girl.firstElementChild, { yPercent: -9, rotation: 3, transformOrigin: '50% 100%', duration: 0.26, yoyo: true, repeat: 5, ease: 'sine.inOut' }, 3.0 * k)
      // Hold for a moment, then the room opens onto Home.
      .to(box, { '--iris': '150%', duration: 0.8 * k, ease: 'power2.in' }, (full ? 5.0 : 4.2) * k)
      .to('.intro .i-title, .intro .i-toys, .intro .i-girl', { scale: 1.25, opacity: 0, duration: 0.8 * k, ease: 'power2.in' }, '<');
    // Gentle life while she watches
    toys.forEach((t, i) => gsap.to(t.querySelector('img'), { y: R * 0.015, duration: 1.1 + (i % 3) * 0.3, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: i * 0.13 }));
    gsap.to('.intro .i-rays', { rotation: '+=360', duration: 40, repeat: -1, ease: 'none' });
    sparks.forEach(s => gsap.to(s, { opacity: 0.25, duration: gsap.utils.random(0.4, 1.1), yoyo: true, repeat: -1, delay: gsap.utils.random(0, 1) }));
    }, box);
    const k = full && !reducedMotion() ? 1 : 0.38;

    // One tap jumps to the end (after a short pause so the tap that started the app doesn't skip it).
    setTimeout(() => onTap(box, () => { if (tl.progress() < 0.85) tl.tweenTo(tl.duration() - 0.8 * k, { duration: 0.35 }).then(() => tl.play()); }), 400);
  });
}
