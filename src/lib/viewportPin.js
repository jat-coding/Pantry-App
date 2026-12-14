// Keeps the bottom tab bar on the bottom edge of what you can actually see.
//
// iOS sometimes leaves the layout viewport (what `position: fixed; bottom: 0` hangs
// from) out of step with the visual viewport after the keyboard closes or a fast
// scroll, so a fixed bottom bar floats mid-screen over the list (2026-12-10 flag on
// the Grocery list). This measures the gap between the two and returns how far the
// bar must move down (positive) or up (negative) to sit on the visible bottom edge.
// At rest the gap is 0 and nothing moves.
import { useEffect, useState } from 'react'

export const MAX_PIN = 120

// layoutHeight: where a fixed bottom:0 element currently ends (probe top).
export function bottomGap({ layoutHeight, vvHeight, vvOffsetTop, scale = 1 }) {
  if (![layoutHeight, vvHeight, vvOffsetTop].every(Number.isFinite)) return 0
  // Pinch-zoomed: the visual viewport is meant to be smaller, leave the bar alone.
  if (Math.abs(scale - 1) > 0.01) return 0
  const gap = Math.round(vvOffsetTop + vvHeight - layoutHeight)
  // A large gap is a transient (keyboard still closing, rubber-band scroll) and in the
  // recording of 12/13 it carried the bar clean off the screen. The bar is hidden while a
  // field is focused anyway, so only small corrections are ever applied.
  if (Math.abs(gap) > MAX_PIN) return 0
  return Math.abs(gap) < 1 ? 0 : gap
}

export function useBottomPin() {
  const [shift, setShift] = useState(0)
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    // Installed app (home-screen PWA): no browser toolbar to collapse, so fixed-bottom is
    // already right. Pinning there only risked sliding the bar off the screen.
    if (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone) return
    // A zero-height probe hung exactly like the bar (fixed, bottom 0) tells us where
    // iOS is really putting fixed-bottom things right now. Comparing that to the
    // visible bottom (not to a viewport height number) means Safari's collapsing
    // toolbar, which moves both together, never reads as a gap.
    const probe = document.createElement('div')
    probe.setAttribute('aria-hidden', 'true')
    probe.style.cssText = 'position:fixed;left:0;bottom:0;width:0;height:0;visibility:hidden;pointer-events:none'
    document.body.appendChild(probe)
    let frame = 0
    const measure = () => {
      frame = 0
      const next = bottomGap({
        layoutHeight: probe.getBoundingClientRect().top,
        vvHeight: vv.height,
        vvOffsetTop: vv.offsetTop,
        scale: vv.scale,
      })
      setShift((s) => (s === next ? s : next))
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure) }
    // After the keyboard closes iOS can keep the shrunken layout until something
    // scrolls; a no-op scroll makes it settle, then measure again.
    let settle = 0
    const onFocusOut = () => {
      clearTimeout(settle)
      settle = setTimeout(() => { window.scrollTo(window.scrollX, window.scrollY); schedule() }, 350)
    }
    vv.addEventListener('resize', schedule)
    vv.addEventListener('scroll', schedule)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('orientationchange', schedule)
    document.addEventListener('visibilitychange', schedule)
    document.addEventListener('focusout', onFocusOut)
    schedule()
    return () => {
      vv.removeEventListener('resize', schedule)
      vv.removeEventListener('scroll', schedule)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('orientationchange', schedule)
      document.removeEventListener('visibilitychange', schedule)
      document.removeEventListener('focusout', onFocusOut)
      clearTimeout(settle)
      if (frame) cancelAnimationFrame(frame)
      probe.remove()
    }
  }, [])
  return shift
}
