import Phaser from 'phaser';
import { C } from '../config/constants.js';
import { RNG } from '../core/rng.js';
import { Sfx } from '../core/audio.js';
import { fmtClock, fmtDuration, fmtScore, hex } from '../core/run.js';
import { currentTheme } from '../gfx/build.js';
import { dayLabel, PERKS } from '../config/text.js';
import { makeButton, uiText } from '../ui/widgets.js';

function workLifeRating(overtime) {
  if (overtime <= 0)    return { label: 'ON TIME!',   color: '#00ff88' };
  if (overtime <= 300)  return { label: 'Healthy',    color: '#00cc44' };
  if (overtime <= 900)  return { label: 'Concerning', color: '#ffcc00' };
  if (overtime <= 1800) return { label: 'Struggling', color: '#ff8800' };
  return                       { label: 'Emergency',  color: '#ff2222' };
}

// Made it to the elevator: tally the day, then pick a "benefit" (perk).
export default class DayEndScene extends Phaser.Scene {
  constructor() {
    super('DayEndScene');
  }

  init(data) {
    this.result = data;
  }

  create() {
    const run = this.registry.get('run');
    const theme = currentTheme();
    const ui = theme.ui;
    const r = this.result;
    const cx = C.W / 2;
    this.cameras.main.setBackgroundColor('#0a0a12');
    this.cameras.main.fadeIn(400, 0, 0, 0);
    Sfx.play('win');

    let delay = 100;
    const show = (o, step = 220) => {
      o.setAlpha(0);
      this.tweens.add({ targets: o, alpha: 1, delay, duration: 350 });
      delay += step;
      return o;
    };

    show(uiText(this, cx, 62, 'OUT OF OFFICE', 42, ui.primary, { stroke: '#000000', strokeThickness: 5 }));
    show(uiText(this, cx, 100, `${dayLabel(run.day)} survived`, 14, '#88aabb'));

    const rating = workLifeRating(r.overtime);
    show(uiText(this, cx, 138, `You left at ${fmtClock(r.exitSecs)}`, 17, '#ffffff'));
    show(uiText(this, cx, 164,
      r.overtime ? `Overtime: ${fmtDuration(r.overtime)} — ${rating.label}` : `${rating.label} Work-life balance intact.`,
      13, rating.color));

    const line = (y, label, value, color = '#ffffff') => {
      show(this.add.text(70, y, label, { fontSize: '13px', color: '#aaaaaa', fontFamily: C.FONT }), 0);
      show(this.add.text(C.W - 70, y, value, { fontSize: '13px', color, fontFamily: C.FONT }).setOrigin(1, 0), 160);
    };
    line(196, 'Sanity bonus', `+${fmtScore(r.bonus.sanity)}`);
    line(216, 'On-time bonus', r.bonus.time ? `+${fmtScore(r.bonus.time)}` : '—', r.bonus.time ? '#00ff88' : '#666666');
    line(236, `Paperwork (${r.files.length} files)`, `+${fmtScore(r.bonus.files)}`);
    line(256, 'Total overtime this run', fmtDuration(run.totalOvertime), '#ff8866');
    show(uiText(this, cx, 298, `SCORE  ${fmtScore(run.score)}`, 26, ui.warn, { stroke: '#000000', strokeThickness: 4 }));

    if (r.files.length) {
      show(uiText(this, cx, 332, 'Files now on your desktop:', 10, '#777777'), 0);
      show(uiText(this, cx, 356, r.files.slice(0, 3).join('\n'), 10, '#9fe8b0', { align: 'center' }));
    }

    // ── Benefits ────────────────────────────────────────────────────
    show(uiText(this, cx, 410, '— CHOOSE A BENEFIT —', 15, '#ffffff'));
    const rng = new RNG(run.seed + run.day * 577);
    const offers = rng.sample(PERKS.filter((p) => p.repeat || !run.perks.includes(p.id)), 3);
    let chosen = false;
    offers.forEach((perk, i) => {
      const y = 474 + i * 92;
      const card = show(this.add.rectangle(cx, y, 430, 80, theme.ui.panel, 0.95).setStrokeStyle(2, theme.ui.stroke, 0.6), 0)
        .setInteractive({ useHandCursor: true });
      show(uiText(this, cx, y - 20, perk.name, 17, ui.primary), 0);
      show(uiText(this, cx, y + 12, perk.desc, 11, '#dddddd', { wordWrap: { width: 400 }, align: 'center' }), 140);
      card.on('pointerover', () => card.setStrokeStyle(3, 0xffffff, 1));
      card.on('pointerout', () => card.setStrokeStyle(2, theme.ui.stroke, 0.6));
      card.on('pointerdown', () => {
        if (chosen) return;
        chosen = true;
        Sfx.play('perk');
        run.perks.push(perk.id);
        if (perk.id === 'therapy') {
          run.maxSanity += 30;
          run.sanity = run.maxSanity;
        }
        run.day++;
        card.setFillStyle(0xffffff, 0.25);
        this.cameras.main.fadeOut(400, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('EmailScene'));
      });
    });

    show(uiText(this, cx, 752, `Sanity ${Math.ceil(run.sanity)}/${run.maxSanity} carries over · Benefits owned: ${run.perks.length}`, 10, '#888888'));
    show(makeButton(this, cx, 806, 'Quit to menu', () => this.scene.start('MenuScene'), {
      size: 12, color: '#777777', bg: hex(0x15151c), padX: 10, padY: 6,
    }));
  }
}
