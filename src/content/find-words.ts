/* Find Leokadia: every word it says, in English and Polish. Pure data (no drawing), so the voice pipeline
   (scripts/export-lines.ts) and the content check can read it. The scenes take their item names from here.
   Polish to be checked by Marta before the family voices are generated for these lines. */
export interface FindWord { id: string; en: string; pl: string; clip?: string }   // clip: a new voice name, when the words changed after the old clip was made
export interface FindPageInfo { id: string; en: string; pl: string; art: string; items: FindWord[] }

export const FIND_PAGES: FindPageInfo[] = [
  { id: 'poland', en: 'Poland', pl: 'Polska', art: 'find-poland/leokadia', items: [
    { id: 'dragon', en: 'dragon', pl: 'smok' },
    { id: 'pierogi', en: 'pierogi', pl: 'pierogi' },
    { id: 'pretzel', en: 'pretzel', pl: 'obwarzanek' },
    { id: 'stork', en: 'stork', pl: 'bocian' },
    { id: 'accordion', en: 'accordion', pl: 'akordeon' },
    { id: 'trumpeter', en: 'trumpet player', pl: 'trębacz' },
    { id: 'doll', en: 'folk doll', pl: 'lalka ludowa' },
    { id: 'egg', en: 'painted egg', pl: 'pisanka' },
    { id: 'pickles', en: 'jar of pickles', pl: 'słoik ogórków' },
    { id: 'bison', en: 'bison', pl: 'żubr' },
    { id: 'heart', en: 'gingerbread heart', pl: 'piernikowe serce' },
    { id: 'crown', en: 'flower crown', pl: 'wianek' },
    { id: 'carriage', en: 'horse and carriage', pl: 'dorożka' },
    { id: 'mushrooms', en: 'mushroom basket', pl: 'koszyk grzybów' },
    { id: 'flag', en: 'Polish flag', pl: 'flaga Polski', clip: 'flag2' },
  ] },
  // The other nine are listed on the map now and built after Poland is approved.
  { id: 'london', en: 'London', pl: 'Londyn', art: 'find-london/leokadia', items: [] },
  { id: 'egypt', en: 'Ancient Egypt', pl: 'Starożytny Egipt', art: 'find-egypt/leokadia', items: [] },
  { id: 'aztecs', en: 'The Aztecs', pl: 'Aztekowie', art: 'find-aztecs/leokadia', items: [] },
  { id: 'moon', en: 'Moon base', pl: 'Baza na Księżycu', art: 'find-moon/leokadia', items: [] },
  { id: 'safari', en: 'Safari', pl: 'Safari', art: 'find-safari/leokadia', items: [] },
  { id: 'japan', en: 'Japan', pl: 'Japonia', art: 'find-japan/leokadia', items: [] },
  { id: 'brazil', en: 'Brazil', pl: 'Brazylia', art: 'find-brazil/leokadia', items: [] },
  { id: 'arctic', en: 'The Arctic', pl: 'Arktyka', art: '1f43b-200d-2744-fe0f', items: [] },
  { id: 'sea', en: 'Under the sea', pl: 'Pod wodą', art: 'find-sea/leokadia', items: [] },
];

export const FIND_PHRASES: Record<string, readonly [string, string]> = {
  fl_tab: ['Explore!', 'Odkrywaj!'],
  fl_title: ['Find Leokadia!', 'Znajdź Leokadię!'],
  fl_leo: ['You found Leokadia!', 'Znalazłaś Leokadię!'],
  fl_notleo: ["That's not Leokadia!", 'To nie Leokadia!'],
  fl_keep: ['Keep looking!', 'Szukaj dalej!'],
  fl_done: ['You found everything!', 'Wszystko znalezione!'],
  fl_soon: ['Coming soon!', 'Już wkrótce!'],
  fl_look: ['Look here!', 'Popatrz tutaj!'],
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** key -> [en, pl] for every Find Leokadia line. */
export function findClips(): Record<string, readonly [string, string]> {
  const c: Record<string, readonly [string, string]> = { ...FIND_PHRASES };
  for (const p of FIND_PAGES) {
    c[`fl_p_${p.id}`] = [p.en + '!', p.pl + '!'];
    for (const it of p.items) c[`fl_${p.id}_${it.clip || it.id}`] = [cap(it.en) + '!', cap(it.pl) + '!'];
  }
  return c;
}
/** Lines that may not have a recorded clip yet; the app speaks them with the device's own voice until they do. */
export const isFindKey = (k: string) => k.startsWith('fl_');
