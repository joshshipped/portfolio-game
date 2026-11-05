export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export type PlatformStyle =
  | 'nav'
  | 'headline'
  | 'text'
  | 'button-primary'
  | 'button-ghost'
  | 'card'
  | 'pill'
  | 'terminal'
  | 'rule'
  | 'skill'

export interface Platform extends Rect {
  style: PlatformStyle
  label?: string
  /** Second headline segment rendered in the accent color ("on camera."). */
  labelAccent?: string
  /** Faint secondary text after the label (social-chip handles). */
  sublabel?: string
  /** Cards only: featured layout — screenshot left, text block right. */
  featured?: boolean
  /** Cards only: public path of the screenshot drawn into the image area. */
  image?: string
  /** Terminal cards only: git-log lines as [hash, message]. */
  logLines?: Array<[string, string]>
}

export type Decoration =
  | { kind: 'glow'; x: number; y: number; rx: number; ry: number }
  | { kind: 'avatar'; x: number; y: number; r: number }
  | {
      kind: 'text'
      x: number
      y: number
      text: string
      font: string
      color: string
      letterSpacing?: number
      maxWidth?: number
    }

export interface Zone {
  id: string
  name: string
  /** Top-left of the player's collision box at (re)spawn — never inside geometry. */
  spawn: { x: number; y: number }
  platforms: Platform[]
  decorations: Decoration[]
}
