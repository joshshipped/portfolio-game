import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { InputManager, TouchAction } from '../game/input'

interface TouchControlsProps {
  input: InputManager
}

/** On-screen buttons for touch devices: left / right / jump. */
export function TouchControls({ input }: TouchControlsProps) {
  return (
    <div className="touch-controls" aria-hidden="true">
      <div className="touch-group">
        <TouchButton input={input} action="left" label="Move left">
          ◀
        </TouchButton>
        <TouchButton input={input} action="right" label="Move right">
          ▶
        </TouchButton>
      </div>
      <div className="touch-group">
        <TouchButton input={input} action="jump" label="Jump">
          ▲
        </TouchButton>
      </div>
    </div>
  )
}

interface TouchButtonProps {
  input: InputManager
  action: TouchAction
  label: string
  children: ReactNode
}

function TouchButton({ input, action, label, children }: TouchButtonProps) {
  const ref = useRef<HTMLButtonElement>(null)
  const [pressed, setPressed] = useState(false)

  useEffect(() => {
    const element = ref.current!
    let touchId: number | null = null

    const release = () => {
      if (touchId === null) return
      touchId = null
      input.touchRelease(action)
      setPressed(false)
    }

    // all handlers preventDefault: no scroll, zoom, drag or long-press menu
    const onTouchStart = (event: TouchEvent) => {
      event.preventDefault()
      if (touchId !== null) return
      touchId = event.changedTouches[0].identifier
      input.touchPress(action)
      setPressed(true)
    }

    // touchcancel (incoming call, notification swipe) counts as release
    const onTouchEnd = (event: TouchEvent) => {
      event.preventDefault()
      for (const touch of Array.from(event.changedTouches)) {
        if (touch.identifier === touchId) release()
      }
    }

    // finger slid off the button without lifting → treat as released
    const onTouchMove = (event: TouchEvent) => {
      event.preventDefault()
      if (touchId === null) return
      const rect = element.getBoundingClientRect()
      for (const touch of Array.from(event.changedTouches)) {
        if (touch.identifier !== touchId) continue
        const outside =
          touch.clientX < rect.left ||
          touch.clientX > rect.right ||
          touch.clientY < rect.top ||
          touch.clientY > rect.bottom
        if (outside) release()
      }
    }

    element.addEventListener('touchstart', onTouchStart, { passive: false })
    element.addEventListener('touchend', onTouchEnd, { passive: false })
    element.addEventListener('touchcancel', onTouchEnd, { passive: false })
    element.addEventListener('touchmove', onTouchMove, { passive: false })
    return () => {
      release()
      element.removeEventListener('touchstart', onTouchStart)
      element.removeEventListener('touchend', onTouchEnd)
      element.removeEventListener('touchcancel', onTouchEnd)
      element.removeEventListener('touchmove', onTouchMove)
    }
  }, [input, action])

  return (
    <button
      ref={ref}
      type="button"
      // the container is aria-hidden — keep the buttons out of tab order too
      tabIndex={-1}
      className={`touch-btn${pressed ? ' touch-btn-pressed' : ''}`}
      aria-label={label}
    >
      {children}
    </button>
  )
}
