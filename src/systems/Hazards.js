// Everything in the office that wants a piece of your time:
// coworkers (chatters, managers, interns, cubicle pop-ups), flying emails,
// rolling chairs, copier paper, wet floors, meeting-room gravity wells —
// and The Boss, who never runs and never stops.
import Phaser from 'phaser';
import { C } from '../config/constants.js';
import { rnd, clamp } from '../core/rng.js';
import { Sfx } from '../core/audio.js';
import { animateWorker } from '../gfx/workers.js';
import { BUBBLES, HIT_TOASTS, emailSubject } from '../config/text.js';
import { yToRow } from './Level.js';

function makeBubble(scene, x, y, text, bg = '#333333') {
  const t = scene.add.text(x, y, text, {
    fontSize: C.BUBBLE_FONT_SIZE,
    color: '#ffffff',
    backgroundColor: bg,
    padding: C.BUBBLE_PADDING,
    wordWrap: { width: C.BUBBLE_WRAP_WIDTH },
    fontFamily: C.FONT,
  }).setDepth(8).setOrigin(0.5, 1).setAlpha(C.BUBBLE_ALPHA);
  scene.bubbles.push(t); // GameScene fades these when they cover the player
  return t;
}

// ── Base entity ────────────────────────────────────────────────────────
class Ent {
  constructor(hz, h) {
    this.hz = hz;
    this.h = h;
    this.scene = hz.scene;
    this.player = hz.player;
    this.dead = false;
    this.gone = false;   // resolved: fading out, no longer interactive
    this.parts = [];     // every game object owned by this entity
  }

  add(o) { this.parts.push(o); return o; }

  dist() {
    return Phaser.Math.Distance.Between(this.sprite.x, this.sprite.y, this.player.x, this.player.y);
  }

  update() {}
  touch() {}

  // Fade away for good (never respawns when its chunk reloads)
  fadeOut(ms = 600) {
    this.h.dead = true;
    this.gone = true;
    if (this.sprite && this.sprite.body) this.sprite.body.enable = false;
    for (const p of this.parts) p._fading = true;
    this.scene.tweens.add({
      targets: this.parts.filter((p) => p.active),
      alpha: 0,
      duration: ms,
      onComplete: () => this.destroy(),
    });
  }

  destroy() {
    if (this.dead) return;
    this.dead = true;
    this.scene.tweens.killTweensOf(this.parts);
    for (const p of this.parts) p.destroy();
  }
}

// ── Coworkers on foot ──────────────────────────────────────────────────
class Walker extends Ent {
  constructor(hz, h) {
    super(hz, h);
    this.key = h.key || (h.key = rnd.pick(hz.npcKeys));
    this.sprite = this.add(hz.walkers.create(h.x, h.y, this.key, 'front-idle'));
    this.sprite.setDepth(5).setScale(C.CHARACTER_SCALE);
    this.sprite.body.setSize(16, 14).setOffset(8, 20);
    this.sprite._ent = this;
    this.anim = { facing: 'front' };
    this.state = 'idle';
    this.t = 0;
    this.dodged = false;
    this.bub = null;
  }

  say(text, bg) {
    if (this.bub) {
      this.parts.splice(this.parts.indexOf(this.bub), 1);
      this.bub.destroy();
    }
    this.bub = this.add(makeBubble(this.scene, this.sprite.x, this.sprite.y - 24, text, bg));
  }

  syncBubble() {
    if (this.bub && this.bub.active) this.bub.setPosition(this.sprite.x, this.sprite.y - 24);
  }

  walk(vx, vy) {
    this.sprite.setVelocity(vx, vy);
    animateWorker(this.sprite, this.key, vx, vy, this.anim);
  }

  toward(speed) {
    const dx = this.player.x - this.sprite.x, dy = this.player.y - this.sprite.y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: (dx / len) * speed, y: (dy / len) * speed };
  }

  // The player dashed straight through us
  dodge() {
    if (this.dodged) return;
    this.dodged = true;
    this.scene.onDodge(this.sprite.x, this.sprite.y);
  }
}

// Notices you, chases you, wants to tell you about their weekend.
class Chatter extends Walker {
  update(dt) {
    if (this.gone) return this.syncBubble();
    const p = this.player;
    const d = this.dist();
    if (this.state === 'idle') {
      if (d < C.CHATTER_NOTICE && !p.shielded) {
        this.state = 'chase';
        this.t = C.CHATTER_CHASE_MS + this.hz.day * 250;
        this.say(rnd.pick(BUBBLES.chatter));
        Sfx.play('alert');
      }
    } else if (this.state === 'chase') {
      this.t -= dt;
      if (this.t <= 0 || d > 470 || p.shielded) {
        this.walk(0, 0);
        this.say(rnd.pick(BUBBLES.giveUp));
        this.fadeOut(1300);
      } else {
        const v = this.toward(this.hz.chatterSpeed);
        this.walk(v.x, v.y);
      }
    }
    this.syncBubble();
  }

  touch() {
    if (this.gone) return;
    const p = this.player;
    if (p.dashing) return this.dodge();
    if (p.shielded) return;
    if (this.state === 'idle') this.say(rnd.pick(BUBBLES.chatter));
    this.walk(0, 0);
    p.interrupt(18, 1100);
    this.fadeOut(800);
  }
}

// Telegraphs, then charges in a straight line. Dodge sideways.
class Manager extends Walker {
  constructor(hz, h) {
    super(hz, h);
    this.charges = 2;
    this.mark = this.add(this.scene.add.image(h.x, h.y - 40, 'exclaim').setDepth(8).setVisible(false));
  }

  update(dt) {
    if (this.gone) return this.syncBubble();
    const p = this.player;
    this.t -= dt;
    if (this.state === 'idle') {
      if (this.dist() < C.MANAGER_NOTICE && !p.shielded) {
        this.state = 'windup';
        this.t = 650;
        this.say(rnd.pick(BUBBLES.manager), '#7a1f1f');
        this.mark.setVisible(true);
        Sfx.play('alert');
      }
    } else if (this.state === 'windup') {
      this.sprite.x += Math.sin(this.scene.time.now * 0.08) * 0.6; // impatient shuffle
      if (this.t <= 0) {
        this.state = 'charge';
        this.t = 750;
        this.dirV = this.toward(C.MANAGER_CHARGE_SPEED);
        this.mark.setVisible(false);
        this.charges--;
      }
    } else if (this.state === 'charge') {
      this.walk(this.dirV.x, this.dirV.y);
      if (this.t <= 0) {
        this.state = 'rest';
        this.t = 1300;
        this.walk(0, 0);
      }
    } else if (this.state === 'rest' && this.t <= 0) {
      if (this.charges > 0) this.state = 'idle';
      else {
        this.say(rnd.pick(BUBBLES.giveUp), '#7a1f1f');
        this.fadeOut(1300);
      }
    }
    this.mark.setPosition(this.sprite.x, this.sprite.y - 44);
    this.syncBubble();
  }

  touch() {
    if (this.gone || this.state !== 'charge') return;
    const p = this.player;
    if (p.dashing) return this.dodge();
    if (p.shielded) return;
    this.walk(0, 0);
    if (p.hurt(14, 15)) {
      this.scene.toast(rnd.pick(HIT_TOASTS.manager), '#ff8866');
      this.scene.breakCombo();
    }
    this.fadeOut(800);
  }
}

// Wanders at speed with no idea where anything is.
class Intern extends Walker {
  update(dt) {
    if (this.gone) return this.syncBubble();
    this.t -= dt;
    const b = this.sprite.body.blocked;
    if (this.t <= 0 || b.left || b.right || b.up || b.down) {
      this.t = rnd.range(600, 1500);
      const a = rnd.range(0, Math.PI * 2);
      this.v = { x: Math.cos(a) * C.INTERN_SPEED, y: Math.sin(a) * C.INTERN_SPEED };
    }
    this.walk(this.v.x, this.v.y);
    this.syncBubble();
  }

  touch() {
    if (this.gone) return;
    const p = this.player;
    if (p.dashing) return this.dodge();
    if (p.shielded) return;
    this.walk(0, 0);
    this.say(rnd.pick(BUBBLES.intern), '#2e5a7a');
    p.interrupt(12, 700);
    this.fadeOut(1000);
  }
}

// Prairie-dogs out of a cubicle as you walk past.
class Popup extends Ent {
  constructor(hz, h) {
    super(hz, h);
    this.key = h.key || (h.key = rnd.pick(hz.npcKeys));
    this.sprite = this.add(hz.flyers.create(h.x, h.y - 26, this.key, 'front-idle'));
    this.sprite.setDepth(4).setScale(C.CHARACTER_SCALE).setAlpha(0);
    this.sprite.body.setSize(18, 22).setOffset(7, 12);
    this.sprite.body.enable = false;
    this.sprite._ent = this;
    this.state = 'hidden';
  }

  update() {
    if (this.state !== 'hidden' || this.player.shielded || this.dist() > C.POPUP_NOTICE) return;
    this.state = 'rising';
    this.bub = this.add(makeBubble(this.scene, this.h.x, this.h.y - 26, rnd.pick(BUBBLES.popup)));
    Sfx.play('alert');
    this.scene.tweens.add({
      targets: this.sprite, y: this.h.y, alpha: 1, duration: 280, ease: 'Back.easeOut',
      onComplete: () => { this.state = 'up'; this.sprite.body.enable = true; },
    });
  }

  touch() {
    if (this.state !== 'up') return;
    const p = this.player;
    if (p.dashing) {
      if (!this.dodged) { this.dodged = true; this.scene.onDodge(this.sprite.x, this.sprite.y); }
      return;
    }
    if (p.shielded) return;
    this.state = 'hit';
    this.h.dead = true;
    this.sprite.setAlpha(0.5);
    p.interrupt(16, 1300);
  }
}

// An office chair with somewhere to be.
class Roller extends Ent {
  constructor(hz, h) {
    super(hz, h);
    this.sprite = this.add(hz.flyers.create(h.x, h.y, 'rollchair'));
    this.sprite.setDepth(4);
    this.sprite._ent = this;
    this.dir = rnd.pick([-1, 1]);
    this.speed = C.ROLLER_SPEED * rnd.range(0.8, 1.3);
    this.cd = 0;
  }

  update(dt) {
    const c = this.hz.level.corridorAt(this.sprite.y);
    if (this.sprite.x < c.leftX + 18) this.dir = 1;
    else if (this.sprite.x > c.rightX - 18) this.dir = -1;
    this.sprite.setVelocity(this.dir * this.speed, 0);
    this.sprite.rotation += this.dir * dt * 0.006;
    this.cd -= dt;
  }

  touch() {
    if (this.cd > 0 || this.player.dashing) return;
    this.cd = 900;
    if (this.player.hurt(8, 6)) {
      this.player.slow(500);
      this.scene.toast(rnd.pick(HIT_TOASTS.roller), '#ff8866');
      this.scene.breakCombo();
    }
  }
}

// Fires sheets of paper across the room at face height.
class Copier extends Ent {
  constructor(hz, h) {
    super(hz, h);
    this.t = rnd.range(500, 1500);
    this.papers = [];
  }

  update(dt) {
    this.t -= dt;
    if (this.t <= 0) {
      this.t = 1500;
      if (Math.abs(this.player.y - this.h.y) < 420) this._fire();
    }
    this.papers = this.papers.filter((s) => {
      if (!s.active) return false;
      s._life -= dt;
      if (s._life <= 0) { s.destroy(); return false; }
      return true;
    });
  }

  _fire() {
    const s = this.add(this.hz.flyers.create(this.h.x + this.h.dir * 30, this.h.y, 'paper'));
    s.setDepth(6).setVelocity(this.h.dir * C.PAPER_SPEED, 0).setAngularVelocity(320);
    s._ent = this;
    s._life = 1900;
    this.papers.push(s);
    this.parts = this.parts.filter((p) => p.active);
    if (Math.abs(this.player.y - this.h.y) < 220) Sfx.play('paper');
  }

  touch(s) {
    const p = this.player;
    if (p.dashing) return;
    s.destroy();
    if (p.shielded) return;
    if (p.hurt(6, 8)) {
      this.scene.toast(rnd.pick(HIT_TOASTS.paper), '#ff8866');
      this.scene.breakCombo();
    }
  }
}

// A meeting in progress. It has gravity. Do not get pulled in.
class Vortex extends Ent {
  constructor(hz, h) {
    super(hz, h);
    this.sprite = this.add(this.scene.add.image(h.x, h.y, 'aura').setDepth(2).setTint(0xb060ff).setScale(1.75));
    this.label = this.add(this.scene.add.text(h.x, h.y - 46, 'MEETING IN PROGRESS', {
      fontSize: '10px', color: '#e8d0ff', backgroundColor: '#3a1f5a', padding: { x: 4, y: 2 }, fontFamily: C.FONT,
    }).setOrigin(0.5).setDepth(8));
    this.scene.tweens.add({ targets: this.sprite, scale: 1.95, alpha: 0.7, yoyo: true, repeat: -1, duration: 700 });
    this.cd = 0;
  }

  update(dt) {
    this.cd -= dt;
    this.sprite.setVisible(this.cd <= 0);
    if (this.cd > 0) return;
    const p = this.player;
    const dx = this.h.x - p.x, dy = this.h.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d > C.VORTEX_RADIUS || p.shielded || p.dashing) return;
    const f = C.VORTEX_PULL * (2 - d / C.VORTEX_RADIUS);
    p.push.x += (dx / d) * f;
    p.push.y += (dy / d) * f;
    if (d < 64) {
      this.cd = 6000;
      if (p.hurt(10, 22)) {
        p.slow(1400);
        this.scene.toast(rnd.pick(HIT_TOASTS.vortex), '#d0a0ff');
        this.scene.breakCombo();
      }
    }
  }
}

class Puddle extends Ent {
  constructor(hz, h) {
    super(hz, h);
    this.sprite = this.add(hz.flyers.create(h.x, h.y, 'puddle'));
    this.sprite.setDepth(1);
    this.sprite._ent = this;
    this.add(this.scene.add.image(h.x + 28, h.y - 10, 'sign').setDepth(3));
  }

  touch() {
    const p = this.player;
    if (!p.slip(650)) return;
    p.addStress(6);
    this.scene.toast(rnd.pick(HIT_TOASTS.puddle), '#7fd4ff');
    Sfx.play('slip');
  }
}

const TYPES = {
  chatter: Chatter, manager: Manager, intern: Intern, popup: Popup,
  roller: Roller, copier: Copier, vortex: Vortex, puddle: Puddle,
};

// ── The Boss ───────────────────────────────────────────────────────────
class Boss {
  constructor(hz) {
    this.hz = hz;
    const scene = hz.scene;
    const p = hz.player;
    this.x = p.x;
    this.y = p.y + 360;
    this.wait = C.BOSS_HEAD_START_MS;
    this.pause = 0;
    this.sayT = 1500;
    this.anim = { facing: 'back' };
    // Everything below the boss is "overtime"
    this.band = scene.add.rectangle(0, 0, C.W * 3, 900, 0xff2222, 0.16).setOrigin(0.5, 0).setDepth(4);
    this.edge = scene.add.rectangle(0, 0, C.W * 3, 3, 0xff4444, 0.7).setOrigin(0.5, 0).setDepth(4);
    this.sprite = scene.add.sprite(this.x, this.y, 'boss', 'back-idle').setScale(1.9).setDepth(6);
    this.bub = null;
  }

  get gap() { return this.y - this.hz.player.y; }

  update(dt) {
    const { player, scene, level } = this.hz;
    let moving = false;
    if (this.wait > 0) this.wait -= dt;
    else if (this.pause > 0) this.pause -= dt;
    else { this.y -= this.hz.bossSpeed * dt / 1000; moving = true; }
    this.y = Math.min(this.y, player.y + C.BOSS_MAX_GAP);

    const c = level.corridorAt(this.y);
    this.x = clamp(this.x + (player.x - this.x) * Math.min(1, dt * 0.004), c.leftX + 24, c.rightX - 24);
    this.sprite.setPosition(this.x, this.y);
    animateWorker(this.sprite, 'boss', 0, moving ? -50 : 0, this.anim);
    this.band.setPosition(player.x, this.y + 12);
    this.edge.setPosition(player.x, this.y + 12);

    this.sayT -= dt;
    if (this.sayT <= 0 && this.gap < 420) {
      this.sayT = rnd.range(3200, 5200);
      this._say(rnd.pick(BUBBLES.boss));
    }
    if (this.bub) {
      this.bubT -= dt;
      if (this.bubT <= 0) { this.bub.destroy(); this.bub = null; } else this.bub.setPosition(this.x, this.y - 44);
    }

    // Caught
    if (this.pause <= 0 && this.wait <= 0 && player.y > this.y - 36) {
      this.pause = 2300;
      this.y = Math.max(this.y, player.y + 44);
      this._say(rnd.pick(BUBBLES.boss));
      if (player.hurt(22, 25)) {
        scene.toast(rnd.pick(HIT_TOASTS.boss), '#ff5555');
        scene.breakCombo();
        Sfx.play('boss');
      }
    }
  }

  _say(text) {
    if (this.bub) this.bub.destroy();
    this.bub = makeBubble(this.hz.scene, this.x, this.y - 44, text, '#7a1f1f');
    this.bubT = 1900;
  }
}

// ── Manager of all of the above ────────────────────────────────────────
export class Hazards {
  constructor(scene, player, level, run, mods, npcKeys) {
    this.scene = scene;
    this.player = player;
    this.level = level;
    this.mods = mods;
    this.npcKeys = npcKeys;
    this.day = run.day;

    const d = Math.min(run.day, 12);
    this.chatterSpeed = C.CHATTER_SPEED * (1 + d * 0.035);
    this.emailInterval = (C.EMAIL_INTERVAL / mods.emails / (1 + d * 0.06)) * (run.perks.includes('inbox') ? 1.67 : 1);
    this.emailSpeed = C.EMAIL_SPEED * (1 + d * 0.03);
    this.bossSpeed = ((level.total * C.TILE) / (level.data.par * 0.95)) * mods.boss * (run.perks.includes('union') ? 0.88 : 1);

    this.walkers = scene.physics.add.group(); // collide with furniture
    this.flyers = scene.physics.add.group();  // don't
    this.ents = new Set();
    this.mails = [];
    this.emailT = 3500;
    this.stormT = 0;

    const touch = (_, s) => { if (s.active && s._ent && !s._ent.dead) s._ent.touch(s); };
    scene.physics.add.overlap(player.sprite, this.walkers, touch);
    scene.physics.add.overlap(player.sprite, this.flyers, touch);
    scene.physics.add.collider(this.walkers, level.solids);

    this.boss = new Boss(this);
  }

  spawn(h) {
    const e = new TYPES[h.type](this, h);
    this.ents.add(e);
    return e;
  }

  // "Reply-all storm": a burst of extra email for a while
  storm(ms) { this.stormT = ms; }

  update(dt) {
    for (const e of this.ents) {
      if (e.dead) this.ents.delete(e);
      else e.update(dt);
    }
    this._emails(dt);
    this.boss.update(dt);
  }

  _emails(dt) {
    const scene = this.scene;
    const cam = scene.cameras.main;
    if (this.stormT > 0) this.stormT -= dt;
    this.emailT -= dt * (this.stormT > 0 ? 3.5 : 1);
    if (this.emailT <= 0) {
      this.emailT = this.emailInterval * rnd.range(0.7, 1.3);
      const y = cam.scrollY - 20;
      if (yToRow(y) < this.level.total) {
        const c = this.level.corridorAt(y);
        const x = clamp(this.player.x + rnd.range(-140, 140), c.leftX + 14, c.rightX - 14);
        const s = this.flyers.create(x, y, 'email');
        s.setDepth(6).setVelocity(rnd.range(-25, 25), this.emailSpeed);
        s._ent = this;
        this.mails.push(s);
      }
    }
    const cull = cam.scrollY + cam.height + 40;
    this.mails = this.mails.filter((s) => {
      if (!s.active) return false;
      s.rotation = Math.sin((scene.time.now + s.x * 9) * 0.008) * 0.25;
      if (s.y > cull) { s.destroy(); return false; }
      return true;
    });
  }

  // Email overlap (Hazards itself acts as the entity for mail sprites)
  get dead() { return false; }
  touch(s) {
    const p = this.player;
    if (p.dashing) {
      if (!s._dodged) { s._dodged = true; this.scene.onDodge(s.x, s.y); }
      return;
    }
    s.destroy();
    if (p.shielded) {
      this.scene.floatText(s.x, s.y, 'Auto-reply: OOO', '#7fd4ff');
      return;
    }
    if (p.hurt(8, 12)) {
      this.scene.stats.emails++;
      this.scene.floatText(s.x, s.y - 12, emailSubject(rnd), '#ffffff');
      this.scene.breakCombo();
      Sfx.play('email');
    }
  }
}
