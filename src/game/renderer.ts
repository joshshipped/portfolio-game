import { SPRITE_OFFSET_X, SPRITE_OFFSET_Y } from './constants'
import { COLORS, FONT_BODY, FONT_DISPLAY, FONT_MONO } from './palette'
import type { Player } from './player'
import type { SpriteSheet } from './sprites'
import type { Decoration, Platform, Zone } from './types'

/**
 * Draws the world. Platforms imitate the portfolio's UI vocabulary:
 * Playfair headline bars, the solid accent button, ghost buttons and cards
 * with hairline borders — values from DESIGN-TOKENS.md.
 */
export function drawZone(ctx: CanvasRenderingContext2D, zone: Zone) {
  for (const decoration of zone.decorations) drawDecoration(ctx, decoration)
  for (const platform of zone.platforms) drawPlatform(ctx, platform)
}

function drawPlatform(ctx: CanvasRenderingContext2D, p: Platform) {
  switch (p.style) {
    case 'nav': {
      ctx.fillStyle = COLORS.line
      ctx.fillRect(p.x, p.y + p.h - 1, p.w, 1)
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'left'
      ctx.font = `700 9px ${FONT_DISPLAY}`
      ctx.fillStyle = COLORS.accent
      ctx.fillText(p.label ?? '', p.x + 8, p.y + p.h / 2)
      ctx.textAlign = 'right'
      ctx.font = `400 7px ${FONT_BODY}`
      ctx.fillStyle = COLORS.inkMuted
      ctx.fillText('About · Projects · Skills · Contact', p.x + p.w - 8, p.y + p.h / 2)
      break
    }
    case 'headline': {
      ctx.font = `700 ${Math.round(p.h * 1.2)}px ${FONT_DISPLAY}`
      if (p.labelAccent) {
        // two-tone heading: "Building, " in ink + "on camera." in accent
        ctx.textBaseline = 'middle'
        ctx.textAlign = 'left'
        const main = p.label ?? ''
        const mainW = ctx.measureText(main).width
        const accentW = ctx.measureText(p.labelAccent).width
        const squeeze = Math.min(1, (p.w - 6) / (mainW + accentW))
        const startX = p.x + p.w / 2 - ((mainW + accentW) * squeeze) / 2
        const midY = p.y + p.h / 2 + 1
        ctx.fillStyle = COLORS.ink
        ctx.fillText(main, startX, midY, mainW * squeeze)
        ctx.fillStyle = COLORS.accent
        ctx.fillText(p.labelAccent, startX + mainW * squeeze, midY, accentW * squeeze)
      } else {
        ctx.fillStyle = COLORS.ink
        centeredLabel(ctx, p, 1)
      }
      break
    }
    case 'text': {
      ctx.font = `400 9px ${FONT_BODY}`
      ctx.fillStyle = COLORS.inkMuted
      centeredLabel(ctx, p, 1)
      break
    }
    case 'button-primary': {
      roundRect(ctx, p.x, p.y, p.w, p.h, 4)
      ctx.fillStyle = COLORS.accent
      ctx.fill()
      ctx.font = `600 8px ${FONT_BODY}`
      ctx.fillStyle = COLORS.bg
      centeredLabel(ctx, p, 1)
      break
    }
    case 'button-ghost': {
      roundRect(ctx, p.x + 0.5, p.y + 0.5, p.w - 1, p.h - 1, 4)
      ctx.strokeStyle = COLORS.line
      ctx.lineWidth = 1
      ctx.stroke()
      if (p.sublabel) {
        // contact chip: medium name + faint handle side by side
        ctx.textBaseline = 'middle'
        ctx.textAlign = 'left'
        const nameFont = `500 7px ${FONT_BODY}`
        const subFont = `400 6px ${FONT_BODY}`
        ctx.font = nameFont
        const nameW = ctx.measureText(p.label ?? '').width
        ctx.font = subFont
        const subW = ctx.measureText(p.sublabel).width
        const startX = p.x + p.w / 2 - (nameW + 4 + subW) / 2
        const midY = p.y + p.h / 2 + 1
        ctx.font = nameFont
        ctx.fillStyle = COLORS.inkMuted
        ctx.fillText(p.label ?? '', startX, midY)
        ctx.font = subFont
        ctx.fillStyle = COLORS.inkFaint
        ctx.fillText(p.sublabel, startX + nameW + 4, midY)
      } else {
        ctx.font = `400 8px ${FONT_BODY}`
        ctx.fillStyle = COLORS.inkMuted
        centeredLabel(ctx, p, 1)
      }
      break
    }
    case 'card': {
      roundRect(ctx, p.x + 0.5, p.y + 0.5, p.w - 1, p.h - 1, 6)
      ctx.fillStyle = COLORS.surface
      ctx.fill()
      ctx.strokeStyle = COLORS.line
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'left'
      if (p.featured) {
        // featured project: screenshot left, text block right
        const imgW = Math.round(p.w * 0.52)
        drawCardImage(ctx, p.image, p.x + 5, p.y + 5, imgW, p.h - 10)
        const tx = p.x + imgW + 14
        const tw = p.x + p.w - 9 - tx
        ctx.font = `700 9px ${FONT_DISPLAY}`
        ctx.fillStyle = COLORS.ink
        ctx.fillText(p.label ?? '', tx, p.y + 16, tw)
        ctx.fillStyle = COLORS.inkFaint
        ctx.fillRect(tx, p.y + 26, Math.round(tw * 0.9), 3)
        ctx.fillRect(tx, p.y + 33, Math.round(tw * 0.7), 3)
        ctx.fillStyle = COLORS.accent
        ctx.fillRect(tx, p.y + 46, Math.round(tw * 0.35), 3)
      } else {
        // "screenshot" area on top, text block below
        drawCardImage(ctx, p.image, p.x + 5, p.y + 5, p.w - 10, Math.round(p.h * 0.5))
        const textTop = p.y + Math.round(p.h * 0.5) + 12
        if (p.label) {
          ctx.font = `700 8px ${FONT_DISPLAY}`
          ctx.fillStyle = COLORS.ink
          ctx.fillText(p.label, p.x + 8, textTop, p.w - 16)
        } else {
          ctx.fillStyle = COLORS.ink
          ctx.fillRect(p.x + 8, textTop - 2, Math.round(p.w * 0.4), 4)
        }
        ctx.fillStyle = COLORS.inkFaint
        ctx.fillRect(p.x + 8, textTop + 8, Math.round(p.w * 0.62), 3)
        ctx.fillStyle = COLORS.accent
        ctx.fillRect(p.x + 8, textTop + 17, Math.round(p.w * 0.24), 3)
      }
      break
    }
    case 'pill': {
      roundRect(ctx, p.x + 0.5, p.y + 0.5, p.w - 1, p.h - 1, (p.h - 1) / 2)
      ctx.strokeStyle = COLORS.line
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.font = `400 7px ${FONT_BODY}`
      ctx.fillStyle = COLORS.inkMuted
      centeredLabel(ctx, p, 1)
      break
    }
    case 'terminal': {
      // the About section's git-log card
      roundRect(ctx, p.x + 0.5, p.y + 0.5, p.w - 1, p.h - 1, 6)
      ctx.fillStyle = COLORS.surface
      ctx.fill()
      ctx.strokeStyle = COLORS.line
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'left'
      ctx.font = `400 7px ${FONT_MONO}`
      let lineY = p.y + 13
      ctx.fillStyle = COLORS.inkFaint
      ctx.fillText(p.label ?? '', p.x + 9, lineY, p.w - 18)
      for (const [hash, message] of p.logLines ?? []) {
        lineY += 15
        ctx.fillStyle = COLORS.accentSoft
        ctx.fillText(hash, p.x + 9, lineY)
        ctx.fillStyle = COLORS.inkMuted
        ctx.fillText(message, p.x + 44, lineY, p.w - 53)
      }
      break
    }
    case 'rule': {
      // walkable hairline (skills band, footer) — surface is the line itself
      ctx.fillStyle = COLORS.line
      ctx.fillRect(p.x, p.y, p.w, 2)
      break
    }
    case 'skill': {
      // walkable word from the skills band
      ctx.font = `500 11px ${FONT_BODY}`
      ctx.fillStyle = COLORS.ink
      centeredLabel(ctx, p, 1)
      break
    }
  }
}

function drawDecoration(ctx: CanvasRenderingContext2D, d: Decoration) {
  switch (d.kind) {
    case 'glow': {
      // the hero's orange radial glow
      ctx.save()
      ctx.translate(d.x, d.y)
      ctx.scale(1, d.ry / d.rx)
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, d.rx)
      gradient.addColorStop(0, COLORS.glow)
      gradient.addColorStop(1, 'rgba(251,146,60,0)')
      ctx.fillStyle = gradient
      ctx.beginPath()
      ctx.arc(0, 0, d.rx, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
      break
    }
    case 'avatar': {
      ctx.save()
      ctx.beginPath()
      ctx.arc(d.x, d.y, d.r - 1, 0, Math.PI * 2)
      ctx.clip()
      ctx.fillStyle = '#171613'
      ctx.fillRect(d.x - d.r, d.y - d.r, d.r * 2, d.r * 2)
      if (avatarImage) {
        // the real profile picture — smooth-scaled, unlike the pixel art
        ctx.imageSmoothingEnabled = true
        const size = (d.r - 1) * 2
        ctx.drawImage(avatarImage, d.x - d.r + 1, d.y - d.r + 1, size, size)
      } else if (avatarSprite) {
        const frame = avatarSprite.data.frames['idle_0']
        // 2× integer scale, biased down so the head fills the circle
        ctx.drawImage(
          avatarSprite.image,
          frame.x,
          frame.y,
          frame.w,
          frame.h,
          d.x - 16,
          d.y - 12,
          32,
          32,
        )
      }
      ctx.restore()
      ctx.beginPath()
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2)
      ctx.strokeStyle = COLORS.accentRing
      ctx.lineWidth = 2
      ctx.stroke()
      break
    }
    case 'text': {
      ctx.save()
      if (d.letterSpacing) ctx.letterSpacing = `${d.letterSpacing}px`
      ctx.font = d.font
      ctx.fillStyle = d.color
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      if (d.maxWidth) ctx.fillText(d.text, d.x, d.y, d.maxWidth)
      else ctx.fillText(d.text, d.x, d.y)
      ctx.restore()
      break
    }
  }
}

// The avatar decoration draws the real profile picture when available and
// falls back to the character's idle frame.
let avatarSprite: SpriteSheet | null = null
let avatarImage: HTMLImageElement | null = null
let screenshots: Map<string, HTMLImageElement> | null = null
export function setAvatarSprite(sheet: SpriteSheet) {
  avatarSprite = sheet
}
export function setAvatarImage(image: HTMLImageElement | null) {
  avatarImage = image
}
export function setScreenshots(map: Map<string, HTMLImageElement> | null) {
  screenshots = map
}

/** Card image area: real screenshot when loaded, plain surface otherwise. */
function drawCardImage(
  ctx: CanvasRenderingContext2D,
  imagePath: string | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  roundRect(ctx, x, y, w, h, 3)
  ctx.fillStyle = COLORS.surfaceRaised
  ctx.fill()
  const image = imagePath ? screenshots?.get(imagePath) : undefined
  if (!image) return
  ctx.save()
  roundRect(ctx, x, y, w, h, 3)
  ctx.clip()
  ctx.imageSmoothingEnabled = true
  drawImageCover(ctx, image, x, y, w, h)
  ctx.restore()
}

/**
 * Cover-fit without distortion. The source is cropped top-aligned when it is
 * taller than the target — project screenshots show their app header that way.
 */
function drawImageCover(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
) {
  const destAspect = dw / dh
  let sw = image.naturalWidth
  let sh = image.naturalHeight
  let sx = 0
  if (sw / sh > destAspect) {
    sw = sh * destAspect
    sx = (image.naturalWidth - sw) / 2
  } else {
    sh = sw / destAspect
  }
  ctx.drawImage(image, sx, 0, sw, sh, dx, dy, dw, dh)
}

export function drawPlayer(ctx: CanvasRenderingContext2D, player: Player, sheet: SpriteSheet) {
  const frame = player.animator.frame()
  const size = sheet.data.tileSize
  // integer world coordinates keep the pixel art on the device-pixel grid
  const drawX = Math.round(player.x + SPRITE_OFFSET_X)
  const drawY = Math.round(player.y + SPRITE_OFFSET_Y)
  if (player.facing === -1) {
    // no left-facing frames in the sheet — mirror via negative scale
    ctx.save()
    ctx.translate(drawX + size, drawY)
    ctx.scale(-1, 1)
    ctx.drawImage(sheet.image, frame.x, frame.y, frame.w, frame.h, 0, 0, size, size)
    ctx.restore()
  } else {
    ctx.drawImage(sheet.image, frame.x, frame.y, frame.w, frame.h, drawX, drawY, size, size)
  }
}

function centeredLabel(ctx: CanvasRenderingContext2D, p: Platform, yNudge = 0) {
  if (!p.label) return
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(p.label, p.x + p.w / 2, p.y + p.h / 2 + yNudge, p.w - 6)
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}
