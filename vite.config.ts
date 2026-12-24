import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const version = `${pkg.version}+${new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '')}`;

/** packs.json: the big sections that are saved on request, not with the app (see src/ui/packs.ts): path, size and fingerprint of every file. */
function packs() {
  const list = (folder: string, pick: (f: string) => boolean) => readdirSync(new URL('./public/' + folder, import.meta.url)).filter(f => pick(f) && !f.endsWith('.json')).sort()
    .map(f => { const data = readFileSync(new URL(`./public/${folder}/${f}`, import.meta.url)); return [`${folder}/${f}`, data.length, createHash('md5').update(data).digest('hex').slice(0, 10)]; });
  return JSON.stringify({ encyk: list('encyk', f => !f.endsWith('.mp4')), films: list('encyk', f => f.endsWith('.mp4')), find: list('find', () => true) });
}

export default defineConfig({
  // Relative paths: works at https://<user>.github.io/<repo>/ and from any folder.
  base: './',
  define: { __APP_VERSION__: JSON.stringify(version) },
  build: {
    // The StanbyME's browser is an older Chromium; keep the output conservative.
    target: ['es2019', 'chrome80', 'safari13'],
    assetsInlineLimit: 0,
    sourcemap: false,
    reportCompressedSize: false,
  },
  plugins: [
    { name: 'no-drafts', apply: 'build', enforce: 'pre', load(id) { return !process.env.DRAFTS && /\/core\/drafts\.ts$/.test(id.replace(/\\/g, '/')) ? 'export const drafts = {};' : null; } },      // rough stand-in pictures stay on this PC
    ...(process.env.DRAFTS ? [] : [{ name: 'packs', apply: 'build' as const, generateBundle() { this.emitFile({ type: 'asset', fileName: 'packs.json', source: packs() }); } } satisfies Plugin]),      // DRAFTS=1 is a quick build with the stand-ins, for tests only: no offline copy
    VitePWA({
      disable: !!process.env.DRAFTS,
      registerType: 'prompt',          // a new version waits until a grown-up taps "Update now"
      injectRegister: false,
      manifest: {
        id: './',
        name: "Leokadia's Playroom",
        short_name: 'Playroom',
        description: 'A bilingual Polish–English playroom for Leokadia.',
        lang: 'pl',
        start_url: './',
        scope: './',
        display: 'fullscreen',
        display_override: ['fullscreen', 'standalone'],
        orientation: 'any',
        theme_color: '#6cc4ff',
        background_color: '#b6e4ff',
        categories: ['education', 'kids'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        cacheId: 'leokadia-playroom',
        globPatterns: ['**/*.{html,js,css,woff2,svg,png,webp,avif,mp3,m4a,opus,ogg,json,webmanifest}'],
        globIgnores: ['**/node_modules/**', 'encyk/*.{webp,svg,mp4,m4a}', 'find/**'],
        // Encykleokadia and the Find scenes are far too big to fetch at once: each file is kept once it has been seen, or a grown-up saves the section.
        runtimeCaching: [{ urlPattern: ({ url }) => /\/(encyk|find)\/[^/]+\.(webp|svg|mp4|m4a)$/.test(url.pathname), handler: 'CacheFirst', options: { cacheName: 'leokadia-packs', cacheableResponse: { statuses: [200] }, rangeRequests: true } }],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        navigateFallback: 'index.html',
        clientsClaim: false,
        skipWaiting: false,
      },
      devOptions: { enabled: false },
    }),
  ],
});
