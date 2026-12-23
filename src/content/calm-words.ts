/* The quiet corner. Few words, said softly. Pure data. Polish to be checked by Marta before the family voices are made. */
type Pair = readonly [en: string, pl: string];
export const CALM_PHRASES: Record<string, Pair> = {
  cc_title: ['Quiet corner', 'Cichy kącik'],
  cc_pick: ['Let’s have a quiet moment.', 'Odpocznijmy chwilę.'],
  cc_cloud: ['Breathe with the cloud.', 'Oddychaj razem z chmurką.'],
  cc_in: ['Breathe in…', 'Wdech…'],
  cc_out: ['And out…', 'I wydech…'],
  cc_jar: ['Shake the jar and watch it settle.', 'Potrząśnij słoikiem i popatrz.'],
  cc_fly: ['Touch the fireflies.', 'Dotknij świetlików.'],
};
export const calmClips = (): Record<string, Pair> => ({ ...CALM_PHRASES });
