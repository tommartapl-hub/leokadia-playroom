/* Service worker: precaches the app, all pictures and all voice clips, so it works offline after the first visit.
   When a new version is ready it waits; the grown-ups' corner shows "Update ready" and a grown-up chooses
   when to apply it. Nothing ever reloads by itself, so a game is never interrupted. */
import { registerSW } from 'virtual:pwa-register';

export const pwa = {
  offlineReady: false,
  needRefresh: false,
  apply: (() => {}) as () => void,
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
      // Look for a new version every hour while the app is open (TVs can stay on for days).
      setInterval(() => { if (navigator.onLine) reg.update().catch(() => {}); }, 60 * 60 * 1000);
    },
  });
  pwa.apply = () => { update(true); };
}
