// Reads the picture lists in art/lists/*.txt. The file name is the batch name.
// Each line:  folder/name | description | options      A line starting with @ sets the defaults for the lines below it.
import { existsSync, readFileSync, readdirSync } from 'node:fs';

export interface Picture { id: string; batch: string; kind: string; prompt: string; width: number; height: number; seed: number; tries?: number; cutout: boolean; references: string[]; status: string; final: string | null }
const dir = new URL('../art/lists/', import.meta.url);

const ENDING: Record<string, (bg: string) => string> = {
  thing: bg => `The whole thing is visible with empty space all around it, on a plain flat ${bg} background.`,
  crowd: bg => `Full of funny body language. Seen from slightly above, whole bodies visible from head to feet, with empty space all around, on a plain flat ${bg} background.`,
  scene: () => 'The painting fills the whole picture right to all four edges.',
  asis: () => '',
};
/** The same id always gets the same seed, so adding a line never changes the other pictures. */
const seedOf = (id: string) => { let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return 10000 + (h % 900000) * 100; };

export function readLists(): Picture[] {
  if (!existsSync(dir)) return [];
  const out: Picture[] = [];
  for (const file of readdirSync(dir).filter(f => f.endsWith('.txt')).sort()) {
    const batch = file.replace('.txt', '');
    let base: Record<string, string> = {};
    readFileSync(new URL(file, dir), 'utf8').split(/\r?\n/).forEach((raw, n) => {
      const line = raw.trim();
      if (!line || line.startsWith('#')) return;
      const options = (s: string) => Object.fromEntries([...s.matchAll(/(\w+)=(.*?)(?=\s+\w+=|$)/g)].map(m => [m[1], m[2].trim()]));
      if (line.startsWith('@')) { base = options(line.slice(1)); return; }
      const [name, text, opts = ''] = line.split('|').map(s => s.trim()), o = { ...base, ...options(opts) };
      const where = `${file}:${n + 1}`;
      if (!/^[a-z0-9-]+\/[a-z0-9-]+$/.test(name) || !text) throw new Error(`${where}: not a picture line`);
      if (!ENDING[o.kind]) throw new Error(`${where}: unknown kind ${o.kind}`);
      const [width, height] = o.size.split('x').map(Number);
      const id = name.replace('/', '--'), end = ENDING[o.kind](o.bg);
      out.push({ id, batch, kind: o.kind, prompt: `${text.replace(/\.$/, '')}.${end ? ' ' + end : ''}`, width, height, seed: seedOf(id), tries: +o.tries, cutout: false, references: o.refs ? o.refs.split(',').map(s => s.trim()) : [], status: 'listed', final: null });
    });
  }
  return out;
}
