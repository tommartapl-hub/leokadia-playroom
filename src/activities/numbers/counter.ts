/* Counting voice: every number is heard whole. If she taps faster than the voice, waiting numbers are
   said in the first language only, and at most four wait. */
import { alive, screenToken, type Act } from '../../core/screens';
import { langs } from '../../core/settings';
import { say } from '../../core/voice';

export const NUMKEYS = () => Array.from({ length: 20 }, (_, i) => 'n' + (i + 1));

export function counter(a: Act, onDone: () => void) {
  const q: number[] = []; let busy = false; const tok = screenToken;
  async function pump() {
    if (busy) return; busy = true;
    while (q.length && alive(tok)) {
      const n = q.shift()!;
      await say('n' + n, { only: q.length ? [langs()[0]] : langs(), gap: 0.14 });
    }
    busy = false;
    if (alive(tok) && a.finished && !a.finishing) { a.finishing = true; onDone(); }
  }
  return (n: number) => { q.push(n); while (q.length > 4) q.shift(); pump(); };
}
