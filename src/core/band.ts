/* Toy instruments, made note by note on the device. They run through the effects bus, so the voice is always on top. */
import type { Sound } from '../content/music-words';
import { audio, sfxOut } from './audio';
import { S } from './settings';

const hz = (semi: number) => 261.626 * Math.pow(2, semi / 12);
/** One partial that starts at once and dies away. */
function ring(ac: AudioContext, t: number, f: number, dur: number, vol: number, type: OscillatorType = 'sine', attack = 0.003, to?: number) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.5);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(sfxOut()); o.start(t); o.stop(t + dur + 0.03);
}
let noise: AudioBuffer | null = null;
function shh(ac: AudioContext, t: number, f: number, dur: number, vol: number, type: BiquadFilterType = 'highpass', q = 0.7) {
  if (!noise) { noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.012, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(sfxOut()); s.start(t, Math.random() * 0.5, dur + 0.05);
}
/** A plucked string: a burst of noise going round a loop as long as the note, a little duller each time (Karplus and Strong). */
const strings = new Map<number, AudioBuffer>();
function string(ac: AudioContext, semi: number) {
  let b = strings.get(semi); if (b) return b;
  const n = Math.round(ac.sampleRate / hz(semi)), len = Math.floor(ac.sampleRate * 1.6), d = new Float32Array(len); b = ac.createBuffer(1, len, ac.sampleRate);
  let last = 0; for (let i = 0; i < n; i++) { last = last * 0.45 + (Math.random() * 2 - 1) * 0.55; d[i] = last; }
  for (let i = n; i < len; i++) d[i] = 0.4975 * (d[i - n] + d[i - n + (i - n + 1 < i ? 1 : 0)]);
  const out = b.getChannelData(0); let peak = 0; for (const v of d) peak = Math.max(peak, Math.abs(v)); for (let i = 0; i < len; i++) out[i] = d[i] / (peak || 1) * Math.min(1, (len - i) / (ac.sampleRate * 0.2));
  strings.set(semi, b); return b;
}

/** Play one note. at is seconds from now; long is how long a trumpet blows. */
export function note(sound: Sound, semi = 0, at = 0, vol = 1, long = 0.32) {
  if (S.sfx === 'off') return; const ac = audio(); if (!ac) return; const t = ac.currentTime + at + 0.002, f = hz(semi);
  switch (sound) {
    case 'drum': ring(ac, t, 170, 0.34, 0.75 * vol, 'sine', 0.002, 72); ring(ac, t, 290, 0.12, 0.2 * vol, 'triangle', 0.002, 160); shh(ac, t, 1500, 0.05, 0.28 * vol, 'bandpass'); break;
    case 'xylophone': ring(ac, t, f * 2, 0.7, 0.42 * vol); ring(ac, t, f * 6, 0.22, 0.11 * vol); ring(ac, t, f * 12.1, 0.06, 0.05 * vol); shh(ac, t, 2600, 0.02, 0.1 * vol, 'bandpass'); break;
    case 'maracas': shh(ac, t, semi ? 6800 : 5200, 0.075, (semi ? 0.2 : 0.32) * vol); break;
    case 'tambourine': shh(ac, t, 1000, 0.05, 0.3 * vol, 'bandpass'); [0, 0.045, 0.085].forEach((d, i) => { shh(ac, t + d, 8200, 0.16, (0.24 - i * 0.06) * vol); [5210, 6890, 8430].forEach(h => ring(ac, t + d, h * (1 + i * 0.013), 0.14, 0.018 * vol)); }); break;
    case 'triangle': [1, 2.71, 5.15, 8.43].forEach((m, i) => ring(ac, t, 1318 * m, 2.1 / (1 + i * 0.5), 0.15 / (1 + i) * vol)); break;
    case 'bell': [0.5, 1, 1.19, 1.5, 2, 2.74, 3.76].forEach((m, i) => ring(ac, t, 784 * m, 1.9 / (1 + i * 0.35), [0.07, 0.2, 0.1, 0.06, 0.13, 0.06, 0.04][i] * vol)); break;
    case 'guitar': { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = string(ac, semi); g.gain.value = 0.5 * vol; s.connect(g).connect(sfxOut()); s.start(t); break; }
    case 'trumpet': { // A bright reed through a filter that opens as the note starts, with a slow wobble at the end.
      const o = ac.createOscillator(), o2 = ac.createOscillator(), b = ac.createBiquadFilter(), g = ac.createGain(), v = ac.createOscillator(), vg = ac.createGain();
      o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = f; o2.frequency.value = f; b.type = 'lowpass'; b.Q.value = 1.5; b.frequency.setValueAtTime(f * 1.4, t); b.frequency.exponentialRampToValueAtTime(f * 5.5, t + 0.07); b.frequency.exponentialRampToValueAtTime(f * 3, t + long);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.13 * vol, t + 0.04); g.gain.setValueAtTime(0.12 * vol, t + long * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + long + 0.07);
      v.frequency.value = 5.4; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.008, t + long); v.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
      const h = ac.createGain(); h.gain.value = 0.3; o.connect(b); o2.connect(h).connect(b); b.connect(g).connect(sfxOut()); [o, o2, v].forEach(x => { x.start(t); x.stop(t + long + 0.1); }); break;
    }
  }
}
/** A few notes that show what an instrument sounds like. */
export function sample(sound: Sound) {
  const tune: Record<Sound, [number, number][]> = { drum: [[0, 0], [0, 0.32], [0, 0.48], [0, 0.64]], xylophone: [[0, 0], [4, 0.16], [7, 0.32], [12, 0.48]], maracas: [[0, 0], [1, 0.16], [0, 0.32], [1, 0.48], [0, 0.64], [1, 0.72]], trumpet: [[0, 0], [0, 0.18], [4, 0.36], [7, 0.54]], guitar: [[-12, 0], [-5, 0.1], [0, 0.2], [4, 0.3], [7, 0.4]], tambourine: [[0, 0], [0, 0.34], [0, 0.5], [0, 0.66]], triangle: [[0, 0], [0, 0.6]], bell: [[0, 0], [0, 0.5], [0, 1]] };
  tune[sound].forEach(([n, at]) => note(sound, n, at));
}
