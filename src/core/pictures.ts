/* The painted pictures (src/art/painted/<section>/<name>.webp), made for the visual rebuild.
   Unlike the small emoji, these are loaded a section at a time and let go when she leaves it,
   so Safari on the iPad never holds the whole app's artwork in memory. */
const urls = import.meta.glob('../art/painted/**/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const PIC: Record<string, string> = {};
// Small stand-ins (tools/preview_art.py, never in git) so a game can be tried before its real pictures are finished.
const drafts = import.meta.env.DEV ? import.meta.glob('../art/preview/**/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string> : {};      // never in a finished build
for (const [path, url] of Object.entries(drafts)) PIC[path.replace('../art/preview/', '').replace('.webp', '')] = url;
for (const [path, url] of Object.entries(urls)) PIC[path.replace('../art/painted/', '').replace('.webp', '')] = url;

/** pic('football/ball') is the picture's address, or '' if it hasn't been painted yet. */
export const pic = (name: string) => PIC[name] || '';
export const hasPics = (names: readonly string[]) => names.every(n => n in PIC);

/** Every picture in one folder: picsIn('animals'). */
export const picsIn = (folder: string) => Object.keys(PIC).filter(n => n.startsWith(folder + '/'));

const held = new Map<string, HTMLImageElement[]>();
/** Load and decode a set of pictures before its screen appears. With `first`, the screen waits only for those and the rest arrive while she looks at it. */
export async function holdPics(section: string, names: readonly string[], first: readonly string[] = names): Promise<void> {
  if (held.has(section)) return;
  const list = names.filter(n => PIC[n]).map(n => { const i = new Image(); i.decoding = 'async'; i.src = PIC[n]; return i; });
  held.set(section, list);
  const ready = (l: HTMLImageElement[]) => Promise.all(l.map(i => i.decode().catch(() => {}))), now = new Set(first.map(pic));
  const rest = list.filter(i => !now.has(i.getAttribute('src')!)); await ready(list.filter(i => !rest.includes(i))); void ready(rest);
}
export function dropPics(section: string) {
  held.get(section)?.forEach(i => { i.src = ''; });
  held.delete(section);
}
