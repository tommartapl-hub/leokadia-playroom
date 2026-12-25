/* Grown-ups' corner: opened by pressing and holding the gear on the home screen.
   Settings, family photos, family voices, backup, offline/update status and credits. */
import { $, el } from '../core/dom';
import { onHold } from '../core/input';
import { current } from '../core/screens';
import { S, save, type Settings } from '../core/settings';
import { Photos, storageState } from '../core/store';
import { forgetClip, hush, say } from '../core/voice';
import { famLabel, shrinkImage } from '../activities/family/family';
import { exportBackup, importBackup } from './backup';
import { drawHome, missingSections } from './home';
import { paintPacks } from './packs';
import { pwa } from './pwa';
import { initRecorder, paintRecorder } from './recorder';
import { resetStickers } from './stickers';

export function initGrownups() {
  initRecorder();
  onHold($('gear'), 1400, openSheet);
  $('closeSheet').addEventListener('click', () => { $('sheet').hidden = true; hush(); });
  document.querySelectorAll<HTMLElement>('.seg').forEach(seg => seg.addEventListener('click', e => {
    const b = (e.target as Element).closest<HTMLElement>('button'); if (!b) return;
    const k = seg.dataset.set as keyof Settings;
    (S as unknown as Record<string, string>)[k] = b.dataset.v!; save(); paintSettings(); if (current === 'home') drawHome();
    if (k === 'ownVoice' || k === 'voicePl' || k === 'voiceEn') forgetClip();
    if (k === 'mode' || k === 'first') say('hello');
  }));
  let resetArmed = false;
  $('resetStk').addEventListener('click', () => {
    const b = $('resetStk');
    if (!resetArmed) { resetArmed = true; b.textContent = 'Tap again to clear'; setTimeout(() => { resetArmed = false; b.textContent = 'Clear sticker book'; }, 3000); return; }
    resetStickers(); resetArmed = false; b.textContent = 'Sticker book cleared'; drawHome();
  });
  $('famForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = $<HTMLInputElement>('famFile').files?.[0], note = $('famNote');
    if (!f) { note.textContent = 'Choose a photo first.'; return; }
    try {
      const data = await shrinkImage(f);
      await Photos.put({ id: Date.now() + '-' + Math.random().toString(36).slice(2, 7), role: $<HTMLSelectElement>('famRole').value, name: $<HTMLInputElement>('famName').value.trim(), data });
      $<HTMLInputElement>('famFile').value = ''; $<HTMLInputElement>('famName').value = ''; note.textContent = 'Photo added. It stays on this device only.'; paintFamily();
    } catch { note.textContent = 'That photo could not be saved here. Try a smaller picture, or a normal (not private) browser window.'; }
  });
  $('backupOut').addEventListener('click', async () => {
    const n = $('backupNote'); n.textContent = 'Making the backup…';
    try { n.textContent = await exportBackup(); } catch { n.textContent = 'The backup could not be made on this device.'; }
  });
  $('backupIn').addEventListener('click', () => { const i = $<HTMLInputElement>('backupFile'); i.value = ''; i.click(); });
  $('backupFile').addEventListener('change', async () => {
    const f = $<HTMLInputElement>('backupFile').files?.[0], n = $('backupNote'); if (!f) return;
    n.textContent = 'Reading the backup…';
    try { n.textContent = await importBackup(f); paintFamily(); paintRecorder(); } catch (e) { n.textContent = (e as Error).message; }
  });
  $('photoCredits').addEventListener('toggle', async () => {      // every photograph, film and sound, its maker and its licence: read only when asked for
    const box = $('photoCreditList'); if (box.childElementCount || !($('photoCredits') as HTMLDetailsElement).open) return;
    try {
      type Credit = { title: string; author: string; licence: string; page: string };
      const lists = await Promise.all(['credits', 'film-credits', 'sound-credits'].map(async f => Object.values(await (await fetch(`${import.meta.env.BASE_URL}encyk/${f}.json`)).json() as Record<string, Credit | Credit[]>).flat() as Credit[]));
      for (const c of lists.flat()) { const li = el('li'); li.textContent = `“${c.title}”, ${c.author || 'maker not named'}. ${c.licence}. ${c.page}`; box.appendChild(li); }
    } catch { box.innerHTML = '<li>The list could not be opened just now.</li>'; }
  });
  $('updateNow').addEventListener('click', () => { $('updateNow').textContent = 'Updating…'; pwa.apply(); });
  pwa.listeners.push(paintApp);
  $('checkUpdate').addEventListener('click', async () => {
    const n = $('checkNote'); n.textContent = 'Looking for a new version…';
    n.textContent = { none: 'You have the newest version.', ready: 'A new version is ready. Tap Update now, at the top.', offline: 'No answer from the internet just now. Try again later.', busy: 'Still saving the app on this device. Keep it open, and look again in a few minutes.' }[await pwa.check()];
    if (pwa.needRefresh) document.querySelector('.panel')!.scrollTop = 0;
  });
}

export function openSheet() {
  paintSettings(); paintFamily(); paintRecorder(); paintApp(); void paintPacks();
  $('sheet').hidden = false;
}
export function paintSettings() {
  const values = S as unknown as Record<string, unknown>;
  document.querySelectorAll<HTMLElement>('.seg').forEach(seg => {
    const now = String(values[seg.dataset.set!]);
    seg.querySelectorAll<HTMLElement>('button').forEach(b => b.setAttribute('aria-pressed', String(now === b.dataset.v)));
  });
}
export async function paintFamily() {
  const list = $('famList'), photos = await Photos.all(); list.innerHTML = '';
  if (!photos.length) list.innerHTML = '<p class="note">No photos yet.</p>';
  photos.forEach(p => {
    const it = el('div', 'fam-item'); const [en, pl] = famLabel(p);
    it.innerHTML = `<img alt="" src="${p.data}"><span></span><button aria-label="Remove photo">×</button>`;
    it.querySelector('span')!.textContent = pl === en ? en : `${pl} · ${en}`;
    it.querySelector('button')!.addEventListener('click', async () => { await Photos.del(p.id); paintFamily(); });
    list.appendChild(it);
  });
}
async function paintApp() {
  $('updateBanner').hidden = !pwa.needRefresh; $('gear').classList.toggle('news', pwa.needRefresh);      // a dot on the gear, so a waiting version is noticed
  const gone = missingSections(); $('missingNote').hidden = !gone.length;
  $('missingNote').textContent = gone.length ? `Part of this did not load, so it is missing or empty on Home: ${gone.join(', ')}. Check the internet, close the app completely and open it again. If it stays away, tap Update now when it is offered.` : '';
  const st = await storageState();
  const off = !('serviceWorker' in navigator) ? 'This browser can’t keep the app for offline use.'
    : pwa.offlineReady ? 'Ready to play offline: the app, its games and voices are saved on this device.'
    : 'Saving the app, its games and voices for offline use…';
  $('appState').textContent = `${off} ${st.persisted ? 'Storage is protected from automatic clean-up.' : 'The browser may clear saved photos and recordings if space runs low; keep a backup.'} Version ${__APP_VERSION__}.`;
}
