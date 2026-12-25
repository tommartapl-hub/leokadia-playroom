/* "Where is...?": a few pictures she already knows, and a voice asking for one of them. Four rounds.
   Three right first time in a row: one more to choose from. Two rounds with a mistake in a row: one fewer. Used by the ocean and the gems. */
import { centre, el, rnd, shuffle, sleep } from './dom';
import { burst } from './fx';
import { onTap } from './input';
import { act, scene } from './playscene';
import { alive, celebrate, miss, prompt, type Act } from './screens';
import { save } from './settings';
import { sfx } from './sfx';
import { say } from './voice';

export interface AskOpts {
  /** The game's name, for the style sheet, and the painting behind the pictures. */
  name: string; bg: string | undefined;
  /** What she knows, and its picture. */
  ids: string[]; src: (id: string) => string | undefined;
  /** Keys of the question ("Where is the turtle?"), the name ("A sea turtle!") and the praise at the end. */
  where: (id: string) => string; called: (id: string) => string; praise: string;
  /** Her level (1-4) and her run of right (+) or wrong (-) rounds. */
  mind: { level: number; run: number };
  tool: (root: HTMLElement) => void; done: () => void;
}
const ROUNDS = 4;
export function askGame(a: Act, tok: number, o: AskOpts, round = 0, before = '') {
  const { root } = scene(a, o.name, 'ask', o.bg), n = Math.min(o.ids.length, o.mind.level + 1), want = rnd(o.ids.filter(i => i !== before)), row = el('div', 'dnrow'); let missed = false;
  const who = shuffle([want, ...shuffle(o.ids.filter(i => i !== want)).slice(0, n - 1)]); a.test = { game: 'ask', want, round, choices: who.length };
  for (const id of who) {
    const b = el('button', 'dnpick', `<img alt="" src="${o.src(id)}">`); b.dataset.pick = id; b.setAttribute('aria-label', 'Picture');
    onTap(b, async () => {
      if (a.locked) return;
      if (id !== want) { if (!missed) { missed = true; step(o.mind, false); } miss(a, b, [o.called(id), o.where(want)]); return; }
      a.locked = true; act(b, 'yes'); sfx.chime(); const [x, y] = centre(b); burst(x, y, 40); if (!missed) step(o.mind, true);
      await Promise.all([say(o.called(id), { hl: a.pill }), sleep(1100)]); if (!alive(tok) || !root.isConnected) return;
      if (round + 1 < ROUNDS) { askGame(a, tok, o, round + 1, id); return; }
      if (await celebrate(o.praise) && root.isConnected) o.done();
    });
    row.appendChild(b);
  }
  row.style.setProperty('--n', String(who.length)); root.appendChild(row); o.tool(root); prompt(a, o.where(want));
}
function step(m: { level: number; run: number }, right: boolean) {
  m.run = right ? Math.max(0, m.run) + 1 : Math.min(0, m.run) - 1;
  if (m.run >= 3) { m.level = Math.min(4, m.level + 1); m.run = 0; } else if (m.run <= -2) { m.level = Math.max(1, m.level - 1); m.run = 0; }
  save();
}
