import { useCallback, useRef, useState } from 'react'
import { PORTFOLIO_URL } from './game/constants'
import type { GameAssets } from './game/game'
import { zones } from './game/level'
import { loadAvatarImage, loadImages, loadSpriteSheet, type SpriteSheet } from './game/sprites'
import { GameView } from './ui/GameView'

type Screen = 'landing' | 'loading' | 'playing'

// every screenshot referenced by the level data gets preloaded
const screenshotPaths = zones.flatMap((zone) =>
  zone.platforms.flatMap((p) => (p.image ? [p.image] : [])),
)

export default function App() {
  const [screen, setScreen] = useState<Screen>('landing')
  const [loadError, setLoadError] = useState<string | null>(null)
  const sheetRef = useRef<SpriteSheet | null>(null)
  const assetsRef = useRef<GameAssets>({})

  const play = useCallback(async () => {
    setScreen('loading')
    setLoadError(null)
    try {
      if (!sheetRef.current) {
        // preload sprites AND the canvas fonts — the game never starts
        // with an invisible character or fallback typography
        const [sheet, avatar, screenshots] = await Promise.all([
          loadSpriteSheet(),
          loadAvatarImage(),
          loadImages(screenshotPaths),
          document.fonts.load('700 34px "Playfair Display Variable"'),
          document.fonts.load('600 9px "DM Sans Variable"'),
        ])
        sheetRef.current = sheet
        assetsRef.current = { avatar, screenshots }
      }
      setScreen('playing')
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : String(error))
      setScreen('landing')
    }
  }, [])

  const exitToLanding = useCallback(() => setScreen('landing'), [])

  if (screen === 'playing' && sheetRef.current) {
    return <GameView sheet={sheetRef.current} assets={assetsRef.current} onExit={exitToLanding} />
  }

  return (
    <main className="landing">
      <h1 className="landing-title">
        The <span className="landing-accent">Playable</span> Portfolio
      </h1>
      <p className="landing-tagline">
        @josh.shipped — the portfolio, but with gravity. Run, jump and fall through the sections.
      </p>
      <div className="landing-actions">
        <button
          type="button"
          className="btn-primary"
          onClick={play}
          disabled={screen === 'loading'}
          autoFocus
        >
          {screen === 'loading' ? 'Loading…' : 'Play'}
        </button>
        <a className="btn-ghost" href={PORTFOLIO_URL}>
          Skip — just show me the portfolio
        </a>
      </div>
      {loadError && (
        <p className="landing-error" role="alert">
          Couldn&rsquo;t load the game assets ({loadError}). Try again, or take the skip link.
        </p>
      )}
    </main>
  )
}
