export const CONSTANTS = {
  // World
  WORLD_WIDTH: 1920,
  CHUNK_HEIGHT: 480,
  CHUNKS_AHEAD: 3,
  WALL_THICKNESS: 32,

  // Corridor (procedural winding walls, units in 32px tiles)
  CORRIDOR_HALF_WIDTH: 7,
  WALL_TILES: 2,

  // Background
  BG_PARALLAX: 0.5,
  BG_DRIFT: 25,

  // Player
  CHARACTER_SCALE: 1.1,
  PLAYER_SPEED: 160,
  DASH_MULTIPLIER: 3,
  DASH_DURATION: 400,
  DASH_COOLDOWN: 800,
  PLAYER_MAX_SANITY: 100,

  // Props / direct sanity damage
  SANITY_DAMAGE: 25,
  PROJECTILE_SPEED: 200,
  PROJECTILE_INTERVAL: 1500,
  POPUP_INTERVAL: 2200,
  POPUP_RISE_DURATION: 400,

  // Anxiety
  ANXIETY_PER_DASH:    10,
  ANXIETY_PER_COFFEE:   5,
  ANXIETY_PER_CONTACT: 20,
  ANXIETY_OVERFLOW_SANITY_HIT: 33,
  SLOWDOWN_FACTOR:     0.4,
  SLOWDOWN_DURATION:   2000,

  // Level / clock
  LEVEL_CHUNKS:        15,
  CLOCK_START_SECONDS: 16 * 3600 + 59 * 60,
  CLOCK_TIME_SCALE:    10,

  // Global speed-up as time passes (applied via physics timeScale)
  GAME_SPEEDUP_RATE: 0.005,
  GAME_SPEEDUP_MAX:  1.5,

  // Items
  COFFEE_PER_CHUNK: 1,
  COFFEE_BOOST_FACTOR: 1.6,
  COFFEE_BOOST_DURATION: 3000,

  // Scroll
  SCROLL_SPEED_INITIAL: 60,
  SCROLL_SPEED_MAX: 220,
  SCROLL_RAMP: 2,

  // Enemies
  ENEMY_SPEED: 30,
  ENEMY_SCROLL_FACTOR: 0.5,
  ENEMY_DISSOLVE_DURATION: 600,
  ENEMY_SPAWN_INTERVAL: 2500,
  ENEMY_WAVE_SIZE: 2,

  // Difficulty per day
  DIFFICULTY_RAMP: 0.2,
  ENEMY_LEVEL_RAMP: 0.4,          // enemy speed gain across one level (0 → 100% progress)
  FURNITURE_PER_DAY: 1,           // extra furniture pieces per chunk per day (capped)
  POPUP_INTERVAL_DAY_FACTOR: 0.88, // popup spawn interval shrinks per day
  POPUP_INTERVAL_MIN: 900,
  DAY_START_SPEEDUP: 0.06,        // starting physics speedup added per day

  // Input
  DOUBLE_TAP_WINDOW: 300,

  // NPC interruption (hitting a popup NPC)
  NPC_SLOW_DURATION: 1500,
  PLAYER_BUBBLE_DURATION: 1400,

  // Speech bubble styling (all bubbles: enemies, NPCs, player replies)
  BUBBLE_FONT_SIZE: '27px',
  BUBBLE_ALPHA: 0.7,
  BUBBLE_PADDING: { x: 9, y: 6 },
  BUBBLE_WRAP_WIDTH: 300,

  // Player replies when interrupted by an NPC (edit here to customise)
  PLAYER_REPLIES: [
    'Absolutely!',
    'First thing tomorrow',
    "Let's circle back",
    'On it!',
    "I'll ping you",
    'Sounds good!',
    'Noted.',
    'Will do!',
  ],

  // Speech bubbles (NPC popup text pool — edit here to customise)
  SPEECH_BUBBLES: [
    'Do you have a minute?',
    'Quick question!',
    'Can we sync?',
    'I need this ASAP',
    'Urgent!',
    'Just one thing...',
    'Do you have 5 minutes?',
    'Can you hop on a call?',
  ],
};
