/* The shape of Encykleokadia's words. */
/** [id, the Wikipedia article its facts were checked against, name en, name pl, sentence en, sentence pl, second fact en, second fact pl] */
export type Entry = readonly [id: string, source: string, en: string, pl: string, sayEn: string, sayPl: string, moreEn: string, morePl: string];
export interface Land {
  id: string; en: string; pl: string;
  /** "Hello" and "thank you" in the country's own language, what that language is called, and its code for a voice. */
  hello: readonly [string, string]; lang: readonly [en: string, pl: string]; code: string;
  /** The Find Leokadia scene that is set here. */
  find?: string;
  places: Entry[]; animals: Entry[]; food: Entry[]; music: Entry[]; fun: Entry[]; kids: Entry[];
}
export interface Topic { id: string; en: string; pl: string; items: Entry[] }
