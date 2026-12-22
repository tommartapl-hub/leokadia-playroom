/* Swimming: the five pool games, their badges and every line they say, in English and Polish. Pure data, so the voice pipeline
   and the content check can read it. Polish to be checked by Marta before the family voices are generated.
   The badges are our own; the app never says it teaches real swimming or water safety. */
type Pair = readonly [en: string, pl: string];

export type SwimId = 'kick' | 'bubbles' | 'ring' | 'star' | 'jump';
/** size: how much there is to do for badge 1, 2 and 3 (metres, bubbles, rings, seconds, bounces). */
export interface SwimGame { id: SwimId; pic: string; size: [number, number, number]; name: Pair; go: Pair; badge: Pair }
export const SWIM_GAMES: SwimGame[] = [
  { id: 'jump', pic: 'leo-jump', size: [3, 5, 10], name: ['Jump in!', 'Skok do wody!'], go: ['Tap and count, then jump!', 'Dotykaj i licz, a potem hop!'], badge: ['Your splash badge!', 'Odznaka za wielki plusk!'] },
  { id: 'bubbles', pic: 'leo-bubbles', size: [3, 5, 7], name: ['Blow bubbles!', 'Puszczamy bąbelki!'], go: ['Press, hold, and let go!', 'Naciśnij, przytrzymaj i puść!'], badge: ['Your bubble badge!', 'Odznaka za bąbelki!'] },
  { id: 'kick', pic: 'leo-kick', size: [5, 10, 25], name: ['Kick to the flag!', 'Płyniemy do chorągiewki!'], go: ['Tap, tap, tap! Kick your legs!', 'Dotykaj szybko! Machaj nogami!'], badge: ['Your swimming badge!', 'Odznaka za pływanie!'] },
  { id: 'star', pic: 'leo-star', size: [3, 5, 10], name: ['Float like a starfish!', 'Leżymy jak rozgwiazda!'], go: ['Shh! Hold your finger still!', 'Ciii! Przytrzymaj palec!'], badge: ['Your starfish badge!', 'Odznaka rozgwiazdy!'] },
  { id: 'ring', pic: 'ring-red', size: [2, 4, 6], name: ['Dive for the ring!', 'Nurkujemy po kółko!'], go: ['Look under the water!', 'Zobacz, co jest pod wodą!'], badge: ['Your diving badge!', 'Odznaka nurka!'] },
];
export const RINGS: { id: string; en: string; pl: string }[] = [
  { id: 'red', en: 'red', pl: 'czerwone' }, { id: 'yellow', en: 'yellow', pl: 'żółte' }, { id: 'blue', en: 'blue', pl: 'niebieskie' }, { id: 'green', en: 'green', pl: 'zielone' },
];

export const SWIM_PHRASES: Record<string, Pair> = {
  sw_title: ['Swimming!', 'Pływamy!'],
  sw_choose: ['What shall we do in the pool?', 'Co robimy na basenie?'],
  sw_jump: ['Jump!', 'Hop!'],
  sw_splash: ['What a splash!', 'Ale plusk!'],
  sw_longer: ['Hold it a little longer!', 'Przytrzymaj troszkę dłużej!'],
  sw_flag: ['You reached the flag!', 'Jesteś przy chorągiewce!'],
  sw_shh: ['Shh… nice and calm!', 'Ciii… spokojnie!'],
  sw_got: ['You got it!', 'Masz je!'],
  sw_m_5: ['Five metres!', 'Pięć metrów!'], sw_m_10: ['Ten metres!', 'Dziesięć metrów!'], sw_m_25: ['Twenty-five metres!', 'Dwadzieścia pięć metrów!'],
};
export function swimClips(): Record<string, Pair> {
  const c: Record<string, Pair> = { ...SWIM_PHRASES };
  for (const g of SWIM_GAMES) { c['sw_n_' + g.id] = g.name; c['sw_go_' + g.id] = g.go; c['sw_b_' + g.id] = g.badge; }
  for (const r of RINGS) c['sw_ring_' + r.id] = [`Get the ${r.en} ring!`, `Złap ${r.pl} kółko!`];
  return c;
}
