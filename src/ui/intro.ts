/* The opening: "Leokadia's Play Room".
   Plays after the first tap (browsers allow sound only after a tap). It takes its time (Tom, 25 December 2026): the picture glides slowly
   towards the door, Leokadia walks up to it, her toys drift in, her name appears letter by letter, she jumps for joy, blinks,
   and we float through the shining door into Home. About 10 s on the first start of the day, 5 s after that. One tap skips. */
import { gsap } from 'gsap';
import { img } from '../core/art';
import { hasPics, pic } from '../core/pictures';
import { el, reducedMotion } from '../core/dom';
import { hooks } from '../core/hooks';
import { burst } from '../core/fx';
import { onTap, quiet } from '../core/input';
import { S, langs, save } from '../core/settings';
import { sfx } from '../core/sfx';

const TOYS = ['count/balloon', 'size/teddy', 'stickers/rocket', 'stickers/unicorn', 'vehicles/train', 'stickers/star', 'count/butterfly', 'stickers/crown', 'stickers/cake', 'stickers/dolphin'];
const NAME_COLOURS = ['#f2594b', '#f08a2c', '#ffc83d', '#6bbf59', '#5bb8e8', '#7b5ea7', '#e2789f', '#f2594b'];
const SUB = { en: 'Play Room', pl: 'Pokój zabaw' };

const STEPS = [1, 2, 3, 4].map(n => 'leokadia/step-' + n);
/** opening: called as the door opens and Home starts to show. */
export function playIntro(opening: () => void = () => {}): Promise<void> {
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
    <div class="i-girl">${hasPics(STEPS) ? STEPS.map((s, i) => `<img class="step" style="--n:${i};--step:560ms" alt="" src="${pic(s)}">`).join('') : ''}<img class="g-stand" alt="" src="${pic('leokadia/front')}"><img class="g-blink" alt="" src="${pic('leokadia/blink')}"><img class="g-jump" alt="" src="${pic('leokadia/jumping')}"></div>
    <div class="i-sparks">${Array.from({ length: 18 }, () => `<i></i>`).join('')}</div>`;
  document.body.appendChild(box);

  return new Promise<void>(resolve => {
    const W = innerWidth, H = innerHeight, R = Math.min(W, H);
    const toys = [...box.querySelectorAll<HTMLElement>('.i-toy')];
    const letters = [...box.querySelectorAll<HTMLElement>('.i-name span')];
    const girl = box.querySelector<HTMLElement>('.i-girl')!;
    const sparks = [...box.querySelectorAll<HTMLElement>('.i-sparks i')];
    const k = full && !reducedMotion() ? 1 : 0.5;      // later the same day: the same story, twice as fast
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
    gsap.set(letters, { y: R * 0.12, scale: 0.3, rotation: i => (i % 2 ? 14 : -14), opacity: 0 });
    gsap.set('.intro .i-sub', { opacity: 0, y: R * 0.04 });
    sparks.forEach(s => gsap.set(s, { left: gsap.utils.random(5, 95) + '%', top: gsap.utils.random(5, 95) + '%', scale: 0 }));
    const pose = (p: '' | 'walks' | 'blinks' | 'jumps') => { girl.className = 'i-girl ' + p; };

    tl = gsap.timeline({ onComplete: finish });
    // The whole time, the picture glides slowly towards the door.
    tl.fromTo('.intro .i-door', { scale: 1 }, { scale: 1.14, duration: 8.3 * k, ease: 'sine.inOut' }, 0)
      .from('.intro .i-glow', { opacity: 0, scale: 0.5, duration: 2.4 * k, ease: 'sine.out' }, 0)
      .add(() => { pose('walks'); sfx.chime(); }, 0)
      .fromTo(girl, { x: -(W / 2 + R * 0.3) }, { x: 0, duration: 3 * k, ease: 'none' }, 0.1 * k)
      .add(() => pose(''), 3.1 * k);
    // Each toy drifts in on its own soft curve and settles.
    toys.forEach((t, i) => {
      const side = ring[i].x < -1 ? -1 : ring[i].x > 1 ? 1 : i % 2 ? 1 : -1, at = (0.7 + i * 0.24) * k;
      tl.fromTo(t, { x: ring[i].x + side * W * 0.55, rotation: ring[i].r + side * 50, scale: 0.6, opacity: 0 }, { x: ring[i].x, rotation: ring[i].r, scale: 1, opacity: 1, duration: 1.9 * k, ease: 'power3.out' }, at)
        .fromTo(t, { y: ring[i].y + (i % 2 ? 1 : -1) * H * 0.22 }, { y: ring[i].y, duration: 1.9 * k, ease: 'sine.out' }, at);
      if (i % 2 === 0) tl.add(() => sfx.step(i + 1), at + 0.5 * k);
    });
    // Her name, one letter and one note at a time.
    letters.forEach((l, i) => tl.to(l, { y: 0, scale: 1, rotation: 0, opacity: 1, duration: 0.85 * k, ease: 'back.out(1.7)' }, (3.3 + i * 0.2) * k).add(() => sfx.step(8 + i), (3.4 + i * 0.2) * k));
    tl.to('.intro .i-sub', { opacity: 1, y: 0, duration: 0.9 * k, ease: 'power2.out' }, 5.2 * k)
      .to(sparks, { scale: () => gsap.utils.random(0.6, 1.4), duration: 0.7 * k, stagger: { each: 0.07 * k, from: 'random' }, ease: 'sine.out' }, 5.2 * k)
      // A jump for joy: down a little, up, and softly back.
      .to(girl, { scaleY: 0.93, transformOrigin: '50% 100%', duration: 0.2 * k, ease: 'sine.out' }, 5.8 * k)
      .add(() => { pose('jumps'); sfx.fanfare(); const r = girl.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height * 0.3, 60); }, 6 * k)
      .to(girl, { scaleY: 1, y: -R * 0.05, duration: 0.42 * k, ease: 'sine.out' }, 6 * k)
      .to(girl, { y: 0, duration: 0.4 * k, ease: 'sine.in' }, 6.42 * k)
      .to(girl, { y: -R * 0.03, duration: 0.34 * k, ease: 'sine.out' }, 6.82 * k)
      .to(girl, { y: 0, duration: 0.32 * k, ease: 'sine.in' }, 7.16 * k)
      .add(() => pose(''), 7.5 * k).add(() => pose('blinks'), 7.85 * k).add(() => pose(''), 8 * k)
      // Through the shining door and into the playroom.
      .add(() => sfx.whoosh(), 8.3 * k)
      .to('.intro .i-door', { scale: 3.4, duration: 1.7 * k, ease: 'power2.in' }, 8.3 * k)
      .to('.intro .i-glow', { scale: 2.6, opacity: 1, duration: 1.5 * k, ease: 'power2.in' }, 8.3 * k)
      .to('.intro .i-title, .intro .i-toys, .intro .i-girl, .intro .i-sparks', { scale: 1.5, opacity: 0, duration: 1 * k, ease: 'power1.in' }, 8.3 * k)
      .add(opening, 9.2 * k)
      .to(box, { '--iris': '150%', duration: 1.2 * k, ease: 'power1.in' }, 9.1 * k);    // Gentle life while she watches
    toys.forEach((t, i) => gsap.to(t.querySelector('img'), { y: R * 0.015, duration: 1.1 + (i % 3) * 0.3, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: i * 0.13 }));
    gsap.to('.intro .i-rays', { rotation: '+=360', duration: 40, repeat: -1, ease: 'none' });
    sparks.forEach(s => gsap.to(s, { opacity: 0.25, duration: gsap.utils.random(0.4, 1.1), yoyo: true, repeat: -1, delay: gsap.utils.random(0, 1) }));
    }, box);
    // One tap jumps to the end (after a short pause so the tap that started the app doesn't skip it).
    setTimeout(() => onTap(box, () => { if (tl.progress() < 0.85) tl.tweenTo(9.1 * k, { duration: 0.35 }).then(() => tl.play()); }), 400);
  });
}
