/** The public API for modes and adapters. Import only from here. See docs/game-modes.md. */
export type {
  Classification,
  Entity,
  EntityInit,
  EntityKind,
  GameContext,
  GameMode,
  Hit,
  ModeDefinition,
  PageInfo,
  Rect,
  Rules,
  Shot,
  SiteAdapter,
} from './core/types';
export { centerX, centerY, clamp, contains, overlaps } from './core/math';
export { drawEntity, face, healthBar, ledge } from './core/render';
export { drawSprite } from './core/sprites';
export type { SoundName } from './core/audio';
export { ATTACKS, type AttackName } from './core/attacks';
export { type BeatSource, listenToVideo } from './core/beat';
