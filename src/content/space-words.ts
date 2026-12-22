/* Space: the Sun, the Moon and the eight planets, four real star pictures, and every line they say, in English and Polish.
   Pure data, so the voice pipeline and the content check can read it. Polish to be checked by Marta before the family voices are made.
   Facts checked against NASA's Solar System pages (science.nasa.gov/solar-system). Sizes and distances are simplified; the order is right. */
type Pair = readonly [en: string, pl: string];

/** size: how big it is drawn (vmin). pull: how strongly it holds her, compared with Earth, so her jumps are the right height. */
export interface Stop { id: string; size: number; y: number; pull: number; ground?: string; funny: string; trick: 'spin' | 'hop' | 'sway' | 'sizzle' | 'roll'; name: Pair; go: Pair; fact: Pair }
export const STOPS: Stop[] = [
  { id: 'sun', size: 62, y: 50, pull: 0, funny: 'marshmallow', trick: 'sizzle', name: ['The Sun!', 'Słońce!'], go: ['Fly to the Sun!', 'Lecimy do Słońca!'], fact: ['The Sun is a star, and it is very, very hot!', 'Słońce to gwiazda. Jest bardzo, bardzo gorące!'] },
  { id: 'mercury', size: 19, y: 34, pull: 0.38, ground: 'ground-mercury', funny: 'sunhat', trick: 'sway', name: ['Mercury!', 'Merkury!'], go: ['Fly to Mercury!', 'Lecimy na Merkurego!'], fact: ['Mercury is the smallest planet!', 'Merkury to najmniejsza planeta!'] },
  { id: 'venus', size: 26, y: 64, pull: 0.91, ground: 'ground-venus', funny: 'egg', trick: 'sizzle', name: ['Venus!', 'Wenus!'], go: ['Fly to Venus!', 'Lecimy na Wenus!'], fact: ['Venus is the hottest planet!', 'Wenus to najgorętsza planeta!'] },
  { id: 'earth', size: 28, y: 42, pull: 1, funny: 'duck', trick: 'hop', name: ['Earth!', 'Ziemia!'], go: ['Fly to Earth!', 'Lecimy na Ziemię!'], fact: ['Earth is our home!', 'Ziemia to nasz dom!'] },
  { id: 'moon', size: 19, y: 70, pull: 0.17, ground: 'ground-moon', funny: 'dog', trick: 'hop', name: ['The Moon!', 'Księżyc!'], go: ['Fly to the Moon!', 'Lecimy na Księżyc!'], fact: ['On the Moon you can jump very high!', 'Na Księżycu skacze się bardzo wysoko!'] },
  { id: 'mars', size: 23, y: 36, pull: 0.38, ground: 'ground-mars', funny: 'robot', trick: 'roll', name: ['Mars!', 'Mars!'], go: ['Fly to Mars!', 'Lecimy na Marsa!'], fact: ['Mars is red, and robots drive on it!', 'Mars jest czerwony i jeżdżą po nim roboty!'] },
  { id: 'jupiter', size: 50, y: 56, pull: 2.5, funny: 'cow', trick: 'spin', name: ['Jupiter!', 'Jowisz!'], go: ['Fly to Jupiter!', 'Lecimy na Jowisza!'], fact: ['Jupiter is the biggest planet!', 'Jowisz to największa planeta!'] },
  { id: 'saturn', size: 46, y: 40, pull: 1.07, funny: 'hoop', trick: 'spin', name: ['Saturn!', 'Saturn!'], go: ['Fly to Saturn!', 'Lecimy na Saturna!'], fact: ['Saturn has beautiful rings!', 'Saturn ma piękne pierścienie!'] },
  { id: 'uranus', size: 33, y: 62, pull: 0.92, funny: 'penguin', trick: 'roll', name: ['Uranus!', 'Uran!'], go: ['Fly to Uranus!', 'Lecimy na Urana!'], fact: ['Uranus spins lying on its side!', 'Uran kręci się, leżąc na boku!'] },
  { id: 'neptune', size: 32, y: 40, pull: 1.15, funny: 'umbrella', trick: 'sway', name: ['Neptune!', 'Neptun!'], go: ['Fly to Neptune!', 'Lecimy na Neptuna!'], fact: ['Neptune is very, very windy!', 'Na Neptunie bardzo, bardzo wieje!'] },
];

/** Star pictures: real constellations, a little simplified so small fingers can reach every star. at: 0-100 across and down; from: which star each one joins to. */
export interface StarPic { id: string; at: [number, number][]; from: number[]; close?: [number, number]; pal?: string; name: Pair }
export const STAR_PICS: StarPic[] = [
  { id: 'cassiopeia', at: [[8, 24], [29, 70], [50, 40], [72, 76], [92, 26]], from: [0, 1, 2, 3, 4], name: ['Cassiopeia! It looks like a letter W!', 'Kasjopeja! Wygląda jak litera W!'] },
  { id: 'swan', at: [[50, 6], [50, 34], [50, 94], [10, 30], [90, 52]], from: [0, 1, 2, 2, 2], name: ['The Swan!', 'Łabędź!'] },
  { id: 'dipper', at: [[5, 44], [23, 24], [40, 32], [56, 40], [60, 68], [88, 74], [94, 42]], from: [0, 1, 2, 3, 4, 5, 6], close: [7, 4], name: ['The Big Dipper!', 'Wielki Wóz!'] },
  { id: 'lion', at: [[6, 14], [26, 10], [36, 32], [74, 32], [96, 58], [70, 66], [24, 76], [16, 50]], from: [0, 1, 2, 3, 4, 5, 6, 7], close: [8, 3], pal: 'size/lion', name: ['The Lion!', 'Lew!'] },
];

export const SPACE_PHRASES: Record<string, Pair> = {
  sp_title: ['Space!', 'Kosmos!'],
  sp_count: ['Tap the rocket and count down!', 'Dotykaj rakiety i odliczaj!'],
  sp_off: ['Blast off!', 'Start!'],
  sp_back: ['Tap the rocket to fly on!', 'Dotknij rakiety, lecimy dalej!'],
  sp_stamp: ['A stamp for your space passport!', 'Pieczątka do kosmicznego paszportu!'],
  sp_all: ['You have been everywhere in space!', 'Zwiedziłaś cały kosmos!'],
  sp_stars: ['Join the stars!', 'Połącz gwiazdy!'],
  sp_shine: ['What a beautiful star picture!', 'Jaki piękny obrazek z gwiazd!'],
};
export function spaceClips(): Record<string, Pair> {
  const c: Record<string, Pair> = { ...SPACE_PHRASES };
  for (const s of STOPS) { c['sp_n_' + s.id] = s.name; c['sp_go_' + s.id] = s.go; c['sp_f_' + s.id] = s.fact; }
  for (const s of STAR_PICS) c['sp_c_' + s.id] = s.name;
  return c;
}
