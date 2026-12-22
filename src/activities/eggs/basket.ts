/* The basket of earned eggs and the toys she owns. Rules:
   - only a real achievement earns an egg; an egg waits in the basket until it is opened, and is never lost
   - the toy is saved when it is finished, so an egg left half open (break time, Home button) is still in the basket
   - always a new toy until she has all of them; none is rarer than another. */
import { TOYS, type Toy } from '../../content/egg-words';
import { rnd } from '../../core/dom';
import { hasPics, pic } from '../../core/pictures';
import { ACTS, go } from '../../core/screens';
import { S, save } from '../../core/settings';

export const FOILS = ['flowers', 'stripes', 'stars', 'dots'];
export const EGG_PICS = ['egg/chocolate', 'egg/cracked', 'egg/half-top', 'egg/half-bottom', 'egg/capsule', ...FOILS.map(f => 'egg/foil-' + f)];
export const toyPic = (id: string) => 'toy/' + id;
const painted = () => TOYS.filter(t => pic(toyPic(t.id)));

/** Eggs only appear in the app once their pictures exist. */
export const eggsReady = () => hasPics(EGG_PICS) && painted().length > 0;
export const owns = (id: string) => S.eggs.toys.includes(id);
export const nextFoil = () => FOILS[S.eggs.opened % FOILS.length];

export function earnEgg() { S.eggs.waiting++; save(); }

/** A toy she doesn't have yet; once she has them all, one of her own comes to play again. */
export function pickToy(): Toy {
  const all = painted(), fresh = all.filter(t => !owns(t.id));
  return rnd(fresh.length ? fresh : all);
}
/** The toy is finished: it goes on the shelf and the egg leaves the basket. True if the toy is new. */
export function keepToy(t: Toy): boolean {
  const isNew = !owns(t.id);
  if (isNew) S.eggs.toys.push(t.id);
  S.eggs.waiting = Math.max(0, S.eggs.waiting - 1); S.eggs.opened++; save();
  return isNew;
}
/** Open the next egg; `from` is the game to go back to afterwards. */
export function openEgg(from: string) { ACTS.egg.from = from; return go('egg'); }
