// Renders the app icons from one original SVG (sky, hills and the big pink play button from the start screen).
// Usage: node scripts/make-icons.ts   → public/icons/*.png + favicon.svg
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const out = join(import.meta.dirname, '..', 'public', 'icons');
mkdirSync(out, { recursive: true });

/** inset: how far in the button sits (maskable icons keep everything inside the central 80%). rounded: corner radius of the tile. */
const svg = (rounded: number, scale: number) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6cc4ff"/><stop offset=".6" stop-color="#b6e4ff"/><stop offset="1" stop-color="#ffe2f0"/></linearGradient>
    <radialGradient id="btn" cx=".34" cy=".28" r=".8"><stop offset="0" stop-color="#ffa3bf"/><stop offset=".66" stop-color="#ff3b6b"/><stop offset="1" stop-color="#c4194a"/></radialGradient>
    <clipPath id="tile"><rect width="512" height="512" rx="${rounded}"/></clipPath>
  </defs>
  <g clip-path="url(#tile)">
    <rect width="512" height="512" fill="url(#sky)"/>
    <circle cx="440" cy="70" r="70" fill="#ffc53d"/>
    <path d="M0 380 Q130 300 270 360 T512 350 V512 H0Z" fill="#8fe08a"/>
    <path d="M0 430 Q170 370 350 420 T512 410 V512 H0Z" fill="#55c463"/>
    <g transform="translate(256 262) scale(${scale})">
      <circle r="150" fill="#ffffff" opacity=".5"/>
      <circle r="128" fill="url(#btn)"/>
      <path d="M-38 -66 Q-38 -80 -24 -73 L70 -12 Q82 0 70 12 L-24 73 Q-38 80 -38 66 Z" fill="#fff"/>
    </g>
  </g>
</svg>`;

const icons: [string, number, string][] = [
  ['icon-192.png', 192, svg(96, 1)], ['icon-512.png', 512, svg(96, 1)],
  ['maskable-192.png', 192, svg(0, 0.78)], ['maskable-512.png', 512, svg(0, 0.78)],
  ['apple-touch-icon.png', 180, svg(0, 0.9)],
];
writeFileSync(join(out, 'favicon.svg'), svg(96, 1));
const b = await chromium.launch();
const p = await b.newPage();
for (const [name, size, s] of icons) {
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(`<html><body style="margin:0;background:transparent">${s.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
  await p.screenshot({ path: join(out, name), omitBackground: true });
  console.log(name);
}
await b.close();
