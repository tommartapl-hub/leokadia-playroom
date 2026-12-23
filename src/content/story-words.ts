/* Our own little stories. Each page is a painted scene, a few friends in it, one sentence, and one thing to touch that
   makes the page happen. Pure data. Polish to be checked by Marta before the family voices are made. */
type Pair = readonly [en: string, pl: string];

export type Move = 'hop' | 'spin' | 'shake' | 'fly' | 'grow' | 'nod' | 'away' | 'come';
/** A friend on the page: picture, middle across, feet down and height, all as hundredths of the page. */
export type Actor = [pic: string, x: number, y: number, h: number, flip?: boolean];
export interface Page { scene: string; who: Actor[]; /** Which friend she touches (its place in who). */ tap: number; move: Move; /** Its picture afterwards. */ then?: string; sound?: 'pop' | 'boing' | 'splash' | 'munch' | 'chime' | 'rocket' | 'swish' | 'bubble' | 'ding'; en: string; pl: string }
export interface Story { id: string; pic: string; en: string; pl: string; pages: Page[] }

export const STORIES: Story[] = [
  { id: 'bear', pic: 'cast/bear-yawn', en: 'The Sleepy Bear', pl: 'Śpiący miś', pages: [
    { scene: 'screens/break-night', who: [['cast/bear-yawn', 50, 88, 62]], tap: 0, move: 'nod', then: 'cast/bear-asleep', en: 'Bear is very, very sleepy. Good night, Bear!', pl: 'Miś jest bardzo, bardzo śpiący. Dobranoc, misiu!' },
    { scene: 'screens/words-meadow', who: [['cast/bear-sleepwalk', 28, 90, 62], ['animals/sheep', 78, 90, 34]], tap: 0, move: 'hop', sound: 'pop', en: 'But what is this? Bear is walking in his sleep!', pl: 'Ale co to? Miś chodzi przez sen!' },
    { scene: 'screens/count-farm', who: [['animals/cow', 76, 88, 48], ['cast/bear-sleepwalk', 28, 90, 56]], tap: 0, move: 'shake', sound: 'boing', en: 'He walks past the cow. Shh, says the cow.', pl: 'Mija krowę. Ciii, mówi krowa.' },
    { scene: 'swim/pool', who: [['swim/duck', 74, 86, 34], ['cast/bear-sleepwalk', 30, 74, 52]], tap: 0, move: 'hop', sound: 'splash', en: 'Oh no, the water! Quack, quack, says the duck!', pl: 'Ojej, woda! Kwa, kwa, woła kaczka!' },
    { scene: 'swim/pool', who: [['cast/bear-yawn', 38, 82, 60], ['swim/duck', 78, 86, 32]], tap: 0, move: 'shake', sound: 'splash', en: 'Splash! Bear wakes up. How did I get here?', pl: 'Plusk! Miś się budzi. Skąd ja się tu wziąłem?' },
    { scene: 'screens/break-night', who: [['cast/bear-asleep', 50, 90, 46], ['animals/duck', 80, 90, 26]], tap: 0, move: 'nod', sound: 'chime', en: 'The duck takes Bear home to bed. Sweet dreams!', pl: 'Kaczka odprowadza misia do łóżka. Kolorowych snów!' },
  ] },
  { id: 'fox', pic: 'cast/fox-hungry', en: 'The Hungry Fox', pl: 'Głodny lisek', pages: [
    { scene: 'screens/size-hill', who: [['cast/fox-hungry', 46, 90, 54]], tap: 0, move: 'shake', sound: 'boing', en: 'Fox is hungry. His tummy says: rumble!', pl: 'Lisek jest głodny. Burczy mu w brzuchu!' },
    { scene: 'cook/kitchen', who: [['cook/done-pierogi', 70, 74, 24], ['cast/fox-sneak', 26, 92, 44]], tap: 0, move: 'hop', sound: 'ding', en: 'Mmm! What smells so good? Dumplings!', pl: 'Mmm! Co tak pachnie? Pierogi!' },
    { scene: 'cook/kitchen', who: [['cook/babcia-bear', 74, 94, 66], ['cast/fox-sneak', 26, 92, 44]], tap: 0, move: 'grow', sound: 'boing', en: 'Granny Bear sees him. Hello, little Fox!', pl: 'Babcia miś go widzi. Dzień dobry, lisku!' },
    { scene: 'cook/kitchen', who: [['cast/fox-hungry', 28, 92, 46], ['cook/babcia-bear', 74, 94, 66]], tap: 0, move: 'nod', sound: 'chime', en: 'May I have some, please? asks Fox.', pl: 'Czy mogę prosić? pyta lisek.' },
    { scene: 'cook/kitchen', who: [['cook/babcia-tray', 72, 94, 66], ['cast/fox-hungry', 28, 92, 46]], tap: 0, move: 'hop', sound: 'munch', en: 'Of course! Enjoy your meal! says Granny.', pl: 'Oczywiście! Smacznego! mówi babcia.' },
    { scene: 'screens/food-picnic', who: [['cast/fox-full', 48, 94, 46]], tap: 0, move: 'nod', sound: 'chime', en: 'Now Fox is full and happy. Thank you, Granny!', pl: 'Lisek jest najedzony i szczęśliwy. Dziękuję, babciu!' },
  ] },
  { id: 'moon', pic: 'space/moon', en: 'A Trip to the Moon', pl: 'Wycieczka na Księżyc', pages: [
    { scene: 'space/launch', who: [['space/rocket', 40, 76, 62], ['space/dog', 78, 90, 34]], tap: 0, move: 'fly', sound: 'rocket', en: 'Dog has a rocket. Three, two, one, up we go!', pl: 'Piesek ma rakietę. Trzy, dwa, jeden, start!' },
    { scene: 'space/sky', who: [['space/star', 72, 44, 26], ['space/rocket-side', 32, 72, 38]], tap: 0, move: 'spin', sound: 'chime', en: 'Hello, little star! How brightly you shine!', pl: 'Witaj, gwiazdko! Jak pięknie świecisz!' },
    { scene: 'space/ground-moon', who: [['space/alien-hide', 72, 88, 34], ['space/dog', 28, 90, 42]], tap: 0, move: 'hop', then: 'space/alien', sound: 'pop', en: 'Someone is hiding on the moon. Who is it?', pl: 'Ktoś chowa się na Księżycu. Kto to?' },
    { scene: 'space/ground-moon', who: [['space/alien', 70, 88, 42], ['space/dog', 30, 90, 42]], tap: 0, move: 'shake', sound: 'boing', en: 'It is a little alien. Shall we play together?', pl: 'To mały kosmita. Pobawimy się razem?' },
    { scene: 'space/ground-moon', who: [['space/marshmallow', 50, 60, 26], ['space/alien', 78, 88, 40], ['space/dog', 24, 90, 42]], tap: 0, move: 'spin', sound: 'munch', en: 'They share a marshmallow. Yummy!', pl: 'Dzielą się pianką. Pycha!' },
    { scene: 'space/sky', who: [['space/earth', 66, 56, 42], ['space/rocket-side', 28, 82, 36]], tap: 1, move: 'fly', sound: 'rocket', en: 'Time to go home. Goodbye, my friend!', pl: 'Czas wracać do domu. Do widzenia, przyjacielu!' },
  ] },
  { id: 'chick', pic: 'count/chick', en: 'Where Is Chick?', pl: 'Gdzie jest kurczaczek?', pages: [
    { scene: 'screens/count-farm', who: [['animals/chicken', 48, 90, 44]], tap: 0, move: 'shake', sound: 'boing', en: 'Mummy Hen is looking for her chick. Where is he?', pl: 'Mama kura szuka kurczaczka. Gdzie on jest?' },
    { scene: 'screens/words-meadow', who: [['animals/horse', 68, 92, 56], ['animals/chicken', 24, 92, 34]], tap: 0, move: 'nod', sound: 'swish', en: 'Horse, is he with you? No, he is not here!', pl: 'Koniku, jest u ciebie? Nie, tu go nie ma!' },
    { scene: 'screens/size-hill', who: [['animals/pig', 68, 92, 40], ['animals/chicken', 26, 92, 34]], tap: 0, move: 'shake', sound: 'boing', en: 'Pig, is he with you? No, he is not here!', pl: 'Świnko, jest u ciebie? Nie, tu go nie ma!' },
    { scene: 'screens/food-picnic', who: [['cook/basket', 66, 92, 36], ['animals/chicken', 26, 94, 34]], tap: 0, move: 'shake', sound: 'pop', en: 'What is moving in the basket?', pl: 'Co się rusza w koszyku?' },
    { scene: 'screens/food-picnic', who: [['count/chick', 62, 62, 22], ['cook/basket', 62, 94, 36], ['animals/chicken', 24, 94, 34]], tap: 0, move: 'hop', sound: 'chime', en: 'Peep, peep! Here I am! says the chick.', pl: 'Pi, pi! Tu jestem! woła kurczaczek.' },
    { scene: 'screens/count-farm', who: [['animals/chicken', 42, 90, 44], ['count/chick', 70, 90, 20]], tap: 1, move: 'hop', sound: 'chime', en: 'Mummy hugs her chick. They are together again!', pl: 'Mama tuli kurczaczka. Znów są razem!' },
  ] },
];

export const STORY_PHRASES: Record<string, Pair> = {
  st_title: ['Stories!', 'Bajki!'],
  st_pick: ['Choose a story!', 'Wybierz bajkę!'],
  st_end: ['The end!', 'Koniec!'],
};
export function storyClips(): Record<string, Pair> {
  const c: Record<string, Pair> = { ...STORY_PHRASES };
  for (const s of STORIES) { c[`st_${s.id}`] = [s.en, s.pl]; s.pages.forEach((p, i) => { c[`st_${s.id}_${i}`] = [p.en, p.pl]; }); }
  return c;
}
