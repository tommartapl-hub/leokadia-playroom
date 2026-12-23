/* One AudioContext for the whole app. Everything (voice, effects, family recordings) goes through a
   master gain and a limiter, so nothing can ever be loud, whatever the clip or effect. */
let ac: AudioContext | null = null;
let master: GainNode | null = null;
let voiceBus: GainNode | null = null;
let sfxBus: GainNode | null = null;

export function audio(): AudioContext | null {
  if (!ac) {
    const A = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!A) return null;
    ac = new A({ latencyHint: 'interactive' });
    const limiter = ac.createDynamicsCompressor();
    limiter.threshold.value = -10; limiter.knee.value = 0; limiter.ratio.value = 20;
    limiter.attack.value = 0.003; limiter.release.value = 0.15;
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.9;
    master.connect(limiter).connect(ac.destination);
    voiceBus = ac.createGain(); voiceBus.gain.value = 1; voiceBus.connect(master);
    sfxBus = ac.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(master);   // effects always sit under the voice
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}
/** Encykleokadia's mute button: everything goes quiet, and comes back when she leaves the book. */
let muted = false;
export const isMuted = () => muted;
export function setMuted(m: boolean) { muted = m; if (master && ac) master.gain.setTargetAtTime(m ? 0 : 0.9, ac.currentTime, 0.02); }
export const voiceOut = () => (audio(), voiceBus!);
export const sfxOut = () => (audio(), sfxBus!);

export function decodeBuffer(buf: ArrayBuffer): Promise<AudioBuffer | null> {
  const c = audio(); if (!c) return Promise.resolve(null);
  return new Promise(res => {
    try {
      // Callback form: older Safari and TV browsers don't return a promise.
      const p = c.decodeAudioData(buf, b => res(b), () => res(null));
      if (p && p.catch) p.catch(() => res(null));
    } catch { res(null); }
  });
}
