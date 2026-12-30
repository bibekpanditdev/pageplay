import type { ModeDefinition, SiteAdapter } from './core/types';

// Vite turns these into normal imports at build time, so a new folder is enough to register.
const modeFiles = import.meta.glob<{ default: ModeDefinition }>('../modes/*/index.ts', { eager: true });
const adapterFiles = import.meta.glob<{ default: SiteAdapter }>('../adapters/*/index.ts', { eager: true });

export const modes = Object.values(modeFiles).map((m) => m.default);
export const adapters = Object.values(adapterFiles).map((m) => m.default);
