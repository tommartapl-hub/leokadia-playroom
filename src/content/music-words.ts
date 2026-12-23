/* Music: instruments, the animal band and tunes for the xylophone. Pure data.
   The tunes are traditional ones that belong to everybody. Polish to be checked by Marta before the family voices are made. */
type Pair = readonly [en: string, pl: string];

export type Sound = 'drum' | 'xylophone' | 'maracas' | 'trumpet' | 'guitar' | 'tambourine' | 'triangle' | 'bell';
export const INSTRUMENTS: { id: Sound; en: string; pl: string }[] = [
  { id: 'drum', en: 'Drum', pl: 'Bębenek' }, { id: 'bell', en: 'Bell', pl: 'Dzwonek' }, { id: 'trumpet', en: 'Trumpet', pl: 'Trąbka' }, { id: 'guitar', en: 'Guitar', pl: 'Gitara' },
  { id: 'xylophone', en: 'Xylophone', pl: 'Cymbałki' }, { id: 'maracas', en: 'Maracas', pl: 'Marakasy' }, { id: 'triangle', en: 'Triangle', pl: 'Trójkąt' }, { id: 'tambourine', en: 'Tambourine', pl: 'Tamburyn' },
];

/** The band. Each plays its own part of 16 steps; together they always fit. A number is semitones above middle C. */
export interface Player { id: string; pic: string; sound: Sound; parts: (number | null)[][]; en: string; pl: string }
const _ = null;
export const BAND: Player[] = [
  { id: 'bear', pic: 'music/bear-drum', sound: 'drum', en: 'Bear plays the drum!', pl: 'Miś gra na bębenku!', parts: [[0, _, _, _, 0, _, 0, _, 0, _, _, _, 0, _, 0, _]] },
  { id: 'fox', pic: 'music/fox-guitar', sound: 'guitar', en: 'Fox plays the guitar!', pl: 'Lisek gra na gitarze!', parts: [[-12, _, -5, _, 0, _, -5, _, -7, _, 0, _, 5, _, 0, _], [-5, _, 2, _, 7, _, 2, _, -12, _, -5, _, 0, _, 4, _]] },
  { id: 'stork', pic: 'music/stork-trumpet', sound: 'trumpet', en: 'Stork plays the trumpet!', pl: 'Bocian gra na trąbce!', parts: [[7, _, _, 7, 9, _, _, _, 9, _, 12, _, 9, _, _, _], [7, _, _, 5, 2, _, _, _, 4, _, 2, _, 0, _, _, _]] },
  { id: 'hedgehog', pic: 'music/hedgehog-maracas', sound: 'maracas', en: 'Hedgehog shakes the maracas!', pl: 'Jeżyk gra na marakasach!', parts: [[0, _, 1, _, 0, _, 1, 1, 0, _, 1, _, 0, _, 1, 1]] },
];

/** Eight bars from C to C. */
export const BARS = [0, 2, 4, 5, 7, 9, 11, 12];
/** Tunes: each note is the bar (1 to 8) and its length in beats. */
export interface Tune { id: string; en: string; pl: string; pic: string; notes: [bar: number, beats: number][] }
const T = (s: string): [number, number][] => s.trim().split(/\s+/).map(n => [+n[0], n.endsWith('--') ? 3 : n.endsWith('-') ? 2 : n.endsWith('.') ? 0.5 : 1]);
export const TUNES: Tune[] = [
  { id: 'twinkle', en: 'Twinkle, Twinkle, Little Star', pl: 'Gwiazdko, gwiazdko, świeć', pic: 'count/star', notes: T('1 1 5 5 6 6 5- 4 4 3 3 2 2 1-') },
  { id: 'kotek', en: 'The Kitten on the Fence', pl: 'Wlazł kotek na płotek', pic: 'animals/cat', notes: T('5 3 3 4 2 2 1. 3. 5- 5 3 3 4 2 2 1. 3. 1-') },
  { id: 'jan', en: 'Frère Jacques', pl: 'Panie Janie', pic: 'music/bell', notes: T('1 2 3 1 1 2 3 1 3 4 5- 3 4 5-') },
  { id: 'lamb', en: 'Mary Had a Little Lamb', pl: 'Mała owieczka', pic: 'animals/sheep', notes: T('3 2 1 2 3 3 3- 2 2 2- 3 5 5- 3 2 1 2 3 3 3 3 2 2 3 2 1--') },
];

export const MUSIC_PHRASES: Record<string, Pair> = {
  mu_title: ['Music!', 'Muzyka!'],
  mu_pick: ['What shall we play?', 'Na czym zagramy?'],
  mu_band: ['Tap the animals! Start the band!', 'Dotknij zwierzątek! Niech gra orkiestra!'],
  mu_all: ['The whole band is playing!', 'Gra cała orkiestra!'],
  mu_xylo: ['Tap the shining bars!', 'Stukaj w świecące klawisze!'],
  mu_bravo: ['What a beautiful song!', 'Jaka piękna piosenka!'],
  mu_ear: ['Listen! Which one is playing?', 'Posłuchaj! Co teraz gra?'],
};
export function musicClips(): Record<string, Pair> {
  const c: Record<string, Pair> = { ...MUSIC_PHRASES };
  for (const i of INSTRUMENTS) c['mi_' + i.id] = [i.en + '!', i.pl + '!'];
  for (const b of BAND) c['mb_' + b.id] = [b.en, b.pl];
  for (const t of TUNES) c['mt_' + t.id] = [t.en, t.pl];
  return c;
}
