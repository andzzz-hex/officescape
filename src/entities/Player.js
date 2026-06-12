import Phaser from 'phaser';
import { ASSETS } from '../config/assets.js';
import { CONSTANTS } from '../config/constants.js';

export class Player {
  constructor(scene, x, y) {
    this.scene = scene;
    this.sprite = scene.physics.add.sprite(x, y, ASSETS.PLAYER.key, 'back-idle');
    this._facing = 'back';
    this.sprite.setDepth(5);
    this.sprite.setScale(CONSTANTS.CHARACTER_SCALE);
    this.sprite.setCollideWorldBounds(false);
    this.sprite.body.setSize(24, 28, true);

    this.sanity = CONSTANTS.PLAYER_MAX_SANITY;
    this.anxiety = 0;

    this._dashing = false;
    this._dashTimer = 0;
    this._dashCooldown = 0;
    this._invincible = false;
    this._invincibleTimer = 0;
    this._slowed = false;
    this._slowTimer = 0;
    this._boostFactor = 1;
    this._boostTimer = 0;
    this._bubble = null;
    this._bubbleTimer = 0;
  }

  applySlowdown(duration) {
    this._slowed = true;
    this._slowTimer = Math.max(this._slowTimer, duration);
  }

  // Show a short speech bubble above the player (replaces any current one)
  say(message) {
    if (this._bubble) this._bubble.destroy();
    this._bubble = this.scene.add.text(this.sprite.x, this.sprite.y - 22, message, {
      fontSize: CONSTANTS.BUBBLE_FONT_SIZE,
      fill: '#ffffff',
      backgroundColor: '#1c4d33',
      padding: CONSTANTS.BUBBLE_PADDING,
    }).setDepth(7).setOrigin(0.5, 1).setAlpha(CONSTANTS.BUBBLE_ALPHA);
    this._bubbleTimer = CONSTANTS.PLAYER_BUBBLE_DURATION;
  }

  _speedFactor() {
    return (this._slowed ? CONSTANTS.SLOWDOWN_FACTOR : 1) * this._boostFactor;
  }

  setVelocity(vx, vy) {
    if (this._dashing) return;
    const f = this._speedFactor();
    this.sprite.setVelocity(vx * f, vy * f);
  }

  applySpeedBoost(factor, duration) {
    this._boostFactor = factor;
    this._boostTimer = duration;
  }

  triggerDash(vx, vy) {
    if (this._dashCooldown > 0) return;
    if (vx === 0 && vy === 0) return;
    this._dashing = true;
    this._dashTimer = CONSTANTS.DASH_DURATION;
    this._dashCooldown = CONSTANTS.DASH_COOLDOWN;
    const f = this._speedFactor();
    this.sprite.setVelocity(
      vx * CONSTANTS.DASH_MULTIPLIER * f,
      vy * CONSTANTS.DASH_MULTIPLIER * f
    );
    this.sprite.setAlpha(0.6);
    this.addAnxiety(CONSTANTS.ANXIETY_PER_DASH);
  }

  addAnxiety(amount) {
    this.anxiety = Math.min(100, this.anxiety + amount);
    this.scene.events.emit('anxietyChanged', this.anxiety);
    if (this.anxiety >= 100) this._triggerOverflow();
  }

  _triggerOverflow() {
    this.anxiety = 0;
    this.takeSanityDamage(CONSTANTS.ANXIETY_OVERFLOW_SANITY_HIT);
    this._slowed = true;
    this._slowTimer = CONSTANTS.SLOWDOWN_DURATION;
    this.scene.cameras.main.shake(300, 0.015);
    this.scene.events.emit('anxietyOverflow');
    this.scene.events.emit('anxietyChanged', 0);
  }

  takeSanityDamage(amount) {
    if (this._invincible) return;
    this.sanity = Math.max(0, this.sanity - amount);
    this._invincible = true;
    this._invincibleTimer = 800;
    this.scene.events.emit('sanityChanged', this.sanity);
    this.scene.cameras.main.shake(150, 0.01);
  }

  update(delta) {
    const v = this.sprite.body.velocity;
    if (Math.abs(v.x) > 5 || Math.abs(v.y) > 5) {
      // Face the dominant movement axis: up = back view, down = front, else side
      if (Math.abs(v.y) >= Math.abs(v.x)) {
        this._facing = v.y < 0 ? 'back' : 'front';
        this.sprite.setFlipX(false);
      } else {
        this._facing = 'side';
        this.sprite.setFlipX(v.x < 0);
      }
      this.sprite.anims.play(`player-walk-${this._facing}`, true);
    } else if (this.sprite.anims.isPlaying) {
      this.sprite.anims.stop();
      this.sprite.setFrame(`${this._facing}-idle`);
    }

    if (this._dashing) {
      this._dashTimer -= delta;
      if (this._dashTimer <= 0) {
        this._dashing = false;
        this.sprite.setAlpha(1);
      }
    }
    if (this._dashCooldown > 0) this._dashCooldown -= delta;

    if (this._invincible) {
      this._invincibleTimer -= delta;
      if (this._invincibleTimer <= 0) {
        this._invincible = false;
        if (!this._slowed) this.sprite.setAlpha(1);
      } else {
        this.sprite.setAlpha(Math.sin(this._invincibleTimer * 0.03) > 0 ? 1 : 0.3);
      }
    }

    if (this._slowed) {
      this._slowTimer -= delta;
      if (this._slowTimer <= 0) {
        this._slowed = false;
        if (!this._invincible) this.sprite.setAlpha(1);
      }
    }

    if (this._boostTimer > 0) {
      this._boostTimer -= delta;
      if (this._boostTimer <= 0) {
        this._boostFactor = 1;
        this.sprite.clearTint();
      } else {
        // Caffeinated: pulse between deep and pale orange
        const pulse = (Math.sin(this.scene.time.now * 0.015) + 1) / 2;
        const c = Phaser.Display.Color.Interpolate.ColorWithColor(
          Phaser.Display.Color.ValueToColor(0xff7a00),
          Phaser.Display.Color.ValueToColor(0xffd9a0),
          100, Math.round(pulse * 100)
        );
        this.sprite.setTint(Phaser.Display.Color.GetColor(c.r, c.g, c.b));
      }
    }

    if (this._bubble) {
      this._bubbleTimer -= delta;
      if (this._bubbleTimer <= 0) {
        this._bubble.destroy();
        this._bubble = null;
      } else {
        this._bubble.setPosition(this.sprite.x, this.sprite.y - 22);
        if (this._bubbleTimer < 300) {
          this._bubble.setAlpha(CONSTANTS.BUBBLE_ALPHA * this._bubbleTimer / 300);
        }
      }
    }
  }

  get isDead() { return this.sanity <= 0; }
}
