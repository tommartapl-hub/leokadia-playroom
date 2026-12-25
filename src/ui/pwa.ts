/* Service worker: precaches the app, all pictures and all voice clips, so it works offline after the first visit.
   When a new version is ready it waits; the grown-ups' corner shows "Update ready" and a grown-up chooses
   when to apply it. Nothing ever reloads by itself, so a game is never interrupted. */
import { registerSW } from 'virtual:pwa-register';

export const pwa = {
  offlineReady: false,
  needRefresh: false,
  apply: (() => {}) as () => void,
  /** Ask the website now, and wait until a new version (if there is one) has arrived. */
  check: (async () => 'offline') as () => Promise<'none' | 'ready' | 'offline' | 'busy'>,
  listeners: [] as (() => void)[],
};
const changed = () => pwa.listeners.forEach(f => f());

export function initPWA() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  const update = registerSW({
    immediate: true,
    onOfflineReady() { pwa.offlineReady = true; changed(); },
    onNeedRefresh() { pwa.needRefresh = true; changed(); },
    onRegisteredSW(_url, reg) {
      if (!reg) return;
      if (reg.active && !reg.installing && !reg.waiting) { pwa.offlineReady = true; changed(); }
      pwa.check = async () => {
        // A browser can leave this question unanswered on a poor connection: stop waiting after a while and say so.
        try { await Promise.race([reg.update(), new Promise((_, no) => setTimeout(no, 20000))]); } catch { if (!reg.installing && !reg.waiting) return 'offline'; }
        const w = reg.installing; if (w) await new Promise<void>(r => { const f = () => { if (w.state !== 'installing') r(); }; w.addEventListener('statechange', f); f(); setTimeout(r, 180000); });
        if (reg.waiting) { pwa.needRefresh = true; changed(); return 'ready'; } return reg.installing ? 'busy' : 'none';      // still arriving is not the same as nothing new
      };
      // Tablets keep an app asleep for days, so look again whenever it comes back to the front.
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && navigator.onLine) reg.update().catch(() => {}); });
      // Look for a new version every hour while the app is open (TVs can stay on for days).
      setInterval(() => { if (navigator.onLine) reg.update().catch(() => {}); }, 60 * 60 * 1000);
    },
  });
  // Always opens the new version, even when the button is tapped the moment it arrives.
  pwa.apply = () => {
    let done = false; const again = () => { if (!done) { done = true; location.reload(); } };
    navigator.serviceWorker.addEventListener('controllerchange', again, { once: true }); setTimeout(again, 8000);
    void update(true);
  };
}
