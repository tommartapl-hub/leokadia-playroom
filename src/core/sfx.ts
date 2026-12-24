/* Soft synthesised effects (ported). They run through the effects bus, which sits under the voice and
   behind the limiter. Kenney CC0 samples replace these in the sound-design stage. */
import { audio, sfxOut } from './audio';
import { S } from './settings';

function tone(f: number, dur: number, type: OscillatorType = 'sine', vol = 0.18, to: number | null = null, delay = 0) {
  if (S.sfx === 'off') return;
  const ac = audio(); if (!ac) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(sfxOut()); o.start(t); o.stop(t + dur + 0.05);
}
/** A soft wash of filtered noise: the net, the crowd. rise and dur in seconds. */
function hiss(freq: number, dur: number, vol: number, rise = 0.01, q = 0.8, delay = 0) {
  if (S.sfx === 'off') return;
  const ac = audio(); if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0), t = ac.currentTime + delay;
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; s.buffer = buf;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + rise); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(sfxOut()); s.start(t);
}
export const sfx = {
  kick: () => { tone(150, 0.16, 'sine', 0.4, 55); hiss(900, 0.06, 0.25); },
  net: () => hiss(3200, 0.35, 0.22),
  whistle: () => { tone(1760, 0.16, 'sine', 0.05, 1800); tone(1760, 0.3, 'sine', 0.05, 1840, 0.22); },
  /** A happy crowd, far away. It stays low, because the voice says "Goal!" over it. */
  crowd: () => { hiss(900, 1.7, 0.16, 0.25, 0.5); [392, 494, 587].forEach((f, i) => tone(f, 0.7, 'triangle', 0.03, f * 1.12, 0.05 * i)); },
  /** The pool. */
  splash: () => { hiss(900, 0.9, 0.5, 0.01, 0.5); hiss(2600, 0.6, 0.22, 0.03, 0.7, 0.05); tone(130, 0.3, 'sine', 0.25, 60); },
  paddle: () => hiss(1500 + Math.random() * 700, 0.12, 0.2, 0.01, 0.8),
  bubble: () => { tone(320, 0.12, 'sine', 0.14, 700); tone(480, 0.1, 'sine', 0.1, 1000, 0.09); },
  /** The rocket: a soft rumble that climbs. */
  rocket: () => { hiss(320, 1.6, 0.4, 0.25, 0.5); hiss(900, 1.4, 0.14, 0.4, 0.6, 0.1); tone(70, 1.5, 'sine', 0.2, 190); },
  /** A friendly dinosaur: a wobbly low growl. deep: 1 is the lowest. */
  roar: (deep = 1) => { [0, 0.09, 0.18].forEach((d, i) => tone(95 * deep * (1 + i * 0.12), 0.75, 'sawtooth', 0.07, 58 * deep, d)); hiss(420 * deep, 0.9, 0.3, 0.12, 0.7); },
  /** The kitchen: into the bowl, stirring, the hot pan, the oven bell, a big bite. */
  plop: () => { tone(420, 0.14, 'sine', 0.22, 160); hiss(700, 0.08, 0.2); },
  swish: () => hiss(1300, 0.22, 0.13, 0.08, 0.7),
  sizzle: () => hiss(5200, 0.7, 0.07, 0.1, 0.6),
  ding: () => { tone(1568, 0.7, 'sine', 0.14); tone(2093, 0.6, 'sine', 0.06, null, 0.02); },
  munch: () => { hiss(1900, 0.07, 0.4, 0.004, 1); hiss(1300, 0.08, 0.35, 0.004, 1, 0.11); hiss(1700, 0.06, 0.25, 0.004, 1, 0.23); },
  /** Surprise eggs: foil, chocolate, the toy rattling in its capsule, two pieces clicking together. */
  crinkle: () => { for (let i = 0; i < 9; i++) hiss(3000 + Math.random() * 4500, 0.03 + Math.random() * 0.05, 0.1 + Math.random() * 0.16, 0.004, 1.6, i * 0.035 + Math.random() * 0.02); },
  crack: () => { hiss(1500, 0.07, 0.5, 0.002, 1); hiss(2600, 0.05, 0.3, 0.002, 1, 0.05); tone(190, 0.09, 'triangle', 0.2, 90); },
  rattle: () => { for (let i = 0; i < 5; i++) tone(700 + Math.random() * 500, 0.05, 'triangle', 0.14, null, i * 0.07); },
  click: () => { hiss(2400, 0.03, 0.45, 0.002, 1.2); tone(1250, 0.06, 'triangle', 0.16, 1700); },
  tap: () => tone(660, 0.12, 'triangle', 0.12, 990),
  step: (n: number) => tone(330 * Math.pow(2, ((n - 1) % 24) / 12), 0.22, 'triangle', 0.14),
  boing: () => tone(300, 0.42, 'sine', 0.18, 110),
  chime: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, 'sine', 0.11, null, i * 0.08)),
  fanfare: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.26, 'square', 0.045, null, i * 0.12)),
  whoosh: () => tone(200, 0.5, 'sawtooth', 0.04, 900),
  toot: () => { tone(440, 0.35, 'square', 0.05); tone(554, 0.35, 'square', 0.04, null, 0.38); },
  pop: () => {
    if (S.sfx === 'off') return;
    const ac = audio(); if (!ac) return;
    const len = Math.floor(ac.sampleRate * 0.12), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = 'bandpass'; f.frequency.value = 1800; g.gain.value = 0.7;
    s.buffer = buf; s.connect(f).connect(g).connect(sfxOut()); s.start();
    tone(900, 0.1, 'sine', 0.1, 300);
  },
};
