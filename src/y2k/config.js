// OFFICE ESCAPE 3D — tuning, building themes and copy.
// Shared office humour still comes from ../config/text.js.

export const K = {
  LANE: 2.3,             // distance between lane centres (m)
  HALF: 5.2,             // corridor half-width (m)
  MODULE: 8,             // scenery is built in 8 m modules
  VIEW: 104,             // how far ahead things are spawned

  SPEED: 17,               // day-1 running speed (m/s)
  SPEED_DAY: 0.6,        // extra per day (first 10 days)
  SPEED_RAMP: 0.12,      // extra across a single day
  LANE_SPEED: 15,        // sideways m/s
  JUMP_V: 9.2, GRAV: 25, DROP_V: -17,
  SLIDE_S: 0.62,
  BUFFER_S: 0.18,        // early jump/slide presses still count

  DASH_MULT: 1.75, DASH_S: 0.5, DASH_CD: 2,
  SLOW: 0.55, BOOST: 1.3, BOOST_S: 3.5, DND_S: 6, INV_S: 1.1,

  COFFEE_STRESS: 16, STRESS_DECAY: 2, STRESS_DASH: 8, PANIC_HIT: 30,
  DONUT_HEAL: 20,

  SCORE_M: 2, SCORE_EVADE: 40, SCORE_DODGE: 60,
  COMBO_S: 8, COMBO_STEP: 4, COMBO_MAX: 8,

  AMBUSH_S: 1.2,         // seconds of warning before you reach an ambusher
  GAZE: 17,              // values billboards start working at this distance (m)
  GAZE_S: 0.95,          // seconds of staring until fully brainwashed
  GAZE_SLOW: 0.5,        // speed lost when fully brainwashed

  // The office clock. PAR is the share of a flawless run's time you get before
  // 17:00, so only constant sprinting and no interruptions beats it.
  CLOCK_SCALE: 20, FIVE_PM: 17 * 3600, PAR: 0.84,
  // Minutes lost on the clock each time something stops you
  LOST: { chat: 6, manager: 9, boss: 15, hit: 2, email: 3, values: 4, panic: 8 },
  ON_TIME: 5000,

  BOSS_START: 12, BOSS_MAX: 16, BOSS_SPEED: 0.985, BOSS_RESET: 11,
  BOSS_NEAR: 13,         // bosscam pops up below this gap
};

// One building per day. Four are ordinary offices built from the kit in
// office.js; 'future' is the one retro-futurist level (kit in props.js).
// main/deep/soft/pop also skin the interface. floors: [colour, pattern] with
// pattern 0 tile, 1 checker, 2 raised server floor, 3 carpet, 4 wood planks.
const base = { white: 0xf4f1e8, grey: 0xb4b9bc, dark: 0x2e3338, trim: 0xe9e4d6, ceil: 0xeeebe0 };
export const FLAVOURS = [
  { ...base, id: 'corporate', style: 'office', name: 'Corporate Beige', main: 0x4577a8, deep: 0x264a72, soft: 0xbcd0e2, pop: 0xf08a2c, fog: 0xdfd9c8,
    wall: 0xe3dac3, low: 0xcfc3a6, skirt: 0x8d7f66, wood: 0xa87c4e, wood2: 0x946a40, desk: 0xc9ab7c, part: 0x8c9bab, metal: 0xb8b09a, metal2: 0xcac2ac, fabric: 0x3f5f88,
    floors: { office: [0x6f8096, 3], hall: [0x64748a, 3], kitchen: [0xd8d2c2, 1], server: [0x9aa0a4, 2], exec: [0x7a3038, 3] } },
  { ...base, id: 'dotcom', style: 'office', name: 'Dot-Com Loft', main: 0xe2553a, deep: 0x9c2f1c, soft: 0xffcdb8, pop: 0x16a3b0, fog: 0xead8c4, trim: 0x3a3d42, ceil: 0xe6e1d6,
    wall: 0xf0e9dc, low: 0xb5654a, skirt: 0x4a3b32, wood: 0xc08a52, wood2: 0xa87440, desk: 0xe2c89a, part: 0x3aa7a4, metal: 0x5c646c, metal2: 0x79828b, fabric: 0xe2553a,
    floors: { office: [0xc4935c, 4], hall: [0xb58450, 4], kitchen: [0xe8e2d4, 1], server: [0x8f979c, 2], exec: [0x3d6a72, 3] } },
  { ...base, id: 'bureau', style: 'office', name: 'Dept. of Forms', main: 0x5f8b4f, deep: 0x38592e, soft: 0xd0dfbe, pop: 0xd9812a, fog: 0xd9d8bd, ceil: 0xe4dfc8,
    wall: 0xd3d4b4, low: 0x8fa286, skirt: 0x5d523d, wood: 0x8a6038, wood2: 0x75502d, desk: 0xa88455, part: 0xa79b7a, metal: 0x7f8c74, metal2: 0x95a289, fabric: 0x8a5a2e,
    floors: { office: [0xb6b594, 1], hall: [0xa9aa8b, 0], kitchen: [0xcfc9ab, 1], server: [0x93988c, 2], exec: [0x4f6a45, 3] } },
  { ...base, id: 'lawfirm', style: 'office', name: 'Blatt & Partners', main: 0x9a3446, deep: 0x5f1a29, soft: 0xeccfd0, pop: 0xc99a2e, fog: 0xd8cdbf, trim: 0x6e4327, ceil: 0xf0ece2,
    wall: 0xd9cfbb, low: 0x7a4a2c, skirt: 0x4e2c19, wood: 0x7a4527, wood2: 0x64361d, desk: 0x8a5230, part: 0x6d4a34, metal: 0x4a4f56, metal2: 0x5d636b, fabric: 0x5a2630,
    floors: { office: [0x39496a, 3], hall: [0x7a4b2d, 4], kitchen: [0xd6cfc2, 1], server: [0x90969b, 2], exec: [0x5c2430, 3] } },
  { id: 'future', style: 'future', name: 'Retro Futurism', main: 0x0aa5b5, deep: 0x056a80, soft: 0xa9e4e6, pop: 0xff7a1a,
    white: 0xf1f8f8, grey: 0xb9c8cd, dark: 0x24363f, fog: 0xc4e6ea, floors: { office: [0xdcebed, 0], hall: [0xa8d6da, 0], kitchen: [0xa8d6da, 1], server: [0x55636f, 2], exec: [0xb98a5c, 0] } },
];

export const css = (n) => '#' + n.toString(16).padStart(6, '0');

// ── Calendar. From the second week on, the office computers start to fail.
const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'];
export const isBugged = (day) => day >= 6;
export const dateLabel = (day) => `${DAYS[(day - 1) % 5]}, WEEK ${Math.floor((day - 1) / 5) + 1}`;

export const ZONE_TEXT = {
  start: ['YOUR DESK', 'Leave it.'],
  hallway: ['', ''],
  cubicles: ['CUBICLE FARM', 'Prairie-dog territory'],
  openplan: ['OPEN PLAN', 'Now with 40% more collaboration'],
  kitchen: ['BREAK ROOM', 'Somebody microwaved fish'],
  copy: ['COPY ROOM', 'PC LOAD LETTER'],
  meeting: ['MEETING ROW', 'Avoid eye contact'],
  server: ['SERVER ROOM', 'Mind the cables'],
  exec: ['EXEC WING', 'Walk with purpose'],
  elevator: ['ELEVATOR', 'Freedom is one button away'],
};

export const HIT = {
  solid: ['Office furniture: 1, you: 0', 'That was load-bearing', 'File an incident report'],
  dialog: ['This program has performed an illegal operation', 'Abort, Retry, Fail?', 'OK. (It was not OK.)'],
  cable: ['Tripped over the Information Superhighway', 'LAN party foul'],
  banner: ['Clotheslined by corporate values', 'Mandatory fun: received'],
};

export const DIALOGS = [
  ['Error', 'Task failed\nsuccessfully.'], ['System', 'Something\nhappened.'],
  ['Outlook', 'Reply all\nto everyone?'], ['Warning', 'Illegal\noperation.'],
  ['Printer', 'Keyboard not\nfound. Press F1.'], ['Update', 'Restart now\nor also now?'],
];
export const BANNERS = ['TEAMWORK', 'MANDATORY FUN', 'THINK BIG', 'SYNERGY', 'THINK OUTSIDE', 'GO TEAM', 'CASUAL FRI'];

export const TOAST = {
  coffee: ['Caffeinated!', 'Third cup. No regrets.', 'Now 30% faster, 100% twitchier'],
  donut: ['Free donut!', 'Sprinkles of joy', 'Breakroom carbs'],
  headphones: ['Discman on. World off.', 'Do Not Disturb', '45 seconds of anti-skip'],
  stapler: ['THE RED STAPLER. It\'s yours now.'],
};

// Perk copy that differs from the 2D game (mechanics are the same idea)
export const PERK_TEXT = {
  shoes: ['Chunky Sneakers', 'Switch lanes 35% faster and jump a little higher.'],
  espresso: ['Double Espresso', 'Coffee boosts last twice as long.'],
  therapy: ['Therapy Stipend', '+30 max sanity, fully restored now.'],
  dnd: ['Anti-Skip Discman', 'Start each day on Do Not Disturb. Headphones last longer.'],
  friday: ['Telecommuting', 'The first hit each day does not reach you.'],
  cardio: ['Tae Bo Tape', 'Sprint recharges 35% faster and causes no stress.'],
  inbox: ['Spam Filter 1.0', '40% fewer emails fly at you.'],
  magnet: ['Resting Busy Face', 'Coworkers take longer to spot you and drift over slower.'],
  union: ['Union Rep', 'The boss walks slower. Rules are rules.'],
  zen: ['Lava Lamp', 'Stress melts away twice as fast.'],
  snacks: ['Secret Snack Drawer', 'Donuts heal double.'],
  bonus: ['Dot-Com Stock', 'All points +25%. Definitely not a bubble.'],
};

// What they want from you, shouted from doorways and rolling chairs
export const ASKS = ['Can you sign this?', 'Quick favour!', 'Fix the printer?', 'Approve my timesheet?', 'Got a sec for my deck?',
  'Cover for me tomorrow?', 'Do you have the login?', 'Can you take notes?', 'Buy a raffle ticket?', 'Wait, one question!', 'Can you book a room?',
  'Is this your stapler?', 'Join the committee?', 'Leaving already?!', 'Need your input!', 'Can you jump on a call?'];
export const DEMANDS = ['I need that report NOW', 'Where do you think you\'re going?', 'You\'re staying late', 'My office. Now.', 'Who approved this exit?', 'Weekend shift?'];
export const EVENTS = [['VALUES DAY', 'Attendance is optional. It is not.'], ['TEAM SPIRIT HOUR', 'Mandatory fun has begun'], ['CULTURE PARTY', 'Do not read the billboards'], ['KICKOFF PARTY', 'Clap when the VP claps']];
export const VALUES = ['SYNERGY', 'PASSION', 'LOYALTY', 'FAMILY', 'HUSTLE', 'OBEY'];
export const HYPNO = ['I love... synergy...', 'We are a family...', 'Work is... life...', 'Must... align...', 'One more email...'];

export const TIPS = [
  'Sprinting through a coworker counts as a polite goodbye.',
  'Emails fly at chest height. Slide under them.',
  'A red strip on the floor means a manager is coming down that lane.',
  'Every coworker you slip past builds your multiplier. Getting caught resets it.',
  'Do not read the company values. Change lane, or sprint to snap out of it.',
  'Doors open. Chairs roll. Someone always needs something.',
  'The boss never runs. The boss never stops.',
  'Leaving by 17:00 is theoretically possible. HR has no record of it.',
  'Every chat costs minutes. After 17:00, those minutes are unpaid.',
];
