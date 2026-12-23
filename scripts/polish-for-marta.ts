// Writes docs/POLISH_FOR_MARTA.md: every new line that has no recorded voice yet, for Marta to check.
// Run: node scripts/polish-for-marta.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { allClips } from '../src/content/content.ts';

const root = new URL('../', import.meta.url);
const manifest: Record<string, string> = JSON.parse(readFileSync(new URL('voice/manifest-piper.json', root), 'utf8'));
const NAMES: Record<string, string> = { ck: 'Cooking', eg: 'Surprise eggs', fb: 'Football', fl: 'Find Leokadia', sw: 'Swimming', sp: 'Space', ab: 'Letters', pz: 'Puzzles', eq: 'Guess the egg', mu: 'Music', mi: 'Instruments', mb: 'The band', mt: 'Tunes', st: 'Stories', cc: 'Quiet corner', ph: 'Phrases and sentences', ek: 'Encykleokadia: headings', en: 'Encykleokadia: names', es: 'Encykleokadia: first fact', em: 'Encykleokadia: tell me more', al: 'Letters: one word for each', aw: 'Letters: words to build' };
const waiting = Object.entries(allClips()).filter(([k]) => !manifest['pl:' + k]);
let out = '# Polish for Marta to check\n\nThese lines are new. The family voices are made only after Marta says the Polish is right.\nWrite a better version in the last column, or leave it empty if the line is fine.\n';
for (const group of new Set(waiting.map(([k]) => k.split('_')[0]))) {
  out += `\n## ${NAMES[group] ?? group}\n\n| English | Polish | Better Polish |\n|---|---|---|\n`;
  for (const [, [en, pl]] of waiting.filter(([k]) => k.split('_')[0] === group)) out += `| ${en} | ${pl} | |\n`;
}
writeFileSync(new URL('docs/POLISH_FOR_MARTA.md', root), out);
console.log(`${waiting.length} lines waiting for Marta`);
