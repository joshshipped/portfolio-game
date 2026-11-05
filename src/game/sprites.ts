export interface SpriteFrame {
  x: number
  y: number
  w: number
  h: number
}

export interface SpriteAnimation {
  frames: string[]
  durationsMs: number[]
  loop: boolean
}

export interface SpriteData {
  tileSize: number
  frames: Record<string, SpriteFrame>
  animations: Record<string, SpriteAnimation>
}

export interface SpriteSheet {
  image: HTMLImageElement
  data: SpriteData
}

/** Loads sheet + frame data. The game must not start before this resolves. */
export async function loadSpriteSheet(basePath = '/sprites'): Promise<SpriteSheet> {
  const response = await fetch(`${basePath}/sprite-data.json`)
  if (!response.ok) throw new Error(`sprite-data.json: HTTP ${response.status}`)
  const data = (await response.json()) as SpriteData
  const image = new Image()
  image.src = `${basePath}/spritesheet-16px.png`
  await image.decode()
  return { image, data }
}

/** Loads the profile picture for the hero avatar. Optional — null on failure. */
export async function loadAvatarImage(src = '/avatar.png'): Promise<HTMLImageElement | null> {
  try {
    const image = new Image()
    image.src = src
    await image.decode()
    return image
  } catch {
    return null
  }
}

/**
 * Loads a set of optional images (project screenshots). Failures are simply
 * left out of the map — cards fall back to their plain surface fill.
 */
export async function loadImages(paths: string[]): Promise<Map<string, HTMLImageElement>> {
  const images = new Map<string, HTMLImageElement>()
  await Promise.all(
    paths.map(async (path) => {
      const image = await loadAvatarImage(path)
      if (image) images.set(path, image)
    }),
  )
  return images
}

/** Picks the current frame of a named animation from elapsed time. */
export class Animator {
  private elapsed = 0
  private name: string

  constructor(
    private readonly data: SpriteData,
    initial: string,
  ) {
    this.name = initial
  }

  get current(): string {
    return this.name
  }

  /** Switches animation, restarting only if it actually changes. */
  play(name: string) {
    if (this.name !== name) {
      this.name = name
      this.elapsed = 0
    }
  }

  update(dtMs: number) {
    this.elapsed += dtMs
  }

  frame(): SpriteFrame {
    const anim = this.data.animations[this.name]
    const total = anim.durationsMs.reduce((a, b) => a + b, 0)
    if (total <= 0) return this.data.frames[anim.frames[0]]
    let t = this.animTime(anim.loop, total)
    for (let i = 0; i < anim.frames.length; i++) {
      t -= anim.durationsMs[i]
      if (t < 0) return this.data.frames[anim.frames[i]]
    }
    return this.data.frames[anim.frames[anim.frames.length - 1]]
  }

  private animTime(loop: boolean, total: number): number {
    return loop ? this.elapsed % total : Math.min(this.elapsed, total - 1)
  }
}
