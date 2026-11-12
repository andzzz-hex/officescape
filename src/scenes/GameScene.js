import Phaser from 'phaser';
import { C } from '../config/constants.js';
import { rnd } from '../core/rng.js';
import { Sfx } from '../core/audio.js';
import { dayMods, fmtClock } from '../core/run.js';
import { currentTheme, NPC_KEYS } from '../gfx/build.js';
import { Player } from '../entities/Player.js';
import { InputSystem } from '../systems/InputSystem.js';
import { generateLevel, Level, colX, rowY, yToRow } from '../systems/Level.js';
import { Hazards } from '../systems/Hazards.js';
import { HUD } from '../ui/HUD.js';
import { dayLabel, fileName, PICKUP_TOASTS, ZONE_FLAVOUR } from '../config/text.js';

export default class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  create() {
    const run = this.run = this.registry.get('run');
    const theme = currentTheme();
    const { mods, mod } = dayMods(run);
    this.mods = mods;
    this.mod = mod;
    this.stats = run.stats;
    this.over = false;
    this.paused = false;
    this.elapsed = 0;
    this.combo = 0;
    this.comboT = 0;
    this.dayFiles = [];
    this.bubbles = [];
    this.zoneSeen = 0;
    this.scoreMult = run.perks.includes('bonus') ? 1.25 : 1;
    this.magnet = run.perks.includes('magnet') ? C.MAGNET_RADIUS : 36;

    this.time.paused = false;
    this.anims.resumeAll();

    this.cameras.main.setBackgroundColor(theme.void);
    this.cameras.main.fadeIn(500, 0, 0, 0);

    const data = generateLevel(run.day, run.seed + run.day * 7919, mods);
    this.clockStart = C.FIVE_PM - Math.round(data.par * C.CLOCK_SCALE);

    this.pickups = this.physics.add.group();
    this.level = new Level(this, data, {
      pickup: (p) => this._spawnPickup(p),
      hazard: (h) => this.hazards.spawn(h),
      exit: (s) => this.physics.add.overlap(this.player.sprite, s, () => this._win()),
    });

    const start = data.zones[0];
    this.player = new Player(this, colX(start.cx), rowY(start.r0 + 2), run);
    this.maxRow = start.r0 + 2;
    this.hazards = new Hazards(this, this.player, this.level, run, mods, NPC_KEYS);
    this.physics.add.collider(this.player.sprite, this.level.solids);
    this.physics.add.overlap(this.player.sprite, this.pickups, (_, s) => this._collect(s));

    this.controls = new InputSystem(this);
    this.hud = new HUD(this, run, theme, { pause: () => this._togglePause() });
    this.input.keyboard.on('keydown-P', () => this._togglePause());
    this.input.keyboard.on('keydown-ESC', () => this._togglePause());

    this.fx = this.add.particles(0, 0, 'px', {
      speed: { min: 40, max: 170 }, lifespan: { min: 250, max: 500 }, scale: { start: 1.6, end: 0 }, emitting: false,
    }).setDepth(9);
    this.dark = this.add.image(0, 0, 'darkness').setOrigin(0, 0).setScrollFactor(0).setDepth(15).setAlpha(0);

    this.cameras.main.startFollow(this.player.sprite, true, 0.18, 0.18, 0, 130);
    this.level.update(this.player.y);

    this.hud.banner(dayLabel(run.day), mod ? `TODAY: ${mod.name}` : 'Reach the elevator. Avoid everyone.');
    if (run.day === 1) {
      const touch = this.controls.isTouch;
      this.time.delayedCall(2800, () => this.toast(touch
        ? 'HOLD THE ARROWS BELOW TO MOVE\nDOUBLE-TAP TO SPRINT'
        : 'MOVE: arrows / WASD\nSPRINT: SPACE or double-tap a direction', '#9fffe0'));
    }
  }

  // ── Small services used by player / hazards ──────────────────────────
  toast(msg, color) { this.hud.toast(msg, color); }

  floatText(x, y, msg, color = '#ffffff', size = 14) {
    const t = this.add.text(x, y, msg, {
      fontSize: `${size}px`, color, fontFamily: C.FONT, stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(10);
    this.tweens.add({ targets: t, y: y - 38, alpha: 0, duration: 900, ease: 'Quad.easeOut', onComplete: () => t.destroy() });
  }

  burst(x, y, color, n = 8) {
    this.fx.setParticleTint(color);
    this.fx.explode(n, x, y);
  }

  get mult() {
    return Math.min(C.COMBO_MAX_MULT, 1 + Math.floor(this.combo / C.COMBO_STEP));
  }

  addScore(base, x, y, color = '#ffffff') {
    const pts = Math.round(base * this.mult * this.scoreMult);
    this.run.score += pts;
    if (x !== undefined) this.floatText(x, y - 10, `+${pts}`, color, 12);
  }

  bumpCombo(n = 1) {
    const before = this.mult;
    this.combo += n;
    this.comboT = C.COMBO_WINDOW;
    if (this.mult > before) this.floatText(this.player.x, this.player.y - 50, `x${this.mult}!`, '#ffe066', 20);
  }

  breakCombo() {
    if (this.combo >= C.COMBO_STEP) this.floatText(this.player.x, this.player.y - 50, 'COMBO LOST', '#ff8866');
    this.combo = 0;
  }

  onDodge(x, y) {
    this.stats.dodges++;
    this.bumpCombo(2);
    this.addScore(C.SCORE_DODGE, x, y, '#9fffe0');
    this.floatText(x, y - 28, rnd.pick(PICKUP_TOASTS.dodge), '#9fffe0');
    this.burst(x, y, 0x9fffe0, 10);
    Sfx.play('dodge');
  }

  onPlayerHit() {
    this.stats.hits++;
    this.cameras.main.flash(120, 140, 0, 0);
    this.burst(this.player.x, this.player.y, 0xff5555, 12);
  }

  // ── Pickups ──────────────────────────────────────────────────────────
  _spawnPickup(p) {
    const s = this.pickups.create(p.x, p.y, p.type).setDepth(2);
    s._p = p;
    if (p.type !== 'note') {
      this.tweens.add({ targets: s, y: p.y - 5, yoyo: true, repeat: -1, duration: 520, ease: 'Sine.easeInOut' });
      s.on('destroy', () => this.tweens.killTweensOf(s));
    }
    return s;
  }

  _collect(s) {
    if (!s.active || this.over) return;
    const p = this.player;
    const type = s._p.type;
    const { x, y } = s;
    s._p.taken = true;
    s.destroy();

    if (type === 'note') {
      this.stats.notes++;
      this.bumpCombo();
      this.addScore(C.SCORE_NOTE, x, y, '#ffe066');
      this.burst(x, y, 0xffe066, 4);
      Sfx.play('note', this.combo);
    } else if (type === 'coffee') {
      this.stats.coffee++;
      p.boost();
      p.addStress(4);
      this.addScore(30, x, y);
      this.toast(rnd.pick(PICKUP_TOASTS.coffee), '#ffb070');
      this.burst(x, y, 0xb5793c, 10);
      Sfx.play('coffee');
    } else if (type === 'donut') {
      p.heal(C.DONUT_HEAL * (p.perk.snacks ? 2 : 1));
      this.addScore(30, x, y);
      this.toast(rnd.pick(PICKUP_TOASTS.donut), '#ff9ac8');
      this.burst(x, y, 0xff7ab8, 10);
      Sfx.play('donut');
    } else if (type === 'headphones') {
      p.shield(C.DND_MS);
      this.addScore(50, x, y);
      this.toast(rnd.pick(PICKUP_TOASTS.headphones), '#7fd4ff');
      this.burst(x, y, 0x7fd4ff, 14);
      Sfx.play('power');
    } else if (type === 'file') {
      const name = fileName(rnd);
      this.stats.files++;
      this.dayFiles.push(name);
      this.run.files.push(name);
      this.addScore(100, x, y, '#9fe8b0');
      this.toast(`Saved: ${name}`, '#9fe8b0');
      this.burst(x, y, 0xffffff, 8);
      Sfx.play('file');
    } else if (type === 'stapler') {
      this.addScore(500, x, y, '#ff6a6a');
      this.toast(rnd.pick(PICKUP_TOASTS.stapler), '#ff6a6a');
      this.burst(x, y, 0xd42a2a, 24);
      Sfx.play('stapler');
    }
  }

  // ── Main loop ────────────────────────────────────────────────────────
  get clockSeconds() {
    return this.clockStart + (this.elapsed / 1000) * C.CLOCK_SCALE;
  }

  update(_time, delta) {
    if (this.over || this.paused) return;
    const dt = Math.min(delta, 50);
    const p = this.player;

    p.push.x = 0;
    p.push.y = 0;
    this.hazards.update(dt);

    const inp = this.controls.get();
    if (inp.dash) {
      if (inp.x || inp.y) p.dir = { x: inp.x, y: inp.y }; // sprint where the thumb points
      p.dash();
    }
    p.move(inp.x, inp.y);
    p.update(dt);
    this.level.update(p.y);
    this.elapsed += dt;

    // Distance score
    const row = yToRow(p.y);
    if (row > this.maxRow) {
      this.addScore((row - this.maxRow) * C.SCORE_ROW);
      this.maxRow = row;
    }

    if (this.combo > 0) {
      this.comboT -= dt;
      if (this.comboT <= 0) this.combo = 0;
    }

    // Sticky notes drift toward the player when close
    for (const s of this.pickups.getChildren()) {
      if (!s.active || s._p.type !== 'note') continue;
      const dx = p.x - s.x, dy = p.y - s.y;
      const d = Math.hypot(dx, dy);
      if (d < this.magnet && d > 1) {
        s.x += (dx / d) * 0.42 * dt;
        s.y += (dy / d) * 0.42 * dt;
      }
    }

    this._trackZone();
    this._fadeBubbles(dt);

    const boss = this.hazards.boss;
    this.hud.update({
      player: p,
      clock: fmtClock(this.clockSeconds),
      overtime: this.clockSeconds >= C.FIVE_PM,
      score: this.run.score,
      combo: this.combo,
      mult: this.mult,
      progress: row / this.level.total,
      bossProgress: yToRow(boss.y) / this.level.total,
      bossGap: boss.gap,
    });
    Sfx.setTempo(boss.gap < 230 ? 1.4 : 1);

    if (p.dead) this._burnout();
  }

  // Speech bubbles are big; never let one hide the player. Any bubble
  // overlapping the player drops to near-transparent within a few frames.
  _fadeBubbles(dt) {
    const pb = this.player.sprite.getBounds();
    Phaser.Geom.Rectangle.Inflate(pb, 16, 16);
    this.bubbles = this.bubbles.filter((b) => b.active);
    for (const b of this.bubbles) {
      if (b._a === undefined) b._a = C.BUBBLE_ALPHA;
      const over = Phaser.Geom.Intersects.RectangleToRectangle(pb, b.getBounds());
      const target = over ? C.BUBBLE_HIDDEN_ALPHA : C.BUBBLE_ALPHA;
      b._a += (target - b._a) * Math.min(1, dt * (over ? 0.035 : 0.008));
      b.alpha = b._fading ? Math.min(b.alpha, b._a) : b._a;
    }
  }

  _trackZone() {
    const row = this.level.rowAt(this.player.y);
    const zone = this.level.data.zones[row.zone];
    const wantDark = this.mods.dark ? 0.9 : zone.type === 'server' ? 0.8 : 0;
    this.dark.alpha += (wantDark - this.dark.alpha) * 0.05;

    if (row.zone <= this.zoneSeen) return;
    this.zoneSeen = row.zone;
    if (zone.type === 'hallway') return;
    this.hud.banner(zone.name.toUpperCase(), ZONE_FLAVOUR[zone.type] || '');
    const isRoom = zone.type !== 'elevator';
    if (isRoom && rnd.chance(this.mods.emails > 1 ? 0.5 : 0.2)) {
      this.time.delayedCall(1800, () => {
        if (this.over) return;
        this.hazards.storm(5000);
        this.toast('REPLY-ALL STORM!', '#ff8866');
        Sfx.play('email');
      });
    }
  }

  _togglePause() {
    if (this.over) return;
    this.paused = !this.paused;
    if (this.paused) {
      this.physics.world.pause();
      this.tweens.pauseAll();
      this.anims.pauseAll();
      this.time.paused = true;
    } else {
      this.physics.world.resume();
      this.tweens.resumeAll();
      this.anims.resumeAll();
      this.time.paused = false;
    }
    this.hud.setPaused(this.paused);
  }

  _finish() {
    this.over = true;
    this.controls.destroy();
    this.player.sprite.setVelocity(0, 0);
    Sfx.setTempo(1);
  }

  _burnout() {
    if (this.over) return;
    this._finish();
    this.run.sanity = 0;
    Sfx.play('lose');
    this.player.sprite.anims.stop();
    this.tweens.add({ targets: this.player.sprite, angle: 90, alpha: 0.4, duration: 600 });
    this.cameras.main.fadeOut(1100, 40, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('GameOverScene'));
  }

  _win() {
    if (this.over) return;
    this._finish();
    Sfx.play('ding');
    const run = this.run;
    const secs = Math.floor(this.clockSeconds);
    const overtime = Math.max(0, secs - C.FIVE_PM);
    const early = Math.max(0, C.FIVE_PM - secs);
    const k = this.scoreMult;
    const bonus = {
      sanity: Math.round(this.player.sanity * 10 * k),
      time: overtime ? 0 : Math.round((500 + early * 2) * k),
      files: Math.round(this.dayFiles.length * 50 * k),
    };
    run.score += bonus.sanity + bonus.time + bonus.files;
    run.sanity = Math.min(run.maxSanity, this.player.sanity + 35);
    run.totalOvertime += overtime;

    this.cameras.main.fadeOut(900, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('DayEndScene', { exitSecs: secs, overtime, bonus, files: this.dayFiles });
    });
  }
}
