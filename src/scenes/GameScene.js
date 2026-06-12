import Phaser from 'phaser';
import { ASSETS } from '../config/assets.js';
import { CONSTANTS } from '../config/constants.js';
import { Player } from '../entities/Player.js';
import { InputSystem } from '../systems/InputSystem.js';
import { ScrollSystem } from '../systems/ScrollSystem.js';
import { ProceduralGen } from '../systems/ProceduralGen.js';
import { EnemySpawner } from '../systems/EnemySpawner.js';
import { PropSpawner } from '../systems/PropSpawner.js';
import { ClockSystem } from '../systems/ClockSystem.js';
import { HUD } from '../ui/HUD.js';

const WORLD_HALF_H = 9_999_999;

export default class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  init(data) {
    this._day = data.day || 1;
    if (this._day === 1) this.registry.set('totalOvertime', 0);
  }

  create() {
    this._gameOver = false;
    this._elapsedMs = 0;
    this.physics.world.timeScale = 1;
    this.cameras.main.fadeIn(500, 0, 0, 0);

    const diff = 1 + (this._day - 1) * CONSTANTS.DIFFICULTY_RAMP;

    this.physics.world.setBounds(0, -WORLD_HALF_H, CONSTANTS.WORLD_WIDTH, WORLD_HALF_H * 2 + 854);
    this.cameras.main.setBounds(0, -WORLD_HALF_H, CONSTANTS.WORLD_WIDTH, WORLD_HALF_H * 2 + 854);

    // Slowly drifting parallax background (fixed to camera, texture scrolls)
    this._bg = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, ASSETS.TILE_FLOOR.key)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(0);
    this._bgDrift = 0;

    // Physics groups
    this._staticGroup     = this.physics.add.staticGroup();
    this._enemyGroup      = this.physics.add.group();
    this._projectileGroup = this.physics.add.group();
    this._popupGroup      = this.physics.add.group();
    this._coffeeGroup     = this.physics.add.group();

    // Systems + entities
    this._clock        = new ClockSystem();
    this._scroll       = new ScrollSystem(diff);
    this._procGen      = new ProceduralGen(this, this._staticGroup, this._coffeeGroup, this._day);
    this._input        = new InputSystem(this);
    this._player       = new Player(this, this._procGen.corridorAt(700).centerX, 700);
    this._enemySpawner = new EnemySpawner(this, this._enemyGroup, diff, this._procGen);
    this._propSpawner  = new PropSpawner(this, this._projectileGroup, this._popupGroup, this._procGen, this._day);
    this._hud          = new HUD(this, this._day);

    // Generate initial chunks (this also places the exit door eventually)
    this._procGen.update(this._player.sprite.y);

    // Camera
    this.cameras.main.startFollow(this._player.sprite, true, 1, 1);
    this.cameras.main.setDeadzone(0, 50);

    // Colliders
    this.physics.add.collider(this._player.sprite, this._staticGroup);

    // Projectile → sanity damage
    this.physics.add.overlap(
      this._player.sprite, this._projectileGroup,
      (_, proj) => {
        proj.destroy();
        this._player.takeSanityDamage(CONSTANTS.SANITY_DAMAGE);
        this._checkBurnout();
      }
    );

    // PopUp NPC → interruption: slows the player, who mutters a canned reply.
    // One hit per NPC; it stays visible (dimmed) until it scrolls off.
    this.physics.add.overlap(
      this._player.sprite, this._popupGroup,
      (_, npc) => {
        if (npc._active && !npc._hit) {
          npc._hit = true;
          npc.setAlpha(0.5);
          this._player.applySlowdown(CONSTANTS.NPC_SLOW_DURATION);
          this._player.say(CONSTANTS.PLAYER_REPLIES[
            Phaser.Math.Between(0, CONSTANTS.PLAYER_REPLIES.length - 1)
          ]);
          this._player.addAnxiety(CONSTANTS.ANXIETY_PER_CONTACT);
          this._checkBurnout();
        }
      }
    );

    // Chasing enemy → one-shot anxiety hit, then the enemy stops and dissolves
    this.physics.add.overlap(
      this._player.sprite, this._enemyGroup,
      (_, enemySprite) => {
        const enemy = enemySprite._enemy;
        if (!enemy || enemy._dissolving) return;
        enemy.dissolve();
        this._player.addAnxiety(CONSTANTS.ANXIETY_PER_CONTACT);
        this._checkBurnout();
      }
    );

    // Coffee pickup → temporary speed boost (plus a small anxiety jolt)
    this.physics.add.overlap(
      this._player.sprite, this._coffeeGroup,
      (_, coffee) => {
        coffee.destroy();
        this._player.applySpeedBoost(CONSTANTS.COFFEE_BOOST_FACTOR, CONSTANTS.COFFEE_BOOST_DURATION);
        this._player.addAnxiety(CONSTANTS.ANXIETY_PER_COFFEE);
      }
    );

    // Exit overlap — set up after exit sprite is generated
    this._exitOverlapSet = false;
  }

  update(_time, delta) {
    if (this._gameOver) return;

    // The whole game gradually speeds up as time passes; each day starts faster
    this._elapsedMs += delta;
    const speedup = Math.min(
      CONSTANTS.GAME_SPEEDUP_MAX,
      1 + (this._day - 1) * CONSTANTS.DAY_START_SPEEDUP
        + (this._elapsedMs / 1000) * CONSTANTS.GAME_SPEEDUP_RATE
    );
    this.physics.world.timeScale = 1 / speedup;

    const { vx, vy, dash } = this._input.getInput();

    if (dash) {
      const v = this._dashVelocity(dash);
      this._player.triggerDash(v.vx, v.vy);
    } else {
      this._player.setVelocity(vx, vy);
    }

    const cam = this.cameras.main;
    this._bgDrift += CONSTANTS.BG_DRIFT * (delta / 1000);
    this._bg.tilePositionX = cam.scrollX * CONSTANTS.BG_PARALLAX;
    this._bg.tilePositionY = cam.scrollY * CONSTANTS.BG_PARALLAX - this._bgDrift;

    this._player.update(delta);
    this._clock.update(delta);
    this._scroll.update(delta);
    this._procGen.update(this._player.sprite.y);
    this._enemySpawner.update(this._player, this._scroll.scrollSpeed);
    this._propSpawner.update();
    this._hud.updateClock(this._clock.displayTime, this._clock.isOvertime);

    // Wire exit overlap as soon as the exit sprite is generated
    if (!this._exitOverlapSet && this._procGen.exitSprite) {
      this._exitOverlapSet = true;
      this.physics.add.overlap(
        this._player.sprite, this._procGen.exitSprite,
        () => this._triggerDayEnd()
      );
    }
  }

  _dashVelocity(zone) {
    const s = CONSTANTS.PLAYER_SPEED;
    switch (zone) {
      case 'left':  return { vx: -s, vy: 0 };
      case 'right': return { vx:  s, vy: 0 };
      case 'up':    return { vx: 0, vy: -s };
      case 'down':  return { vx: 0, vy:  s };
    }
    return { vx: 0, vy: 0 };
  }

  _checkBurnout() {
    if (this._player.isDead) this._triggerBurnout();
  }

  _triggerBurnout() {
    if (this._gameOver) return;
    this._gameOver = true;
    this._input.destroy();
    this.time.delayedCall(400, () => {
      this.scene.start('GameOverScene', { day: this._day });
    });
  }

  _triggerDayEnd() {
    if (this._gameOver) return;
    this._gameOver = true;
    this._input.destroy();
    this._player.sprite.setVelocity(0, 0);

    const overtime = this._clock.overtimeSeconds;
    const total = (this.registry.get('totalOvertime') || 0) + overtime;
    this.registry.set('totalOvertime', total);

    this.cameras.main.fadeOut(900, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('DayEndScene', {
        day: this._day,
        overtimeSeconds: overtime,
        totalOvertime: total,
      });
    });
  }
}
