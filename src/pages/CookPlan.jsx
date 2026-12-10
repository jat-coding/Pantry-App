import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, Check, Flame, RotateCcw, Timer } from 'lucide-react'
import { useData } from '../contexts/DataContext.jsx'
import {
  clockToDate, defaultServeClock, formatDuration, runningDuring, schedule, selectionKey, withBuffers,
} from '../lib/cookPlan.js'
import { planStepNeeds } from '../lib/planIngredients.js'
import { cachedPlan, endSession, getSession, savePlan, setSession } from '../lib/cookSession.js'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import { tap } from '../lib/haptics.js'

// One dot colour per dish, so steps from the same recipe read as a group.
const DISH_COLORS = ['bg-cta', 'bg-herb', 'bg-peach-dark', 'bg-warm-soft', 'bg-sky-700', 'bg-amber-600', 'bg-rose-700', 'bg-teal-700']

const fmtClock = (ms) => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
const toClockInput = (ms) => {
  const d = new Date(ms)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

async function requestPlan(recipes, signal) {
  const res = await fetch('/api/cook-plan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      recipes: recipes.map((r) => ({
        id: r.id,
        title: r.title,
        ingredients: (r.ingredients || []).map(({ qty, unit, name }) => ({ qty, unit, name })),
        instructions: r.instructions || [],
      })),
    }),
  })
  let body = null
  try { body = await res.json() } catch { /* non-JSON error page */ }
  if (!res.ok || !body?.steps) {
    const msg = body?.error || ''
    throw new Error(/not configured/i.test(msg)
      ? 'The planner is not switched on for this server yet.'
      : (msg || `The planner is unavailable right now (${res.status}).`))
  }
  return body
}

export default function CookPlan() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { recipes: mine, loadingRecipes, getRecipe } = useData()
  const ids = useMemo(() => (params.get('ids') || '').split(',').map(decodeURIComponent).filter(Boolean), [params])

  const [dishes, setDishes] = useState(null) // resolved recipes, in pick order
  const [plan, setPlan] = useState(null)
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [error, setError] = useState('')
  const [session, setSess] = useState(null)
  const [confirm, setConfirm] = useState(null) // 'reset' | 'finish'
  const abortRef = useRef(null)

  // Resolve the picked ids to recipes (his own list first, else a friend's by id).
  useEffect(() => {
    if (loadingRecipes) return
    let alive = true
    Promise.all(ids.map((id) => mine.find((r) => r.id === id) || getRecipe?.(id).then((r) => (r ? { ...r, id } : null), () => null)))
      .then((list) => { if (alive) setDishes(list.filter(Boolean)) })
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadingRecipes, ids.join(',')])

  const key = useMemo(() => (dishes?.length ? selectionKey(dishes) : null), [dishes])
  // Padded durations + a slack gap before eating (recipe and model times run optimistic).
  const bplan = useMemo(() => (plan ? withBuffers(plan) : null), [plan])

  const load = useCallback(async (force = false) => {
    if (!dishes?.length || !key) return
    const hit = !force && cachedPlan(key)
    if (hit) { setPlan(hit); setStatus('ready'); return }
    abortRef.current?.abort()
    const ctrl = new AbortController()
    abortRef.current = ctrl
    const timer = setTimeout(() => ctrl.abort(), 90000)
    setStatus('loading'); setError('')
    try {
      const p = await requestPlan(dishes, ctrl.signal)
      savePlan(key, p)
      setPlan(p); setStatus('ready')
    } catch (e) {
      if (ctrl.signal.aborted && abortRef.current !== ctrl) return // superseded
      setError(e?.name === 'AbortError' ? 'The planner took too long to answer.' : (e?.message || 'Something went wrong.'))
      setStatus('error')
    } finally {
      clearTimeout(timer)
    }
  }, [dishes, key])

  useEffect(() => { load() }, [load])
  useEffect(() => () => abortRef.current?.abort(), [])

  // The active session (serve time + ticks). Reused when it is for this same selection.
  useEffect(() => {
    if (!key || !plan) return
    const s = getSession()
    if (s?.key === key) { setSess(s); return }
    const fresh = {
      ids: dishes.map((d) => d.id), key, mode: 'serve',
      at: clockToDate(defaultServeClock(new Date(), Math.max(60, bplan.totalMinutes + 15))).getTime(),
      checked: {},
    }
    setSession(fresh); setSess(fresh)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, plan])

  const update = (patch) => setSess((s) => { const n = { ...s, ...patch }; setSession(n); return n })

  if (!ids.length) {
    return (
      <div className="py-16 text-center">
        <p className="text-warm-soft">No recipes picked.</p>
        <Link to="/cook" className="btn-peach mt-5 inline-flex">Pick recipes</Link>
      </div>
    )
  }

  const timed = bplan && session ? schedule(bplan, session.at, session.mode) : null
  const colorOf = (rid) => {
    const i = dishes?.findIndex((d) => d.id === rid) ?? -1
    return i >= 0 ? DISH_COLORS[i % DISH_COLORS.length] : 'bg-warm/30'
  }
  const titleOf = (rid) => dishes?.find((d) => d.id === rid)?.title || (dishes?.length === 2 ? 'Both dishes' : 'All dishes')
  const doneCount = timed ? timed.steps.filter((s) => session.checked[s.id]).length : 0
  const nextId = timed?.steps.find((s) => !session.checked[s.id])?.id
  const startPassed = timed && session.mode === 'serve' && doneCount === 0 && timed.startAt < Date.now() - 60000
  const anyEstimated = bplan?.steps?.some((s) => s.estimated)
  // Amounts under each step: each ingredient once, under the first step that uses it.
  const needs = timed ? planStepNeeds(timed.steps, dishes) : []
  const multi = (dishes?.length || 0) > 1

  return (
    <div className="animate-fadein space-y-5 pb-6" data-cook-plan>
      <header className="flex items-center gap-3">
        <button onClick={() => navigate('/cook')} aria-label="Back to Cook"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white shadow-card">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold leading-tight">Cook plan</h1>
          <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-warm-soft">
            {(dishes || []).map((d) => (
              <span key={d.id} className="inline-flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 rounded-full ${colorOf(d.id)}`} />{d.title}
              </span>
            ))}
          </p>
        </div>
      </header>

      {status === 'loading' && (
        <div className="card space-y-3 p-5" data-cook-plan-loading>
          <p className="font-bold">Building one plan for {dishes?.length || ids.length} recipes…</p>
          <p className="text-sm text-warm-soft">Working out what can run at the same time. This can take up to a minute.</p>
          <div className="space-y-2">
            {[0, 1, 2, 3].map((i) => <div key={i} className="h-10 animate-pulse rounded-xl bg-surface-2" />)}
          </div>
        </div>
      )}

      {status === 'error' && (
        <div className="card space-y-3 border-cta/40 p-5" role="alert" data-cook-plan-error>
          <p className="flex items-center gap-2 font-bold text-cta"><AlertTriangle className="h-5 w-5" />Couldn't build the plan</p>
          <p className="text-sm text-warm-soft">{error}</p>
          <button onClick={() => load(true)} className="btn-peach" data-cook-retry>
            <RotateCcw className="h-4 w-4" />Try again
          </button>
        </div>
      )}

      {status === 'ready' && timed && (
        <>
          <section className="card space-y-4 p-4" data-cook-times>
            {session.mode === 'serve' ? (
              <label className="flex items-center justify-between gap-3">
                <span className="font-bold">Eat at</span>
                <input
                  type="time"
                  className="input w-36 py-2 text-center font-bold tabular-nums"
                  value={toClockInput(session.at)}
                  data-cook-serve
                  onChange={(e) => { const d = clockToDate(e.target.value); if (d) update({ at: d.getTime() }) }}
                />
              </label>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <span className="font-bold">Started at {fmtClock(timed.startAt)}</span>
                <button className="text-sm font-bold text-cta"
                  onClick={() => update({ mode: 'serve', at: timed.serveAt })}>Set an eat-at time</button>
              </div>
            )}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-surface-2 p-2">
                <div className="text-xs text-warm-soft">Start</div>
                <div className="font-bold tabular-nums" data-cook-start>{fmtClock(timed.startAt)}</div>
              </div>
              <div className="rounded-xl bg-surface-2 p-2">
                <div className="text-xs text-warm-soft">Food ready</div>
                <div className="font-bold tabular-nums" data-cook-ready>{fmtClock(timed.readyAt)}</div>
              </div>
              <div className="rounded-xl bg-surface-2 p-2">
                <div className="text-xs text-warm-soft">Total, about</div>
                <div className="whitespace-nowrap font-bold tabular-nums">{formatDuration(bplan.totalMinutes)}</div>
              </div>
            </div>
            {bplan.bufferMinutes > 0 && (
              <p className="flex items-start gap-2 rounded-xl bg-herb/10 px-3 py-2 text-sm text-warm" data-cook-buffer>
                <Timer className="mt-0.5 h-4 w-4 shrink-0 text-herb" />
                <span>
                  <span className="font-bold">Includes {formatDuration(bplan.bufferMinutes)} buffer.</span>{' '}
                  Each step has extra time in case it runs slow,{' '}
                  {session.mode === 'serve'
                    ? `and food should be ready about ${formatDuration(bplan.slackMinutes)} before you eat.`
                    : `plus ${formatDuration(bplan.slackMinutes)} spare at the end.`}
                </span>
              </p>
            )}
            {startPassed && (
              <p className="text-sm font-bold text-cta">That start time has already passed. Pick a later time, or start now.</p>
            )}
            {session.mode === 'serve' && (
              <button className="text-sm font-bold text-warm-soft underline underline-offset-2" data-cook-start-now
                onClick={() => { tap(); update({ mode: 'start', at: Date.now() }) }}>
                Start now instead
              </button>
            )}
          </section>

          {plan.clashes?.length > 0 && (
            <section className="card space-y-3 border-2 border-amber-500/60 bg-amber-50 p-4" data-cook-clashes>
              <h2 className="flex items-center gap-2 font-bold"><AlertTriangle className="h-5 w-5 text-amber-700" />
                {plan.clashes.length === 1 ? '1 clash' : `${plan.clashes.length} clashes`} in this plan</h2>
              <ul className="space-y-2">
                {plan.clashes.map((c, i) => (
                  <li key={i} className="text-sm">
                    <p className="font-bold">{c.issue}</p>
                    {c.fix && <p className="text-warm-soft">Suggested order: {c.fix}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="space-y-2" data-cook-steps>
            <div className="flex items-baseline justify-between">
              <h2 className="text-lg font-extrabold">Steps</h2>
              <span className="text-sm font-bold text-warm-soft tabular-nums" data-cook-progress>{doneCount} of {timed.steps.length} done</span>
            </div>
            <p className="text-xs text-warm-soft">
              All times are approximate and already include buffer.{anyEstimated ? ' "Guessed" means the recipe didn\'t say how long.' : ''}
            </p>
            <ol className="space-y-2">
              {timed.steps.map((s, si) => {
                const stepNeeds = needs[si] || []
                const done = !!session.checked[s.id]
                const during = runningDuring(s, bplan.steps)
                const isNext = s.id === nextId
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      aria-pressed={done}
                      data-cook-step={s.id}
                      onClick={() => { tap(); update({ checked: { ...session.checked, [s.id]: !done } }) }}
                      className={`card flex w-full gap-3 p-3 text-left ${isNext ? 'ring-2 ring-cta' : ''} ${done ? 'opacity-55' : ''}`}
                    >
                      <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${
                        done ? 'border-herb bg-herb text-white' : 'border-warm/25 bg-white'}`} aria-hidden="true">
                        {done && <Check className="h-4 w-4" strokeWidth={3} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 text-xs font-bold text-warm-soft">
                          <span className="shrink-0 whitespace-nowrap tabular-nums text-sm text-warm">{fmtClock(s.at)}</span>
                          <span className={`h-2 w-2 shrink-0 rounded-full ${colorOf(s.recipeId)}`} />
                          <span className="truncate">{titleOf(s.recipeId)}</span>
                        </span>
                        <span className={`mt-1 block leading-snug ${done ? 'line-through' : ''}`}>{s.text}</span>
                        {stepNeeds.length > 0 && (
                          <span className="mt-2 block space-y-0.5 border-t border-warm/10 pt-2 text-sm" data-cook-step-needs>
                            {stepNeeds.map((n) => (
                              <span key={n.key} className="flex gap-2" data-cook-need={n.key}>
                                <span className="shrink-0 font-extrabold">{n.amount || '\u2014'}</span>
                                <span className="min-w-0">
                                  {n.name}
                                  {!s.recipeId && multi && <span className="text-warm-soft"> ({titleOf(n.recipeId)})</span>}
                                </span>
                              </span>
                            ))}
                          </span>
                        )}
                        <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-warm-soft">
                          <span className="inline-flex items-center gap-1"><Timer className="h-3.5 w-3.5" />
                            about {formatDuration(s.minutes)}{s.estimated ? ', guessed' : ''}</span>
                          {s.handsOff && <span className="pill bg-surface-2 px-2 py-0.5 text-warm-soft">Hands-off</span>}
                          {s.ovenTempF && <span className="inline-flex items-center gap-1"><Flame className="h-3.5 w-3.5" />{s.ovenTempF}°F</span>}
                          {during && <span className="min-w-0">Meanwhile: {during.text}</span>}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </section>

          {doneCount === timed.steps.length && (
            <p className="text-center font-bold text-herb" data-cook-all-done>All done. Time to eat.</p>
          )}

          <div className="flex gap-2">
            <button className="btn-ghost flex-1" onClick={() => setConfirm('reset')} disabled={!doneCount} data-cook-reset>
              <RotateCcw className="h-4 w-4" />Reset ticks
            </button>
            <button className="btn-peach flex-1" onClick={() => setConfirm('finish')} data-cook-finish>
              <Check className="h-4 w-4" />Finish
            </button>
          </div>
        </>
      )}

      {confirm && (
        <ConfirmDialog
          message={confirm === 'reset'
            ? 'Untick every step? The plan and eat-at time stay.'
            : 'Finish cooking? This clears your ticks. The plan stays saved, so picking the same recipes again opens it instantly.'}
          confirmLabel={confirm === 'reset' ? 'Reset' : 'Finish'}
          onConfirm={() => {
            if (confirm === 'reset') update({ checked: {} })
            else { endSession(); navigate('/cook') }
            setConfirm(null)
          }}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  )
}
