/* Football: every line it says, in English and Polish. Pure data, so the voice pipeline and the content check can read it.
   Polish to be checked by Marta before the family voices are generated (docs/FOOTBALL_POLISH_FOR_MARTA.md). */
type Pair = readonly [en: string, pl: string];

export const FOOTBALL_PHRASES: Record<string, Pair> = {
  fb_title: ['Football!', 'Piłka nożna!'],
  fb_kick: ['Kick the ball!', 'Kopnij piłkę!'],
  fb_goal: ['Goal!', 'Gol!'],
  fb_almost: ['Nearly! Again!', 'Prawie! Jeszcze raz!'],
  fb_saved: ['The stork has got it!', 'Bocian ma piłkę!'],
  fb_oops: ['Oops! Silly ball!', 'Ojej! Niesforna piłka!'],
  fb_small: ['Look, a small goal!', 'Popatrz, mała bramka!'],
  fb_keeper: ['Here comes the goalkeeper!', 'Idzie bramkarz!'],
  fb_targets: ['Hit the target!', 'Traf w tarczę!'],
  fb_team: ['Great team!', 'Świetna drużyna!'],
  fb_trophy: ['You won the trophy!', 'Masz puchar!'],
  fb_fast: ['So fast!', 'Ale szybko!'],
  fb_slow: ['Nice and slow!', 'Powolutku!'],
  fb_left: ['Kick it to the left!', 'Kopnij w lewo!'],
  fb_right: ['Kick it to the right!', 'Kopnij w prawo!'],
  fb_high: ['Kick it high!', 'Kopnij wysoko!'],
  fb_low: ['Kick it low!', 'Kopnij nisko!'],
  fb_big: ['Hit the big target!', 'Traf w dużą tarczę!'],
  fb_little: ['Hit the small target!', 'Traf w małą tarczę!'],
};
/* Feminine accusative, for "Traf w … tarczę!" */
const COLOUR_PL: Record<string, string> = { red: 'czerwoną', blue: 'niebieską', green: 'zieloną', yellow: 'żółtą', purple: 'fioletową', orange: 'pomarańczową', pink: 'różową' };

/** "dwa gole" but "pięć goli": 2 to 4 take the plural, 5 to 21 the genitive plural. */
export const golePl = (n: number) => n === 1 ? 'gola' : n < 5 ? 'gole' : 'goli';

export function footballClips(numEn: readonly string[], numPl: readonly string[]): Record<string, Pair> {
  const c: Record<string, Pair> = { ...FOOTBALL_PHRASES };
  for (const [id, pl] of Object.entries(COLOUR_PL)) c[`fb_c_${id}`] = [`Hit the ${id} target!`, `Traf w ${pl} tarczę!`];
  for (let i = 1; i <= 20; i++) c[`fb_n_${i}`] = [`Hit number ${numEn[i]}!`, `Traf w numer ${numPl[i]}!`];
  for (let i = 3; i <= 10; i++) c[`fb_goals_${i}`] = [`Kick ${numEn[i]} goals!`, `Strzel ${numPl[i]} ${golePl(i)}!`];
  return c;
}
/** Lines that may not have a recorded clip yet; the device's own voice speaks them until they do. */
export const isFootballKey = (k: string) => k.startsWith('fb_');
