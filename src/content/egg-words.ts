/* Surprise eggs: the 24 toys and every line the eggs say, in English and Polish. Pure data, so the voice pipeline and the
   content check can read it. Polish to be checked by Marta before the family voices are generated (docs/POLISH_FOR_MARTA.md). */
type Pair = readonly [en: string, pl: string];

export type Trick = 'hop' | 'spin' | 'roll' | 'rock' | 'float' | 'wobble' | 'dance';
export interface Toy { id: string; family: ToyFamily; trick: Trick; en: string; pl: string }
export type ToyFamily = 'farm' | 'space' | 'sea' | 'kitchen';
export const TOY_FAMILIES: ToyFamily[] = ['farm', 'space', 'sea', 'kitchen'];

export const TOYS: Toy[] = ([
  ['cow', 'farm', 'roll', 'A cow on wheels!', 'Krowa na kółkach!'],
  ['pig', 'farm', 'wobble', 'A pig in the bath!', 'Świnka w wannie!'],
  ['hen', 'farm', 'spin', 'A spinning hen!', 'Kura na bączku!'],
  ['sheep', 'farm', 'roll', 'A sheep on a scooter!', 'Owca na hulajnodze!'],
  ['tractor', 'farm', 'roll', 'A mouse in a tractor!', 'Myszka w traktorze!'],
  ['horse', 'farm', 'rock', 'A rocking horse!', 'Koń na biegunach!'],
  ['rocket', 'space', 'float', 'A rocket!', 'Rakieta!'],
  ['astronaut-bear', 'space', 'float', 'A space bear!', 'Miś astronauta!'],
  ['alien', 'space', 'wobble', 'A green alien!', 'Zielony kosmita!'],
  ['moon', 'space', 'rock', 'A sleepy moon!', 'Śpiący księżyc!'],
  ['rover', 'space', 'roll', 'A moon buggy!', 'Łazik księżycowy!'],
  ['planet', 'space', 'spin', 'A planet with a ring!', 'Planeta z pierścieniem!'],
  ['whale', 'sea', 'float', 'A whale with an umbrella!', 'Wieloryb z parasolką!'],
  ['octopus', 'sea', 'dance', 'An octopus in boots!', 'Ośmiornica w kaloszach!'],
  ['crab', 'sea', 'dance', 'A drumming crab!', 'Krab z pałeczkami!'],
  ['submarine', 'sea', 'float', 'A submarine!', 'Łódź podwodna!'],
  ['turtle', 'sea', 'rock', 'A turtle with a sail!', 'Żółw z żaglem!'],
  ['penguin', 'sea', 'roll', 'A surfing penguin!', 'Pingwin na desce!'],
  ['teapot', 'kitchen', 'dance', 'A happy teapot!', 'Wesoły czajniczek!'],
  ['toaster', 'kitchen', 'hop', 'A toaster!', 'Toster!'],
  ['pierog', 'kitchen', 'hop', 'A dumpling in a chef\'s hat!', 'Pieróg w czapce kucharza!'],
  ['spoon', 'kitchen', 'dance', 'A dancing spoon!', 'Tańcząca łyżka!'],
  ['pan-frog', 'kitchen', 'roll', 'A little frog on wheels!', 'Żabka na kółkach!'],
  ['cupcake', 'kitchen', 'spin', 'A cupcake!', 'Babeczka!'],
] as const).map(([id, family, trick, en, pl]) => ({ id, family, trick, en, pl }));

export const EGG_PHRASES: Record<string, Pair> = {
  eg_title: ['Surprise egg!', 'Jajko z niespodzianką!'],
  eg_peel: ['Peel off the paper!', 'Zdejmij papierek!'],
  eg_crack: ['Tap the chocolate!', 'Stuknij w czekoladę!'],
  eg_inside: ["What's inside?", 'Co jest w środku?'],
  eg_build: ['Put the toy together!', 'Złóż zabawkę!'],
  eg_new: ['A new toy!', 'Nowa zabawka!'],
  eg_all: ['You have all the toys!', 'Masz wszystkie zabawki!'],
  eg_toys: ['My toys!', 'Moje zabawki!'],
  eq_title: ['Guess the egg!', 'Zgadnij, co jest w jajku!'],
  eq_light: ['Shine the torch! What is hiding?', 'Poświeć latarką! Co się tam chowa?'],
  eq_watch: ['Watch the toy!', 'Patrz na zabawkę!'],
  eq_where: ['Which egg is it in?', 'W którym jest jajku?'],
  eg_f_farm: ['Farm toys!', 'Zabawki z farmy!'],
  eg_f_space: ['Space toys!', 'Zabawki z kosmosu!'],
  eg_f_sea: ['Sea toys!', 'Zabawki z morza!'],
  eg_f_kitchen: ['Kitchen toys!', 'Zabawki z kuchni!'],
};

export function eggClips(): Record<string, Pair> {
  const c: Record<string, Pair> = { ...EGG_PHRASES };
  for (const t of TOYS) c[`eg_t_${t.id}`] = [t.en, t.pl];
  return c;
}
