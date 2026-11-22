import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check, ChevronRight, Clock } from 'lucide-react'
import { useData } from '../contexts/DataContext.jsx'
import { lastOpened } from '../lib/cookLaunch.js'
import { getSession } from '../lib/cookSession.js'
import { CookIcon } from '../components/icons.jsx'
import SafeImage from '../components/SafeImage.jsx'
import { tap } from '../lib/haptics.js'

// The Cook tab: pick several recipes and build one combined plan (CookPlan.jsx).
// Single-recipe Cook Mode is still one tap away: "Continue" opens the last recipe
// he had open straight into Cook Mode, the way this tab used to on its own.
export default function CookLaunch() {
  const navigate = useNavigate()
  const { recipes, loadingRecipes, getRecipe } = useData()
  const [selected, setSelected] = useState([])
  const [last, setLast] = useState(null)
  const session = useMemo(() => getSession(), [])

  const sorted = useMemo(
    () => [...recipes].sort((a, b) => String(a.title || '').localeCompare(String(b.title || ''))),
    [recipes],
  )

  useEffect(() => {
    const id = lastOpened()
    if (!id) return
    const mine = recipes.find((r) => r.id === id)
    if (mine) { setLast(mine); return }
    let alive = true
    getRecipe?.(id).then((r) => { if (alive && r) setLast({ ...r, id }) }, () => {})
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipes.length])

  function toggle(id) {
    tap()
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  }

  function cook() {
    if (!selected.length) return
    tap()
    navigate(`/cook/plan?ids=${selected.map(encodeURIComponent).join(',')}`)
  }

  const sessionTitles = session?.ids
    ? session.ids.map((id) => recipes.find((r) => r.id === id)?.title).filter(Boolean)
    : []

  return (
    <div className="animate-fadein space-y-5" data-cook-select>
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">Cook</h1>
          <p className="mt-1 text-sm text-warm-soft">
            {selected.length === 0 && 'Pick the dishes you are making together.'}
            {selected.length === 1 && '1 picked. Add another to plan them together.'}
            {selected.length > 1 && `${selected.length} picked. One plan, timed to finish together.`}
          </p>
        </div>
        <button
          onClick={cook}
          disabled={!selected.length}
          data-cook-go
          className="btn-peach shrink-0 px-4 py-2"
        >
          <CookIcon className="h-5 w-5" />
          Cook{selected.length ? ` (${selected.length})` : ''}
        </button>
      </header>

      {session?.ids?.length > 0 && (
        <Link
          to={`/cook/plan?ids=${session.ids.map(encodeURIComponent).join(',')}`}
          data-cook-resume
          className="card flex items-center gap-3 border-cta/30 p-4"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cta text-white">
            <Clock className="h-5 w-5" strokeWidth={2} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold">Cooking now</span>
            <span className="block truncate text-sm text-warm-soft">
              {sessionTitles.join(' + ') || 'Your plan'}
            </span>
          </span>
          <ChevronRight className="h-5 w-5 text-warm-soft" />
        </Link>
      )}

      {last && (
        <Link
          to={`/recipe/${last.id}`}
          state={{ cook: true }}
          data-cook-continue
          className="flex items-center gap-2 text-sm font-bold text-warm-soft"
        >
          Just one? Continue {last.title || 'your last recipe'} in Cook Mode
          <ChevronRight className="h-4 w-4" />
        </Link>
      )}

      {!loadingRecipes && sorted.length === 0 && (
        <div className="py-12 text-center" data-cook-empty>
          <div className="mb-3 flex justify-center text-zinc-800"><CookIcon className="h-12 w-12" /></div>
          <h2 className="font-display text-2xl font-bold">No recipes yet</h2>
          <p className="mx-auto mt-2 max-w-xs text-warm-soft">Add a recipe with the + button, then pick it here to cook.</p>
          <Link to="/new" className="btn-peach mt-5 inline-flex">Add a recipe</Link>
        </div>
      )}

      <ul className="space-y-2" role="list">
        {sorted.map((r) => {
          const on = selected.includes(r.id)
          const order = selected.indexOf(r.id) + 1
          return (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => toggle(r.id)}
                aria-pressed={on}
                data-cook-pick={r.id}
                className={`card flex w-full items-center gap-3 p-2 pr-3 text-left transition ${
                  on ? 'bg-peach/30 ring-2 ring-cta' : ''
                }`}
              >
                <span className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-surface-2">
                  <SafeImage src={r.imageUrl} className="h-full w-full object-cover" alt=""
                    fallback={<span className="flex h-full w-full items-center justify-center text-warm-soft"><CookIcon className="h-6 w-6" /></span>} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 font-bold leading-snug">{r.title || 'Untitled'}</span>
                  <span className="block text-xs text-warm-soft">
                    {(r.instructions || []).length} steps
                  </span>
                </span>
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${
                    on ? 'border-cta bg-cta text-white' : 'border-warm/20 bg-white'
                  }`}
                  aria-hidden="true"
                >
                  {on ? (selected.length > 1 ? order : <Check className="h-4 w-4" strokeWidth={3} />) : null}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
