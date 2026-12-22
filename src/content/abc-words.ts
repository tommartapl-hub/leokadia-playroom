/* The alphabet: 26 English and 32 Polish letters, each alphabet with its own words, and the words she builds from blocks.
   Pure data, so the voice pipeline and the content check can read it. Polish to be checked by Marta before the family voices are made.
   A letter is always heard inside a real word, never as a lonely sound, because sounds on their own come out wrong. */
type Pair = readonly [en: string, pl: string];
export type AbcLang = 'en' | 'pl';

/** id: safe for file names. pic: her picture for it. word: in the alphabet's own language. other: the same thing in the other language. */
export interface Letter { id: string; up: string; low: string; word: string; other: string; pic: string; inside?: boolean }
const make = (rows: [string, string, string, string, string, string, boolean?][]): Letter[] => rows.map(([id, up, low, word, other, pic, inside]) => ({ id, up, low, word, other, pic, inside }));

export const ABC: Record<AbcLang, Letter[]> = {
  en: make([
    ['a', 'A', 'a', 'apple', 'jabłko', 'count/apple'], ['b', 'B', 'b', 'balloon', 'balon', 'count/balloon'], ['c', 'C', 'c', 'cat', 'kot', 'animals/cat'],
    ['d', 'D', 'd', 'dog', 'pies', 'animals/dog'], ['e', 'E', 'e', 'elephant', 'słoń', 'size/elephant'], ['f', 'F', 'f', 'frog', 'żaba', 'animals/frog'],
    ['g', 'G', 'g', 'giraffe', 'żyrafa', 'stickers/giraffe'], ['h', 'H', 'h', 'horse', 'koń', 'animals/horse'], ['i', 'I', 'i', 'igloo', 'igloo', 'abc/igloo'],
    ['j', 'J', 'j', 'juice', 'sok', 'abc/juice'], ['k', 'K', 'k', 'koala', 'koala', 'stickers/koala'], ['l', 'L', 'l', 'lion', 'lew', 'size/lion'],
    ['m', 'M', 'm', 'monkey', 'małpa', 'food/monkey'], ['n', 'N', 'n', 'nest', 'gniazdo', 'abc/nest'], ['o', 'O', 'o', 'orange', 'pomarańcza', 'cook/orange'],
    ['p', 'P', 'p', 'pig', 'świnka', 'animals/pig'], ['q', 'Q', 'q', 'queen', 'królowa', 'abc/queen'], ['r', 'R', 'r', 'rocket', 'rakieta', 'space/rocket'],
    ['s', 'S', 's', 'sun', 'słońce', 'stickers/sun'], ['t', 'T', 't', 'train', 'pociąg', 'vehicles/train'], ['u', 'U', 'u', 'umbrella', 'parasol', 'abc/umbrella'],
    ['v', 'V', 'v', 'violin', 'skrzypce', 'abc/violin'], ['w', 'W', 'w', 'whale', 'wieloryb', 'stickers/whale'], ['x', 'X', 'x', 'fox', 'lis', 'stickers/fox', true],
    ['y', 'Y', 'y', 'yo-yo', 'jojo', 'abc/yoyo'], ['z', 'Z', 'z', 'zebra', 'zebra', 'stickers/zebra'],
  ]),
  pl: make([
    ['a', 'A', 'a', 'autobus', 'bus', 'vehicles/bus'], ['a1', 'Ą', 'ą', 'wąż', 'snake', 'abc/snake', true], ['b', 'B', 'b', 'balon', 'balloon', 'count/balloon'],
    ['c', 'C', 'c', 'cebula', 'onion', 'cook/onion'], ['c1', 'Ć', 'ć', 'ćma', 'moth', 'abc/moth'], ['d', 'D', 'd', 'delfin', 'dolphin', 'stickers/dolphin'],
    ['e', 'E', 'e', 'elf', 'elf', 'abc/elf'], ['e1', 'Ę', 'ę', 'gęś', 'goose', 'abc/goose', true], ['f', 'F', 'f', 'flaming', 'flamingo', 'stickers/flamingo'],
    ['g', 'G', 'g', 'gruszka', 'pear', 'cook/pear'], ['h', 'H', 'h', 'helikopter', 'helicopter', 'vehicles/heli'], ['i', 'I', 'i', 'igloo', 'igloo', 'abc/igloo'],
    ['j', 'J', 'j', 'jabłko', 'apple', 'count/apple'], ['k', 'K', 'k', 'kot', 'cat', 'animals/cat'], ['l', 'L', 'l', 'lew', 'lion', 'size/lion'],
    ['l1', 'Ł', 'ł', 'łódka', 'boat', 'vehicles/boat'], ['m', 'M', 'm', 'małpa', 'monkey', 'food/monkey'], ['n', 'N', 'n', 'nożyczki', 'scissors', 'abc/scissors'],
    ['n1', 'Ń', 'ń', 'koń', 'horse', 'animals/horse', true], ['o', 'O', 'o', 'owca', 'sheep', 'animals/sheep'], ['o1', 'Ó', 'ó', 'żółw', 'turtle', 'stickers/turtle', true],
    ['p', 'P', 'p', 'pingwin', 'penguin', 'stickers/penguin'], ['r', 'R', 'r', 'ryba', 'fish', 'count/fish'], ['s', 'S', 's', 'sowa', 'owl', 'animals/owl'],
    ['s1', 'Ś', 'ś', 'świnka', 'pig', 'animals/pig'], ['t', 'T', 't', 'tygrys', 'tiger', 'stickers/tiger'], ['u', 'U', 'u', 'ul', 'beehive', 'abc/beehive'],
    ['w', 'W', 'w', 'wieloryb', 'whale', 'stickers/whale'], ['y', 'Y', 'y', 'motyl', 'butterfly', 'count/butterfly', true], ['z', 'Z', 'z', 'zebra', 'zebra', 'stickers/zebra'],
    ['z1', 'Ź', 'ź', 'źrebak', 'foal', 'abc/foal'], ['z2', 'Ż', 'ż', 'żaba', 'frog', 'animals/frog'],
  ]),
};
export const letterKey = (lang: AbcLang, id: string) => `al_${lang}_${id}`;

/** Words to build from blocks, shortest first. Her own name comes first, then KOALA, which is made only from the letters of LEOKADIA. */
export interface Build { key: string; pic: string; en: string; pl: string }
export const BUILDS: Build[] = [
  { key: 'aw_leo', pic: 'leokadia/front', en: 'LEOKADIA', pl: 'LEOKADIA' }, { key: 'aw_koala', pic: 'stickers/koala', en: 'KOALA', pl: 'KOALA' },
  { key: 'an_cat', pic: 'animals/cat', en: 'CAT', pl: 'KOT' }, { key: 'aw_lion', pic: 'size/lion', en: 'LION', pl: 'LEW' },
  { key: 'aw_fox', pic: 'stickers/fox', en: 'FOX', pl: 'LIS' }, { key: 'aw_teddy', pic: 'size/teddy', en: 'TEDDY', pl: 'MIŚ' },
  { key: 'an_dog', pic: 'animals/dog', en: 'DOG', pl: 'PIES' }, { key: 'an_horse', pic: 'animals/horse', en: 'HORSE', pl: 'KOŃ' },
  { key: 'an_owl', pic: 'animals/owl', en: 'OWL', pl: 'SOWA' }, { key: 'an_sheep', pic: 'animals/sheep', en: 'SHEEP', pl: 'OWCA' },
  { key: 'aw_fish', pic: 'count/fish', en: 'FISH', pl: 'RYBA' }, { key: 'an_frog', pic: 'animals/frog', en: 'FROG', pl: 'ŻABA' },
  { key: 'an_cow', pic: 'animals/cow', en: 'COW', pl: 'KROWA' }, { key: 'an_pig', pic: 'animals/pig', en: 'PIG', pl: 'ŚWINKA' },
];

export const ABC_PHRASES: Record<string, Pair> = {
  ab_title: ['Letters!', 'Literki!'],
  ab_pick: ['Choose a letter!', 'Wybierz literkę!'],
  ab_trace: ['Draw the letter with your finger!', 'Narysuj literkę palcem!'],
  ab_five: ['Five new letters!', 'Pięć nowych literek!'],
  ab_all: ['You know the whole alphabet!', 'Znasz cały alfabet!'],
  ab_pair: ['Find the little letter!', 'Znajdź małą literkę!'],
  ab_build: ['Build the word!', 'Ułóż słowo!'],
  ab_name: ['Build your name!', 'Ułóż swoje imię!'],
  aw_leo: ['Leokadia!', 'Leokadia!'],
  aw_koala: ['Koala!', 'Koala!'],
  aw_lion: ['Lion!', 'Lew!'],
  aw_fox: ['Fox!', 'Lis!'],
  aw_teddy: ['Teddy!', 'Miś!'],
  aw_fish: ['Fish!', 'Ryba!'],
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export function abcClips(): Record<string, Pair> {
  const c: Record<string, Pair> = { ...ABC_PHRASES };
  for (const l of ABC.en) c[letterKey('en', l.id)] = [l.inside ? `${l.up} is in ${l.word}!` : `${l.up} is for ${l.word}!`, cap(l.other) + '!'];
  for (const l of ABC.pl) c[letterKey('pl', l.id)] = [cap(l.other) + '!', l.inside ? `${l.up}, jak w słowie ${l.word}!` : `${l.up} jak ${l.word}!`];
  return c;
}
