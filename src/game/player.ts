import {
  ACCEL,
  COYOTE_TIME_MS,
  FALL_GRAVITY_MULTIPLIER,
  GRAVITY,
  JUMP_CUT_FACTOR,
  JUMP_VELOCITY,
  MOVE_SPEED,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  RUN_ANIM_MIN_SPEED,
  TERMINAL_VELOCITY,
} from './constants'
import type { InputManager } from './input'
import { moveAndCollide, standsOnSolid } from './physics'
import { Animator, type SpriteSheet } from './sprites'
import type { Rect } from './types'

const approach = (value: number, target: number, delta: number): number =>
  value < target ? Math.min(value + delta, target) : Math.max(value - delta, target)

export class Player {
  x: number
  y: number
  vx = 0
  vy = 0
  facing: 1 | -1 = 1
  onGround = false
  readonly animator: Animator

  private lastGroundedAt = -Infinity
  private jumpCutApplied = false
  private landUntil = -Infinity
  private readonly landDurationMs: number

  constructor(sheet: SpriteSheet, spawn: { x: number; y: number }) {
    this.x = spawn.x
    this.y = spawn.y
    this.animator = new Animator(sheet.data, 'idle')
    const land = sheet.data.animations['land']
    this.landDurationMs = land ? land.durationsMs.reduce((a, b) => a + b, 0) : 110
  }

  get centerX() {
    return this.x + PLAYER_WIDTH / 2
  }

  get centerY() {
    return this.y + PLAYER_HEIGHT / 2
  }

  get box(): Rect {
    return { x: this.x, y: this.y, w: PLAYER_WIDTH, h: PLAYER_HEIGHT }
  }

  respawn(spawn: { x: number; y: number }) {
    this.x = spawn.x
    this.y = spawn.y
    this.vx = 0
    this.vy = 0
    this.facing = 1
    this.onGround = false
    this.lastGroundedAt = -Infinity
    this.jumpCutApplied = false
    this.landUntil = -Infinity
    this.animator.play('idle')
  }

  tick(dt: number, input: InputManager, solids: readonly Rect[], now: number) {
    // Horizontal: short ramp-up/ramp-down instead of instant speed
    const dir = input.direction
    if (dir !== 0) this.facing = dir
    this.vx = approach(this.vx, dir * MOVE_SPEED, ACCEL * dt)

    // Jump — grounded or within coyote time, triggered by the buffered press
    const canJump = this.onGround || now - this.lastGroundedAt <= COYOTE_TIME_MS
    if (canJump && input.consumeJumpBuffer(now)) {
      this.vy = -JUMP_VELOCITY
      this.onGround = false
      this.jumpCutApplied = false
      this.lastGroundedAt = -Infinity // a coyote jump can't happen twice
    }

    // Variable jump height: releasing jump while rising cuts the ascent once
    if (!input.jumpHeld && this.vy < 0 && !this.jumpCutApplied) {
      this.vy *= JUMP_CUT_FACTOR
      this.jumpCutApplied = true
    }

    // Falling is heavier than rising; terminal velocity prevents tunneling
    const gravity = this.vy > 0 ? GRAVITY * FALL_GRAVITY_MULTIPLIER : GRAVITY
    this.vy = Math.min(this.vy + gravity * dt, TERMINAL_VELOCITY)

    const wasGrounded = this.onGround
    const box = this.box
    const result = moveAndCollide(box, this.vx * dt, this.vy * dt, solids)
    this.x = box.x
    this.y = box.y
    if (result.collidedX) this.vx = 0
    if (result.hitHead) this.vy = 0
    if (result.landed) this.vy = 0

    this.onGround = standsOnSolid(this.box, solids)
    if (this.onGround) {
      this.lastGroundedAt = now
      if (!wasGrounded) this.landUntil = now + this.landDurationMs
    }

    this.animator.play(this.pickAnimation(now))
    this.animator.update(dt * 1000)
  }

  private pickAnimation(now: number): string {
    if (!this.onGround) return this.vy < 0 ? 'jump' : 'fall'
    if (now < this.landUntil) return 'land'
    if (Math.abs(this.vx) > RUN_ANIM_MIN_SPEED) return 'run'
    return 'idle'
  }
}
