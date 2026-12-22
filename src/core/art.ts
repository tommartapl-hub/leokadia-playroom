/* Pictures: Microsoft Fluent Emoji 3D (MIT), 256 px WebP, one small file each (src/art/fluent/<code>.webp).
   The service worker precaches them all, and every picture is decoded at start-up,
   so nothing pops in half-loaded and nothing needs the network after the first visit. */
import { pic } from './pictures';
import { ICONS } from './skin';

const urls = import.meta.glob('../art/fluent/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const ART: Record<string, string> = {};
for (const [path, url] of Object.entries(urls)) ART[path.split('/').pop()!.replace('.webp', '')] = url;

/** A small picture by its emoji code, or a painted one by name ('football/tile'). */
export const art = (code: string) => ICONS[code] || ART[code] || pic(code);
/** Nothing at all, rather than a broken picture, while a painted one is still being made. */
export const img = (code: string, cls = '') => !art(code) ? '' : `<img alt="" draggable="false" class="${cls}" src="${art(code)}">`;
export const hasArt = (code: string) => code in ART;

/* Decoded images are kept here so the browser never drops them from memory before first use. */
const keep: HTMLImageElement[] = [];
export async function warmArt(onEach?: () => void) {
  await Promise.all(Object.values(ART).map(src => {
    const i = new Image(); i.decoding = 'async'; i.src = src; keep.push(i);
    const done = i.decode ? i.decode().catch(() => {}) : new Promise<void>(r => { i.onload = i.onerror = () => r(); });
    return done.then(() => onEach && onEach());
  }));
}
export const artCount = () => Object.keys(ART).length;
