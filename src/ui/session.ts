/* Screen-time care: after the chosen play time, a calm break screen. Only a grown-up (press and hold) can carry on. */
import { $, el } from '../core/dom';
import { onHold } from '../core/input';
import { current, go, registerScreen } from '../core/screens';
import { S } from '../core/settings';
import { say } from '../core/voice';

export const session = { start: 0 };
export function initSession() {
  const p = $('pause');
  for (let i = 0; i < 26; i++) {
    const s = el('i', 'twinkle'); s.style.left = Math.random() * 96 + '%'; s.style.top = Math.random() * 70 + '%'; s.style.animationDelay = Math.random() * 2.4 + 's'; p.appendChild(s);
  }
  registerScreen('pause', { keys: () => ['break', 'hello'], draw: () => {} });
  onHold($('resumeBtn'), 1400, () => { session.start = Date.now(); go('home').then(() => say('hello')); });
  setInterval(() => {
    const lim = +S.limit;
    if (!lim || !session.start || current === 'pause' || current === 'start' || !$('sheet').hidden) return;
    if (Date.now() - session.start > lim * 60000) go('pause').then(() => say('break'));
  }, 5000);
}
