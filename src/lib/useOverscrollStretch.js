import { useEffect, useRef, useState } from 'react'

// Pixels the page is currently rubber-banded past the top (iOS overscroll gives a
// negative window.scrollY). 0 at rest, so nothing shifts when not pulling.
export function useOverscrollStretch() {
  const [stretch, setStretch] = useState(0)
  const raf = useRef(0)
  useEffect(() => {
    const read = () => {
      raf.current = 0
      const y = window.scrollY
      const next = y < 0 ? Math.round(-y) : 0
      setStretch((s) => (s === next ? s : next))
    }
    const onScroll = () => { if (!raf.current) raf.current = requestAnimationFrame(read) }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (raf.current) cancelAnimationFrame(raf.current)
    }
  }, [])
  return stretch
}
