/* Gems and rocks: twelve real stones, in the order she finds them, and every line, in English and Polish. Pure data. */
type Pair = readonly [en: string, pl: string];
export interface Gem { id: string; name: Pair; where: Pair; fact: Pair }
/** How many times she taps with the hammer. */
export const TAPS = 5;
export const GEMS: Gem[] = [
  { id: 'amber', name: ['Amber!', 'Bursztyn!'], where: ['Where is the amber?', 'Gdzie jest bursztyn?'], fact: ['Amber comes from very old trees. You can find it on beaches in Poland!', 'Bursztyn powstał z bardzo starych drzew. Można go znaleźć na plaży w Polsce!'] },
  { id: 'amethyst', name: ['Amethyst!', 'Ametyst!'], where: ['Where is the amethyst?', 'Gdzie jest ametyst?'], fact: ['The amethyst is purple and has pointed crystals!', 'Ametyst jest fioletowy i ma szpiczaste kryształy!'] },
  { id: 'gold', name: ['Gold!', 'Złoto!'], where: ['Where is the gold?', 'Gdzie jest złoto?'], fact: ['Gold never goes rusty!', 'Złoto nigdy nie rdzewieje!'] },
  { id: 'pumice', name: ['Pumice!', 'Pumeks!'], where: ['Where is the pumice?', 'Gdzie jest pumeks?'], fact: ['Pumice comes from a volcano, and it floats on water!', 'Pumeks powstaje w wulkanie i pływa po wodzie!'] },
  { id: 'emerald', name: ['An emerald!', 'Szmaragd!'], where: ['Where is the emerald?', 'Gdzie jest szmaragd?'], fact: ['The emerald is as green as grass!', 'Szmaragd jest zielony jak trawa!'] },
  { id: 'malachite', name: ['Malachite!', 'Malachit!'], where: ['Where is the malachite?', 'Gdzie jest malachit?'], fact: ['Malachite has light and dark green stripes!', 'Malachit ma jasne i ciemne zielone paski!'] },
  { id: 'ruby', name: ['A ruby!', 'Rubin!'], where: ['Where is the ruby?', 'Gdzie jest rubin?'], fact: ['The ruby is red and very, very hard!', 'Rubin jest czerwony i bardzo, bardzo twardy!'] },
  { id: 'agate', name: ['Agate!', 'Agat!'], where: ['Where is the agate?', 'Gdzie jest agat?'], fact: ['The agate has colourful rings inside!', 'Agat ma w środku kolorowe pierścienie!'] },
  { id: 'sapphire', name: ['A sapphire!', 'Szafir!'], where: ['Where is the sapphire?', 'Gdzie jest szafir?'], fact: ['The blue sapphire is the ruby’s brother!', 'Niebieski szafir to brat rubinu!'] },
  { id: 'pyrite', name: ['Pyrite!', 'Piryt!'], where: ['Where is the pyrite?', 'Gdzie jest piryt?'], fact: ['Pyrite looks like gold, but it is not gold!', 'Piryt wygląda jak złoto, ale to nie jest złoto!'] },
  { id: 'opal', name: ['An opal!', 'Opal!'], where: ['Where is the opal?', 'Gdzie jest opal?'], fact: ['The opal shines with all the colours of the rainbow!', 'Opal mieni się wszystkimi kolorami tęczy!'] },
  { id: 'diamond', name: ['A diamond!', 'Diament!'], where: ['Where is the diamond?', 'Gdzie jest diament?'], fact: ['The diamond is the hardest stone of all!', 'Diament to najtwardszy kamień ze wszystkich!'] },
];
const PHRASES: Record<string, Pair> = {
  gm_title: ['Gems and rocks!', 'Kamienie i skarby ziemi!'],
  gm_shelf: ['Your collection! Take the hammer and find a new stone!', 'Twoja kolekcja! Weź młotek i znajdź nowy kamień!'],
  gm_full: ['Your collection! Which stone do you want to see?', 'Twoja kolekcja! Który kamień chcesz obejrzeć?'],
  gm_dig: ['Dig in the sand! Where is the stone?', 'Kop w piasku! Gdzie jest kamień?'],
  gm_crack: ['Tap the stone with the hammer!', 'Stuknij młotkiem w kamień!'],
  gm_polish: ['Rub the stone until it shines!', 'Pocieraj kamień, aż zabłyśnie!'],
  gm_found: ['A new stone in your collection!', 'Nowy kamień w twojej kolekcji!'],
  gm_all: ['You have the whole collection!', 'Masz całą kolekcję!'],
  gm_know: ['You know your stones!', 'Świetnie znasz kamienie!'],
};
export function gemClips(): Record<string, Pair> {
  const c: Record<string, Pair> = { ...PHRASES };
  for (const g of GEMS) { c['gm_n_' + g.id] = g.name; c['gm_w_' + g.id] = g.where; c['gm_f_' + g.id] = g.fact; }
  return c;
}