// Draws the shapes of the one world map from Natural Earth (public domain, naturalearthdata.com).
//   node tools/make_map.ts <ne_50m_admin_0_map_units.geojson>
// Writes src/content/encyk/map-shapes.ts. The world is flattened with the Natural Earth projection (Tom Patterson),
// in a 2000-wide picture. The countries of the book keep more detail than the rest.
import { readFileSync, writeFileSync } from 'node:fs';

const FEATURED: Record<string, string> = { Poland: 'pl', England: 'en', Ireland: 'ie', Germany: 'de', Italy: 'it', Egypt: 'eg', Kenya: 'ke', India: 'in', Japan: 'jp', Australia: 'au', Brazil: 'br', Mexico: 'mx',
  France: 'fr', Spain: 'es', Greece: 'gr', Norway: 'no', 'United States of America': 'us', Peru: 'pe', China: 'cn', 'South Africa': 'za' };
const W = 2000, R = W / (2 * 0.8707 * Math.PI);
type P = [number, number];
function project([lon, lat]: P): P {
  const f = lat * Math.PI / 180, f2 = f * f, f4 = f2 * f2, l = lon * Math.PI / 180;
  const x = l * (0.8707 - 0.131979 * f2 + f4 * (-0.013791 + f4 * (0.003971 * f2 - 0.001529 * f4)));
  const y = f * (1.007226 + f2 * (0.015085 + f4 * (-0.044475 + 0.028874 * f2 - 0.005916 * f4)));
  return [W / 2 + x * R, 520 - y * R];
}
/** Douglas-Peucker: leave out points that change the outline by less than the tolerance. */
function thin(p: P[], tol: number): P[] {
  if (p.length < 4) return p;
  const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1; const todo: P[] = [[0, p.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop()!; let far = 0, at = -1; const [ax, ay] = p[a], dx = p[b][0] - ax, dy = p[b][1] - ay, len = Math.hypot(dx, dy);
    for (let i = a + 1; i < b; i++) { const d = len < 1e-9 ? Math.hypot(p[i][0] - ax, p[i][1] - ay) : Math.abs(dy * (p[i][0] - ax) - dx * (p[i][1] - ay)) / len; if (d > far) { far = d; at = i; } }
    if (at > 0 && far > tol) { keep[at] = 1; todo.push([a, at], [at, b]); }
  }
  return p.filter((_, i) => keep[i]);
}
const area = (p: P[]) => Math.abs(p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0) / 2);

const world = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const rest: Record<string, string[]> = {}, out: Record<string, { d: string; box: number[]; at: number[] }> = {};
for (const f of world.features) {
  const n = f.properties.NAME as string, id = f.properties.GEOUNIT === n ? FEATURED[n] : undefined, land = f.properties.CONTINENT as string;
  if (land === 'Antarctica') continue;
  const polys: P[][][] = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates, tol = id ? 0.16 : 0.42;
  let d = '', big = 0, box = [1e9, 1e9, -1e9, -1e9], at = [0, 0];
  for (const poly of polys) {
    const ring = poly[0].map(project), size = area(ring); if (size < (id ? 0.25 : 1.1)) continue;
    for (const [k, r] of poly.entries()) {
      const q = thin(r.map(project), tol); if (q.length < 4 || (k && area(q) < 2)) continue;
      d += 'M' + q.slice(0, -1).map(([x, y]) => `${+x.toFixed(1)} ${+y.toFixed(1)}`).join('L') + 'Z';
    }
    if (size > big) { big = size; box = [1e9, 1e9, -1e9, -1e9]; for (const [x, y] of ring) box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)]; at = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2]; }
  }
  if (!d) continue;
  if (id) out[id] = { d, box: box.map(Math.round), at: at.map(v => +v.toFixed(1)) }; else (rest[land] ||= []).push(d);
}
for (const id of Object.values(FEATURED)) if (!out[id]) throw new Error('No shape for ' + id);
const text = `/* Country shapes from Natural Earth (public domain, naturalearthdata.com). Made by tools/make_map.ts: do not edit. */
export const MAP_W = ${W}, MAP_H = 1000;
export interface Shape { d: string; box: number[]; at: number[] }
/** The countries of the book: outline, the box round the main part, and its middle. */
export const COUNTRY_SHAPES: Record<string, Shape> = ${JSON.stringify(out)};
/** Every other country, by continent. */
export const LAND_SHAPES: Record<string, string[]> = ${JSON.stringify(rest)};
`;
writeFileSync(new URL('../src/content/encyk/map-shapes.ts', import.meta.url), text);
console.log(Math.round(text.length / 1024) + ' KB', Object.entries(rest).map(([k, v]) => `${k} ${v.length}`).join(', ')); console.log(Object.entries(out).map(([k, v]) => `${k} ${v.at}`).join('  '));
