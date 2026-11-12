import Phaser from 'phaser';
import { C } from './config/constants.js';
import BootScene from './scenes/BootScene.js';
import MenuScene from './scenes/MenuScene.js';
import GameScene from './scenes/GameScene.js';
import GameOverScene from './scenes/GameOverScene.js';
import DayEndScene from './scenes/DayEndScene.js';
import EmailScene from './scenes/EmailScene.js';

// Phaser re-requests the next animation frame only AFTER its step callback
// returns, so a single uncaught exception anywhere in the loop (physics,
// tweens, scene update) permanently kills the loop — the game "freezes" on
// the last rendered frame. Catch, surface the error on screen, keep running.
function showLoopError(err) {
  console.error('[game-loop]', err);
  if (document.getElementById('err-overlay')) return;
  const div = document.createElement('div');
  div.id = 'err-overlay';
  div.style.cssText =
    'position:fixed;left:0;bottom:0;right:0;background:#330000;color:#ff8888;' +
    'font:11px monospace;padding:8px;z-index:9999;white-space:pre-wrap;max-height:40%;overflow:auto;';
  div.textContent = 'Error (tap to dismiss): ' + ((err && err.stack) || err);
  div.addEventListener('pointerdown', () => div.remove());
  document.body.appendChild(div);
}

const originalStep = Phaser.Core.TimeStep.prototype.step;
Phaser.Core.TimeStep.prototype.step = function (time) {
  try {
    originalStep.call(this, time);
  } catch (err) {
    showLoopError(err);
  }
};

const game = new Phaser.Game({
  type: Phaser.AUTO,
  width: C.W,
  height: C.H,
  parent: 'game',
  backgroundColor: '#1a1a2e',
  pixelArt: true,
  input: { activePointers: 2 },
  physics: {
    default: 'arcade',
    arcade: { gravity: { y: 0 }, debug: false },
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, MenuScene, EmailScene, GameScene, DayEndScene, GameOverScene],
});

if (import.meta.env.DEV) window.__game = game; // handy for console debugging
