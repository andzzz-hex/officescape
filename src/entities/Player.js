import Phaser from 'phaser';
import { C } from '../config/constants.js';
import { rnd } from '../core/rng.js';
import { Sfx } from '../core/audio.js';
import { animateWorker } from '../gfx/workers.js';
import { HIT_TOASTS, PLAYER_REPLIES } from '../config/text.js';

// The escaping employee. Owns sanity/stress and all timed states
// (dash, slow, caffeine, do-not-disturb, slipping, invulnerability).
export class Player {
  constructor(scene, x, y, run) {
    this.scene = scene;
    this.run = run;
    this.sprite = scene.physics.add.sprite(x, y, 'player', 'back-idle').setDepth(5).setScale(C.CHARACTER_SCALE);
    this.sprite.body.setSize(16, 14).setOffset(8, 20); // feet-only hitbox
    this.anim = { facing: 'back' };

    const has = (id) => run.perks.includes(id);
    this.perk = {
      cardio: has('cardio'), espresso: has('espresso'), zen: has('zen'),
      snacks: has('snacks'), dnd: has('dnd'),
    };
    this.speedMult = has('shoes') ? 1.12 : 1;
    this.freeHit = has('friday');

    this.maxSanity = run.maxSanity;
    this.sanity = Math.min(run.sanity, run.maxSanity);
    this.stress = 0;

    this.dir = { x: 0, y: -1 };  // last movement direction (dash heading)
    this.push = { x: 0, y: 0 };  // external pull (meetings), reset every frame
    this.dashT = 0; this.dashCd = 0; this.invT = 0; this.slowT = 0;
    this.boostT = 0; this.shieldT = 0; this.slipT = 0;
    this.bubble = null; this.bubbleT = 0;
    this.ghostT = 0;

    if (this.perk.dnd) this.shield(C.DND_MS + 2000);
  }

  get x() { return this.sprite.x; }
  get y() { return this.sprite.y; }
  get dashing() { return this.dashT > 0; }
  get shielded() { return this.shieldT > 0; }
  get dead() { return this.sanity <= 0; }
  get dashReady() { return this.dashCd <= 0; }
  get dashCooldownMs() { return C.DASH_COOLDOWN * (this.perk.cardio ? 0.65 : 1); }

  move(ix, iy) {
    if (this.dashT > 0 || this.slipT > 0) return;
    const sp = C.PLAYER_SPEED * this.speedMult
      * (this.slowT > 0 ? C.SLOW_FACTOR : 1)
      * (this.boostT > 0 ? C.COFFEE_BOOST : 1);
    this.sprite.setVelocity(ix * sp + this.push.x, iy * sp + this.push.y);
    if (ix || iy) {
      const len = Math.hypot(ix, iy);
      this.dir = { x: ix / len, y: iy / len };
    }
  }

  dash() {
    if (this.dashCd > 0 || this.slipT > 0) return false;
    this.dashT = C.DASH_MS;
    this.dashCd = this.dashCooldownMs;
    const sp = C.PLAYER_SPEED * C.DASH_MULT * this.speedMult;
    this.sprite.setVelocity(this.dir.x * sp, this.dir.y * sp);
    if (!this.perk.cardio) this.addStress(C.STRESS_DASH);
    Sfx.play('dash');
    return true;
  }

  addStress(n) {
    this.stress = Math.min(100, this.stress + n);
    if (this.stress >= 100) this._panic();
  }

  _panic() {
    this.stress = 0;
    this.slowT = Math.max(this.slowT, 2000);
    this.invT = 0;
    this._damage(C.STRESS_OVERFLOW_HIT);
    this.scene.cameras.main.shake(300, 0.015);
    this.scene.toast(rnd.pick(HIT_TOASTS.panic), '#ff5555');
    Sfx.play('panic');
  }

  // A damaging hit. Returns true if it actually landed.
  hurt(amount, stress = 0) {
    if (this.invT > 0 || this.dead) return false;
    if (this.freeHit) {
      this.freeHit = false;
      this.invT = C.HIT_INVULN_MS;
      this.scene.toast('Remote Friday: that one missed you', '#7fd4ff');
      return false;
    }
    this._damage(amount);
    if (stress && !this.dead) this.addStress(stress);
    return true;
  }

  _damage(amount) {
    this.sanity = Math.max(0, this.sanity - amount);
    this.invT = C.HIT_INVULN_MS;
    this.scene.cameras.main.shake(150, 0.01);
    this.scene.onPlayerHit();
    Sfx.play('hit');
  }

  // A coworker got you talking: slowed, stressed, and you mutter a reply.
  interrupt(stress, slowMs) {
    this.slow(slowMs);
    this.say(rnd.pick(PLAYER_REPLIES));
    this.scene.stats.interrupts++;
    this.scene.breakCombo();
    Sfx.play('talk');
    this.addStress(stress);
  }

  heal(n) { this.sanity = Math.min(this.maxSanity, this.sanity + n); }
  slow(ms) { this.slowT = Math.max(this.slowT, ms); }
  boost() { this.boostT = C.COFFEE_MS * (this.perk.espresso ? 2 : 1); }
  shield(ms) { this.shieldT = Math.max(this.shieldT, ms * (this.perk.dnd ? 1.5 : 1)); }

  slip(ms) {
    if (this.slipT > 0 || this.dashT > 0) return false;
    this.slipT = ms;
    const v = this.sprite.body.velocity;
    const len = Math.hypot(v.x, v.y);
    const d = len > 5 ? { x: v.x / len, y: v.y / len } : this.dir;
    this.sprite.setVelocity(d.x * 270, d.y * 270);
    return true;
  }

  say(message) {
    if (this.bubble) this.bubble.destroy();
    this.bubble = this.scene.add.text(this.x, this.y - 24, message, {
      fontSize: C.BUBBLE_FONT_SIZE,
      color: '#ffffff',
      backgroundColor: '#1c4d33',
      padding: C.BUBBLE_PADDING,
      fontFamily: C.FONT,
    }).setDepth(9).setOrigin(0.5, 1).setAlpha(C.BUBBLE_ALPHA);
    this.bubbleT = C.PLAYER_BUBBLE_MS;
  }

  update(dt) {
    const s = this.sprite;
    const v = s.body.velocity;
    animateWorker(s, 'player', v.x, v.y, this.anim);
    if (this.slipT > 0) s.rotation += dt * 0.02; else s.rotation = 0;

    const tick = (k) => { if (this[k] > 0) this[k] = Math.max(0, this[k] - dt); };
    ['dashT', 'dashCd', 'invT', 'slowT', 'boostT', 'shieldT', 'slipT'].forEach(tick);
    if (this.stress > 0) this.stress = Math.max(0, this.stress - C.STRESS_DECAY * (this.perk.zen ? 2 : 1) * dt / 1000);

    // Dash afterimages
    if (this.dashT > 0) {
      this.ghostT -= dt;
      if (this.ghostT <= 0) {
        this.ghostT = 45;
        const g = this.scene.add.image(s.x, s.y, 'player', s.frame.name)
          .setScale(s.scaleX).setFlipX(s.flipX).setDepth(4).setAlpha(0.5).setTint(0x9fffe0);
        this.scene.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
      }
    }

    // One visual state at a time, most important first
    const now = this.scene.time.now;
    let alpha = 1;
    if (this.invT > 0) alpha = Math.sin(now * 0.04) > 0 ? 1 : 0.3;
    else if (this.dashT > 0) alpha = 0.65;
    s.setAlpha(alpha);
    if (this.shieldT > 0) s.setTint(this.shieldT < 1200 && Math.sin(now * 0.03) > 0 ? 0xffffff : 0x7fd4ff);
    else if (this.boostT > 0) {
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(
        Phaser.Display.Color.ValueToColor(0xff7a00), Phaser.Display.Color.ValueToColor(0xffd9a0),
        100, Math.round(((Math.sin(now * 0.015) + 1) / 2) * 100)
      );
      s.setTint(Phaser.Display.Color.GetColor(c.r, c.g, c.b));
    } else if (this.slowT > 0) s.setTint(0x8f9fc0);
    else s.clearTint();

    if (this.bubble) {
      this.bubbleT -= dt;
      if (this.bubbleT <= 0) {
        this.bubble.destroy();
        this.bubble = null;
      } else {
        this.bubble.setPosition(s.x, s.y - 24);
        if (this.bubbleT < 300) this.bubble.setAlpha(C.BUBBLE_ALPHA * this.bubbleT / 300);
      }
    }
  }
}
