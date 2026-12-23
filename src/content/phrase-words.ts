/* Phrases for every day, and little sentences she builds by putting an animal somewhere. Pure data.
   Phrases she would say herself are worded so they fit a girl and a boy alike. Polish to be checked by Marta. */
type Pair = readonly [en: string, pl: string];
export interface Phrase { id: string; pic: string; en: string; pl: string }
export const PHRASES: Phrase[] = [
  { id: 'morning', pic: 'stickers/sun', en: 'Good morning!', pl: 'Dzień dobry!' },
  { id: 'hello', pic: 'cast/bear-wave', en: 'Hi there!', pl: 'Cześć!' },
  { id: 'thanks', pic: 'phrase/gift', en: 'Thank you!', pl: 'Dziękuję!' },
  { id: 'sorry', pic: 'phrase/oops', en: 'I’m sorry!', pl: 'Przepraszam!' },
  { id: 'love', pic: 'phrase/hug', en: 'I love you!', pl: 'Kocham cię!' },
  { id: 'water', pic: 'phrase/water', en: 'Some water, please!', pl: 'Poproszę wodę!' },
  { id: 'hungry', pic: 'phrase/hungry', en: 'I’m hungry!', pl: 'Chce mi się jeść!' },
  { id: 'cold', pic: 'phrase/cold', en: 'I’m cold!', pl: 'Zimno mi!' },
  { id: 'help', pic: 'phrase/stuck', en: 'Help me, please!', pl: 'Pomóż mi, proszę!' },
  { id: 'potty', pic: 'phrase/potty', en: 'I need the potty!', pl: 'Chcę na nocnik!' },
  { id: 'enjoy', pic: 'cook/done-soup', en: 'Enjoy your meal!', pl: 'Smacznego!' },
  { id: 'birthday', pic: 'stickers/cake', en: 'Happy birthday!', pl: 'Wszystkiego najlepszego!' },
  { id: 'play', pic: 'home/puzzles', en: 'Let’s play together!', pl: 'Pobawmy się razem!' },
  { id: 'night', pic: 'cast/bear-asleep', en: 'Good night!', pl: 'Dobranoc!' },
];

/** Sentences: "The cat is in the basket!" Every pair has its own whole line, because Polish endings change. */
export const WHO = [
  { id: 'cat', pic: 'animals/cat', en: 'The cat', pl: 'Kotek' }, { id: 'dog', pic: 'animals/dog', en: 'The dog', pl: 'Piesek' },
  { id: 'frog', pic: 'animals/frog', en: 'The frog', pl: 'Żabka' }, { id: 'pig', pic: 'animals/pig', en: 'The pig', pl: 'Świnka' },
];
/** Where: the seat is where the feet go, in hundredths of the thing; behind means the thing is drawn in front. */
export const PLACES = [
  { id: 'basket', pic: 'cook/basket', seat: [50, 62], h: 72, front: true, en: 'is in the basket!', pl: 'jest w koszyku!' },
  { id: 'umbrella', pic: 'abc/umbrella', seat: [40, 100], h: 50, front: false, en: 'is under the umbrella!', pl: 'jest pod parasolem!' },
  { id: 'drum', pic: 'music/drum', seat: [50, 34], h: 66, front: false, en: 'is on the drum!', pl: 'jest na bębenku!' },
  { id: 'tractor', pic: 'vehicles/tractor', seat: [36, 50], h: 58, front: false, en: 'is on the tractor!', pl: 'jest na traktorze!' },
];

export const PHRASE_PHRASES: Record<string, Pair> = {
  ph_title: ['Let’s talk!', 'Porozmawiajmy!'],
  ph_pick: ['What shall we say?', 'Co powiemy?'],
  ph_book: ['Touch a picture and say it too!', 'Dotknij obrazka i powtórz!'],
  ph_find: ['Listen, and find the picture!', 'Posłuchaj i znajdź obrazek!'],
  ph_put: ['Put the animals wherever you like!', 'Posadź zwierzątka, gdzie chcesz!'],
  ph_do: ['Listen, and do it!', 'Posłuchaj i zrób to!'],
};
export function phraseClips(): Record<string, Pair> {
  const c: Record<string, Pair> = { ...PHRASE_PHRASES };
  for (const p of PHRASES) c['ph_p_' + p.id] = [p.en, p.pl];
  for (const w of WHO) for (const p of PLACES) c[`ph_s_${w.id}_${p.id}`] = [`${w.en} ${p.en}`, `${w.pl} ${p.pl}`];
  return c;
}
