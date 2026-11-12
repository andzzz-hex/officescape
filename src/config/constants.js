// Global tuning knobs. Everything gameplay-related lives here so balance
// tweaks never require touching logic.
export const C = {
  // Screen / world
  W: 480,
  H: 854,
  TILE: 32,
  COLS: 44,            // world width in tiles
  WALL_TILES: 2,       // minimum wall thickness around the corridor
  CHUNK_ROWS: 8,       // rows instantiated/culled together

  // Characters
  CHARACTER_SCALE: 1.1,

  // Player
  PLAYER_SPEED: 175,
  DASH_MULT: 3,
  DASH_MS: 260,
  DASH_COOLDOWN: 800,
  DOUBLE_TAP: 280,
  MAX_SANITY: 100,
  HIT_INVULN_MS: 900,

  // Stress ("anxiety")
  STRESS_DECAY: 2.5,          // per second
  STRESS_DASH: 8,
  STRESS_OVERFLOW_HIT: 30,    // sanity lost on a panic attack
  SLOW_FACTOR: 0.45,

  // Pickups
  COFFEE_BOOST: 1.5,
  COFFEE_MS: 3500,
  DND_MS: 6000,
  DONUT_HEAL: 20,
  MAGNET_RADIUS: 110,

  // Scoring
  SCORE_ROW: 5,
  SCORE_NOTE: 20,
  SCORE_DODGE: 60,
  COMBO_WINDOW: 2600,   // ms before the combo expires
  COMBO_STEP: 5,        // pickups per multiplier level
  COMBO_MAX_MULT: 8,

  // Clock: 1 real second = CLOCK_SCALE office seconds
  CLOCK_SCALE: 10,
  FIVE_PM: 17 * 3600,

  // Coworkers
  CHATTER_SPEED: 118,
  CHATTER_NOTICE: 175,
  CHATTER_CHASE_MS: 5000,
  MANAGER_NOTICE: 230,
  MANAGER_CHARGE_SPEED: 350,
  INTERN_SPEED: 115,
  POPUP_NOTICE: 165,
  EMAIL_SPEED: 215,
  EMAIL_INTERVAL: 1900,
  PAPER_SPEED: 230,
  ROLLER_SPEED: 170,
  VORTEX_RADIUS: 100,
  VORTEX_PULL: 85,

  // The Boss (the relentless thing behind you)
  BOSS_HEAD_START_MS: 2500,
  BOSS_MAX_GAP: 380,    // boss never falls further behind than this (px)

  // Speech bubbles (enemies, NPCs, player replies)
  BUBBLE_FONT_SIZE: '27px',
  BUBBLE_ALPHA: 0.7,
  BUBBLE_HIDDEN_ALPHA: 0.08, // while a bubble covers the player
  BUBBLE_PADDING: { x: 9, y: 6 },
  BUBBLE_WRAP_WIDTH: 300,
  PLAYER_BUBBLE_MS: 1400,

  FONT: 'monospace',
};
