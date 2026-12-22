/* One backup file with the family photos and voice recordings, to move them between devices.
   Import merges: anything with the same id is replaced, nothing else on the device is removed. */
import { Photos, Voices, type PhotoRec, type VoiceRec } from '../core/store';
import { REC, forgetClip } from '../core/voice';

const FORMAT = 'leokadia-playroom-backup';
interface Backup { format: string; version: 1; made: string; photos: PhotoRec[]; voices: VoiceRec[] }

export async function makeBackup(): Promise<{ blob: Blob; name: string; photos: number; voices: number }> {
  const [photos, voices] = await Promise.all([Photos.all(), Voices.all()]);
  const b: Backup = { format: FORMAT, version: 1, made: new Date().toISOString(), photos, voices };
  const day = b.made.slice(0, 10);
  return { blob: new Blob([JSON.stringify(b)], { type: 'application/json' }), name: `leokadia-playroom-backup-${day}.json`, photos: photos.length, voices: voices.length };
}

/** Save the backup: the share sheet where there is one (phones), otherwise a download. */
export async function exportBackup(): Promise<string> {
  const { blob, name, photos, voices } = await makeBackup();
  const file = new File([blob], name, { type: 'application/json' });
  const nav = navigator as Navigator & { canShare?: (d: object) => boolean };
  if (nav.canShare && nav.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: "Leokadia's Playroom backup" }); return `Shared ${photos} photos and ${voices} recordings.`; }
    catch (e) { if ((e as Error).name === 'AbortError') return 'Not shared.'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  return `Saved ${name}: ${photos} photos and ${voices} recordings.`;
}

const isPhoto = (p: unknown): p is PhotoRec => !!p && typeof (p as PhotoRec).id === 'string' && typeof (p as PhotoRec).role === 'string' && typeof (p as PhotoRec).data === 'string' && (p as PhotoRec).data.startsWith('data:image/');
const isVoice = (v: unknown): v is VoiceRec => !!v && typeof (v as VoiceRec).id === 'string' && /^(en|pl):[a-z0-9_]+$/.test((v as VoiceRec).id) && typeof (v as VoiceRec).b64 === 'string';

export async function importBackup(file: File): Promise<string> {
  let b: Backup;
  try { b = JSON.parse(await file.text()); } catch { throw new Error('That file isn’t a Playroom backup.'); }
  if (!b || b.format !== FORMAT || !Array.isArray(b.photos) || !Array.isArray(b.voices)) throw new Error('That file isn’t a Playroom backup.');
  const photos = b.photos.filter(isPhoto), voices = b.voices.filter(isVoice);
  for (const p of photos) await Photos.put({ id: p.id, role: p.role, name: String(p.name || '').slice(0, 24), data: p.data });
  for (const v of voices) { await Voices.put({ id: v.id, b64: v.b64 }); REC.set(v.id, v.b64); forgetClip(v.id); }
  const skipped = b.photos.length - photos.length + b.voices.length - voices.length;
  return `Added ${photos.length} photos and ${voices.length} recordings.` + (skipped ? ` ${skipped} damaged items were skipped.` : '');
}
