import Phaser from 'phaser';
import { C } from '../config/constants.js';
import { RNG } from '../core/rng.js';
import { Sfx } from '../core/audio.js';
import { dayMods } from '../core/run.js';
import { buildCoworkers, currentTheme } from '../gfx/build.js';
import { bossEmail, dayLabel } from '../config/text.js';
import { uiText } from '../ui/widgets.js';

// The 16:59 email. Procedurally written by The Boss before every day,
// with the day's agenda (modifier) tucked into the P.S.
export default class EmailScene extends Phaser.Scene {
  constructor() {
    super('EmailScene');
  }

  create() {
    const run = this.registry.get('run');
    const ui = currentTheme().ui;
    const { mod } = dayMods(run);
    const mail = bossEmail(new RNG(run.seed + run.day * 313), run.day, mod);
    const { width, height } = this.scale;
    const cx = width / 2;
    this.cameras.main.setBackgroundColor('#08080c');
    if (run.day === 1) buildCoworkers(this); // a fresh cast for every run

    uiText(this, cx, height * 0.06, dayLabel(run.day), 18, ui.primary);
    uiText(this, cx, height * 0.095, mod ? `Today's agenda: ${mod.name}` : "Today's agenda: leave on time", 12, ui.warn);

    // Monitor bezel + screen
    this.add.rectangle(cx, height / 2, width * 0.94, height * 0.72, 0x222226).setStrokeStyle(4, 0x3a3a42);
    const screenH = height * 0.64;
    this.add.rectangle(cx, height / 2, width * 0.86, screenH, 0x0b1e2d);

    // Email window
    const winW = width * 0.8;
    const winH = height * 0.54;
    const winTop = height / 2 - winH / 2;
    this.add.rectangle(cx, height / 2, winW, winH, 0xdfe3e8);
    this.add.rectangle(cx, winTop + 13, winW, 26, 0x2a5d8f);
    this.add.text(cx - winW / 2 + 8, winTop + 13, `Inbox — New Message (${run.day * 7 + 1})`, {
      fontSize: '11px', color: '#ffffff', fontFamily: C.FONT,
    }).setOrigin(0, 0.5);

    const hx = cx - winW / 2 + 12;
    let hy = winTop + 38;
    const head = { fontSize: '11px', color: '#333333', fontFamily: C.FONT };
    this.add.text(hx, hy, `From:    ${mail.from}`, head); hy += 16;
    this.add.text(hx, hy, 'Sent:    Today, 16:59', head); hy += 16;
    this.add.text(hx, hy, `Subject: ${mail.subject}`, head); hy += 20;
    this.add.rectangle(cx, hy, winW - 16, 1, 0xb0b8c0); hy += 14;

    const body = this.add.text(hx, hy, '', {
      fontSize: '13px', color: '#222222', fontFamily: C.FONT, lineSpacing: 4, wordWrap: { width: winW - 24 },
    });
    const ps = this.add.text(hx, winTop + winH - 14, mail.ps, {
      fontSize: '11px', color: '#8a2a2a', fontFamily: C.FONT, wordWrap: { width: winW - 24 },
    }).setOrigin(0, 1).setAlpha(0);

    // Type the body out
    let n = 0;
    this.time.addEvent({
      delay: 16, repeat: mail.body.length - 1,
      callback: () => {
        body.setText(mail.body.slice(0, ++n));
        if (n === mail.body.length) this.tweens.add({ targets: ps, alpha: 1, duration: 400 });
      },
    });

    // Lo-fi scanlines over the screen
    const scanTop = height / 2 - screenH / 2;
    for (let y = scanTop; y < scanTop + screenH; y += 5) {
      this.add.rectangle(cx, y, width * 0.86, 1, 0x000000, 0.13);
    }

    const hint = uiText(this, cx, height * 0.93, 'TAP / SPACE TO IGNORE AND RUN', 14, '#ffffff');
    this.tweens.add({ targets: hint, alpha: 0.2, yoyo: true, repeat: -1, duration: 600 });

    this.cameras.main.fadeIn(400, 0, 0, 0);
    Sfx.play('email');
    let going = false;
    const go = () => {
      if (going) return;
      going = true;
      this.cameras.main.fadeOut(350, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('GameScene'));
    };
    this.time.delayedCall(450, () => {
      this.input.once('pointerdown', go);
      this.input.keyboard.once('keydown-SPACE', go);
      this.input.keyboard.once('keydown-ENTER', go);
    });
    this.time.delayedCall(9000, go);
  }
}
