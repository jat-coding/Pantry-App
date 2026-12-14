import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useData } from '../contexts/DataContext.jsx'
import { useCookMode } from '../contexts/CookModeContext.jsx'
import { useToast } from './Toast.jsx'
import ImportModal from '../pages/ImportModal.jsx'
import ScrollMemory from './ScrollMemory.jsx'
import { useNavStyle } from '../lib/navStyle.js'
import { tap } from '../lib/haptics.js'
import { currentTab, noteLocation, tabTarget } from '../lib/tabMemory.js'
import {
  GroceryIcon, CookIcon, PantryIcon, FriendsIcon, ProfileIcon, PlusIcon, LinkIcon, EditIcon,
} from './icons.jsx'

// Bottom-bar order: Grocery, Cook, [+ add], Pantry, Social (was Friends; same route).
// Profile is reached from the top-right of the Social screen.
// Cook lists his recipes to pick several and build one combined plan (/cook/plan).
const TABS = [
  { to: '/grocery', label: 'Grocery', Icon: GroceryIcon },
  { to: '/cook', label: 'Cook', Icon: CookIcon },
  { to: '/', label: 'Pantry', Icon: PantryIcon, end: true },
  { to: '/friends', label: 'Social', Icon: FriendsIcon },
]

// Small count bubble on the Friends tab for unanswered incoming requests. "9+" past 9.
function RequestBadge({ count, className = '' }) {
  if (!count) return null
  const text = count > 9 ? '9+' : String(count)
  return (
    <span
      data-request-badge
      aria-label={`${count} friend request${count === 1 ? '' : 's'}`}
      className={`pointer-events-none flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-cta px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white ${className}`}
    >
      {text}
    </span>
  )
}

function OfflineBanner() {
  const [offline, setOffline] = useState(!navigator.onLine)
  useEffect(() => {
    const on = () => setOffline(false)
    const off = () => setOffline(true)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  if (!offline) return null
  return (
    <div className="sticky top-0 z-50 bg-warm/90 py-1 text-center text-xs font-bold text-eggshell">
      You're offline. Showing saved recipes.
    </div>
  )
}

export default function Layout() {
  const navigate = useNavigate()
  const { canWrite, incomingRequestCount } = useData()
  const { cookMode } = useCookMode()
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const [showAddMenu, setShowAddMenu] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [sharedUrl, setSharedUrl] = useState('')
  const location = useLocation()
  const nav = useNavStyle()
  const tabBarRef = useRef(null)
  const pillRef = useRef(null)
  const pillShownRef = useRef(false)
  const [keyboardOpen, setKeyboardOpen] = useState(false)

  // Tab memory: note which tab owns each screen and the last screen open on each tab.
  useLayoutEffect(() => { noteLocation(location.pathname, location.search) }, [location.pathname, location.search])

  // A tab tap returns to where you last were on that tab (the recipe you had open, the
  // search you typed, the scroll spot). Tapping the tab you're already on goes to its
  // start page; tapping it there again scrolls to the top.
  const openTab = (root, withTap) => (e) => {
    if (withTap) tap()
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    const restore = { state: { tabRestore: true } }
    const here = location.pathname + location.search
    if (root === currentTab()) {
      if (here === root) window.scrollTo({ top: 0, behavior: 'smooth' })
      else navigate(root, restore)
      return
    }
    const target = tabTarget(root)
    if (target === here) return
    // A deeper screen goes on top of the tab's start page, so the back button from the
    // restored recipe lands on that tab's list, not on the tab you came from.
    if (target !== root) navigate(root, restore)
    navigate(target, restore)
  }

  // The bar is `fixed bottom-0`, but iOS/Android scroll the *layout* viewport
  // to keep a focused field visible, dragging anything fixed-to-bottom up with
  // it — it ends up floating mid-screen over whatever the keyboard didn't
  // cover. Tracking the viewport to re-pin it is fighting that scroll every
  // frame, so instead the bar just steps out of the way for as long as a text
  // field is focused, same as it already does for Cook Mode's own bar.
  useEffect(() => {
    const isTextField = (el) =>
      el instanceof HTMLElement &&
      (el.tagName === 'TEXTAREA' ||
        (el.tagName === 'INPUT' &&
          !['checkbox', 'radio', 'range', 'button', 'submit', 'file', 'color'].includes(el.type)))
    let closeTimer = null
    const onFocusIn = (e) => {
      if (!isTextField(e.target)) return
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null }
      setKeyboardOpen(true)
    }
    const onFocusOut = (e) => {
      // A grace period so tabbing between two fields (blur then focus, back to
      // back) doesn't flash the bar back in between them.
      if (!isTextField(e.target)) return
      closeTimer = setTimeout(() => { setKeyboardOpen(false); resync() }, 50)
    }
    // iOS can leave the layout viewport offset from the visual one after the keyboard
    // closes, so fixed-bottom things hang mid-screen. A no-op scroll to the current spot
    // makes WebKit re-sync them; it never moves the page. Runs only when drift is seen.
    const resync = () => {
      const vv = window.visualViewport
      if (isTextField(document.activeElement)) return
      if (vv && (Math.abs(vv.offsetTop) > 0.5 || Math.abs(window.innerHeight - vv.height) > 0.5)) {
        window.scrollTo(window.scrollX, window.scrollY)
      }
    }
    const vvp = window.visualViewport
    vvp?.addEventListener('resize', resync)
    vvp?.addEventListener('scroll', resync)
    document.addEventListener('focusin', onFocusIn)
    document.addEventListener('focusout', onFocusOut)
    return () => {
      document.removeEventListener('focusin', onFocusIn)
      document.removeEventListener('focusout', onFocusOut)
      vvp?.removeEventListener('resize', resync)
      vvp?.removeEventListener('scroll', resync)
      if (closeTimer) clearTimeout(closeTimer)
    }
  }, [])

  // Sliding selected-tab pill: one peach pill measures the active tab and glides to it
  // instead of the highlight just jumping. It snaps (no glide) the first time it
  // appears, after being hidden, and on resize — gliding in from a stale spot looks
  // like a glitch. Hidden on screens that aren't a tab (a recipe, the editor, Profile).
  useLayoutEffect(() => {
    const bar = tabBarRef.current
    const pill = pillRef.current
    if (!bar || !pill) { pillShownRef.current = false; return }
    const place = (glide) => {
      const active = bar.querySelector('a[aria-current="page"]')
      if (!active) { pill.style.opacity = '0'; pillShownRef.current = false; return }
      if (!glide) pill.style.transition = 'none'
      pill.style.width = `${active.offsetWidth}px`
      pill.style.height = `${active.offsetHeight}px`
      pill.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`
      pill.style.opacity = '1'
      if (!glide) { pill.getBoundingClientRect(); pill.style.transition = '' }
      pillShownRef.current = true
    }
    place(pillShownRef.current)
    const onResize = () => place(false)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [location.pathname, cookMode, nav.id])

  // Opened via a shared link, e.g. /recipes?import=<url> (iOS Shortcut / Android
  // share target). Open the importer prefilled, then strip the param.
  useEffect(() => {
    const shared = searchParams.get('import')
    if (!shared) return
    if (!canWrite) toast('Log in to import a recipe')
    setSharedUrl(shared)
    setShowImport(true)
    searchParams.delete('import')
    setSearchParams(searchParams, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function guardWrite() {
    if (!canWrite) { toast('Log in to add recipes'); return false }
    return true
  }
  function createFromScratch() {
    setShowAddMenu(false)
    if (guardWrite()) navigate('/new')
  }
  function openImport() {
    setShowAddMenu(false)
    if (guardWrite()) { setSharedUrl(''); setShowImport(true) }
  }

  // The active label always sits on the peach pill, so it stays dark in every look.
  // Only the inactive labels/icons need to flip for the charcoal bar. Each tab is a
  // rounded rect wide enough for its label, and the pill takes exactly its box, so
  // the highlight covers icon + label with no gaps (a circle left gaps and let
  // "Recipes" spill past its edges).
  const navItem = (isActive) =>
    `relative z-10 flex min-w-[3.75rem] flex-col items-center gap-0.5 rounded-2xl px-1.5 py-1.5 text-[10px] font-bold transition-colors duration-300 ${
      isActive ? 'text-warm' : nav.dark ? 'text-eggshell/85' : 'text-warm-soft/70'
    }`
  const navIcon = (isActive) =>
    `h-6 w-6 transition ${isActive
      ? 'scale-110 animate-jiggle text-zinc-800'
      : nav.dark ? 'text-eggshell opacity-80' : 'text-zinc-800 opacity-50'}`
  const tabLink = (t) => (
    <NavLink key={t.to} to={t.to} end={t.end} onClick={openTab(t.to, true)} className={({ isActive }) => navItem(isActive)}>
      {({ isActive }) => (
        <>
          <span className="relative">
            <t.Icon className={navIcon(isActive)} />
            {t.to === '/friends' && <RequestBadge count={incomingRequestCount} className="absolute -right-2.5 -top-1.5" />}
          </span>
          {t.label}
        </>
      )}
    </NavLink>
  )

  return (
    <div className="min-h-screen sm:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-warm/10 bg-white/60 px-4 py-6 backdrop-blur sm:flex">
        <div className="mb-6 flex items-center gap-2 px-2">
          <PantryIcon className="h-7 w-7 text-zinc-800" />
          <span className="font-display text-xl font-bold">Pantry</span>
        </div>
        <button onClick={createFromScratch} className="btn-peach mb-2 w-full">
          <PlusIcon className="h-5 w-5" /> New Recipe
        </button>
        <button onClick={openImport} className="btn-ghost mb-4 w-full">
          <LinkIcon className="h-5 w-5 text-zinc-800" /> Import
        </button>
        <nav className="flex flex-col gap-1">
          {[...TABS, { to: '/profile', label: 'Profile', Icon: ProfileIcon }].map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.end}
              onClick={t.to === '/profile' ? undefined : openTab(t.to, false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-2xl px-4 py-3 font-bold transition ${
                  isActive ? 'bg-peach text-warm' : 'text-warm-soft hover:bg-eggshell'
                }`
              }
            >
              <span className="relative">
                <t.Icon className="h-6 w-6 text-zinc-800" />
                {t.to === '/friends' && <RequestBadge count={incomingRequestCount} className="absolute -right-2.5 -top-1.5" />}
              </span>
              {t.label === 'Pantry' ? 'My Pantry' : t.label === 'Grocery' ? 'Grocery List' : t.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <ScrollMemory />

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <OfflineBanner />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-[calc(env(safe-area-inset-top)+1.25rem)] pb-[calc(env(safe-area-inset-bottom)+var(--nav-pad))] sm:px-8 sm:pt-5 sm:pb-10"
          style={{ '--nav-pad': nav.mainPad }}>
          <Outlet />
        </main>
      </div>

      {/* Mobile add menu (popover above the center +) */}
      {showAddMenu && !cookMode && (
        <div className="fixed inset-0 z-40 sm:hidden" onClick={() => setShowAddMenu(false)}>
          {/* Centred with inset-x-0 + mx-auto rather than left-1/2 with a
              -translate-x-1/2. The fadein keyframes animate `transform`, and an
              animation's transform replaces the element's own — so a centring
              translate would be dropped for the duration of the animation,
              making the menu appear off to the right and then snap into place. */}
          <div
            className="absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+6rem)] mx-auto w-56 animate-fadein space-y-1 rounded-2xl bg-white p-2 shadow-card-hover"
            onClick={(e) => e.stopPropagation()}
          >
            <button className="flex w-full items-center gap-2 rounded-xl px-4 py-3 text-left font-bold hover:bg-eggshell" onClick={openImport}>
              <LinkIcon className="h-5 w-5 text-zinc-800" /> Import a recipe
            </button>
            <button className="flex w-full items-center gap-2 rounded-xl px-4 py-3 text-left font-bold hover:bg-eggshell" onClick={createFromScratch}>
              <EditIcon className="h-5 w-5 text-zinc-800" /> Create from scratch
            </button>
          </div>
        </div>
      )}

      {/* Mobile floating "bubble" tab bar — hidden in Cook Mode, whose own
          Prev/Next bar is the only bottom control until you exit. */}
      {!cookMode && !keyboardOpen && (
      <nav
        className={`fixed inset-x-0 bottom-0 z-40 flex justify-center pb-[calc(env(safe-area-inset-bottom)+var(--nav-bottom))] sm:hidden ${nav.wrap}`}
        data-tab-bar
        style={{ '--nav-bottom': nav.bottom }}
      >
        <div ref={tabBarRef} className={`relative flex items-center gap-1 px-2 py-1.5 ${nav.bar}`}>
          <div
            ref={pillRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 rounded-2xl border border-peach-dark/40 bg-peach opacity-0 shadow-[inset_0_1px_3px_rgba(44,36,22,0.12)] transition-[transform,width,height,opacity] duration-[380ms] ease-[cubic-bezier(.3,.8,.25,1)]"
          />
          {TABS.slice(0, 2).map(tabLink)}

          {/* Raised center add button */}
          <button
            onClick={() => setShowAddMenu((s) => !s)}
            aria-label="Add a recipe"
            className={`relative z-20 -mt-4 flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-cta text-white shadow-cta ring-4 transition active:scale-[.94] hover:bg-cta-dark ${nav.ring} ${showAddMenu ? 'rotate-45' : ''}`}
          >
            <PlusIcon className="h-7 w-7" />
          </button>

          {TABS.slice(2).map(tabLink)}
        </div>
      </nav>
      )}

      {showImport && (
        <ImportModal initialUrl={sharedUrl} onClose={() => { setShowImport(false); setSharedUrl('') }} />
      )}
    </div>
  )
}
