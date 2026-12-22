/* ======================================================================
   RECORD OUR VOICES (ported). Any line can be recorded in a family voice;
   Leokadia then hears that instead of the built-in voice. Recordings are
   cleaned up (silence trimmed, levelled, 16 kHz mono WAV) and kept on this
   device. Move them to another device with the backup file.
   ====================================================================== */
import { audio, decodeBuffer } from '../core/audio';
import { $, el } from '../core/dom';
import { onTap } from '../core/input';
import { T, pick2, type Lang } from '../core/settings';
import { Voices } from '../core/store';
import { REC, forgetClip, say } from '../core/voice';

export async function loadRecordings() {
  (await Voices.all()).forEach(v => REC.set(v.id, v.b64));
}
async function saveRec(id: string, b64: string) { await Voices.put({ id, b64 }); REC.set(id, b64); forgetClip(id); }
async function removeRec(id: string) { await Voices.del(id); REC.delete(id); forgetClip(id); }

const GROUPS: [string, (k: string) => boolean][] = [
  ['Hello, praise and celebrations', k => /^(hello|home|praise\d|tryagain|sticker|fivestars|fiveballoons|count10|count20|break|tapcount|yum|match|listen|whereis)$/.test(k)],
  ['Numbers 1–20', k => /^n\d+$/.test(k)],
  ['“Find …” numbers', k => /^find\d+$/.test(k)],
  ['“That’s …” numbers', k => /^thats\d+$/.test(k)],
  ['“Count to …” (train)', k => /^countto\d+$/.test(k) || k === 'train_go'],
  ['Animals', k => /^(a_|an_)/.test(k) || /^where_(dog|cat|cow|duck|pig|sheep|frog|horse|chicken|owl)$/.test(k)],
  ['Vehicles', k => /^(v_|where_v_)/.test(k)],
  ['Colours', k => /^(c_|pop_)/.test(k)],
  ['Shapes', k => /^(s_|where_s_)/.test(k)],
  ['Face, food, big and small', k => /^(b_|where_b_|feed_|f_|which_|big$|small$)/.test(k)],
  ['Family', k => /^fam_/.test(k)],
  ['Titles and tabs', k => /^(t_|tab_|bubbles_go|paint_go|memory_go)/.test(k)],
];
const recIcon = '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="5.5" fill="currentColor"/></svg>';
const stopIcon = '<svg viewBox="0 0 16 16"><rect x="3.5" y="3.5" width="9" height="9" rx="1.5" fill="currentColor"/></svg>';
const playIcon = '<svg viewBox="0 0 16 16"><path d="M5 3 L13 8 L5 13 Z" fill="currentColor"/></svg>';

export function initRecorder() {
  GROUPS.forEach(([name], i) => $<HTMLSelectElement>('recGroup').appendChild(new Option(name, String(i))));
  $('recGroup').addEventListener('change', paintRecorder);
}
export function paintRecorder() {
  const g = GROUPS[+$<HTMLSelectElement>('recGroup').value || 0], keys = Object.keys(T).filter(g[1]);
  $('recCount').textContent = `${REC.size} of ${Object.keys(T).length * 2} lines recorded`;
  const list = $('recList'); list.innerHTML = '';
  keys.forEach(k => {
    const row = el('div', 'rec-row');
    (['pl', 'en'] as Lang[]).forEach(l => {
      const id = `${l}:${k}`, has = REC.has(id);
      const c = el('div', 'rec-cell'); c.dataset.l = l;
      c.innerHTML = `<span class="lang">${l.toUpperCase()}</span><span class="txt"></span>${has ? '<span class="mine">OURS</span>' : ''}
        <button class="rbtn" data-act="play" aria-label="Play">${playIcon}</button>
        <button class="rbtn rec" data-act="rec" aria-label="Record">${recIcon}</button>
        ${has ? '<button class="rbtn" data-act="del" aria-label="Remove our recording">×</button>' : ''}`;
      c.querySelector('.txt')!.textContent = pick2(T[k][0], T[k][1], l);
      onTap(c.querySelector('[data-act="play"]')!, () => say(k, { only: [l] }));
      const rb = c.querySelector<HTMLElement>('[data-act="rec"]')!;
      onTap(rb, () => recordLine(id, rb), { debounce: 150 });
      const del = c.querySelector('[data-act="del"]');
      if (del) onTap(del, async () => { try { await removeRec(id); } catch { note('Could not remove it.', true); } paintRecorder(); });
      row.appendChild(c);
    });
    list.appendChild(row);
  });
}
function note(t: string, warn = false) { const n = $('recNote'); n.textContent = t; n.classList.toggle('warn', warn); }

let micOK: boolean | null = null, activeRec: MediaRecorder | null = null;
async function recordLine(id: string, btn: HTMLElement) {
  audio();
  if (activeRec) { activeRec.stop(); return; }
  if (micOK !== false && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      micOK = true;
      const mr = new MediaRecorder(stream), chunks: Blob[] = [];
      mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      mr.onstop = async () => { stream.getTracks().forEach(t => t.stop()); activeRec = null; btn.classList.remove('on'); btn.innerHTML = recIcon; await keep(id, new Blob(chunks, { type: mr.mimeType })); };
      activeRec = mr; mr.start(); btn.classList.add('on'); btn.innerHTML = stopIcon;
      note('Recording… say the line, then tap the red square.');
      setTimeout(() => { if (activeRec === mr) mr.stop(); }, 6000);
      return;
    } catch { micOK = false; }
  }
  const input = $<HTMLInputElement>('recFile'); input.value = '';
  input.onchange = () => { const f = input.files && input.files[0]; if (f) keep(id, f); };
  input.click();
  note('Your phone’s recorder (or file picker) will open. Record the line and choose it.');
}
async function keep(id: string, blob: Blob) {
  try {
    note('Cleaning up the recording…');
    const b64 = await cleanRecording(blob);
    await saveRec(id, b64);
    note('Saved. This is what Leokadia will hear:');
    paintRecorder();
    const [l, k] = id.split(':') as [Lang, string]; say(k, { only: [l] });
  } catch (e) {
    const name = (e as Error & { name?: string }).name;
    note(name === 'QuotaExceededError' ? 'There’s no more room for recordings. Remove a few, then try again.' : 'That recording couldn’t be used. Try again, a little closer to the microphone.', true);
  }
}
/** Trim silence, level, keep ≤ 5 s, 16 kHz mono, 16-bit WAV, base64. */
export async function cleanRecording(blob: Blob): Promise<string> {
  const buf = await decodeBuffer(await blob.arrayBuffer());
  if (!buf) throw new Error('undecodable');
  const ch = buf.getChannelData(0), sr = buf.sampleRate, thr = 0.03;
  let s = 0, e = ch.length - 1;
  while (s < ch.length && Math.abs(ch[s]) < thr) s++;
  while (e > s && Math.abs(ch[e]) < thr) e--;
  if (e - s < sr * 0.15) throw new Error('too quiet');
  s = Math.max(0, s - Math.floor(sr * 0.08)); e = Math.min(ch.length - 1, e + Math.floor(sr * 0.15), s + sr * 5);
  const out = 16000, len = Math.ceil((e - s) / sr * out);
  const off = new OfflineAudioContext(1, len, out);
  const part = off.createBuffer(1, e - s, sr); part.copyToChannel(ch.slice(s, e), 0);
  const src = off.createBufferSource(); src.buffer = part; src.connect(off.destination); src.start();
  const r = (await off.startRendering()).getChannelData(0);
  let peak = 0; for (const v of r) peak = Math.max(peak, Math.abs(v));
  const k = peak > 0 ? 0.89 / peak : 1;
  const wav = new DataView(new ArrayBuffer(44 + r.length * 2));
  const w = (o: number, str: string) => [...str].forEach((c, i) => wav.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); wav.setUint32(4, 36 + r.length * 2, true); w(8, 'WAVE'); w(12, 'fmt '); wav.setUint32(16, 16, true); wav.setUint16(20, 1, true); wav.setUint16(22, 1, true);
  wav.setUint32(24, out, true); wav.setUint32(28, out * 2, true); wav.setUint16(32, 2, true); wav.setUint16(34, 16, true); w(36, 'data'); wav.setUint32(40, r.length * 2, true);
  for (let i = 0; i < r.length; i++) { const fade = Math.min(1, i / 120, (r.length - i) / 240); wav.setInt16(44 + i * 2, Math.max(-1, Math.min(1, r[i] * k * fade)) * 32767, true); }
  const bytes = new Uint8Array(wav.buffer); let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000) as unknown as number[]);
  return btoa(bin);
}
