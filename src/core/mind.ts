/* Her level in the small thinking games: three right first time in a row go up a level, two rounds with a mistake in a row go down one. */
import { S, save } from './settings';

export const mind = (id: string) => S.think[id] || (S.think[id] = { level: 1, run: 0 });
export function learn(id: string, right: boolean, top: number) {
  const m = mind(id); m.run = right ? Math.max(0, m.run) + 1 : Math.min(0, m.run) - 1;
  if (m.run >= 3) { m.level = Math.min(top, m.level + 1); m.run = 0; } else if (m.run <= -2) { m.level = Math.max(1, m.level - 1); m.run = 0; }
  save();
}