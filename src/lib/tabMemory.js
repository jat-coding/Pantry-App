import { useCallback, useState } from 'react'

// Per-tab memory (Mr. Roni 12/13): each bottom tab remembers where you were on it, so
// tapping off a recipe you searched for and coming back lands on that same recipe, with
// the same search text, results and scroll spot. Tapping the tab you're already on goes
// back to that tab's start page (the usual phone app habit), still keeping its search.

export const TAB_ROOTS = ['/grocery', '/cook', '/', '/friends']

// Which tab a path belongs to. Recipe screens and the editor have no tab of their own:
// they belong to whichever tab you opened them from (null here = keep the current owner).
export function tabForPath(pathname) {
  if (pathname === '/') return '/'
  if (pathname === '/grocery' || pathname.startsWith('/grocery/')) return '/grocery'
  if (pathname === '/cook' || pathname.startsWith('/cook/')) return '/cook'
  if (pathname === '/friends' || pathname.startsWith('/friends/') ||
      pathname === '/profile' || pathname.startsWith('/invite/')) return '/friends'
  return null
}

let ownerTab = '/'
const lastSpot = new Map() // tab root -> last pathname+search seen while on that tab

// Called on every location change (Layout). Returns the tab that owns this screen.
export function noteLocation(pathname, search) {
  const t = tabForPath(pathname)
  if (t) ownerTab = t
  lastSpot.set(ownerTab, pathname + (search || ''))
  return ownerTab
}

export function currentTab() { return ownerTab }

// Where tapping tab `root` should go: its start page when it's the tab you're on,
// otherwise the last screen you had open on it.
export function tabTarget(root) {
  if (root === ownerTab) return root
  return lastSpot.get(root) || root
}

// Scroll spot per screen (pathname+search), used when a tab tap brings a screen back.
const scrollByPath = new Map()
export function saveScroll(path, y) { scrollByPath.set(path, y) }
export function savedScroll(path) { return scrollByPath.get(path) }

// useState that outlives the screen: the value is kept in memory for the session (and in
// sessionStorage when `persist` is set and the value is plain JSON), so leaving a tab and
// coming back finds it as you left it.
const values = new Map()
const STORE = 'pantry.tab.'

export function useTabState(key, initial, { persist = false } = {}) {
  const [value, setValue] = useState(() => {
    if (values.has(key)) return values.get(key)
    if (persist) {
      try {
        const raw = sessionStorage.getItem(STORE + key)
        if (raw !== null) return JSON.parse(raw)
      } catch { /* fall through */ }
    }
    return typeof initial === 'function' ? initial() : initial
  })
  const set = useCallback((next) => {
    setValue((prev) => {
      const v = typeof next === 'function' ? next(prev) : next
      values.set(key, v)
      if (persist) {
        try { sessionStorage.setItem(STORE + key, JSON.stringify(v)) } catch { /* full or private mode */ }
      }
      return v
    })
  }, [key, persist])
  return [value, set]
}

// Test hook only.
export function _resetTabMemory() {
  ownerTab = '/'; lastSpot.clear(); scrollByPath.clear(); values.clear()
}
