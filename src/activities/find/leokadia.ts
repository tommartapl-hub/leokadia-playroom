/* Leokadia as she appears in every Find Leokadia scene: blonde bunches with red bows, a yellow raincoat,
   red wellies and her teddy under one arm, plus one small themed accessory per page.
   Lookalikes share all of that except one obvious difference. */
import { INK, OUT as O, balloon, person, type PersonSpec } from './art';

const BLONDE = '#f2cf62', COAT = '#ffd21f', RED = '#e5302f';
export const teddy = (c = '#b8794a') => `<g transform="translate(-1 2)"><ellipse cx="0" cy="-3" rx="3.6" ry="4.2" fill="${c}" ${O}/><circle cx="0" cy="-9" r="3.2" fill="${c}" ${O}/><circle cx="-2.6" cy="-11.4" r="1.3" fill="${c}" ${O}/><circle cx="2.6" cy="-11.4" r="1.3" fill="${c}" ${O}/><circle cx="0" cy="-8.2" r="1.2" fill="#f1d2b0"/><circle cx="-1.1" cy="-9.8" r=".45" fill="${INK}"/><circle cx="1.1" cy="-9.8" r=".45" fill="${INK}"/></g>`;

export type Diff = 'none' | 'boots' | 'coat' | 'noteddy' | 'hair' | 'bows';
export function leokadiaFigure(accessory: Partial<PersonSpec> = {}, diff: Diff = 'none', pose: PersonSpec['pose'] = 'wave') {
  const spec: PersonSpec = {
    kid: true, pose, skin: '#fbe0cb', hair: diff === 'hair' ? '#6e4424' : BLONDE, hairStyle: 'bunches', bows: diff === 'bows' ? '#3fa7f5' : RED,
    top: diff === 'coat' ? '#7bd389' : COAT, coat: true, bottom: '#3fa7f5', shoes: diff === 'boots' ? '#2d6cdf' : RED, socks: diff === 'boots' ? '#2d6cdf' : RED,
    face: 'grin', holdL: diff === 'noteddy' ? balloon('#ff5a5f', 16) : teddy(), ...accessory,
  };
  return person(spec);
}
