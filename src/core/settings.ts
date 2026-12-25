import { allClips, type Pair } from '../content/content';
import { esc } from './dom';

export type Lang = 'en' | 'pl';
export const T = allClips();

export interface Settings {
  mode: 'both' | 'en' | 'pl';
  first: Lang;
  max: '10' | '15' | '20';
  limit: '0' | '10' | '15' | '20';
  sfx: 'on' | 'off';
  ownVoice: 'on' | 'off';
  /** Folder under audio/ for each language's built-in voice ('piper' until the new voices are approved). */
  voicePl: string;
  voiceEn: string;
  stickers: number;
  /** The shelf that is open on Home ('' = the rooms). */
  tab: string;
  /** The day the full intro last played (it plays in full once a day, short after that). */
  introDay: string;
  /** Football: her level (1-5), goals ever scored, and shoot-outs won. */
  football: { level: number; goals: number; cups: number };
  /** Cooking: the dishes she has made, and how many times she has cooked. */
  cook: { made: string[]; total: number };
  /** Swimming: the badge (1 to 3) she has in each pool game. */
  swim: Record<string, number>;
  /** Space: the stops she has a stamp for, the star pictures she has joined, and her blast-offs. */
  space: { stamps: string[]; stars: string[]; trips: number };
  /** Dinosaurs: the ones she has woken, her level at "Where is...?" (1-4), and her run of right (+) or wrong (-) rounds. */
  dino: { woken: string[]; level: number; run: number };
  /** Pirates: the islands whose treasure she has, and her level at counting coins (1-4). */
  pirate: { isles: string[]; level: number };
  /** The ocean: the animals she has met, her level and run at "Where is...?", and how often she has cleaned the sea. */
  ocean: { met: string[]; level: number; run: number; clean: number };
  /** Gems: the stones in her collection, and her level and run at "Where is...?". */
  gems: { found: string[]; level: number; run: number };
  /** Kind hearts: the deeds that have grown a flower. */
  kind: string[];
  /** The small thinking games (dice, more or less, ...): her level and run in each. */
  think: Record<string, { level: number; run: number }>;
  /** Letters: which alphabet is open, the letters she has drawn in each, words built, and her level at big and little letters (1-5). */
  abc: { lang: '' | Lang; en: string[]; pl: string[]; words: number; level: number };
  /** Puzzles: jigsaws finished, and her level in each puzzle. */
  puzzles: { pictures: number; jigsaw: number; shadow: number; next: number };
  /** Guess the egg: her level. */
  guess: { level: number };
  /** Music: tunes she has played to the end, and her level in the listening game. */
  music: { tunes: string[]; level: number };
  /** Phrases: her level. */
  talk: { level: number };
  /** Encykleokadia: countries visited, countries seen completely, pages opened ("pl:food") and favourite pictures. */
  encyk: { stamps: string[]; gold: string[]; seen: string[]; favs: string[] };
  /** Stories she has read to the end. */
  stories: string[];
  /** Surprise eggs: waiting to be opened, opened so far, and the toys on her shelf. */
  eggs: { waiting: number; opened: number; toys: string[] };
  /** Settings version: 2 = family voices (Marta and Tom) became the default. */
  v: number;
}
const DEFAULTS: Settings = { mode: 'both', first: 'pl', max: '20', limit: '15', sfx: 'on', ownVoice: 'on', voicePl: 'marta-pl', voiceEn: 'tom-en', stickers: 0, tab: '', introDay: '', football: { level: 1, goals: 0, cups: 0 }, eggs: { waiting: 0, opened: 0, toys: [] }, cook: { made: [], total: 0 }, swim: {}, space: { stamps: [], stars: [], trips: 0 }, dino: { woken: [], level: 1, run: 0 }, pirate: { isles: [], level: 1 }, ocean: { met: [], level: 1, run: 0, clean: 0 }, gems: { found: [], level: 1, run: 0 }, kind: [], think: {}, abc: { lang: '', en: [], pl: [], words: 0, level: 1 }, puzzles: { pictures: 0, jigsaw: 0, shadow: 1, next: 1 }, guess: { level: 1 }, music: { tunes: [], level: 1 }, talk: { level: 1 }, stories: [], encyk: { stamps: [], gold: [], seen: [], favs: [] }, v: 2 };
const KEY = 'leokadia';
export let S: Settings = { ...DEFAULTS };
// A fresh copy of the defaults (so nothing is shared), then whatever this device has saved on top.
try { S = { ...(JSON.parse(JSON.stringify(DEFAULTS)) as Settings), v: 1, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* private mode */ }
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* full or private */ } };
// Devices set up before the family voices existed had Piper saved; move them to Marta and Tom once.
if (S.v < 2) { if (S.voicePl === 'piper') S.voicePl = 'marta-pl'; if (S.voiceEn === 'piper') S.voiceEn = 'tom-en'; S.v = 2; save(); }

export const langs = (): Lang[] => S.mode === 'both' ? (S.first === 'en' ? ['en', 'pl'] : ['pl', 'en']) : [S.mode];
export const MAX = () => +S.max;
export const pick2 = (en: string, pl: string, l: Lang) => l === 'en' ? en : pl;

/* Words on screen always follow the order the voice speaks them; data-l lets the voice light up the line it is saying. */
export function wordsHTML(key: string | null, pair?: Pair): string {
  const [en, pl] = pair || (key && T[key]) || [key || '', key || ''];
  return langs().map((l, i) => `<span class="${i ? 'w2' : 'w1'}" data-l="${l}">${esc(pick2(en, pl, l))}</span>`).join('');
}
/* A short label (no ! or ?) in the first and, when both are on, second language. */
export function label(key: string): [string, string] {
  const [en, pl] = T[key]; const ls = langs();
  return [pick2(en, pl, ls[0]).replace(/[!?]$/, ''), ls[1] ? pick2(en, pl, ls[1]).replace(/[!?]$/, '') : ''];
}
