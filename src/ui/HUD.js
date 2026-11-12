import Phaser from 'phaser';
import { C } from '../config/constants.js';
import { Save } from '../core/save.js';
import { Sfx } from '../core/audio.js';
import { fmtScore } from '../core/run.js';
import { dayLabel } from '../config/text.js';

const D = 20; // base depth
const BAR_W = 170;

// Heads-up display. Polled once per frame via update(); no event listeners
// to leak across scene restarts.
export class HUD {
  constructor(scene, run, theme, handlers) {
    this.scene = scene;
    const ui = theme.ui;
    const fixed = (o, depth = D + 1) => o.setScrollFactor(0).setDepth(depth);
    const text = (x, y, str, size, color, ox = 0) => fixed(scene.add.text(x, y, str, {
      fontSize: `${size}px`, color, fontFamily: C.FONT,
    }).setOrigin(ox, 0));
    const rect = (x, y, w, h, color, alpha = 1, depth = D) => fixed(scene.add.rectangle(x, y, w, h, color, alpha).setOrigin(0, 0), depth);

    rect(0, 0, C.W, 100, 0x000000, 0.6);

    // Sanity / stress / dash
    text(14, 6, 'SANITY', 9, '#aaffcc');
    rect(14, 18, BAR_W, 12, 0x222222);
    this.sanityFg = rect(14, 18, BAR_W, 12, 0x00ff88, 1, D + 1);
    this.sanityTxt = text(14 + BAR_W + 6, 18, '', 10, '#aaffcc');
    text(14, 36, 'STRESS', 9, '#ffcc00');
    rect(14, 48, BAR_W, 10, 0x222222);
    this.stressFg = rect(14, 48, BAR_W, 10, 0xfff3a0, 1, D + 1);
    text(14, 66, 'SPRINT', 9, '#9fffe0');
    rect(54, 68, 60, 6, 0x222222);
    this.dashFg = rect(54, 68, 60, 6, 0x9fffe0, 1, D + 1);
    this.status = text(122, 65, '', 9, '#ffffff');

    // Clock / day / score / combo
    this.clock = text(C.W - 14, 4, '16:59:00', 22, '#ffffff', 1);
    text(C.W - 14, 30, dayLabel(run.day), 10, '#aaaaaa', 1);
    this.score = text(C.W - 14, 46, '0', 18, ui.primary, 1);
    this.combo = text(C.W - 14, 68, '', 11, '#ffe066', 1);

    // Floor progress: you (bright) vs the boss (red), elevator at the end
    rect(14, 86, C.W - 28, 5, 0x222222);
    this.progFg = rect(14, 86, C.W - 28, 5, Phaser.Display.Color.HexStringToColor(ui.primary).color, 1, D + 1);
    this.bossMark = rect(14, 84, 4, 9, 0xff3333, 1, D + 2);
    text(C.W - 12, 78, 'EXIT', 7, '#aaaaaa', 1);

    // Boss proximity warning
    this.danger = rect(0, C.H - 110, C.W, 110, 0xff0000, 0, D - 1);
    this.bossTxt = fixed(scene.add.text(C.W / 2, C.H - 236, '', {
      fontSize: '13px', color: '#ff6666', fontFamily: C.FONT, stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5));

    // Toast + zone banner
    this.toastTxt = fixed(scene.add.text(C.W / 2, 150, '', {
      fontSize: '15px', color: '#ffffff', fontFamily: C.FONT, backgroundColor: '#000000aa',
      padding: { x: 10, y: 6 }, align: 'center', wordWrap: { width: C.W - 60 },
    }).setOrigin(0.5).setAlpha(0), D + 3);
    this.bannerTitle = fixed(scene.add.text(C.W / 2, 220, '', {
      fontSize: '28px', color: ui.primary, fontFamily: C.FONT, stroke: '#000000', strokeThickness: 5, align: 'center',
    }).setOrigin(0.5).setAlpha(0), D + 3);
    this.bannerSub = fixed(scene.add.text(C.W / 2, 250, '', {
      fontSize: '13px', color: '#ffffff', fontFamily: C.FONT, stroke: '#000000', strokeThickness: 3,
      align: 'center', wordWrap: { width: C.W - 50 },
    }).setOrigin(0.5).setAlpha(0), D + 3);

    // Pause + mute
    const btn = (x, label, cb) => {
      const b = fixed(scene.add.text(x, 108, label, {
        fontSize: '13px', color: '#ffffff', fontFamily: C.FONT, backgroundColor: '#00000099', padding: { x: 7, y: 5 },
      }).setOrigin(1, 0), D + 4).setInteractive({ useHandCursor: true });
      b.on('pointerdown', () => cb(b));
      return b;
    };
    btn(C.W - 10, 'II', () => handlers.pause());
    btn(C.W - 42, Save.data.sound ? 'SND' : 'MUTE', (b) => {
      Save.data.sound = !Save.data.sound;
      Save.data.music = Save.data.sound;
      Save.write();
      Sfx.syncMusic();
      b.setText(Save.data.sound ? 'SND' : 'MUTE');
    });

    this.pauseTxt = fixed(scene.add.text(C.W / 2, C.H / 2, 'PAUSED\n\n"On a break."\n\ntap II or press P', {
      fontSize: '24px', color: '#ffffff', fontFamily: C.FONT, align: 'center', backgroundColor: '#000000cc',
      padding: { x: 30, y: 24 },
    }).setOrigin(0.5).setVisible(false), D + 6);

    this._lastScore = -1;
  }

  setPaused(on) { this.pauseTxt.setVisible(on); }

  toast(msg, color = '#ffffff') {
    const t = this.toastTxt;
    this.scene.tweens.killTweensOf(t);
    t.setText(msg).setColor(color).setAlpha(1).setScale(1.15);
    this.scene.tweens.add({ targets: t, scale: 1, duration: 140 });
    this.scene.tweens.add({ targets: t, alpha: 0, delay: 1500, duration: 350 });
  }

  banner(title, sub = '') {
    const a = this.bannerTitle, b = this.bannerSub;
    this.scene.tweens.killTweensOf([a, b]);
    a.setText(title).setAlpha(0).setX(C.W / 2 - 60);
    b.setText(sub).setAlpha(0).setY(250 + Math.max(0, a.height - 38));
    this.scene.tweens.add({ targets: a, alpha: 1, x: C.W / 2, duration: 260, ease: 'Quad.easeOut' });
    this.scene.tweens.add({ targets: b, alpha: 1, delay: 150, duration: 260 });
    this.scene.tweens.add({ targets: [a, b], alpha: 0, delay: 2300, duration: 500 });
  }

  // s: { player, clock, overtime, score, combo, mult, progress, bossProgress, bossGap }
  update(s) {
    const p = s.player;
    const pct = Phaser.Math.Clamp(p.sanity / p.maxSanity, 0, 1);
    this.sanityFg.scaleX = pct;
    this.sanityFg.setFillStyle(Phaser.Display.Color.GetColor(Math.round((1 - pct) * 255), Math.round(pct * 220), 60));
    this.sanityTxt.setText(`${Math.ceil(p.sanity)}/${p.maxSanity}`);

    const st = Phaser.Math.Clamp(p.stress / 100, 0, 1);
    this.stressFg.scaleX = st;
    const c = Phaser.Display.Color.Interpolate.ColorWithColor(
      Phaser.Display.Color.ValueToColor(0xfff3a0), Phaser.Display.Color.ValueToColor(0xdd3300), 100, Math.round(st * 100)
    );
    this.stressFg.setFillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b));
    this.stressFg.setAlpha(st > 0.8 && Math.sin(this.scene.time.now * 0.02) > 0 ? 0.35 : 1);

    this.dashFg.scaleX = 1 - Phaser.Math.Clamp(p.dashCd / p.dashCooldownMs, 0, 1);
    this.dashFg.setAlpha(p.dashReady ? 1 : 0.5);

    const chips = [];
    if (p.shieldT > 0) chips.push(`DO NOT DISTURB ${(p.shieldT / 1000).toFixed(1)}`);
    if (p.boostT > 0) chips.push(`CAFFEINATED ${(p.boostT / 1000).toFixed(1)}`);
    if (p.slowT > 0) chips.push('STUCK TALKING');
    if (p.freeHit) chips.push('REMOTE');
    this.status.setText(chips.join(' · '));

    this.clock.setText(s.clock).setColor(s.overtime ? '#ff4444' : '#ffffff');
    if (s.score !== this._lastScore) {
      this._lastScore = s.score;
      this.score.setText(fmtScore(s.score));
    }
    this.combo.setText(s.combo > 1 ? `COMBO ${s.combo}  x${s.mult}` : '');

    this.progFg.scaleX = Phaser.Math.Clamp(s.progress, 0, 1);
    this.bossMark.x = 14 + (C.W - 32) * Phaser.Math.Clamp(s.bossProgress, 0, 1);

    const near = Phaser.Math.Clamp(1 - s.bossGap / 330, 0, 1);
    this.danger.setAlpha(near * 0.22);
    if (near > 0) {
      this.bossTxt.setText(`▼ THE BOSS IS ${Math.max(0, Math.round(s.bossGap / 32))}m BEHIND YOU ▼`);
      this.bossTxt.setAlpha(0.5 + 0.5 * Math.sin(this.scene.time.now * (0.006 + near * 0.02)));
    } else this.bossTxt.setAlpha(0);
  }
}
