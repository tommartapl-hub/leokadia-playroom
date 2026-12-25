/* Encykleokadia: everything gathered in one place. Pure data (no drawing), so the voice pipeline and the checks can read it. */
import { EUROPE } from './europe.ts';
import { WORLD } from './world.ts';
import { WORLD2 } from './world2.ts';
import { TOPICS } from './topics.ts';
import type { Entry, Land } from './types.ts';

export const LANDS: Land[] = [...EUROPE, ...WORLD, ...WORLD2];
export { TOPICS };
export const TILES = ['places', 'animals', 'food', 'music', 'fun', 'kids'] as const;
export type Tile = typeof TILES[number];
/** One thing in the book, with an id that is unique in the whole book ("pl-bison"). */
export interface Item { id: string; src: string; en: string; pl: string; say: readonly [string, string]; more: readonly [string, string]; land?: string; tile?: Tile; topic?: string }
const item = (home: string, e: Entry, rest: Partial<Item>): Item => ({ id: `${home}-${e[0]}`, src: e[1], en: e[2], pl: e[3], say: [e[4], e[5]], more: [e[6], e[7]], ...rest });
export const ITEMS: Item[] = [...LANDS.flatMap(l => TILES.flatMap(t => l[t].map(e => item(l.id, e, { land: l.id, tile: t })))), ...TOPICS.flatMap(t => t.items.map(e => item(t.id, e, { topic: t.id })))];
export const BY_ID: Record<string, Item> = Object.fromEntries(ITEMS.map(i => [i.id, i]));

export const ENCYK_PHRASES: Record<string, readonly [string, string]> = {
  ek_title: ['Encykleokadia!', 'Encykleokadia!'],
  ek_map: ['Where shall we go?', 'Dokąd jedziemy?'],
  ek_topics: ['What shall we explore?', 'Co odkrywamy?'],
  ek_az: ['Choose a letter!', 'Wybierz literę!'],
  ek_pass: ['My passport!', 'Mój paszport!'],
  ek_favs: ['My favourites!', 'Moje ulubione!'],
  ek_nofav: ['Tap a heart to keep a picture here!', 'Dotknij serca, a obrazek tu zostanie!'],
  ek_stamp: ['A new stamp in your passport!', 'Nowa pieczątka w paszporcie!'],
  ek_gold: ['A gold stamp! You have seen it all!', 'Złota pieczątka! Wszystko obejrzane!'],
  ek_quiz: ['Where is it? Find the picture!', 'Gdzie to jest? Znajdź obrazek!'],
  ek_bravo: ['You know so much!', 'Ale dużo wiesz!'],
  ek_hello: ['This is how they say hello and thank you!', 'Tak się tu mówi cześć i dziękuję!'],
  ek_t_places: ['Places', 'Miejsca'], ek_t_animals: ['Animals', 'Zwierzęta'], ek_t_food: ['Food', 'Jedzenie'], ek_t_music: ['Music', 'Muzyka'], ek_t_fun: ['Festivals', 'Święta i stroje'], ek_t_kids: ['Children', 'Dzieci'], ek_t_watch: ['Watch', 'Filmy'],
};
/** key -> [en, pl] for every line in the book. n = name, s = sentence, m = tell me more. */
export function encykClips(): Record<string, readonly [string, string]> {
  const c: Record<string, readonly [string, string]> = { ...ENCYK_PHRASES };
  for (const l of LANDS) c['ek_l_' + l.id] = [l.en + '!', l.pl + '!'];
  for (const t of TOPICS) c['ek_o_' + t.id] = [t.en + '!', t.pl + '!'];
  for (const i of ITEMS) { const k = i.id.replace('-', '_'); c['en_' + k] = [i.en + '!', i.pl + '!']; c['es_' + k] = i.say; c['em_' + k] = i.more; }
  return c;
}
export const keyOf = (kind: 'n' | 's' | 'm', id: string) => `e${kind}_${id.replace('-', '_')}`;
export const isEncykKey = (k: string) => /^e[knsm]_/.test(k);

/** The letters a name can start with, in order, for the picture A to Z. */
export const LETTERS: Record<'en' | 'pl', string[]> = { en: [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], pl: [...'AĄBCĆDEĘFGHIJKLŁMNŃOÓPRSŚTUWYZŹŻ'] };
export const firstLetter = (name: string) => name.replace(/^The /, '').charAt(0).toUpperCase();
