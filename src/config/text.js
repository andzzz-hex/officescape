// All the office humour lives here: text pools + small procedural
// generators (names, job titles, file names, emails, performance reviews).
// Edit freely — nothing here affects game logic.

const FIRST = ['Brenda', 'Gary', 'Linda', 'Todd', 'Karen', 'Doug', 'Priya', 'Chad', 'Susan', 'Raj',
  'Deb', 'Kevin', 'Mei', 'Carl', 'Janet', 'Omar', 'Tiffany', 'Greg', 'Yuki', 'Barb', 'Stu', 'Nadia',
  'Phil', 'Ines', 'Dwayne', 'Olga', 'Pat', 'Sam', 'Alex', 'Jo'];
const LAST = ['Henderson', 'Patel', 'Kowalski', 'Nguyen', 'Butterworth', 'Okafor', 'Schmidt', 'Lopez',
  'McTavish', 'Yamamoto', 'Silva', 'Pemberton', 'Grimsby', 'Dubois', 'Fitzgerald', 'Santos', 'Blatt'];
const DEPTS = ['Accounting', 'HR', 'Legal', 'Marketing', 'IT', 'Sales', 'Facilities', 'Procurement',
  'Compliance', 'Synergy', 'the 4th floor', 'Finance', 'Payroll'];

const TITLE_A = ['Junior', 'Senior', 'Associate', 'Interim', 'Acting', 'Deputy', 'Chief', 'Assistant to the',
  'Regional', 'Principal', 'Vice', 'Global'];
const TITLE_B = ['Synergy', 'Paradigm', 'Stakeholder', 'Deliverable', 'Spreadsheet', 'Alignment', 'Innovation',
  'Compliance', 'Printer', 'Meeting', 'Bandwidth', 'Touchpoint', 'Pipeline', 'Mindshare'];
const TITLE_C = ['Wrangler', 'Evangelist', 'Facilitator', 'Ninja', 'Liaison', 'Architect', 'Coordinator',
  'Optimizer', 'Whisperer', 'Strategist', 'Ambassador', 'Custodian'];

const CO_A = ['Syner', 'Opti', 'Globo', 'Inno', 'Hyper', 'Omni', 'Pro', 'Agili', 'Quanti', 'Nexi', 'Core', 'Verti'];
const CO_B = ['gex', 'tech', 'dyne', 'corp', 'vate', 'sys', 'nomics', 'lytics', 'sphere', 'works', 'flow'];
const CO_C = ['Dynamics', 'Solutions', 'Global', 'Holdings', 'Partners', '& Sons', 'Synergies', 'Unlimited', 'Group'];
const CO_D = ['LLC', 'Inc.', 'GmbH', 'Ltd.', 'S.A.', 'Corp.'];

export const personName = (r) => `${r.pick(FIRST)} ${r.pick(LAST)}`;
export const firstName = (r) => r.pick(FIRST);
export const department = (r) => r.pick(DEPTS);
export const jobTitle = (r) => `${r.pick(TITLE_A)} ${r.pick(TITLE_B)} ${r.pick(TITLE_C)}`;
export const companyName = (r) => `${r.pick(CO_A)}${r.pick(CO_B)} ${r.pick(CO_C)} ${r.pick(CO_D)}`;

// ── Speech bubbles ───────────────────────────────────────────────────
export const BUBBLES = {
  chatter: ['Do you have a minute?', 'Quick question!', 'Can we sync?', 'Just one thing...',
    'Got 5 minutes?', 'Did you see my email?', 'Hop on a call?', 'How was your weekend?',
    'Are you leaving ALREADY?', "Let's take this offline", 'Have you met the new guy?',
    'So about my cat...', 'Can I pick your brain?', 'Before you go...'],
  manager: ['I need this ASAP', 'Urgent!', 'My office. Now.', 'Where are we on that?',
    'Quick favour!', "Let's circle back", 'Got bandwidth?', 'About your timesheet...'],
  intern: ['How do I print?', 'Is this the kitchen?', 'I deleted something', 'What is a fax?',
    'Where do I sit?', 'Reply-all is fine, right?'],
  popup: ['Psst!', 'Hey! Hey!', 'You busy?', 'Need a favour', 'Seen my stapler?', 'Lunch?',
    'Sign this card!', "It's Gary's birthday", 'Your printer or mine?'],
  boss: ['Got a minute?', 'Before you leave...', 'One quick thing!', 'Team player, right?',
    "Let's do a quick 1:1", 'About tomorrow...', 'This could be a meeting!', 'Working late? Great!'],
  giveUp: ["I'll just email you", '...never mind', "We'll talk tomorrow", 'Rude.', 'Ping me!'],
};

export const PLAYER_REPLIES = ['Absolutely!', 'First thing tomorrow', "Let's circle back", 'On it!',
  "I'll ping you", 'Sounds good!', 'Noted.', 'Will do!', 'Per my last email...', 'Put it in a ticket',
  'Love that for us', "I'm on mute"];

export const HIT_TOASTS = {
  email: ["You've got mail", 'Inbox: 1 new (it never ends)', 'Marked as unread. Forever.'],
  paper: ['PC LOAD LETTER', 'Paper jam (in your face)', 'Toner low. Morale lower.'],
  roller: ['Hit by a rolling chair', 'Ergonomics strike back', 'Chair-ity case'],
  vortex: ['This could have been an email', 'Sucked into a meeting', '"Let\'s go around the room"'],
  puddle: ['Wet floor!', 'Caution: cuidado: piso mojado', 'Slip sliding away'],
  manager: ['Action item assigned', 'You have been volun-told', 'Scope: crept'],
  boss: ['The boss caught up!', 'Mandatory overtime!', '"This won\'t take long"'],
  panic: ['PANIC ATTACK', 'Screaming internally', 'Deep breaths. Deeper.'],
};

export const PICKUP_TOASTS = {
  coffee: ['Caffeinated!', 'Coffee: it\'s a personality', 'Third cup. No regrets.'],
  donut: ['Free donut!', 'Breakroom carbs', 'Sprinkles of joy'],
  headphones: ['Do Not Disturb: ON', 'Noise: cancelled', 'Can\'t hear you, sorry!'],
  stapler: ['THE RED STAPLER. It\'s yours now.', 'You took the stapler. Legend.'],
  dodge: ['Dodged!', 'Smooth exit', 'Power walk!', 'Not today', 'So sorry, late for a thing'],
};

export const ZONE_FLAVOUR = {
  cubicles: 'Prairie-dog territory',
  openplan: 'Now with 40% more "collaboration"',
  meeting: 'Avoid eye contact',
  kitchen: 'Somebody microwaved fish',
  server: 'Lights are extra',
  copy: 'PC LOAD LETTER',
  exec: 'Walk with purpose',
  hallway: '',
  start: 'Your desk. Leave it.',
  elevator: 'Freedom is one button away',
};

// ── Procedural files ─────────────────────────────────────────────────
const FILE_BASE = ['Q3_Report', 'Budget', 'Synergy_Deck', 'TPS_Report', 'Roadmap', 'Org_Chart', 'Action_Items',
  'Meeting_Notes', 'Strategy', 'Headcount', 'Offsite_Agenda', 'KPIs', 'Forecast', 'Expenses', 'Onboarding',
  'Reorg_Plan', 'Lunch_Order', 'Passwords', 'Untitled'];
const FILE_SUFFIX = ['_FINAL', '_v2', '_final_FINAL', '_REAL', '_USE_THIS_ONE', '(1)', '_old', '_new',
  '_edits_Brenda', '_DO_NOT_SEND', '_approved', '_v7b', '_copy', '_FIXED', '_draft', '_Garys_version', '_actual_final'];
const FILE_EXT = ['.xlsx', '.pptx', '.docx', '.pdf', '.csv', '.zip', '.xlsx', '.pptx'];

export function fileName(r) {
  let s = r.pick(FILE_BASE);
  const n = r.int(1, 3);
  for (let i = 0; i < n; i++) s += r.pick(FILE_SUFFIX);
  return s + r.pick(FILE_EXT);
}

const SUBJECTS = ['Quick sync?', 'Circling back', 'Per my last email', 'Gentle reminder', 'Mandatory fun',
  'Touching base', 'Action required', 'Your TPS report', 'Parking validation', 'URGENT: fridge cleanout',
  'Who took my stapler', 'Low-priority URGENT', 'Thoughts?', 'Please advise', 'Team lunch poll',
  'Printer on 3 is haunted', 'Timesheet overdue', 'Welcome our new VP of VPs', 'Kudos!!', 'Unsubscribe'];
const SUBJECT_PREFIX = ['RE: ', 'FW: ', 'RE: RE: ', 'FWD: FW: ', '', 'RE: RE: RE: ', '[EXT] '];

export const emailSubject = (r) => r.pick(SUBJECT_PREFIX) + r.pick(SUBJECTS);

// ── Days & daily agenda (modifiers) ──────────────────────────────────
const WEEKDAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'];
export const dayLabel = (day) => `${WEEKDAYS[(day - 1) % 5]} · WEEK ${Math.floor((day - 1) / 5) + 1}`;
export const weekday = (day) => WEEKDAYS[(day - 1) % 5];

// Multipliers applied to the day's generation / spawners
export const MODIFIERS = [
  { id: 'replyall', name: 'REPLY-ALL INCIDENT', desc: 'Someone replied-all to the entire company. Inboxes are on fire.', emails: 1.9 },
  { id: 'casual',   name: 'CASUAL FRIDAY ENERGY', desc: 'Everyone is relaxed, chatty, and standing in your way.', chatty: 1.7, popups: 1.5 },
  { id: 'quarter',  name: 'QUARTER END', desc: 'The boss is unusually… motivated today.', boss: 1.14 },
  { id: 'cleaning', name: 'FLOOR WAXING DAY', desc: 'Facilities is mopping every floor. All of them. Right now.', puddles: 3 },
  { id: 'cake',     name: 'LEFTOVER BIRTHDAY CAKE', desc: 'Free sugar in the break room. Crowds expected.', donuts: 3, chatty: 1.3 },
  { id: 'audit',    name: 'SURPRISE AUDIT', desc: 'Paperwork is everywhere. So are managers.', files: 2.5, managers: 1.6 },
  { id: 'outage',   name: 'COST-SAVING LIGHTING', desc: 'The lights are now on a "budget-conscious schedule".', dark: true },
  { id: 'interns',  name: 'INTERN ORIENTATION', desc: 'A new cohort has arrived. They have questions.', interns: 2.5 },
];

export const BASE_MODS = { emails: 1, chatty: 1, popups: 1, boss: 1, puddles: 1, donuts: 1, files: 1, managers: 1, interns: 1, dark: false };

// ── The boss's email before each day ─────────────────────────────────
const GREETINGS = ['Hi,', 'Hey team,', 'Hello!', 'Hi there,', 'Quick one —', 'Greetings,'];
const OPENERS = ['I hope this email finds you well....', 'Hope you had a restful 14 hours.',
  'Happy {day}!', 'Just floating something by you.', 'Circling back on my circle-back.',
  'As per my previous seventeen emails...'];
const ASKS = ['Just a few quick things before you\nhead out - shouldn\'t take long.',
  'Can you stay a little late today?\nIt\'s "all hands on deck" (again).',
  'I\'ll swing by your desk at 16:59\nfor a quick chat. Don\'t go anywhere.',
  'We need the {file}\nby end of day. Yesterday, ideally.',
  'Leadership wants a "quick" sync at 5.\nBring your whole self. And snacks.',
  'Small ask: redo the whole thing.\nSame deadline though!'];
const SIGNOFFS = ['Thanks in advance!', 'Best,', 'Cheers!', 'Sent from my yacht', 'Regards (warm)',
  'Thx', 'Let\'s crush it!!', 'Synergistically yours,'];
const EMAIL_SUBJ = ['Quick favour before EOD', 'Tiny thing (URGENT)', 'Before you leave...', 'You around at 5?',
  'Re: your "work-life balance"', 'Small ask!!', 'Don\'t leave yet'];

export function bossEmail(r, day, mod) {
  const file = fileName(r);
  const fill = (s) => s.replace('{day}', weekday(day)[0] + weekday(day).slice(1).toLowerCase()).replace('{file}', file);
  const lines = [r.pick(GREETINGS), '', fill(r.pick(OPENERS)), '', fill(r.pick(ASKS)), '', r.pick(SIGNOFFS), '— The Boss'];
  return {
    from: 'The Boss <boss@corp.biz>',
    subject: r.pick(EMAIL_SUBJ),
    body: lines.join('\n'),
    ps: mod ? `P.S. Heads up: ${mod.desc}` : 'P.S. The exit is the elevator at the far end. Not that you need it.',
  };
}

// ── Perks ("benefits") offered between days ──────────────────────────
export const PERKS = [
  { id: 'shoes',    name: 'Ergonomic Sneakers',  desc: '+12% walking speed. HR calls them "non-compliant".' },
  { id: 'espresso', name: 'Double Espresso',     desc: 'Coffee boosts last twice as long.' },
  { id: 'therapy',  name: 'Therapy Stipend',     desc: '+30 max sanity, fully restored now.', repeat: true },
  { id: 'dnd',      name: 'Noise-Cancelling Cans', desc: 'Start each day on Do Not Disturb. Headphones last longer.' },
  { id: 'friday',   name: 'Remote Fridays',      desc: 'The first hit each day simply does not reach you.' },
  { id: 'cardio',   name: 'Lunchtime Cardio',    desc: 'Dash recharges 35% faster and causes no stress.' },
  { id: 'inbox',    name: 'Inbox Zero',          desc: '40% fewer emails fly at you.' },
  { id: 'magnet',   name: 'Sticky Fingers',      desc: 'Sticky notes fly into your pockets from afar.' },
  { id: 'union',    name: 'Union Rep',           desc: 'The boss walks 12% slower. Rules are rules.' },
  { id: 'zen',      name: 'Meditation App',      desc: 'Stress melts away twice as fast.' },
  { id: 'snacks',   name: 'Secret Snack Drawer', desc: 'Donuts heal double.' },
  { id: 'bonus',    name: 'Performance Bonus',   desc: 'All points +25%. Taxed heavily.' },
];

// ── End-of-run performance review ────────────────────────────────────
export const RANKS = [
  [0, 'Unpaid Intern'], [1500, 'Junior Associate'], [4000, 'Associate'], [8000, 'Senior Associate'],
  [14000, 'Team Lead (No Raise)'], [22000, 'Middle Manager'], [32000, 'VP of Leaving Early'],
  [46000, 'Chief Escape Officer'], [65000, 'Legend of the Parking Lot'],
];
export const rankFor = (score) => RANKS.filter(([min]) => score >= min).pop()[1];

export function performanceReview(r, name, s) {
  const first = name.split(' ')[0];
  const lines = [];
  lines.push(r.pick([
    `${first} consistently exceeds expectations at leaving.`,
    `${first} demonstrates strong "exit-oriented" thinking.`,
    `${first} is a self-starter. Mostly of the car.`,
    `${first} treats 17:00 as a core value.`,
  ]));
  if (s.interrupts >= 4) lines.push(`Was pulled into ${s.interrupts} "quick chats". Needs to work on eye-contact avoidance.`);
  else if (s.dodges >= 4) lines.push(`Dodged ${s.dodges} coworkers. Peers describe ${first} as "a blur".`);
  else lines.push('Rarely seen at desk. Rarely seen at all.');
  if (s.emails >= 3) lines.push(`Opened ${s.emails} emails by accident. With face.`);
  if (s.files >= 3) lines.push(`Hoarded ${s.files} files nobody asked for.`);
  if (s.coffee >= 4) lines.push(`Caffeine intake: ${s.coffee} cups. Medical is concerned.`);
  lines.push(r.pick([
    'Recommended action: more meetings.',
    'Recommended action: a pizza party in lieu of a raise.',
    'Recommended action: mandatory fun.',
    'Development goal: "be more visible after 5pm".',
  ]));
  return lines.slice(0, 4);
}

export const MENU_TIPS = [
  'TIP: Sprinting through a coworker counts as a polite goodbye.',
  'TIP: Headphones make you invisible to small talk.',
  'TIP: Sticky notes chain into combos. Hoard them.',
  'TIP: Meetings have gravity. Stay out of orbit.',
  'TIP: The boss never runs. The boss never stops.',
  'TIP: Leave before 17:00 for an On-Time bonus.',
  'TIP: Coffee is fast. Coffee is also stress.',
];
