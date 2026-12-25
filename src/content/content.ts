/* Single source of truth for every word the app speaks or shows (ported from voice/content.py).
   The voice pipeline reads the export of allClips() (scripts/export-lines.ts), so edit words here only.
   Keep this file free of non-erasable TS syntax, and import only plain data files with a .ts extension: Node runs it directly. */
import { findClips } from './find-words.ts';
import { cookClips } from './cook-words.ts';
import { eggClips } from './egg-words.ts';
import { footballClips } from './football-words.ts';
import { swimClips } from './swim-words.ts';
import { spaceClips } from './space-words.ts';
import { dinoClips } from './dino-words.ts';
import { gemClips } from './gem-words.ts';
import { kindClips } from './kind-words.ts';
import { oceanClips, pirateClips } from './sea-words.ts';
import { abcClips } from './abc-words.ts';
import { puzzleClips } from './puzzle-words.ts';
import { musicClips } from './music-words.ts';
import { storyClips } from './story-words.ts';
import { calmClips } from './calm-words.ts';
import { phraseClips } from './phrase-words.ts';
import { thinkClips } from './think-words.ts';
import { encykClips } from './encyk/index.ts';

export type Pair = readonly [en: string, pl: string];

export const NUM_EN = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
export const NUM_PL = ['', 'jeden', 'dwa', 'trzy', 'cztery', 'pięć', 'sześć', 'siedem', 'osiem', 'dziewięć',
  'dziesięć', 'jedenaście', 'dwanaście', 'trzynaście', 'czternaście', 'piętnaście', 'szesnaście', 'siedemnaście',
  'osiemnaście', 'dziewiętnaście', 'dwadzieścia'];
/* Genitive, for "Policz do …" */
export const NUM_PL_GEN = ['', 'jednego', 'dwóch', 'trzech', 'czterech', 'pięciu', 'sześciu', 'siedmiu', 'ośmiu', 'dziewięciu',
  'dziesięciu', 'jedenastu', 'dwunastu', 'trzynastu', 'czternastu', 'piętnastu', 'szesnastu', 'siedemnastu',
  'osiemnastu', 'dziewiętnastu', 'dwudziestu'];

export interface Animal { id: string; art: string; en: string; pl: string; soundEn: string; soundPl: string }
export const ANIMALS: Animal[] = ([
  ['dog', 'animals/dog', 'Dog', 'Pies', 'Woof woof!', 'Hau hau!'],
  ['cat', 'animals/cat', 'Cat', 'Kot', 'Meow!', 'Miau!'],
  ['cow', 'animals/cow', 'Cow', 'Krowa', 'Moo!', 'Muuu!'],
  ['duck', 'animals/duck', 'Duck', 'Kaczka', 'Quack quack!', 'Kwa kwa!'],
  ['pig', 'animals/pig', 'Pig', 'Świnka', 'Oink oink!', 'Chrum chrum!'],
  ['sheep', 'animals/sheep', 'Sheep', 'Owca', 'Baa baa!', 'Beee!'],
  ['frog', 'animals/frog', 'Frog', 'Żaba', 'Ribbit!', 'Kum kum!'],
  ['horse', 'animals/horse', 'Horse', 'Koń', 'Neigh!', 'Iihaha!'],
  ['chicken', 'animals/chicken', 'Chicken', 'Kura', 'Cluck cluck!', 'Ko ko ko!'],
  ['owl', 'animals/owl', 'Owl', 'Sowa', 'Twit twoo!', 'Hu hu!'],
] as const).map(([id, art, en, pl, soundEn, soundPl]) => ({ id, art, en, pl, soundEn, soundPl }));

export interface Colour { id: string; hex: string; en: string; pl: string; plPlural: string }
export const COLOURS: Colour[] = ([
  ['red', '#ff3b5c', 'red', 'czerwony', 'czerwone'],
  ['blue', '#2f7bff', 'blue', 'niebieski', 'niebieskie'],
  ['green', '#2fbf4a', 'green', 'zielony', 'zielone'],
  ['yellow', '#ffd21f', 'yellow', 'żółty', 'żółte'],
  ['purple', '#9b4dff', 'purple', 'fioletowy', 'fioletowe'],
  ['orange', '#ff8a1f', 'orange', 'pomarańczowy', 'pomarańczowe'],
  ['pink', '#ff6fcf', 'pink', 'różowy', 'różowe'],
] as const).map(([id, hex, en, pl, plPlural]) => ({ id, hex, en, pl, plPlural }));

/* id, en, pl (for "Gdzie jest …?"), pl (name, capitalised) */
export interface Shape { id: string; en: string; pl: string; plName: string }
export const SHAPES: Shape[] = ([
  ['circle', 'circle', 'koło', 'Koło'],
  ['square', 'square', 'kwadrat', 'Kwadrat'],
  ['triangle', 'triangle', 'trójkąt', 'Trójkąt'],
  ['star', 'star', 'gwiazdka', 'Gwiazdka'],
  ['heart', 'heart', 'serce', 'Serce'],
  ['moon', 'moon', 'księżyc', 'Księżyc'],
] as const).map(([id, en, pl, plName]) => ({ id, en, pl, plName }));

/* Things to count: id, picture code */
export const CRITTERS: [string, string][] = [['chick', 'count/chick'], ['ladybird', 'count/ladybird'], ['fish', 'count/fish'], ['apple', 'count/apple'],
  ['strawberry', 'count/strawberry'], ['bee', 'count/bee'], ['butterfly', 'count/butterfly'], ['duckling', 'count/duckling'], ['star', 'count/star'], ['balloon', 'count/balloon']];

export const PRAISE: Pair[] = [['Well done!', 'Brawo!'], ['Great job!', 'Świetnie!'], ['Yes!', 'Tak!'],
  ['Amazing!', 'Wspaniale!'], ['Brilliant!', 'Super!'], ['Perfect!', 'Doskonale!']];

export const PHRASES: Record<string, Pair> = {
  hello: ["Hello Leokadia! Let's play!", 'Cześć, Leokadio! Bawimy się!'],
  home: ['Home!', 'Do domu!'],
  t_count: ["Let's count!", 'Liczymy!'],
  t_find: ['Find the number!', 'Znajdź liczbę!'],
  t_howmany: ['How many?', 'Ile jest?'],
  t_animals: ['Animals!', 'Zwierzęta!'],
  t_colours: ['Colours!', 'Kolory!'],
  t_shapes: ['Shapes!', 'Kształty!'],
  t_stickers: ['My stickers!', 'Moje naklejki!'],
  tapcount: ['Tap to count!', 'Dotknij i licz!'],
  tryagain: ['Try again!', 'Spróbuj jeszcze raz!'],
  sticker: ['You got a sticker!', 'Masz naklejkę!'],
  break: ['Time for a little break. Bye bye!', 'Czas na małą przerwę. Pa pa!'],
  fivestars: ['Five stars!', 'Pięć gwiazdek!'],
  fiveballoons: ['Five balloons!', 'Pięć balonów!'],
  count10: ['Ten! Well done!', 'Dziesięć! Brawo!'],
  count20: ['Twenty! Well done!', 'Dwadzieścia! Brawo!'],
  listen: ['Listen!', 'Posłuchaj!'],
  whereis: ['Where is it?', 'Gdzie jest?'],
  tab_numbers: ['Numbers!', 'Liczby!'], tab_words: ['Words!', 'Słowa!'],
  tab_art: ['Colours and shapes!', 'Kolory i kształty!'], tab_family: ['My family!', 'Moja rodzina!'],
  t_train: ['Number train!', 'Pociąg z liczbami!'], train_go: ['All aboard! Choo choo!', 'Wsiadamy! Ciuch ciuch!'],
  t_bubbles: ['Pop in order!', 'Po kolei!'], bubbles_go: ['Pop the bubbles in order!', 'Przebijaj bańki po kolei!'],
  t_body: ['My face!', 'Moja buzia!'], t_vehicles: ['Vehicles!', 'Pojazdy!'],
  t_food: ['Feeding time!', 'Karmimy!'], yum: ['Yum yum!', 'Mniam mniam!'],
  t_opposites: ['Big and small!', 'Duży i mały!'], which_big: ['Which one is big?', 'Który jest duży?'],
  which_small: ['Which one is small?', 'Który jest mały?'], big: ['Big!', 'Duży!'], small: ['Small!', 'Mały!'],
  t_paint: ["Let's paint!", 'Malujemy!'], paint_go: ['Pick a colour and paint!', 'Wybierz kolor i maluj!'],
  c_rainbow: ['Rainbow!', 'Tęcza!'],
  t_memory: ['Find the pairs!', 'Znajdź pary!'], memory_go: ['Find two the same!', 'Znajdź dwa takie same!'],
  match: ['A pair!', 'Para!'],
  t_family: ["Who's this?", 'Kto to jest?'],
};

/* id, picture, en, pl, sound en, sound pl, pl for "Gdzie jest …?" */
export interface Vehicle { id: string; art: string; en: string; pl: string; soundEn: string; soundPl: string; plWhere: string }
export const VEHICLES: Vehicle[] = ([
  ['car', 'vehicles/car', 'Car', 'Autko', 'Beep beep!', 'Brum brum!', 'autko'],
  ['train', 'vehicles/train', 'Train', 'Pociąg', 'Choo choo!', 'Ciuch ciuch!', 'pociąg'],
  ['plane', 'vehicles/plane', 'Plane', 'Samolot', 'Zoom!', 'Wziuuum!', 'samolot'],
  ['boat', 'vehicles/boat', 'Boat', 'Łódka', 'Toot toot!', 'Tu tu!', 'łódka'],
  ['bus', 'vehicles/bus', 'Bus', 'Autobus', 'Ding ding!', 'Dzyń dzyń!', 'autobus'],
  ['fire', 'vehicles/fire', 'Fire engine', 'Wóz strażacki', 'Nee naw!', 'Ijo ijo!', 'wóz strażacki'],
  ['tractor', 'vehicles/tractor', 'Tractor', 'Traktor', 'Chug chug!', 'Pyr pyr!', 'traktor'],
  ['heli', 'vehicles/heli', 'Helicopter', 'Helikopter', 'Whirr!', 'Wrrrr!', 'helikopter'],
] as const).map(([id, art, en, pl, soundEn, soundPl, plWhere]) => ({ id, art, en, pl, soundEn, soundPl, plWhere }));

export interface Feed { id: string; art: string; food: string; foodArt: string; promptEn: string; promptPl: string; foodEn: string; foodPl: string }
export const FEED: Feed[] = ([
  ['bunny', 'food/bunny', 'carrot', 'food/carrot', 'Feed the bunny a carrot!', 'Nakarm króliczka marchewką!', 'Carrot!', 'Marchewka!'],
  ['monkey', 'food/monkey', 'banana', 'food/banana', 'Feed the monkey a banana!', 'Nakarm małpkę bananem!', 'Banana!', 'Banan!'],
  ['mouse', 'food/mouse', 'cheese', 'food/cheese', 'Feed the mouse some cheese!', 'Nakarm myszkę serem!', 'Cheese!', 'Ser!'],
  ['bear', 'food/bear', 'honey', 'food/honey', 'Feed the bear some honey!', 'Nakarm misia miodem!', 'Honey!', 'Miód!'],
  ['puppy', 'food/puppy', 'bone', 'food/bone', 'Feed the puppy a bone!', 'Nakarm pieska kostką!', 'Bone!', 'Kostka!'],
] as const).map(([id, art, food, foodArt, promptEn, promptPl, foodEn, foodPl]) => ({ id, art, food, foodArt, promptEn, promptPl, foodEn, foodPl }));

export interface BodyPart { id: string; en: string; pl: string; qEn: string; qPl: string }
export const BODY: BodyPart[] = ([
  ['nose', 'Nose!', 'Nos!', 'Where is the nose?', 'Gdzie jest nos?'],
  ['eyes', 'Eyes!', 'Oczy!', 'Where are the eyes?', 'Gdzie są oczy?'],
  ['mouth', 'Mouth!', 'Buzia!', 'Where is the mouth?', 'Gdzie jest buzia?'],
  ['ears', 'Ears!', 'Uszy!', 'Where are the ears?', 'Gdzie są uszy?'],
  ['hair', 'Hair!', 'Włosy!', 'Where is the hair?', 'Gdzie są włosy?'],
] as const).map(([id, en, pl, qEn, qPl]) => ({ id, en, pl, qEn, qPl }));

/* Opposites use masculine nouns so "Który jest duży?" is always right. */
export const BIGSMALL = ['size/elephant', 'size/teddy', 'size/dog', 'size/cat', 'size/lion'];

export interface FamilyRole { id: string; en: string; pl: string }
export const FAMILY: FamilyRole[] = ([
  ['mama', 'Mummy!', 'Mama!'], ['tata', 'Daddy!', 'Tata!'], ['babcia', 'Grandma!', 'Babcia!'],
  ['dziadek', 'Grandad!', 'Dziadek!'], ['brother', 'Brother!', 'Brat!'], ['sister', 'Sister!', 'Siostra!'],
  ['me', "It's you, Leokadia!", 'To ty, Leokadio!'],
] as const).map(([id, en, pl]) => ({ id, en, pl }));

export const STICKERS = ['star', 'heart', 'rainbow', 'unicorn', 'dolphin', 'fox', 'panda', 'lion', 'penguin', 'turtle', 'snail', 'sunflower',
  'rocket', 'icecream', 'cupcake', 'crown', 'longdino', 'trex', 'octopus', 'whale', 'parrot', 'flamingo', 'koala', 'tiger', 'giraffe', 'zebra',
  'clover', 'lollipop', 'cake', 'present', 'sun', 'carousel'].map(s => 'stickers/' + s);

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** key -> [english, polish]. Same keys and texts as the Python version, so existing clips stay valid. */
export function allClips(): Record<string, Pair> {
  const c: Record<string, Pair> = { ...PHRASES };
  for (let i = 1; i <= 20; i++) {
    c[`n${i}`] = [cap(NUM_EN[i]) + '!', cap(NUM_PL[i]) + '!'];
    c[`find${i}`] = [`Find ${NUM_EN[i]}!`, `Znajdź ${NUM_PL[i]}!`];
    c[`thats${i}`] = [`That's ${NUM_EN[i]}.`, `To jest ${NUM_PL[i]}.`];
  }
  PRAISE.forEach((p, k) => { c[`praise${k}`] = p; });
  for (const a of ANIMALS) {
    c[`a_${a.id}`] = [`${a.en}! ${a.soundEn}`, `${a.pl}! ${a.soundPl}`];
    c[`where_${a.id}`] = [`Where is the ${a.en.toLowerCase()}?`, `Gdzie jest ${a.pl.toLowerCase()}?`];
  }
  for (const col of COLOURS) {
    c[`c_${col.id}`] = [cap(col.en) + '!', cap(col.pl) + '!'];
    c[`pop_${col.id}`] = [`Pop the ${col.en} balloons!`, `Przebij ${col.plPlural} balony!`];
  }
  for (const s of SHAPES) {
    c[`s_${s.id}`] = [cap(s.en) + '!', s.plName + '!'];
    c[`where_s_${s.id}`] = [`Where is the ${s.en}?`, `Gdzie jest ${s.pl}?`];
  }
  for (const a of ANIMALS) c[`an_${a.id}`] = [a.en + '!', a.pl + '!'];
  for (const v of VEHICLES) {
    c[`v_${v.id}`] = [`${v.en}! ${v.soundEn}`, `${v.pl}! ${v.soundPl}`];
    c[`where_v_${v.id}`] = [`Where is the ${v.en.toLowerCase()}?`, `Gdzie jest ${v.plWhere}?`];
  }
  for (const f of FEED) {
    c[`feed_${f.id}`] = [f.promptEn, f.promptPl];
    c[`f_${f.food}`] = [f.foodEn, f.foodPl];
  }
  for (const b of BODY) {
    c[`b_${b.id}`] = [b.en, b.pl];
    c[`where_b_${b.id}`] = [b.qEn, b.qPl];
  }
  for (let i = 3; i <= 20; i++) c[`countto${i}`] = [`Count to ${NUM_EN[i]}!`, `Policz do ${NUM_PL_GEN[i]}!`];
  for (const f of FAMILY) c[`fam_${f.id}`] = [f.en, f.pl];
  Object.assign(c, findClips(), footballClips(NUM_EN, NUM_PL), eggClips(), cookClips(), swimClips(), spaceClips(), dinoClips(), pirateClips(NUM_EN, NUM_PL), oceanClips(), gemClips(), kindClips(), abcClips(), puzzleClips(), musicClips(), storyClips(), calmClips(), phraseClips(), thinkClips(), encykClips());
  return c;
}
