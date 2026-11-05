import { VIEW_HEIGHT, VIEW_WIDTH } from './constants'

const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2

/**
 * Positions the visible view (world px). The camera is anchored to the
 * current zone: it clamps inside the zone's box, or centers the zone when
 * the view is larger than the zone. Zone changes ease over a fixed duration
 * (instant with prefers-reduced-motion — duration 0 skips the transition).
 */
export class Camera {
  x = 0
  y = 0
  viewW = VIEW_WIDTH
  viewH = VIEW_HEIGHT

  private transition: { fromX: number; fromY: number; startedAt: number; durationMs: number } | null =
    null

  setView(w: number, h: number) {
    this.viewW = w
    this.viewH = h
  }

  jumpTo(zoneIndex: number, focusX: number, focusY: number) {
    const target = this.targetFor(zoneIndex, focusX, focusY)
    this.x = target.x
    this.y = target.y
    this.transition = null
  }

  beginTransition(now: number, durationMs: number) {
    this.transition =
      durationMs > 0 ? { fromX: this.x, fromY: this.y, startedAt: now, durationMs } : null
  }

  /** Keeps a running transition continuous across a pause. */
  shiftTransition(pausedForMs: number) {
    if (this.transition) this.transition.startedAt += pausedForMs
  }

  update(now: number, zoneIndex: number, focusX: number, focusY: number) {
    const target = this.targetFor(zoneIndex, focusX, focusY)
    if (this.transition) {
      const { fromX, fromY, startedAt, durationMs } = this.transition
      const t = Math.min((now - startedAt) / durationMs, 1)
      const eased = easeInOutCubic(t)
      this.x = fromX + (target.x - fromX) * eased
      this.y = fromY + (target.y - fromY) * eased
      if (t >= 1) this.transition = null
    } else {
      this.x = target.x
      this.y = target.y
    }
  }

  private targetFor(zoneIndex: number, focusX: number, focusY: number) {
    return {
      x: axisPosition(focusX - this.viewW / 2, this.viewW, 0, VIEW_WIDTH),
      y: axisPosition(focusY - this.viewH / 2, this.viewH, zoneIndex * VIEW_HEIGHT, VIEW_HEIGHT),
    }
  }
}

function axisPosition(target: number, view: number, worldStart: number, worldSize: number): number {
  // View larger than the zone: center the zone (letterboxed into plain bg).
  if (view >= worldSize) return worldStart - (view - worldSize) / 2
  return Math.min(Math.max(target, worldStart), worldStart + worldSize - view)
}
