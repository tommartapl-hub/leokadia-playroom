/* IndexedDB on this device: family photos and family voice recordings. Nothing is uploaded anywhere. */
export interface PhotoRec { id: string; role: string; name: string; data: string }
export interface VoiceRec { id: string; b64: string }

let dbp: Promise<IDBDatabase> | null = null;
const open = () => dbp || (dbp = new Promise((res, rej) => {
  try {
    const r = indexedDB.open('leokadia', 2);
    r.onupgradeneeded = () => { ['photos', 'voices'].forEach(s => { if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' }); }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  } catch (e) { rej(e); }
}));

function idbStore<T extends { id: string }>(name: string) {
  return {
    async all(): Promise<T[]> {
      try { const db = await open(); return await new Promise(res => { const q = db.transaction(name).objectStore(name).getAll(); q.onsuccess = () => res((q.result || []) as T[]); q.onerror = () => res([]); }); }
      catch { return []; }
    },
    async put(rec: T): Promise<void> { const db = await open(); return new Promise((res, rej) => { const t = db.transaction(name, 'readwrite'); t.objectStore(name).put(rec); t.oncomplete = () => res(); t.onerror = () => rej(t.error); }); },
    async del(id: string): Promise<void> { const db = await open(); return new Promise(res => { const t = db.transaction(name, 'readwrite'); t.objectStore(name).delete(id); t.oncomplete = () => res(); t.onerror = () => res(); }); },
  };
}
export const Photos = idbStore<PhotoRec>('photos');
export const Voices = idbStore<VoiceRec>('voices');

/** Ask the browser not to clear our storage when space runs low (photos and recordings would be lost). */
export async function keepStorage(): Promise<boolean> {
  try { return !!(navigator.storage && navigator.storage.persist && await navigator.storage.persist()); } catch { return false; }
}
export async function storageState(): Promise<{ persisted: boolean; usedMB: number; quotaMB: number }> {
  try {
    const [p, e] = await Promise.all([navigator.storage.persisted(), navigator.storage.estimate()]);
    return { persisted: p, usedMB: Math.round((e.usage || 0) / 1e5) / 10, quotaMB: Math.round((e.quota || 0) / 1e6) };
  } catch { return { persisted: false, usedMB: 0, quotaMB: 0 }; }
}
