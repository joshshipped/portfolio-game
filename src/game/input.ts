import { JUMP_BUFFER_MS } from './constants'

type MoveSource = 'key-left' | 'key-right' | 'touch-left' | 'touch-right'
export type TouchAction = 'left' | 'right' | 'jump'

const MOVE_KEYS: Record<string, { source: MoveSource; dir: -1 | 1 }> = {
  ArrowLeft: { source: 'key-left', dir: -1 },
  KeyA: { source: 'key-left', dir: -1 },
  ArrowRight: { source: 'key-right', dir: 1 },
  KeyD: { source: 'key-right', dir: 1 },
}
const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW'])

/**
 * Keyboard + touch input. Game keys are only captured (and preventDefault-ed)
 * while `active` is true, so the landing page keeps normal keyboard behavior.
 */
export class InputManager {
  active = false
  jumpHeld = false
  onFirstInput: (() => void) | null = null

  private downCodes = new Set<string>()
  /** Active move sources in press order — the most recent one wins. */
  private moveStack: Array<{ source: MoveSource; dir: -1 | 1 }> = []
  private jumpPressedAt = -Infinity
  private firstInputFired = false
  private target: Window | null = null

  attach(target: Window) {
    this.target = target
    target.addEventListener('keydown', this.onKeyDown)
    target.addEventListener('keyup', this.onKeyUp)
  }

  detach() {
    this.target?.removeEventListener('keydown', this.onKeyDown)
    this.target?.removeEventListener('keyup', this.onKeyUp)
    this.target = null
  }

  /** -1 left, 1 right, 0 idle. Left+right held together: last input wins. */
  get direction(): -1 | 0 | 1 {
    const top = this.moveStack[this.moveStack.length - 1]
    return top ? top.dir : 0
  }

  /** True once if jump was pressed within the buffer window; consumes it. */
  consumeJumpBuffer(now: number): boolean {
    if (now - this.jumpPressedAt <= JUMP_BUFFER_MS) {
      this.jumpPressedAt = -Infinity
      return true
    }
    return false
  }

  /** Reset all held state — on pause or blur. */
  clearAll() {
    this.downCodes.clear()
    this.moveStack = []
    this.jumpHeld = false
    this.jumpPressedAt = -Infinity
  }

  /**
   * Drop only the buffered jump press. Used on zone transitions: held
   * movement carries across the pan, but a stale jump must not fire at
   * the new spawn.
   */
  clearJumpBuffer() {
    this.jumpPressedAt = -Infinity
  }

  touchPress(action: TouchAction) {
    if (action === 'jump') this.pressJump()
    else this.pressMove(`touch-${action}`, action === 'left' ? -1 : 1)
    this.fireFirstInput()
  }

  touchRelease(action: TouchAction) {
    if (action === 'jump') this.jumpHeld = false
    else this.releaseMove(`touch-${action}`)
  }

  private onKeyDown = (event: KeyboardEvent) => {
    if (!this.active) return
    const move = MOVE_KEYS[event.code]
    const isJump = JUMP_KEYS.has(event.code)
    if (!move && !isJump) return
    // Keep Space/arrows from scrolling the page — but only while playing.
    event.preventDefault()
    // Ignore OS key repeat; only fresh presses count (jump buffer!).
    if (event.repeat || this.downCodes.has(event.code)) return
    this.downCodes.add(event.code)
    if (move) this.pressMove(move.source, move.dir)
    if (isJump) this.pressJump()
    this.fireFirstInput()
  }

  private onKeyUp = (event: KeyboardEvent) => {
    if (!this.downCodes.delete(event.code)) return
    const move = MOVE_KEYS[event.code]
    if (move) {
      // Only release when no other key for the same direction is still down.
      const stillDown = Object.entries(MOVE_KEYS).some(
        ([code, m]) => m.source === move.source && this.downCodes.has(code),
      )
      if (!stillDown) this.releaseMove(move.source)
    }
    if (JUMP_KEYS.has(event.code)) {
      const stillDown = [...JUMP_KEYS].some((code) => this.downCodes.has(code))
      if (!stillDown) this.jumpHeld = false
    }
  }

  private pressMove(source: MoveSource, dir: -1 | 1) {
    this.moveStack = this.moveStack.filter((entry) => entry.source !== source)
    this.moveStack.push({ source, dir })
  }

  private releaseMove(source: MoveSource) {
    this.moveStack = this.moveStack.filter((entry) => entry.source !== source)
  }

  private pressJump() {
    this.jumpHeld = true
    this.jumpPressedAt = performance.now()
  }

  private fireFirstInput() {
    if (this.firstInputFired) return
    this.firstInputFired = true
    this.onFirstInput?.()
  }
}
