/* ======================================================================
   Voice director (ported unchanged in behaviour from the original app).
   say() resolves when the last clip has really finished (true), or when
   something newer interrupted it (false). Game flow awaits it.
   ====================================================================== */
import { audio, decodeBuffer, isMuted, voiceOut } from './audio';
import { $ } from './dom';
import { hooks } from './hooks';
import { S, T, langs, pick2, type Lang } from './settings';

export const VOICE_BASE = import.meta.env.BASE_URL + 'audio/';
export const REC = new Map<string, string>();   // "pl:n7" -> base64 WAV recorded by the family
const buffers = new Map<string, Promise<AudioBuffer | null>>();
const BUFFER_LIMIT = 220;
let screenName = () => '';
export const setScreenNamer = (f: () => string) => { screenName = f; };

function b64ToBuf(b64: string): ArrayBuffer {
  const bin = atob(b64), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u.buffer;
}
async function fetchClip(id: string): Promise<AudioBuffer | null> {
  const [l, k] = id.split(':');
  const voice = l === 'pl' ? S.voicePl : S.voiceEn;
  for (const dir of voice === 'piper' ? ['piper'] : [voice, 'piper']) {   // a new voice falls back to Piper line by line
    try {
      const r = await fetch(`${VOICE_BASE}${dir}/${l}/${k}.${dir === 'piper' ? 'mp3' : 'm4a'}`);
      if (r.ok) { const b = await decodeBuffer(await r.arrayBuffer()); if (b) return b; }
    } catch { /* offline and not cached yet */ }
  }
  return null;
}
export function forgetClip(id?: string) { if (id) buffers.delete(id); else buffers.clear(); }
function decode(id: string): Promise<AudioBuffer | null> {
  const hit = buffers.get(id);
  if (hit) { buffers.delete(id); buffers.set(id, hit); return hit; }   // keep recently used at the end
  if (!audio()) return Promise.resolve(null);
  const own = S.ownVoice !== 'off' ? REC.get(id) : undefined;
  const p = (own ? decodeBuffer(b64ToBuf(own)) : Promise.resolve(null)).then(b => b || fetchClip(id));
  buffers.set(id, p);
  while (buffers.size > BUFFER_LIMIT) buffers.delete(buffers.keys().next().value!);
  return p;
}

/** Decode every clip a screen needs before the screen appears. Shows a small spinner only if it takes a while. */
export async function preload(keys: string[], onProgress?: (p: number) => void): Promise<void> {
  if (hooks.preload) return hooks.preload(keys);
  const ids: string[] = []; langs().forEach(l => keys.forEach(k => ids.push(`${l}:${k}`)));
  let shown = false, done = 0;
  const t = setTimeout(() => { shown = true; $('busy').hidden = false; }, 300);
  await Promise.all(ids.map(id => decode(id).then(() => { done++; onProgress && onProgress(done / ids.length); })));
  clearTimeout(t); if (shown) $('busy').hidden = true;
}

/** The rest of a screen's clips, a few at a time behind the screen that is already showing. A line she asks for goes first, whatever is waiting here. */
let warming = 0;
export async function warm(keys: string[], within: number): Promise<void> {
  if (hooks.preload) return hooks.preload(keys);
  const my = ++warming, ids = langs().flatMap(l => keys.map(k => `${l}:${k}`)); let at = 0;
  const line = async () => { while (at < ids.length && my === warming) await decode(ids[at++]); };
  await Promise.race([Promise.all(Array.from({ length: 6 }, line)), new Promise(r => setTimeout(r, within))]);
}

let voiceGen = 0, sources: AudioBufferSourceNode[] = [], hlTimers: number[] = [];
let resolveCurrent: ((v: boolean) => void) | null = null;
export const isSpeaking = () => !!resolveCurrent;
function clearHighlight() { hlTimers.forEach(clearTimeout); hlTimers = []; document.querySelectorAll('.speaking').forEach(e => e.classList.remove('speaking')); }
export function hush() {
  if (hooks.onHush) hooks.onHush(!!resolveCurrent);
  voiceGen++;
  sources.forEach(s => { try { s.stop(); } catch { /* already stopped */ } }); sources = [];
  if (window.speechSynthesis) speechSynthesis.cancel();
  clearHighlight();
  if (resolveCurrent) { const r = resolveCurrent; resolveCurrent = null; r(false); }
}

export interface SayOpts { hl?: Element | null; only?: Lang[]; gap?: number }
/** say(keys, {hl: element holding [data-l] lines, only: ['pl'], gap}) */
export async function say(keys: string | string[], opts: SayOpts = {}): Promise<boolean> {
  const list = ([] as string[]).concat(keys).filter(Boolean);
  if (hooks.onSay) hooks.onSay(screenName(), list);
  if (hooks.say) return hooks.say(list, opts);
  hush();
  const my = voiceGen, ls = opts.only || langs(), gap = opts.gap ?? 0.26;
  const seq: [Lang, string][] = []; ls.forEach(l => list.forEach(k => seq.push([l, k])));
  const bufs = await Promise.all(seq.map(([l, k]) => decode(`${l}:${k}`)));
  if (my !== voiceGen) return false;
  const ac = audio();
  // Each line uses its own recorded clip; only a line that has none (custom names, or words not voiced yet) goes to the
  // device's voice. So a missing Polish clip never costs us the English one, or the other way round.
  const parts: { clips: boolean; from: number; to: number }[] = [];
  bufs.forEach((b, i) => {
    const clips = !!(b && ac), last = parts[parts.length - 1];
    if (last && last.clips === clips) last.to = i + 1; else parts.push({ clips, from: i, to: i + 1 });
  });
  return new Promise(resolve => {
    resolveCurrent = resolve;
    const next = (n: number) => {
      if (my !== voiceGen) return;   // interrupted: hush() has already answered
      const p = parts[n];
      if (!p) { clearHighlight(); sources = []; if (resolveCurrent === resolve) resolveCurrent = null; resolve(true); return; }
      const part = seq.slice(p.from, p.to), then = () => { if (my === voiceGen) { if (n + 1 < parts.length) hlTimers.push(window.setTimeout(() => next(n + 1), gap * 1000)); else next(n + 1); } };
      if (p.clips) playClips(part, bufs.slice(p.from, p.to) as AudioBuffer[], ac!, gap, my, opts.hl, then);
      else speakText(part.map(([l, k]) => [l, T[k] ? pick2(T[k][0], T[k][1], l) : k]), my, opts.hl, then);
    };
    next(0);
  });
}

const lightUp = (hl: Element | null | undefined, l: Lang, my: number) => { if (hl && my === voiceGen) hl.querySelectorAll<HTMLElement>('[data-l]').forEach(e => e.classList.toggle('speaking', e.dataset.l === l)); };

/** Recorded clips, scheduled back to back on the audio clock; done() runs when the last has really finished. */
function playClips(seq: [Lang, string][], bufs: AudioBuffer[], ac: AudioContext, gap: number, my: number, hl: Element | null | undefined, done: () => void) {
  const out = voiceOut();
  let t = ac.currentTime + 0.04, lastLang: Lang | null = null;
  bufs.forEach((b, i) => {
    const s = ac.createBufferSource(); s.buffer = b; s.connect(out); s.start(t); sources.push(s);
    const l = seq[i][0];
    if (hl && l !== lastLang) { hlTimers.push(window.setTimeout(() => lightUp(hl, l, my), (t - ac.currentTime) * 1000)); lastLang = l; }
    t += b.duration + gap;
  });
  hlTimers.push(window.setTimeout(() => { if (my === voiceGen) done(); }, (t - gap - ac.currentTime) * 1000 + 40));
}

/** The device's own voice: used for custom family names, or for a line with no clip. */
function speakText(items: [Lang, string][], my: number, hl: Element | null | undefined, done: () => void) {
  if (!window.speechSynthesis) { done(); return; }
  const vs = speechSynthesis.getVoices(); let left = items.length, over = false;
  const finish = () => { if (!over && my === voiceGen) { over = true; done(); } };
  items.forEach(([l, text]) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = l === 'en' ? 'en-GB' : 'pl-PL';
    const v = vs.find(v => v.lang.replace('_', '-').toLowerCase() === u.lang.toLowerCase()) || vs.find(v => v.lang.toLowerCase().startsWith(l));
    if (v) u.voice = v;
    u.rate = 0.85; u.pitch = 1.1; u.volume = isMuted() ? 0 : 1;
    u.onstart = () => lightUp(hl, l, my);
    u.onend = u.onerror = () => { if (--left <= 0) finish(); };
    speechSynthesis.speak(u);
  });
  setTimeout(finish, 1600 * items.length + 3000);
}
function browserSay(items: [Lang, string][], my: number, hl?: Element | null): Promise<boolean> {
  return new Promise(resolve => {
    resolveCurrent = resolve;
    speakText(items, my, hl, () => { if (resolveCurrent === resolve) resolveCurrent = null; clearHighlight(); resolve(true); });
  });
}
/** A real recording (an animal, an instrument). Like the voice, it stops whatever was sounding, and stops when anything newer begins. */
export async function playFile(url: string): Promise<boolean> {
  if (hooks.onSay) hooks.onSay(screenName(), [url]);
  if (hooks.say) return hooks.say([url], {});
  hush(); const my = voiceGen, ac = audio();
  const b = await fetch(url).then(r => r.ok ? r.arrayBuffer() : null).then(d => d && decodeBuffer(d)).catch(() => null);
  if (!b || !ac || my !== voiceGen) return false;
  return new Promise(resolve => {
    resolveCurrent = resolve; const s = ac.createBufferSource(); s.buffer = b; s.connect(voiceOut()); sources.push(s);
    s.onended = () => { if (my !== voiceGen) return; sources = []; if (resolveCurrent === resolve) resolveCurrent = null; resolve(true); }; s.start();
  });
}
const foreign = (code: string) => { const vs = window.speechSynthesis ? speechSynthesis.getVoices() : [], at = (v: SpeechSynthesisVoice) => v.lang.replace('_', '-').toLowerCase(); return vs.find(v => at(v) === code.toLowerCase()) || vs.find(v => at(v).split('-')[0] === code.split('-')[0].toLowerCase()); };
/** Has this device a voice for that language? Without one, the word is shown and not spoken wrongly. */
export const speaksForeign = (code: string) => !!foreign(code);
export async function sayForeign(text: string, code: string): Promise<boolean> {
  if (hooks.say) return hooks.say([text], {});
  hush(); const my = voiceGen, v = foreign(code); if (!v) return false;
  return new Promise(resolve => {
    resolveCurrent = resolve; const u = new SpeechSynthesisUtterance(text), done = () => { if (my !== voiceGen) return; if (resolveCurrent === resolve) resolveCurrent = null; resolve(true); };
    u.voice = v; u.lang = v.lang; u.rate = 0.8; u.volume = isMuted() ? 0 : 1; u.onend = u.onerror = done; speechSynthesis.speak(u); setTimeout(done, 6000);
  });
}
export function sayText(items: [Lang, string][], hl?: Element | null) { hush(); return browserSay(items, voiceGen, hl); }
