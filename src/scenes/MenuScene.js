import Phaser from 'phaser';
import { C } from '../config/constants.js';
import { Save } from '../core/save.js';
import { rnd } from '../core/rng.js';
import { Sfx } from '../core/audio.js';
import { newRun, fmtScore, hex } from '../core/run.js';
import { buildPlayer, buildCoworkers, buildTheme, currentTheme, NPC_KEYS } from '../gfx/build.js';
import { THEMES, SKINS, HAIR_STYLES, HAIR_COLORS, OUTFITS, ACCESSORIES, DRESS_CODES } from '../config/themes.js';
import { personName, jobTitle, companyName, MENU_TIPS } from '../config/text.js';
import { makeButton, uiText, panel } from '../ui/widgets.js';

// Main menu: your employee badge, look + office customisation, and CLOCK IN.
// Every change is saved immediately and the scene simply rebuilds itself.
export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create() {
    // Textures are only rebuilt here, after the previous incarnation of the
    // scene (and every sprite using them) has been torn down.
    if (this.registry.get('rebuild')) {
      this.registry.set('rebuild', false);
      buildTheme(this);
      buildPlayer(this);
      buildCoworkers(this);
    }
    const d = Save.data;
    const theme = currentTheme();
    const ui = theme.ui;
    const cx = C.W / 2;
    const btnStyle = { color: ui.primary, bg: hex(theme.ui.panel) };

    this.cameras.main.setBackgroundColor(theme.void);
    this.bg = this.add.tileSprite(0, 0, C.W, C.H, 'floor_office').setOrigin(0, 0).setAlpha(0.3);
    this._commuters();

    // ── Title ───────────────────────────────────────────────────────
    uiText(this, cx, 26, `${d.company.toUpperCase()} presents`, 11, ui.dim);
    const title = uiText(this, cx, 72, 'OFFICE ESCAPE', 46, ui.primary, { stroke: '#000000', strokeThickness: 6 });
    this.tweens.add({ targets: title, scale: 1.04, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.easeInOut' });
    uiText(this, cx, 112, "It's 16:59. Run.", 16, ui.warn);

    // ── Employee badge ──────────────────────────────────────────────
    panel(this, cx, 212, 444, 150, theme.ui.panel, theme.ui.stroke);
    this.add.tileSprite(84, 218, 104, 104, 'floor_office');
    this.add.tileSprite(84, 174, 104, 16, 'wall');
    this.add.image(60, 202, 'f_plant');
    const me = this.add.sprite(92, 224, 'player', 'front-idle').setScale(3);
    me.play('player-walk-front');
    uiText(this, 84, 280, 'EMPLOYEE OF THE MINUTE', 7, ui.dim);

    const tx = 150;
    this.add.text(tx, 150, d.name, { fontSize: '20px', color: '#ffffff', fontFamily: C.FONT });
    this.add.text(tx, 177, d.title, { fontSize: '11px', color: ui.primary, fontFamily: C.FONT, wordWrap: { width: 290 } });
    this.add.text(tx, 208, d.company, { fontSize: '11px', color: ui.dim, fontFamily: C.FONT });
    this.add.text(tx, 224, `Badge #${String(d.name.length * 7919 % 9000 + 1000)} · Floor ${d.title.length % 30 + 2}`, {
      fontSize: '10px', color: ui.dim, fontFamily: C.FONT,
    });
    makeButton(this, tx + 70, 262, 'NEW IDENTITY', () => {
      d.name = personName(rnd);
      d.title = jobTitle(rnd);
      d.company = companyName(rnd);
      this._changed();
    }, { ...btnStyle, size: 12, padX: 10, padY: 6 });
    makeButton(this, tx + 214, 262, 'SHUFFLE LOOK', () => {
      d.worker = {
        hair: rnd.int(0, HAIR_STYLES.length - 1),
        hairColor: rnd.int(0, HAIR_COLORS.length - 1),
        skin: rnd.int(0, SKINS.length - 1),
        outfit: rnd.int(0, OUTFITS.length - 1),
        accessory: rnd.int(0, ACCESSORIES.length - 1),
      };
      this._changed();
    }, { ...btnStyle, size: 12, padX: 10, padY: 6 });

    // ── Customisation rows ──────────────────────────────────────────
    const w = d.worker;
    const rows = [
      ['HAIR', HAIR_STYLES, () => w.hair, (v) => { w.hair = v; }],
      ['HAIR COLOUR', HAIR_COLORS, () => w.hairColor, (v) => { w.hairColor = v; }],
      ['SKIN', SKINS, () => w.skin, (v) => { w.skin = v; }],
      ['OUTFIT', OUTFITS, () => w.outfit, (v) => { w.outfit = v; }],
      ['EXTRAS', ACCESSORIES, () => w.accessory, (v) => { w.accessory = v; }],
      ['COWORKERS', DRESS_CODES, () => d.dress, (v) => { d.dress = v; }],
      ['OFFICE', THEMES, () => d.theme, (v) => { d.theme = v; }],
    ];
    uiText(this, cx, 306, '— HR FILE: CUSTOMISE —', 11, ui.dim);
    rows.forEach(([label, options, get, set], i) => {
      const y = 338 + i * 42;
      this.add.rectangle(cx, y, 444, 36, theme.ui.panel, 0.85);
      this.add.text(28, y, label, { fontSize: '13px', color: ui.dim, fontFamily: C.FONT }).setOrigin(0, 0.5);
      uiText(this, 318, y, options[get()].name, 15, '#ffffff');
      const step = (dir) => () => {
        set((get() + dir + options.length) % options.length);
        this._changed();
      };
      makeButton(this, 196, y, '◀', step(-1), { ...btnStyle, size: 18, padX: 16, padY: 7 });
      makeButton(this, 440, y, '▶', step(1), { ...btnStyle, size: 18, padX: 16, padY: 7 });
    });
    uiText(this, cx, 338 + rows.length * 42 - 6, `"${theme.tagline}"`, 11, ui.warn);

    // ── Sound + play ────────────────────────────────────────────────
    const toggle = (x, label, key) => makeButton(this, x, 672, `${label}: ${d[key] ? 'ON' : 'OFF'}`, () => {
      d[key] = !d[key];
      Sfx.syncMusic();
      this._changed();
    }, { ...btnStyle, size: 12, padX: 10, padY: 6 });
    toggle(cx - 70, 'SOUND', 'sound');
    toggle(cx + 70, 'MUZAK', 'music');

    const play = makeButton(this, cx, 736, '  CLOCK IN  ', () => this._start(), {
      size: 30, color: '#0a0a12', bg: ui.primary, padX: 26, padY: 14,
    });
    play.off('pointerover').off('pointerout');
    this.tweens.add({ targets: play, scale: 1.06, yoyo: true, repeat: -1, duration: 600, ease: 'Sine.easeInOut' });
    this.input.keyboard.once('keydown-ENTER', () => this._start());

    const best = d.best.score
      ? `BEST: ${fmtScore(d.best.score)} pts · reached day ${d.best.day} · ${d.runs} shifts worked`
      : 'No shifts on record. HR is watching.';
    uiText(this, cx, 786, best, 11, '#ffffff');
    uiText(this, cx, 806, 'MOVE: on-screen arrows / WASD   SPRINT: double-tap / SPACE', 10, ui.warn);
    uiText(this, cx, 830, rnd.pick(MENU_TIPS), 10, ui.dim, { wordWrap: { width: 440 }, align: 'center' });
  }

  // Coworkers wandering across the backdrop
  _commuters() {
    for (let i = 0; i < 4; i++) {
      const key = NPC_KEYS[i];
      const dir = i % 2 ? 1 : -1;
      const y = 560 + i * 62;
      const s = this.add.sprite(dir > 0 ? -30 : C.W + 30, y, key, 'side-idle').setScale(2).setAlpha(0.35).setFlipX(dir < 0);
      s.play(`${key}-walk-side`);
      this.tweens.add({
        targets: s, x: dir > 0 ? C.W + 30 : -30, duration: 9000 + i * 2300, repeat: -1, delay: i * 1500,
      });
    }
  }

  _changed() {
    Save.write();
    this.registry.set('rebuild', true);
    this.scene.restart();
  }

  _start() {
    if (this._starting) return;
    this._starting = true;
    Save.data.runs++;
    Save.write();
    this.registry.set('run', newRun());
    this.cameras.main.fadeOut(350, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('EmailScene'));
  }

  init() {
    this._starting = false;
  }

  update(_t, dt) {
    this.bg.tilePositionY -= dt * 0.012;
  }
}
