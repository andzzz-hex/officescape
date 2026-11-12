import Phaser from 'phaser';
import { C } from '../config/constants.js';
import { Save } from '../core/save.js';
import { rnd } from '../core/rng.js';
import { newRun, fmtScore, hex } from '../core/run.js';
import { currentTheme } from '../gfx/build.js';
import { dayLabel, performanceReview, rankFor } from '../config/text.js';
import { makeButton, uiText, panel } from '../ui/widgets.js';

// Burnout: the run ends with a procedurally written performance review.
export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOverScene');
  }

  create() {
    const run = this.registry.get('run');
    const theme = currentTheme();
    const ui = theme.ui;
    const d = Save.data;
    const cx = C.W / 2;
    this.cameras.main.setBackgroundColor('#120a0c');
    this.cameras.main.fadeIn(500, 40, 0, 0);

    const record = run.score > d.best.score;
    if (record) d.best.score = Math.round(run.score);
    d.best.day = Math.max(d.best.day, run.day);
    Save.write();

    uiText(this, cx, 78, 'BURNOUT!', 56, '#ff3333', { stroke: '#330000', strokeThickness: 6 });
    uiText(this, cx, 128, `Your sanity left the building on ${dayLabel(run.day)}`, 12, '#ffaaaa');

    // Performance review card
    panel(this, cx, 318, 440, 300, 0xe9e4d4, 0x8a8468, 1);
    uiText(this, cx, 188, 'ANNUAL PERFORMANCE REVIEW', 15, '#222222');
    this.add.rectangle(cx, 204, 400, 2, 0x8a8468);
    const left = 44;
    const style = { fontSize: '12px', color: '#333333', fontFamily: C.FONT, wordWrap: { width: 392 }, lineSpacing: 3 };
    this.add.text(left, 216, `Employee:  ${d.name}`, style);
    this.add.text(left, 234, `Was:       ${d.title}`, style);
    this.add.text(left, 252, `Now:       ${rankFor(run.score)}`, { ...style, color: '#8a2a2a' });
    const review = performanceReview(rnd, d.name, run.stats).map((l) => `• ${l}`).join('\n');
    this.add.text(left, 282, review, style);
    this.add.text(C.W - 44, 452, 'Signed: The Boss', { ...style, fontSize: '11px', color: '#555577' }).setOrigin(1, 1);

    uiText(this, cx, 506, `SCORE  ${fmtScore(run.score)}`, 30, ui.warn, { stroke: '#000000', strokeThickness: 4 });
    if (record) {
      const nr = uiText(this, cx, 542, 'NEW PERSONAL BEST!', 16, '#00ff88');
      this.tweens.add({ targets: nr, scale: 1.15, yoyo: true, repeat: -1, duration: 400 });
    } else {
      uiText(this, cx, 542, `Best: ${fmtScore(d.best.score)}`, 13, '#888888');
    }
    const s = run.stats;
    uiText(this, cx, 574,
      `${s.notes} sticky notes · ${s.dodges} dodges · ${s.files} files · ${run.perks.length} benefits`, 11, '#aaaaaa');
    uiText(this, cx, 594, `${s.interrupts} "quick chats" · ${s.emails} emails to the face · ${s.coffee} coffees`, 11, '#aaaaaa');

    const again = () => {
      this.registry.set('run', newRun());
      Save.data.runs++;
      Save.write();
      this.scene.start('EmailScene');
    };
    makeButton(this, cx, 672, ' CLOCK IN AGAIN ', again, { size: 26, color: '#0a0a12', bg: ui.primary, padX: 22, padY: 12 })
      .off('pointerover').off('pointerout');
    makeButton(this, cx, 748, 'Back to menu', () => this.scene.start('MenuScene'), {
      size: 15, color: ui.primary, bg: hex(theme.ui.panel),
    });
    this.time.delayedCall(500, () => this.input.keyboard.once('keydown-ENTER', again));
  }
}
