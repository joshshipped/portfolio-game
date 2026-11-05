import { Camera } from './camera'
import {
  MAX_FRAME_DELTA_MS,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  STEP_MS,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  WORLD_EXIT_MARGIN,
  ZONE_EXIT_MARGIN,
  ZONE_TRANSITION_MS,
} from './constants'
import { InputManager } from './input'
import { WORLD_BOTTOM, zones } from './level'
import { COLORS } from './palette'
import { Player } from './player'
import { drawPlayer, drawZone, setAvatarImage, setAvatarSprite, setScreenshots } from './renderer'
import type { SpriteSheet } from './sprites'

export interface GameCallbacks {
  onFirstInput?: () => void
}

export interface GameAssets {
  avatar?: HTMLImageElement | null
  screenshots?: Map<string, HTMLImageElement> | null
}

/**
 * The game runs entirely outside the React render cycle: React mounts the
 * canvas once and this class owns the loop. Physics ticks at a fixed 60 Hz
 * via an accumulator; rendering runs at display rate through
 * requestAnimationFrame (so 120 Hz screens don't double the game speed).
 */
export class Game {
  readonly input = new InputManager()

  private readonly ctx: CanvasRenderingContext2D
  private readonly player: Player
  private readonly camera = new Camera()
  private readonly sheet: SpriteSheet
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

  private zoneIndex = 0
  private mode: 'playing' | 'zone-transition' = 'playing'
  private transitionEndsAt = 0
  private transitionRespawn = false

  private running = false
  private rafId = 0
  private pausedAt = 0
  private lastTime = 0
  private accumulator = 0
  private scale = 1
  private resizeTimer: number | undefined
  private dprQuery: MediaQueryList | null = null

  constructor(
    private readonly canvas: HTMLCanvasElement,
    sheet: SpriteSheet,
    private readonly callbacks: GameCallbacks = {},
    assets: GameAssets = {},
  ) {
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D context unavailable')
    this.ctx = ctx
    this.sheet = sheet
    setAvatarSprite(sheet)
    setAvatarImage(assets.avatar ?? null)
    setScreenshots(assets.screenshots ?? null)
    this.player = new Player(sheet, zones[0].spawn)
    this.input.onFirstInput = () => this.callbacks.onFirstInput?.()
    this.setupCanvas()
    this.camera.jumpTo(0, this.player.centerX, this.player.centerY)
    if (import.meta.env.DEV) {
      ;(window as unknown as { __PIXEL_GAME__?: Game }).__PIXEL_GAME__ = this
    }
  }

  /** Exposed for dev/debug tooling only. */
  get debugState() {
    return {
      zoneIndex: this.zoneIndex,
      mode: this.mode,
      running: this.running,
      player: {
        x: this.player.x,
        y: this.player.y,
        vx: this.player.vx,
        vy: this.player.vy,
        onGround: this.player.onGround,
        animation: this.player.animator.current,
      },
      camera: { x: this.camera.x, y: this.camera.y },
    }
  }

  start() {
    this.input.attach(window)
    this.input.active = true
    window.addEventListener('resize', this.onResize)
    window.addEventListener('blur', this.onBlur)
    window.addEventListener('focus', this.onFocus)
    document.addEventListener('visibilitychange', this.onVisibilityChange)
    this.listenForDprChange()
    this.resume()
  }

  destroy() {
    this.pause()
    this.input.active = false
    this.input.detach()
    window.removeEventListener('resize', this.onResize)
    window.removeEventListener('blur', this.onBlur)
    window.removeEventListener('focus', this.onFocus)
    document.removeEventListener('visibilitychange', this.onVisibilityChange)
    this.dprQuery?.removeEventListener('change', this.onDprChange)
    window.clearTimeout(this.resizeTimer)
  }

  /** Held keys are cleared on pause — nobody runs forever after alt-tab. */
  pause() {
    if (!this.running) return
    this.running = false
    this.pausedAt = performance.now()
    cancelAnimationFrame(this.rafId)
    this.input.clearAll()
  }

  resume() {
    if (this.running) return
    this.running = true
    this.lastTime = performance.now()
    if (this.pausedAt > 0) {
      // absolute deadlines must not elapse while paused — a zone pan
      // interrupted by alt-tab keeps easing instead of snapping on refocus
      const pausedFor = this.lastTime - this.pausedAt
      this.transitionEndsAt += pausedFor
      this.camera.shiftTransition(pausedFor)
      this.pausedAt = 0
    }
    this.accumulator = 0
    this.rafId = requestAnimationFrame(this.frame)
  }

  private frame = (now: DOMHighResTimeStamp) => {
    if (!this.running) return
    // clamp: a stall or tab switch must not teleport anyone through geometry
    const delta = Math.min(now - this.lastTime, MAX_FRAME_DELTA_MS)
    this.lastTime = now
    this.accumulator += delta
    while (this.accumulator >= STEP_MS) {
      this.tick(STEP_MS / 1000, now)
      this.accumulator -= STEP_MS
    }
    this.render(now)
    this.rafId = requestAnimationFrame(this.frame)
  }

  private tick(dt: number, now: number) {
    const zone = zones[this.zoneIndex]

    if (this.mode === 'zone-transition') {
      // input stays frozen while the camera pans; afterwards the fall
      // continues where it entered — only a world-exit restart respawns
      if (now >= this.transitionEndsAt) {
        if (this.transitionRespawn) this.player.respawn(zone.spawn)
        this.mode = 'playing'
      }
      return
    }

    this.player.tick(dt, this.input, zone.platforms, now)

    const zoneBottom = (this.zoneIndex + 1) * VIEW_HEIGHT
    const isLastZone = this.zoneIndex === zones.length - 1
    if (!isLastZone && this.player.y > zoneBottom + ZONE_EXIT_MARGIN) {
      // falling off a zone is the way forward — the fall carries on there
      this.startZoneTransition(this.zoneIndex + 1, now, false)
    } else if (isLastZone && this.player.y > WORLD_BOTTOM + WORLD_EXIT_MARGIN) {
      // fell out of the world — no death, the run restarts at the hero spawn
      this.startZoneTransition(0, now, true)
    }
  }

  /**
   * Pans the camera to `index`. With `respawn` the player is teleported to
   * that zone's spawn when the pan lands; otherwise position and velocity
   * survive the pan and the fall continues seamlessly.
   */
  private startZoneTransition(index: number, now: number, respawn: boolean) {
    this.zoneIndex = index
    this.mode = 'zone-transition'
    this.transitionRespawn = respawn
    const duration = this.reducedMotion.matches ? 0 : ZONE_TRANSITION_MS
    this.transitionEndsAt = now + duration
    this.camera.beginTransition(now, duration)
    this.input.clearJumpBuffer()
  }

  private render(now: number) {
    const { ctx, canvas } = this
    // A respawn pan aims at the spawn the player will occupy — aiming at the
    // frozen falling player would make a clamped camera snap on teleport.
    // Seamless pans keep aiming at the (stationary) player.
    let focusX = this.player.centerX
    let focusY = this.player.centerY
    if (this.mode === 'zone-transition' && this.transitionRespawn) {
      const spawn = zones[this.zoneIndex].spawn
      focusX = spawn.x + PLAYER_WIDTH / 2
      focusY = spawn.y + PLAYER_HEIGHT / 2
    }
    this.camera.update(now, this.zoneIndex, focusX, focusY)

    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.fillStyle = COLORS.bg
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // rounded device-pixel translation — no subpixel shimmer
    const tx = -Math.round(this.camera.x * this.scale)
    const ty = -Math.round(this.camera.y * this.scale)
    ctx.setTransform(this.scale, 0, 0, this.scale, tx, ty)
    ctx.imageSmoothingEnabled = false

    for (const zone of zones) drawZone(ctx, zone)
    drawPlayer(ctx, this.player, this.sheet)

    ctx.setTransform(1, 0, 0, 1, 0, 0)
  }

  private setupCanvas() {
    const dpr = window.devicePixelRatio || 1
    const width = Math.max(1, Math.round(this.canvas.clientWidth * dpr))
    const height = Math.max(1, Math.round(this.canvas.clientHeight * dpr))
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width
      this.canvas.height = height
    }
    // integer zoom steps only — pixel art stays sharp on any viewport
    this.scale = Math.max(1, Math.floor(Math.min(width / VIEW_WIDTH, height / VIEW_HEIGHT)))
    this.camera.setView(width / this.scale, height / this.scale)
    // resizing the canvas resets context state — re-disable smoothing
    this.ctx.imageSmoothingEnabled = false
  }

  private onResize = () => {
    // pause instead of reflowing mid-play; auto-resume once the size settles
    this.pause()
    this.setupCanvas()
    this.camera.jumpTo(this.zoneIndex, this.player.centerX, this.player.centerY)
    window.clearTimeout(this.resizeTimer)
    this.resizeTimer = window.setTimeout(() => {
      if (document.visibilityState === 'visible') this.resume()
    }, 250)
  }

  private onBlur = () => this.pause()

  private onFocus = () => {
    if (document.visibilityState === 'visible') this.resume()
  }

  private onVisibilityChange = () => {
    if (document.visibilityState === 'hidden') this.pause()
    else this.resume()
  }

  /** Re-runs canvas setup when the window moves to a display with another DPR. */
  private listenForDprChange() {
    this.dprQuery?.removeEventListener('change', this.onDprChange)
    this.dprQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`)
    this.dprQuery.addEventListener('change', this.onDprChange)
  }

  private onDprChange = () => {
    this.setupCanvas()
    this.listenForDprChange()
  }
}
