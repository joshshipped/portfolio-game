import type { Rect } from './types'

export const overlaps = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y

export interface MoveResult {
  collidedX: boolean
  landed: boolean
  hitHead: boolean
}

/**
 * Moves `box` by (dx, dy) against AABB solids, one axis at a time:
 * X is moved and resolved first, then Y. Separate resolution keeps the
 * player from snagging on platform corners.
 */
export function moveAndCollide(box: Rect, dx: number, dy: number, solids: readonly Rect[]): MoveResult {
  const result: MoveResult = { collidedX: false, landed: false, hitHead: false }

  box.x += dx
  for (const solid of solids) {
    if (!overlaps(box, solid)) continue
    if (dx > 0) box.x = solid.x - box.w
    else if (dx < 0) box.x = solid.x + solid.w
    if (dx !== 0) result.collidedX = true
  }

  box.y += dy
  for (const solid of solids) {
    if (!overlaps(box, solid)) continue
    if (dy > 0) {
      box.y = solid.y - box.h
      result.landed = true
    } else if (dy < 0) {
      // head bump: stop, don't bounce (caller zeroes vy)
      box.y = solid.y + solid.h
      result.hitHead = true
    }
  }

  return result
}

/** True when the box is standing on a solid (1 px probe downward). */
export function standsOnSolid(box: Rect, solids: readonly Rect[]): boolean {
  const probe = { x: box.x, y: box.y + 1, w: box.w, h: box.h }
  return solids.some((solid) => overlaps(probe, solid))
}
