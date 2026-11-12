// (Re)builds every generated texture from the saved settings.
import { Save } from '../core/save.js';
import { RNG } from '../core/rng.js';
import { THEMES, DRESS_CODES } from '../config/themes.js';
import { buildThemeTextures, buildCommonTextures } from './textures.js';
import { makeWorkerTexture, randomWorkerSpec, BOSS_SPEC } from './workers.js';

export const NPC_KEYS = Array.from({ length: 10 }, (_, i) => `npc${i}`);

export const currentTheme = () => THEMES[Save.data.theme] || THEMES[0];

export function buildPlayer(scene) {
  makeWorkerTexture(scene, 'player', { ...Save.data.worker, briefcase: true });
}

// A fresh random cast of coworkers (re-rolled every run)
export function buildCoworkers(scene) {
  const rng = new RNG();
  const dress = (DRESS_CODES[Save.data.dress] || DRESS_CODES[0]).id;
  for (const key of NPC_KEYS) makeWorkerTexture(scene, key, randomWorkerSpec(rng, dress, Save.data.worker));
}

export function buildTheme(scene) {
  buildThemeTextures(scene, currentTheme());
}

export function buildAll(scene) {
  buildCommonTextures(scene);
  buildTheme(scene);
  buildPlayer(scene);
  buildCoworkers(scene);
  makeWorkerTexture(scene, 'boss', BOSS_SPEC);
}
