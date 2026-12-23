/* The big sections (Encykleokadia and the Find Leokadia scenes) are not saved with the app: each picture is kept once it has been seen,
   and a grown-up can save a whole section here for playing without internet. packs.json (made by vite.config.ts) lists every file with its
   size and fingerprint, so after an update only the files that changed are thrown away and fetched again. */
import { $, el } from '../core/dom';

type File = [path: string, bytes: number, print: string];
const CACHE = 'leokadia-packs', SEEN = 'leokadia-packs-v1', AT_ONCE = 4;
const NAMES: Record<string, string> = { encyk: 'Encykleokadia: photographs and sounds', films: 'Encykleokadia: films', find: 'Find Leokadia: the big scenes' };
interface Memory { keep: string[]; prints: Record<string, string> }
const memory: Memory = (() => { try { return { keep: [], prints: {}, ...JSON.parse(localStorage.getItem(SEEN) || '{}') }; } catch { return { keep: [], prints: {} }; } })();
const remember = () => { try { localStorage.setItem(SEEN, JSON.stringify(memory)); } catch { /* full or private */ } };
let packs: Record<string, File[]> | null = null;
const state: Record<string, { got: number; busy: boolean; stop: boolean; note: string }> = {};
const where = (path: string) => new URL(import.meta.env.BASE_URL + path, location.href).href;
const mb = (n: number) => (n / 1048576 < 10 ? (n / 1048576).toFixed(1) : String(Math.round(n / 1048576))) + ' MB';
const total = (id: string) => packs![id].reduce((n, f) => n + f[1], 0);

/** Once at the start: read the list, drop files that a new version changed, and top up the sections a grown-up asked to keep. */
export async function initPacks() {
  if (!('caches' in window) || location.protocol === 'file:') return;
  try {
    const list = await (await fetch(import.meta.env.BASE_URL + 'packs.json')).json() as Record<string, File[]>, cache = await caches.open(CACHE);
    const prints = Object.fromEntries(Object.values(list).flat().map(f => [f[0], f[2]]));
    for (const [path, print] of Object.entries(memory.prints)) if (prints[path] !== print) await cache.delete(where(path));
    memory.prints = prints; remember(); packs = list;
    for (const id of Object.keys(list)) state[id] = { got: 0, busy: false, stop: false, note: '' };
    if (!$('sheet').hidden) void paintPacks();      // the corner was opened before the list arrived
    await count();
    for (const id of memory.keep) if (list[id] && state[id].got < total(id) && navigator.onLine) void fetchPack(id);
  } catch { /* no list, or no room: the app plays on without saving sections */ }
}
async function count() {
  const have = new Set((await (await caches.open(CACHE)).keys()).map(r => r.url));
  for (const id of Object.keys(packs!)) state[id].got = packs![id].reduce((n, f) => n + (have.has(where(f[0])) ? f[1] : 0), 0);
}
async function fetchPack(id: string) {
  const s = state[id]; if (s.busy) return;
  s.busy = true; s.stop = false; s.note = ''; if (!memory.keep.includes(id)) { memory.keep.push(id); remember(); }
  const cache = await caches.open(CACHE), have = new Set((await cache.keys()).map(r => r.url)), todo = packs![id].filter(f => !have.has(where(f[0])));
  let failed = 0; await count(); paint(id);
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    for (let f = todo.shift(); f && !s.stop && failed < 4; f = todo.shift()) {
      try {
        const r = await fetch(where(f[0]), { cache: 'no-cache' }); if (!r.ok || r.status !== 200) throw new Error(String(r.status));
        await cache.put(where(f[0]), r); s.got += f[1]; paint(id);
      } catch (e) { failed++; s.note = (e as Error).name === 'QuotaExceededError' ? 'There is not enough free space on this device.' : 'Some files did not arrive. Check the internet and tap Carry on.'; }
    }
  }));
  await count(); s.busy = false; if (s.got >= total(id)) s.note = ''; paint(id);
}
async function removePack(id: string) {
  memory.keep = memory.keep.filter(k => k !== id); remember();
  const cache = await caches.open(CACHE); for (const f of packs![id]) await cache.delete(where(f[0]));
  await count(); paint(id);
}

function paint(id: string) {
  const row = document.querySelector<HTMLElement>(`#packList [data-pack="${id}"]`); if (!row) return;
  const s = state[id], all = total(id), part = Math.min(1, s.got / all), full = s.got >= all;
  row.querySelector<HTMLElement>('.pkfill')!.style.width = (part * 100).toFixed(1) + '%';
  row.querySelector('small')!.textContent = full ? `Saved on this device (${mb(all)})` : s.busy ? `Saving: ${mb(s.got)} of ${mb(all)}` : s.note || (s.got ? `${mb(s.got)} of ${mb(all)} saved` : `${mb(all)}, not saved`);
  const b = row.querySelector<HTMLButtonElement>('button')!; b.textContent = full ? 'Remove' : s.busy ? 'Stop' : s.got ? 'Carry on' : 'Save'; b.classList.toggle('quiet', full || s.busy); delete b.dataset.sure;
}
/** Draw the list in the grown-ups' corner. */
export async function paintPacks() {
  const box = $('packList');
  if (!packs) { box.innerHTML = '<p class="note">This browser can’t save sections for offline use, or the list has not arrived yet.</p>'; return; }
  await count(); box.innerHTML = '';
  for (const id of Object.keys(packs)) {
    if (!packs[id].length) continue;
    const row = el('div', 'pkrow', `<div><b>${NAMES[id]}</b><small></small><i class="pkbar"><i class="pkfill"></i></i></div><button class="btn"></button>`); row.dataset.pack = id;
    row.querySelector('button')!.addEventListener('click', e => {
      const b = e.currentTarget as HTMLButtonElement, s = state[id];
      if (s.busy) { s.stop = true; return; }
      if (s.got < total(id)) { void fetchPack(id); return; }
      if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again to remove'; setTimeout(() => { if (b.dataset.sure) paint(id); }, 3000); return; }
      void removePack(id);
    });
    box.appendChild(row); paint(id);
  }
}
