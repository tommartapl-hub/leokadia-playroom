import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const version = `${pkg.version}+${new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '')}`;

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
    VitePWA({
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
        globIgnores: ['**/node_modules/**', 'encyk/**'],
        // Encykleokadia's photographs, sounds and films are far too many to fetch at once: each is kept on the device once it has been seen.
        runtimeCaching: [{ urlPattern: ({ url }) => url.pathname.includes('/encyk/'), handler: 'CacheFirst', options: { cacheName: 'leokadia-encyk', expiration: { maxEntries: 900 }, cacheableResponse: { statuses: [200] }, rangeRequests: true } }],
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
