/* Dinosaurs: the eight she can dig up, what each one ate, and every line they say, in English and Polish.
   Pure data, so the voice pipeline and the content check can read it. Polish to be checked by Marta before the family voices are made. */
type Pair = readonly [en: string, pl: string];

export type Meal = 'fern' | 'meat' | 'fish';
/** size: how big it stands in the valley, compared with the others (they are not to scale). deep: how deep its roar is, 1 is the deepest. */
export interface Dino { id: string; eats: Meal; size: number; deep: number; name: Pair; where: Pair; fact: Pair }
/** In the order she is led to them. */
export const DINOS: Dino[] = [
  { id: 'tricer', eats: 'fern', size: 0.9, deep: 1.5, name: ['Triceratops!', 'Triceratops!'], where: ['Where is Triceratops?', 'Gdzie jest triceratops?'], fact: ['Triceratops had three horns!', 'Triceratops miał trzy rogi!'] },
  { id: 'trex', eats: 'meat', size: 1, deep: 1, name: ['Tyrannosaurus!', 'Tyranozaur!'], where: ['Where is Tyrannosaurus?', 'Gdzie jest tyranozaur?'], fact: ['Tyrannosaurus had tiny arms!', 'Tyranozaur miał malutkie ręce!'] },
  { id: 'stego', eats: 'fern', size: 0.9, deep: 1.6, name: ['Stegosaurus!', 'Stegozaur!'], where: ['Where is Stegosaurus?', 'Gdzie jest stegozaur?'], fact: ['Stegosaurus had big plates on its back!', 'Stegozaur miał na grzbiecie duże płyty!'] },
  { id: 'giraffa', eats: 'fern', size: 1, deep: 1.1, name: ['Giraffatitan!', 'Żyrafatytan!'], where: ['Where is Giraffatitan?', 'Gdzie jest żyrafatytan?'], fact: ['Giraffatitan was taller than a house!', 'Żyrafatytan był wyższy niż dom!'] },
  { id: 'ankylo', eats: 'fern', size: 0.82, deep: 1.7, name: ['Ankylosaurus!', 'Ankylozaur!'], where: ['Where is Ankylosaurus?', 'Gdzie jest ankylozaur?'], fact: ['Ankylosaurus had a tail like a hammer!', 'Ankylozaur miał ogon jak młot!'] },
  { id: 'para', eats: 'fern', size: 0.9, deep: 2, name: ['Parasaurolophus!', 'Parazaurolof!'], where: ['Where is Parasaurolophus?', 'Gdzie jest parazaurolof?'], fact: ['Parasaurolophus had a long crest on its head!', 'Parazaurolof miał na głowie długi grzebień!'] },
  { id: 'spino', eats: 'fish', size: 1, deep: 1.2, name: ['Spinosaurus!', 'Spinozaur!'], where: ['Where is Spinosaurus?', 'Gdzie jest spinozaur?'], fact: ['Spinosaurus had a big sail on its back!', 'Spinozaur miał na grzbiecie wielki żagiel!'] },
  { id: 'raptor', eats: 'meat', size: 0.72, deep: 2.6, name: ['Velociraptor!', 'Welociraptor!'], where: ['Where is Velociraptor?', 'Gdzie jest welociraptor?'], fact: ['Velociraptor had feathers!', 'Welociraptor miał pióra!'] },
];

export const DINO_PHRASES: Record<string, Pair> = {
  dn_title: ['Dinosaurs!', 'Dinozaury!'],
  dn_valley: ['Tap the bones and dig!', 'Dotknij kości i kop!'],
  dn_visit: ['Who do you want to visit?', 'Kogo chcesz odwiedzić?'],
  dn_dig: ['Brush away the sand!', 'Odgarnij piasek!'],
  dn_build: ['Put the bones together!', 'Ułóż kości!'],
  dn_wake: ['The dinosaur woke up!', 'Dinozaur się obudził!'],
  dn_feed: ['What does it eat?', 'Co je ten dinozaur?'],
  dn_fern: ['Yum! Plants!', 'Mniam! Rośliny!'],
  dn_meat: ['Yum! Meat!', 'Mniam! Mięso!'],
  dn_fish: ['Yum! Fish!', 'Mniam! Ryba!'],
  dn_no: ['No, thank you!', 'Nie, dziękuję!'],
  dn_found: ['You found a dinosaur!', 'Znalazłaś dinozaura!'],
  dn_all: ['You found all the dinosaurs!', 'Znalazłaś wszystkie dinozaury!'],
  dn_know: ['You know your dinosaurs!', 'Świetnie znasz dinozaury!'],
};
export function dinoClips(): Record<string, Pair> {
  const c: Record<string, Pair> = { ...DINO_PHRASES };
  for (const d of DINOS) { c['dn_n_' + d.id] = d.name; c['dn_w_' + d.id] = d.where; c['dn_f_' + d.id] = d.fact; }
  return c;
}
