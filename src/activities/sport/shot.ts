/* Football's rules with no drawing, so they can be tested on their own.
   Goal coordinates: u runs from -1 (left post) to 1 (right post), v from 0 (grass) to 1 (crossbar). */
export interface Spot { u: number; v: number }
export interface Target extends Spot { r: number; ok: boolean; id: string }
export type Outcome = 'goal' | 'wrong' | 'saved' | 'post' | 'wide';
export interface Rules { level: number; targets: Target[]; keeper: { u: number; reach: number } | null }

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

/** Where a flick is heading. dx, dy: finger travel (up is negative). rise: ball to goal line. half: half the goal's width.
    offset: goal centre minus ball, sideways. speed: finger speed in vmin per ms. tall: how high the crossbar is,
    so that a flick straight at something high in the goal goes to it. All lengths in the same unit.
    Returns null when the flick doesn't go up the pitch. */
export function aim(dx: number, dy: number, rise: number, half: number, offset: number, speed: number, tall = 0): Spot | null {
  if (dy > -0.35 * Math.abs(dx) || dy >= 0) return null;
  const v = clamp(0.12 + (speed - 0.05) * 1.9, 0.12, 0.82), across = (dx / -dy) * (rise + v * tall);
  return { u: (across - offset) / half, v };
}

/** Gently steer near-misses into the goal, and near-hits onto a target. */
export function steer(s: Spot, rules: Rules): Spot {
  const forgiving = rules.level === 1 ? 2.6 : rules.level === 2 ? 1.7 : 1.45;
  let { u, v } = s;
  if (Math.abs(u) > 0.84 && Math.abs(u) <= forgiving) u = 0.84 * Math.sign(u);
  if (rules.targets.length && Math.abs(u) <= 1) {
    const near = rules.targets.map(t => ({ t, d: Math.hypot(t.u - u, (t.v - v) * 0.6) })).sort((a, b) => a.d - b.d)[0];
    if (near.d < 0.62) { u = near.t.u; v = near.t.v; }
  }
  return { u, v };
}

/** What happens when the ball arrives. The keeper is judged where they really are at that moment. */
export function judge(s: Spot, rules: Rules): { outcome: Outcome; target?: Target } {
  if (Math.abs(s.u) > 1.35) return { outcome: 'wide' };
  if (Math.abs(s.u) > 0.95) return { outcome: 'post' };
  if (rules.targets.length) {
    const target = rules.targets.find(t => Math.hypot(t.u - s.u, (t.v - s.v) * 0.6) <= Math.max(t.r, 0.2));
    return target ? { outcome: target.ok ? 'goal' : 'wrong', target } : { outcome: 'wrong' };
  }
  if (rules.keeper && Math.abs(s.u - rules.keeper.u) < rules.keeper.reach) return { outcome: 'saved' };
  return { outcome: 'goal' };
}

/** Three successes in a row move up, two misses in a row make it easier. */
export interface Progress { level: number; wins: number; misses: number }
export const LEVELS = 5;
export function step(p: Progress, won: boolean): Progress {
  const wins = won ? p.wins + 1 : 0, misses = won ? 0 : p.misses + 1;
  if (wins >= 3 && p.level < LEVELS) return { level: p.level + 1, wins: 0, misses: 0 };
  if (misses >= 2 && p.level > 1) return { level: p.level - 1, wins: 0, misses: 0 };
  return { level: p.level, wins, misses };
}
export const badgeFor = (goals: number) => goals >= 75 ? 'gold' : goals >= 30 ? 'silver' : goals >= 10 ? 'bronze' : '';
