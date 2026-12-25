/* The extra number, colour and word games from docs/LIBRARY_PLAN.md: dot dice, more or less, what comes next, make five and ten,
   mix the colours, hide and seek. Also the page with all her treasures. Pure data. */
type Pair = readonly [en: string, pl: string];

/** Paints and what they make together. en: "red and yellow"; plFrom: genitive, after "Co powstanie z ..."; pl: nominative. */
export interface Paint { id: string; hex: string; en: string; pl: string; plFrom: string }
export const PAINTS: Record<string, Paint> = Object.fromEntries(([
  ['red', '#ff3b5c', 'red', 'czerwony', 'czerwonego'], ['blue', '#2f7bff', 'blue', 'niebieski', 'niebieskiego'], ['yellow', '#ffd21f', 'yellow', 'żółty', 'żółtego'],
  ['white', '#ffffff', 'white', 'biały', 'białego'], ['black', '#2b2b33', 'black', 'czarny', 'czarnego'],
  ['orange', '#ff8a1f', 'orange', 'pomarańczowy', ''], ['green', '#2fbf4a', 'green', 'zielony', ''], ['purple', '#9b4dff', 'purple', 'fioletowy', ''], ['pink', '#ff9fd2', 'pink', 'różowy', ''], ['grey', '#9a9aa6', 'grey', 'szary', ''],
] as const).map(([id, hex, en, pl, plFrom]) => [id, { id, hex, en, pl, plFrom }]));
export const MIXES: [string, string, string][] = [['red', 'yellow', 'orange'], ['blue', 'yellow', 'green'], ['red', 'blue', 'purple'], ['red', 'white', 'pink'], ['black', 'white', 'grey']];

/** Who hides, and where. acc: the Polish after "Znajdź". */
export const HIDERS = [
  { id: 'cat', art: 'animals/cat', en: 'cat', pl: 'Kot', acc: 'kota' }, { id: 'dog', art: 'animals/dog', en: 'dog', pl: 'Pies', acc: 'psa' },
  { id: 'bunny', art: 'food/bunny', en: 'bunny', pl: 'Króliczek', acc: 'króliczka' }, { id: 'bear', art: 'food/bear', en: 'bear', pl: 'Miś', acc: 'misia' },
];
export const SPOTS = [
  { id: 'in', en: 'in the basket', pl: 'w koszyku' }, { id: 'on', en: 'on the chest', pl: 'na skrzyni' }, { id: 'under', en: 'under the umbrella', pl: 'pod parasolem' },
  { id: 'next', en: 'next to the chest', pl: 'obok skrzyni' }, { id: 'behind', en: 'behind the chest', pl: 'za skrzynią' },
];

const NUM: Pair[] = [['', ''], ['One', 'Jeden'], ['Two', 'Dwa'], ['Three', 'Trzy'], ['Four', 'Cztery'], ['Five', 'Pięć'], ['Six', 'Sześć'], ['Seven', 'Siedem'], ['Eight', 'Osiem'], ['Nine', 'Dziewięć']];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function thinkClips(): Record<string, Pair> {
  const c: Record<string, Pair> = {
    dc_title: ['Dot dice!', 'Kostki!'], dc_ask: ['How many dots?', 'Ile jest kropek?'],
    mr_title: ['More or less!', 'Więcej czy mniej?'], mr_more: ['Where are there more?', 'Gdzie jest więcej?'], mr_less: ['Where are there fewer?', 'Gdzie jest mniej?'],
    mr_yes_more: ['Yes, there are more here!', 'Tak, tu jest więcej!'], mr_yes_less: ['Yes, there are fewer here!', 'Tak, tu jest mniej!'],
    nx_title: ['Number trail!', 'Szlak liczb!'], nx_next: ['Which number comes next?', 'Jaka liczba będzie następna?'], nx_gap: ['Which number is missing?', 'Jakiej liczby brakuje?'],
    bd_title: ['Make five and ten!', 'Do pięciu i do dziesięciu!'], bd_ask5: ['How many more to make five?', 'Ile brakuje do pięciu?'], bd_ask10: ['How many more to make ten?', 'Ile brakuje do dziesięciu?'],
    mx_title: ['Mix the colours!', 'Mieszamy kolory!'], mx_pour: ['Tap both colours!', 'Dotknij obu kolorów!'], c_white: ['White!', 'Biały!'], c_black: ['Black!', 'Czarny!'], c_grey: ['Grey!', 'Szary!'],
    hd_title: ['Hide and seek!', 'Zabawa w chowanego!'],
    tr_title: ['My treasures!', 'Moje skarby!'], tr_all: ['You have them all!', 'Masz już wszystko!'],
  };
  for (const all of [5, 10]) for (let i = 1; i < all; i++) c[`bd_${all}_${i}`] = [`${NUM[i][0]} and ${NUM[all - i][0].toLowerCase()} make ${all === 5 ? 'five' : 'ten'}!`, `${NUM[i][1]} i ${NUM[all - i][1].toLowerCase()} to ${all === 5 ? 'pięć' : 'dziesięć'}!`];
  for (const [a, b, r] of MIXES) {
    const [x, y, z] = [PAINTS[a], PAINTS[b], PAINTS[r]];
    c[`mx_ask_${r}`] = [`What do ${x.en} and ${y.en} make?`, `Co powstanie z ${x.plFrom} i ${y.plFrom}?`];
    c[`mx_is_${r}`] = [`${cap(x.en)} and ${y.en} make ${z.en}!`, `${cap(x.pl)} i ${y.pl} dają ${z.pl}!`];
  }
  for (const h of HIDERS) for (const s of SPOTS) {
    c[`hd_find_${h.id}_${s.id}`] = [`Find the ${h.en} ${s.en}!`, `Znajdź ${h.acc} ${s.pl}!`];
    c[`hd_is_${h.id}_${s.id}`] = [`The ${h.en} is ${s.en}!`, `${h.pl} jest ${s.pl}!`];
  }
  return c;
}