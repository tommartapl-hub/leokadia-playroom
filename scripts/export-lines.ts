// Writes voice/lines.json ({ key: { en, pl } }) from src/content/content.ts, for the Python voice pipeline.
// gen.py runs this itself, so the words only ever live in content.ts.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { allClips } from '../src/content/content.ts';

const out: Record<string, { en: string; pl: string }> = {};
for (const [k, [en, pl]] of Object.entries(allClips())) out[k] = { en, pl };
writeFileSync(join(import.meta.dirname, '..', 'voice', 'lines.json'), JSON.stringify(out, null, 1));
console.log(Object.keys(out).length, 'lines');
