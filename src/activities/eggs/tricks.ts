/* What each toy does when she taps it. */
import type { Toy, Trick } from '../../content/egg-words';
import { reducedMotion } from '../../core/dom';
import { sfx } from '../../core/sfx';

const MOVES: Record<Trick, [frames: string[], ms: number, sound: () => void]> = {
  hop: [['none', 'translateY(-26%) scale(.96,1.06)', 'scale(1.1,.9)', 'translateY(-14%)', 'none'], 800, () => sfx.boing()],
  spin: [['none', 'rotate(200deg) scale(1.12)', 'rotate(720deg)'], 1100, () => sfx.whoosh()],
  roll: [['none', 'translateX(-22%) rotate(-5deg)', 'translateX(22%) rotate(5deg)', 'none'], 1100, () => sfx.toot()],
  rock: [['none', 'rotate(-16deg)', 'rotate(14deg)', 'rotate(-10deg)', 'rotate(7deg)', 'none'], 1300, () => { sfx.step(4); setTimeout(() => sfx.step(8), 260); }],
  float: [['none', 'translateY(-24%) rotate(-6deg)', 'translateY(-20%) rotate(6deg)', 'none'], 1400, () => sfx.whoosh()],
  wobble: [['none', 'scale(1.14,.86)', 'scale(.88,1.12)', 'scale(1.07,.94)', 'none'], 800, () => sfx.pop()],
  dance: [['none', 'translate(-9%,-8%) rotate(-10deg)', 'none', 'translate(9%,-8%) rotate(10deg)', 'none', 'translate(-9%,-8%) rotate(-10deg)', 'none'], 1300, () => [1, 5, 8, 13].forEach((n, i) => setTimeout(() => sfx.step(n), i * 150))],
};
export function doTrick(e: Element, toy: Toy) {
  const [frames, ms, sound] = MOVES[toy.trick]; sound();
  if (!reducedMotion()) e.firstElementChild!.animate(frames.map(transform => ({ transform })), { duration: ms, easing: 'ease-in-out' });
}
