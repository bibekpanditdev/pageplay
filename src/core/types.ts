/** Everything a game mode or a site adapter can see. Import it from `src/api`. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * What an entity does in the game:
 * - `platform`: something to stand on
 * - `coin`: collected on touch, worth points, builds the combo
 * - `block`: solid until its hp runs out, then it shatters
 * - `bounce`: throws the player up
 * - `enemy`, `boss`: can be shot; the mode decides how they fight
 * - `powerup`, `portal`: collected on touch; the mode decides what happens
 */
export type EntityKind = 'platform' | 'coin' | 'block' | 'bounce' | 'enemy' | 'boss' | 'powerup' | 'portal';

/** What the scanner and the adapters return for one page element. */
export interface Classification {
  kind: EntityKind;
  /** Free-form hint for modes, such as `text`, `image`, `video`, `thumbnail` or `comment`. */
  role: string;
}

export interface ScannedEntity extends Rect, Classification {
  el: Element;
}

export interface SiteAdapter {
  /** Must match the folder name. */
  id: string;
  matches(url: URL): boolean;
  /** Mode shown first in the menu on this site. */
  suggests?: string;
  /**
   * Says what an element is. Return `'skip'` to ignore it and everything inside it,
   * or `undefined` to let the normal scanner decide.
   */
  classify(el: Element, rect: DOMRect): Classification | 'skip' | undefined;
  adPlaying?(): boolean;
}
