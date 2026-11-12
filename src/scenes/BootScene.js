import Phaser from 'phaser';
import { Save } from '../core/save.js';
import { rnd } from '../core/rng.js';
import { buildAll } from '../gfx/build.js';
import { personName, jobTitle, companyName } from '../config/text.js';

// No asset files: every texture is painted here from the saved settings.
export default class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    const d = Save.data;
    if (!d.name) d.name = personName(rnd);
    if (!d.title) d.title = jobTitle(rnd);
    if (!d.company) d.company = companyName(rnd);
    Save.write();

    buildAll(this);
    this.scene.start('MenuScene');
  }
}
