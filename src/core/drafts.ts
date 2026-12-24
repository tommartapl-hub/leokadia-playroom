/* Small rough stand-ins (tools/preview_art.py, never in git) so a game can be tried on this PC before its real pictures are finished.
   vite.config.ts empties this file in a finished build: a stand-in must never reach Leokadia, or be saved on her iPad. */
export const drafts = import.meta.glob('../art/preview/**/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
