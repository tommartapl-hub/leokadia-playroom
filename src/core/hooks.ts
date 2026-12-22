/* Seams for the automated tests (and nothing else). The app calls through these so a test can, for example,
   make the voice silent or watch for speech being cut off, without the app having global variables. */
export const hooks: {
  say?: (keys: string[], opts: object) => Promise<boolean>;
  preload?: (keys: string[]) => Promise<void>;
  celebrate?: (key: string) => Promise<boolean>;
  onHush?: (wasSpeaking: boolean) => void;
  onSay?: (screen: string, keys: string[]) => void;
  onTap?: (el: Element) => void;
  /** Tests that aren't about the intro set this so it doesn't cover the screen they are checking. */
  skipIntro?: boolean;
} = {};
