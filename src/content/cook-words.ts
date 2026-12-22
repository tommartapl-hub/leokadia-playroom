/* Cooking: seven recipes and every line they say, in English and Polish. Pure data, so the voice pipeline and the content
   check can read it. Polish to be checked by Marta before the family voices are generated (docs/POLISH_FOR_MARTA.md). */
type Pair = readonly [en: string, pl: string];

/** Each way an ingredient is asked for: how many -> "Add …!" Polish needs its own form for each number. */
export const ADDS: Record<string, Record<number, Pair>> = {
  flour: { 1: ['the flour', 'mąkę'] },
  egg: { 1: ['one egg', 'jedno jajko'], 2: ['two eggs', 'dwa jajka'], 3: ['three eggs', 'trzy jajka'] },
  milk: { 1: ['the milk', 'mleko'] },
  butter: { 1: ['the butter', 'masło'] },
  sugar: { 1: ['the sugar', 'cukier'] },
  potato: { 2: ['two potatoes', 'dwa ziemniaki'], 3: ['three potatoes', 'trzy ziemniaki'] },
  onion: { 1: ['the onion', 'cebulę'] },
  twarog: { 1: ['the white cheese', 'twaróg'] },
  tomato: { 2: ['two tomatoes', 'dwa pomidory'] },
  'grated-cheese': { 1: ['the cheese', 'ser'] },
  mushroom: { 3: ['three mushrooms', 'trzy pieczarki'] },
  basil: { 1: ['the basil', 'bazylię'] },
  ham: { 1: ['the ham', 'szynkę'] },
  cucumber: { 1: ['the cucumber', 'ogórek'] },
  lettuce: { 1: ['the lettuce', 'sałatę'] },
  strawberry: { 2: ['two strawberries', 'dwie truskawki'], 3: ['three strawberries', 'trzy truskawki'], 4: ['four strawberries', 'cztery truskawki'] },
  orange: { 1: ['the orange', 'pomarańczę'] },
  grapes: { 1: ['the grapes', 'winogrona'] },
  kiwi: { 1: ['the kiwi', 'kiwi'] },
  pear: { 2: ['two pears', 'dwie gruszki'] },
  beetroot: { 2: ['two beetroots', 'dwa buraki'] },
  chocolate: { 1: ['the chocolate', 'czekoladę'] },
};

export type Into = 'bowl' | 'pot' | 'flat' | 'plate' | 'bread';
export type CookStep =
  | { do: 'add'; into: Into; items: [id: string, count: number][] }
  | { do: 'stir' | 'roll' | 'hot' };
export interface Recipe { id: string; dish: Pair; made: Pair; mix: string; under: 'plate' | 'bowl'; steps: CookStep[] }

/** mix is the colour of the mixture once it is stirred; under is what is left when the food is eaten. */
export const RECIPES: Recipe[] = [
  { id: 'sandwich', dish: ['A sandwich!', 'Kanapka!'], made: ['You made a sandwich!', 'Zrobiłaś kanapkę!'], mix: '', under: 'plate',
    steps: [{ do: 'add', into: 'bread', items: [['ham', 1], ['grated-cheese', 1], ['cucumber', 1], ['lettuce', 1]] }] },
  { id: 'fruit-salad', dish: ['Fruit salad!', 'Sałatka owocowa!'], made: ['You made a fruit salad!', 'Zrobiłaś sałatkę owocową!'], mix: '', under: 'bowl',
    steps: [{ do: 'add', into: 'bowl', items: [['strawberry', 3], ['orange', 1], ['kiwi', 1], ['grapes', 1]] }, { do: 'stir' }] },
  { id: 'pancakes', dish: ['Pancakes!', 'Naleśniki!'], made: ['You made pancakes!', 'Zrobiłaś naleśniki!'], mix: '#fbe6b2', under: 'plate',
    steps: [{ do: 'add', into: 'bowl', items: [['flour', 1], ['egg', 2], ['milk', 1]] }, { do: 'stir' }, { do: 'hot' },
      { do: 'add', into: 'plate', items: [['twarog', 1], ['strawberry', 4]] }] },
  { id: 'pizza', dish: ['Pizza!', 'Pizza!'], made: ['You made a pizza!', 'Zrobiłaś pizzę!'], mix: '#fbe6b2', under: 'plate',
    steps: [{ do: 'roll' }, { do: 'add', into: 'flat', items: [['tomato', 2], ['grated-cheese', 1], ['mushroom', 3], ['basil', 1]] }, { do: 'hot' }] },
  { id: 'soup', dish: ['Beetroot soup!', 'Barszcz!'], made: ['You made beetroot soup!', 'Zrobiłaś barszcz!'], mix: '#d6336c', under: 'bowl',
    steps: [{ do: 'add', into: 'pot', items: [['beetroot', 2], ['onion', 1], ['potato', 2]] }, { do: 'hot' }, { do: 'stir' }] },
  { id: 'cake', dish: ['Chocolate cake!', 'Ciasto czekoladowe!'], made: ['You made a cake!', 'Zrobiłaś ciasto!'], mix: '#8a5a3c', under: 'plate',
    steps: [{ do: 'add', into: 'bowl', items: [['flour', 1], ['egg', 3], ['sugar', 1], ['butter', 1], ['chocolate', 1]] }, { do: 'stir' }, { do: 'hot' }] },
  { id: 'pierogi', dish: ['Pierogi!', 'Pierogi!'], made: ['You made pierogi!', 'Zrobiłaś pierogi!'], mix: '#fbe6b2', under: 'plate',
    steps: [{ do: 'add', into: 'bowl', items: [['flour', 1], ['egg', 1]] }, { do: 'stir' }, { do: 'roll' },
      { do: 'add', into: 'flat', items: [['potato', 3], ['twarog', 1], ['onion', 1]] }, { do: 'hot' }] },
];

export const COOK_PHRASES: Record<string, Pair> = {
  ck_title: ["Let's cook!", 'Gotujemy!'],
  ck_choose: ['What shall we cook?', 'Co dziś ugotujemy?'],
  ck_not: ["That one isn't in the recipe!", 'Tego nie ma w przepisie!'],
  ck_stir: ['Stir, stir, stir!', 'Mieszaj, mieszaj, mieszaj!'],
  ck_roll: ['Roll out the dough!', 'Rozwałkuj ciasto!'],
  ck_hot: ['Careful, hot! Grandma Bear will help!', 'Uwaga, gorące! Pomoże nam babcia Misia!'],
  ck_ready: ["It's ready!", 'Gotowe!'],
  ck_eat: ["Enjoy your meal! Let's eat!", 'Smacznego! Jemy!'],
};

export function cookClips(): Record<string, Pair> {
  const c: Record<string, Pair> = { ...COOK_PHRASES };
  for (const [id, forms] of Object.entries(ADDS)) for (const [n, [en, pl]] of Object.entries(forms)) c[`ck_add_${id}_${n}`] = [`Add ${en}!`, `Dodaj ${pl}!`];
  for (const r of RECIPES) { c[`ck_d_${r.id}`] = r.dish; c[`ck_made_${r.id}`] = r.made; }
  return c;
}
