// All game-feel tunables in one place. Distances are world pixels
// (the character is one 16 px tile), times are milliseconds unless noted.

export const TILE = 16

// Virtual view: one zone fills exactly this box at integer zoom.
export const VIEW_WIDTH = 480
export const VIEW_HEIGHT = 270

// Fixed-timestep physics
export const PHYSICS_HZ = 60
export const STEP_MS = 1000 / PHYSICS_HZ
export const MAX_FRAME_DELTA_MS = 50 // clamp after tab switches / stutters

// Horizontal movement
export const MOVE_SPEED = 90 // px/s
export const RAMP_TIME_MS = 80 // time to reach full speed / to stop
export const ACCEL = MOVE_SPEED / (RAMP_TIME_MS / 1000)

// Jumping — JUMP_VELOCITY 330 with GRAVITY 900 gives a ~60 px apex
export const GRAVITY = 900 // px/s² while rising
export const FALL_GRAVITY_MULTIPLIER = 1.8
export const JUMP_VELOCITY = 330 // px/s upward
export const TERMINAL_VELOCITY = 300 // px/s → 5 px/tick, under thinnest platform (10 px)
export const COYOTE_TIME_MS = 100
export const JUMP_BUFFER_MS = 120
export const JUMP_CUT_FACTOR = 0.5 // release jump while rising → vy *= this

// Player collision box (sprite is 16×16, box is slightly tighter)
export const PLAYER_WIDTH = 10
export const PLAYER_HEIGHT = 14
export const SPRITE_OFFSET_X = -3 // sprite draw position relative to the box
export const SPRITE_OFFSET_Y = -2

// Camera / zones
export const ZONE_TRANSITION_MS = 500 // input frozen while the camera pans
export const ZONE_EXIT_MARGIN = 24 // px below zone bottom before the pan starts
export const WORLD_EXIT_MARGIN = 60 // px below the last zone before respawn

// Animation
export const RUN_ANIM_MIN_SPEED = 10 // |vx| above this shows the run cycle

// Where "Skip — just show me the portfolio" leads.
//
// TODO(ship-blocker): replace with the deployed portfolio URL once it exists.
// Until then the skip link falls back to the Instagram profile.
export const PORTFOLIO_URL = 'https://www.instagram.com/josh.shipped/'
