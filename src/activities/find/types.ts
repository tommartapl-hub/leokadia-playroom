/* Find Leokadia: the shape of a scene's data. Each page lives in its own file under pages/. */
export interface Thing {
  x: number; y: number;          // position of its base; things are drawn in order of y (further back first)
  svg: string;
  /** Interactive things only: 'item:<id>', 'leokadia', 'look' (a lookalike) or 'silly:<n>'. */
  k?: string;
  r?: number;                    // hit radius in scene units (the engine never lets it get smaller than 24 screen px)
  cy?: number;                   // hit centre, relative to y (usually negative: above the base)
  anim?: 'wiggle' | 'hop' | 'spin' | 'shake' | 'float' | 'wobble' | 'flip' | 'bounce';
  z?: number;                    // added to y when sorting (to put something in front of or behind its neighbours)
}
export interface FindItem { id: string; en: string; pl: string; icon: string; iconBox: [number, number, number, number] }
export interface FindPage {
  id: string; en: string; pl: string; W: number; H: number;
  defs: string;                  // gradients/patterns used by the scene
  back: string;                  // ground and far buildings, drawn first, not interactive
  front: string;                 // roofs along the bottom edge etc., drawn last
  things: Thing[];
  items: FindItem[];             // exactly 15, in list order
  leokadiaIcon: string;
}
