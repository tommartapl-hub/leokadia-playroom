/* Puzzles: jigsaws made from the app's own paintings, shadows to match, and what comes next. Pure data.
   Polish to be checked by Marta before the family voices are made. */
type Pair = readonly [en: string, pl: string];

/** Someone in a jigsaw: picture, middle across, feet, height; the jigsaw is 1200 wide and 900 high. */
export type Guest = [pic: string, x: number, y: number, h: number];
/** Jigsaws: a painting with friends in it, so that every piece has something to look for. */
export const JIGSAWS: { scene: string; who: Guest[] }[] = [
  { scene: 'screens/count-farm', who: [['animals/horse', 270, 800, 430], ['animals/cow', 930, 800, 400], ['animals/chicken', 600, 860, 240]] },
  { scene: 'screens/bubbles-sea', who: [['stickers/dolphin', 330, 420, 330], ['stickers/octopus', 880, 800, 400], ['toy/crab', 420, 860, 210], ['count/fish', 880, 300, 170]] },
  { scene: 'screens/food-picnic', who: [['cast/bear-wave', 250, 860, 470], ['stickers/fox', 940, 860, 380], ['stickers/cake', 600, 560, 230]] },
  { scene: 'space/launch', who: [['space/rocket', 300, 640, 480], ['space/moon', 950, 330, 230], ['space/dog', 890, 850, 330], ['space/star', 620, 230, 120]] },
  { scene: 'screens/words-meadow', who: [['stickers/unicorn', 330, 840, 470], ['animals/sheep', 900, 850, 330], ['count/butterfly', 700, 330, 170], ['count/bee', 1040, 330, 130]] },
  { scene: 'swim/pool', who: [['swim/hippo', 320, 760, 340], ['swim/duck', 860, 820, 270], ['swim/frog', 660, 520, 200]] },
  { scene: 'screens/train-valley', who: [['stickers/longdino', 300, 640, 480], ['animals/dog', 960, 870, 300], ['vehicles/plane', 870, 270, 200]] },
  { scene: 'screens/home-room', who: [['size/elephant', 340, 850, 420], ['size/teddy', 820, 870, 300], ['count/balloon', 1050, 480, 260]] },
  { scene: 'screens/colours-town', who: [['vehicles/bus', 370, 860, 330], ['vehicles/fire', 900, 870, 290], ['vehicles/heli', 640, 270, 190]] },
  { scene: 'screens/size-hill', who: [['stickers/giraffe', 300, 840, 560], ['stickers/zebra', 850, 850, 360], ['stickers/sun', 1010, 280, 220]] },
];
/** Pieces across and down for each level. */
export const CUTS: [number, number][] = [[2, 1], [2, 2], [3, 2], [3, 3], [4, 3]];

/** Things with an outline she can recognise. The groups keep look-alike outlines apart until she is good at it. */
export const SHADOWS: string[][] = [
  ['animals/duck', 'animals/cat', 'animals/horse', 'animals/frog', 'animals/owl', 'animals/pig'], ['vehicles/plane', 'vehicles/tractor', 'vehicles/boat', 'vehicles/heli', 'vehicles/bus'],
  ['count/butterfly', 'count/star', 'count/apple', 'count/balloon', 'count/fish'], ['space/rocket', 'space/saturn', 'space/telescope', 'space/umbrella'],
  ['stickers/giraffe', 'stickers/penguin', 'stickers/snail', 'stickers/octopus', 'stickers/flamingo', 'stickers/turtle'], ['cook/pot', 'cook/basket', 'cook/pear', 'cook/grapes', 'cook/mushroom'],
];
/** Pictures for "what comes next", in groups of one colour: a pattern never takes two from the same group. */
export const BEADS: string[][] = [['count/apple', 'count/strawberry', 'count/balloon'], ['count/star', 'count/duckling'], ['animals/frog', 'stickers/turtle'], ['stickers/octopus', 'cook/grapes'], ['count/fish', 'count/butterfly'], ['animals/cat', 'size/elephant']];
/** Patterns by level, as letters: A B A B ? */
export const PATTERNS: string[][] = [['ABAB'], ['ABAB', 'ABABA'], ['AABBAA', 'ABAB'], ['ABCABC', 'AABAA'], ['ABBABB', 'ABCABCA', 'AABAAB']];
/** What comes after a pattern: the shortest repeating bit, carried on. */
export function nextIn(p: string): string {
  for (let n = 1; n < p.length; n++) if ([...p].every((c, i) => c === p[i % n]) && n < p.length) return p[p.length % n];
  return p[0];
}

export const PUZZLE_PHRASES: Record<string, Pair> = {
  pz_title: ['Puzzles!', 'Układanki!'],
  pz_pick: ['Choose a puzzle!', 'Wybierz układankę!'],
  pz_jigsaw: ['Put the picture together!', 'Ułóż obrazek!'],
  pz_done: ['What a beautiful picture!', 'Jaki piękny obrazek!'],
  pz_shadow: ['Whose shadow is it?', 'Czyj to cień?'],
  pz_next: ['What comes next?', 'Co będzie dalej?'],
};
export const puzzleClips = (): Record<string, Pair> => ({ ...PUZZLE_PHRASES });
