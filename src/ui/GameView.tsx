import { useEffect, useRef, useState } from 'react'
import { PORTFOLIO_URL } from '../game/constants'
import { Game, type GameAssets } from '../game/game'
import type { SpriteSheet } from '../game/sprites'
import { TouchControls } from './TouchControls'

interface GameViewProps {
  sheet: SpriteSheet
  assets: GameAssets
  onExit: () => void
}

/**
 * React's only game job: mount the canvas and the UI chrome around it.
 * The Game class owns the loop, input, and rendering.
 */
export function GameView({ sheet, assets, onExit }: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [game, setGame] = useState<Game | null>(null)
  const [hintVisible, setHintVisible] = useState(true)
  const [hasCoarsePointer] = useState(() => window.matchMedia('(pointer: coarse)').matches)

  useEffect(() => {
    const instance = new Game(
      canvasRef.current!,
      sheet,
      { onFirstInput: () => setHintVisible(false) },
      assets,
    )
    instance.start()
    setGame(instance)
    return () => instance.destroy()
  }, [sheet, assets])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onExit()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onExit])

  return (
    <div className="game-root">
      <canvas ref={canvasRef} className="game-canvas" aria-label="Platformer game" />
      <a className="skip-corner" href={PORTFOLIO_URL}>
        Skip → portfolio
      </a>
      {!hasCoarsePointer && (
        <p className={`hint${hintVisible ? '' : ' hint-hidden'}`} aria-hidden={!hintVisible}>
          <kbd>←</kbd> <kbd>→</kbd> move · <kbd>space</kbd> jump · <kbd>esc</kbd> back
        </p>
      )}
      {hasCoarsePointer && game && <TouchControls input={game.input} />}
    </div>
  )
}
