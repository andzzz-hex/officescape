import Phaser from 'phaser';

const EMAIL_BODY = [
  'Hi,',
  '',
  'I hope this email finds you well....',
  '',
  'Just a few quick things before you',
  'head out - shouldn\'t take long.',
  '',
  'Thanks in advance!',
];

export default class EmailScene extends Phaser.Scene {
  constructor() {
    super('EmailScene');
  }

  init(data) {
    this._day = data.day || 1;
  }

  create() {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#08080c');

    this.add.text(width / 2, height * 0.08, `Day ${this._day}`, {
      fontSize: '14px', fill: '#667788', fontFamily: 'monospace',
    }).setOrigin(0.5);

    // Monitor bezel + screen
    this.add.rectangle(width / 2, height / 2, width * 0.92, height * 0.7, 0x222226)
      .setStrokeStyle(4, 0x3a3a42);
    const screenH = height * 0.62;
    this.add.rectangle(width / 2, height / 2, width * 0.84, screenH, 0x0b1e2d);

    // Email window
    const winW = width * 0.76;
    const winH = height * 0.5;
    const winTop = height / 2 - winH / 2;
    this.add.rectangle(width / 2, height / 2, winW, winH, 0xdfe3e8);

    const barH = 26;
    this.add.rectangle(width / 2, winTop + barH / 2, winW, barH, 0x2a5d8f);
    this.add.text(width / 2 - winW / 2 + 8, winTop + barH / 2, 'Inbox — New Message (1)', {
      fontSize: '11px', fill: '#ffffff', fontFamily: 'monospace',
    }).setOrigin(0, 0.5);

    const hx = width / 2 - winW / 2 + 12;
    let hy = winTop + barH + 12;
    const headerStyle = { fontSize: '11px', fill: '#333333', fontFamily: 'monospace' };
    this.add.text(hx, hy, 'From:    The Boss <boss@corp.biz>', headerStyle); hy += 16;
    this.add.text(hx, hy, 'Sent:    Today, 16:59', headerStyle);             hy += 16;
    this.add.text(hx, hy, 'Subject: Quick favour before EOD', headerStyle);  hy += 20;

    this.add.rectangle(width / 2, hy, winW - 16, 1, 0xb0b8c0); hy += 14;

    this.add.text(hx, hy, EMAIL_BODY.join('\n'), {
      fontSize: '12px',
      fill: '#222222',
      fontFamily: 'monospace',
      lineSpacing: 4,
    });

    // Lo-fi scanlines over the screen
    const scanTop = height / 2 - screenH / 2;
    for (let y = scanTop; y < scanTop + screenH; y += 5) {
      this.add.rectangle(width / 2, y, width * 0.84, 1, 0x000000, 0.13);
    }

    this.cameras.main.fadeIn(600, 0, 0, 0);
    this.time.delayedCall(3400, () => {
      this.cameras.main.fadeOut(700, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('GameScene', { day: this._day });
      });
    });
  }
}
