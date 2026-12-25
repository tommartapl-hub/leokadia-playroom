/* The pirates and the ocean: the islands and their treasure, the animals of the sea, and every line, in English and Polish. Pure data. */
type Pair = readonly [en: string, pl: string];

/* ---------- Pirates ---------- */
export type KeyShape = 'heart' | 'star' | 'moon' | 'flower';
/** steps: footprints to the treasure. keys: how many keys she chooses from. */
export interface Isle { id: string; steps: number; keys: number; prize: string; name: Pair; prizeName: Pair }
/** In the order she is led to them. */
export const ISLES: Isle[] = [
  { id: 'palm', steps: 3, keys: 2, prize: 'crown', name: ['Palm Island!', 'Wyspa Palm!'], prizeName: ['A golden crown!', 'Złota korona!'] },
  { id: 'rock', steps: 4, keys: 2, prize: 'pearl', name: ['Elephant Island!', 'Wyspa Słonia!'], prizeName: ['A pearl in a shell!', 'Perła w muszli!'] },
  { id: 'hut', steps: 5, keys: 3, prize: 'compass', name: ['Little House Island!', 'Wyspa z Domkiem!'], prizeName: ['A compass! It shows the way!', 'Kompas! Pokazuje drogę!'] },
  { id: 'flower', steps: 6, keys: 3, prize: 'ring', name: ['Flower Island!', 'Wyspa Kwiatów!'], prizeName: ['A ring with a blue stone!', 'Pierścionek z niebieskim kamieniem!'] },
  { id: 'cave', steps: 8, keys: 4, prize: 'telescope', name: ['Cave Island!', 'Wyspa z Jaskinią!'], prizeName: ['A telescope! Now you can see far away!', 'Luneta! Teraz widać bardzo daleko!'] },
  { id: 'volcano', steps: 10, keys: 4, prize: 'banana', name: ['Volcano Island!', 'Wyspa z Wulkanem!'], prizeName: ['A golden banana!', 'Złoty banan!'] },
];
export const KEYS: { id: KeyShape; ask: Pair }[] = [
  { id: 'heart', ask: ['Find the key with a heart!', 'Znajdź klucz z sercem!'] },
  { id: 'star', ask: ['Find the key with a star!', 'Znajdź klucz z gwiazdką!'] },
  { id: 'moon', ask: ['Find the key with a moon!', 'Znajdź klucz z księżycem!'] },
  { id: 'flower', ask: ['Find the key with a flower!', 'Znajdź klucz z kwiatkiem!'] },
];
const PIRATE_PHRASES: Record<string, Pair> = {
  pr_title: ['Pirates!', 'Piraci!'],
  pr_sail: ['Where shall we sail?', 'Dokąd płyniemy?'],
  pr_steps: ['Follow the footprints!', 'Idź po śladach!'],
  pr_dig: ['Dig here! What is under the sand?', 'Kop tutaj! Co jest pod piaskiem?'],
  pr_no: ['Not this key. Try another one!', 'To nie ten klucz. Spróbuj inny!'],
  pr_open: ['Tap the chest!', 'Dotknij skrzyni!'],
  pr_found: ['You found the treasure!', 'Znalazłaś skarb!'],
  pr_all: ['You found all the treasure, Captain!', 'Znalazłaś wszystkie skarby, pani kapitan!'],
  pr_thanks: ['The monkey says thank you!', 'Małpka mówi: dziękuję!'],
  pr_count: ['You count like a real pirate!', 'Liczysz jak prawdziwa piratka!'],
};
/** The most coins the monkey ever asks for. */
export const COINS = 10;
export function pirateClips(numEn: readonly string[], numPl: readonly string[]): Record<string, Pair> {
  const c: Record<string, Pair> = { ...PIRATE_PHRASES };
  for (const i of ISLES) { c['pr_i_' + i.id] = i.name; c['pr_t_' + i.prize] = i.prizeName; }
  for (const k of KEYS) c['pr_k_' + k.id] = k.ask;
  for (let n = 2; n <= COINS; n++) c['pr_c_' + n] = [`Give the monkey ${numEn[n]} coins!`, `Daj małpce ${n === 2 ? 'dwie' : numPl[n]} ${n < 5 ? 'monety' : 'monet'}!`];
  return c;
}

/* ---------- The ocean ---------- */
/** zone: 0 near the sunshine, 1 the blue water, 2 the dark bottom. x, y: where it lives, in parts of its zone. size in vmin. */
export interface Fish { id: string; zone: 0 | 1 | 2; x: number; y: number; size: number; name: Pair; where: Pair; fact: Pair }
export const FISH: Fish[] = [
  { id: 'clown', zone: 0, x: 0.22, y: 0.44, size: 20, name: ['A clownfish!', 'Błazenek!'], where: ['Where is the clownfish?', 'Gdzie jest błazenek?'], fact: ['The clownfish lives in a sea anemone!', 'Błazenek mieszka w ukwiale!'] },
  { id: 'turtle', zone: 0, x: 0.74, y: 0.52, size: 28, name: ['A sea turtle!', 'Żółw morski!'], where: ['Where is the sea turtle?', 'Gdzie jest żółw morski?'], fact: ['The sea turtle swims up to breathe air!', 'Żółw morski wypływa na górę, żeby oddychać!'] },
  { id: 'seahorse', zone: 0, x: 0.36, y: 0.82, size: 21, name: ['A seahorse!', 'Konik morski!'], where: ['Where is the seahorse?', 'Gdzie jest konik morski?'], fact: ['The seahorse dad carries the babies in his pouch!', 'Tata konik morski nosi dzieci w torbie na brzuchu!'] },
  { id: 'sword', zone: 1, x: 0.68, y: 0.22, size: 31, name: ['A swordfish!', 'Miecznik!'], where: ['Where is the swordfish?', 'Gdzie jest miecznik?'], fact: ['The swordfish has a nose like a long sword!', 'Miecznik ma nos jak długi miecz!'] },
  { id: 'whale', zone: 1, x: 0.36, y: 0.52, size: 42, name: ['A sperm whale!', 'Kaszalot!'], where: ['Where is the sperm whale?', 'Gdzie jest kaszalot?'], fact: ['The sperm whale dives very deep to catch squid!', 'Kaszalot nurkuje bardzo głęboko i poluje na kałamarnice!'] },
  { id: 'jelly', zone: 1, x: 0.74, y: 0.8, size: 25, name: ['A jellyfish!', 'Meduza!'], where: ['Where is the jellyfish?', 'Gdzie jest meduza?'], fact: ['The jellyfish has no bones and no brain!', 'Meduza nie ma kości ani mózgu!'] },
  { id: 'angler', zone: 2, x: 0.26, y: 0.2, size: 25, name: ['An anglerfish!', 'Żabnica!'], where: ['Where is the anglerfish?', 'Gdzie jest żabnica?'], fact: ['The anglerfish has her own little lamp!', 'Żabnica ma własną lampkę!'] },
  { id: 'squid', zone: 2, x: 0.7, y: 0.42, size: 36, name: ['A giant squid!', 'Kałamarnica olbrzymia!'], where: ['Where is the giant squid?', 'Gdzie jest kałamarnica olbrzymia?'], fact: ['The giant squid has eyes as big as a ball!', 'Kałamarnica olbrzymia ma oczy wielkie jak piłka!'] },
  { id: 'dumbo', zone: 2, x: 0.34, y: 0.68, size: 24, name: ['A dumbo octopus!', 'Ośmiornica Dumbo!'], where: ['Where is the dumbo octopus?', 'Gdzie jest ośmiornica Dumbo?'], fact: ['The dumbo octopus flaps its fins like big ears!', 'Ośmiornica Dumbo macha płetwami jak wielkimi uszami!'] },
];
export const RUBBISH = ['bottle', 'can', 'bag', 'tyre', 'boot'] as const;
const OCEAN_PHRASES: Record<string, Pair> = {
  se_title: ['Under the sea!', 'Pod wodą!'],
  se_dive: ['Steer the submarine! Who lives here?', 'Steruj łodzią podwodną! Kto tu mieszka?'],
  se_blue: ['Down we go, into the blue water!', 'Płyniemy w dół, w granatową wodę!'],
  se_deep: ['It is dark here. Turn on the lamp!', 'Tu jest ciemno. Włączamy lampę!'],
  se_found: ['You have a new friend under the sea!', 'Masz nowego przyjaciela pod wodą!'],
  se_all: ['You know all the sea animals!', 'Znasz już wszystkie morskie zwierzęta!'],
  se_clean: ['Put the rubbish in the net!', 'Wrzuć śmieci do siatki!'],
  se_thanks: ['The sea is clean! The fish say thank you!', 'Morze jest czyste! Rybki dziękują!'],
  se_know: ['You know so much about the sea!', 'Dużo wiesz o morzu!'],
};
export function oceanClips(): Record<string, Pair> {
  const c: Record<string, Pair> = { ...OCEAN_PHRASES };
  for (const f of FISH) { c['se_n_' + f.id] = f.name; c['se_w_' + f.id] = f.where; c['se_f_' + f.id] = f.fact; }
  return c;
}