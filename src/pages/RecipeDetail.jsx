import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { useData } from '../contexts/DataContext.jsx'
import { useAuth } from '../contexts/AuthContext.jsx'
import { Check, X, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react'
import { useCookMode } from '../contexts/CookModeContext.jsx'
import { useGoBack } from '../lib/useGoBack.js'
import { recordOpened } from '../lib/cookLaunch.js'
import { useToast } from '../components/Toast.jsx'
import { formatIngredient, formatQty, abbreviateUnit, compatibleUnits, convertQty, parseQty, defaultUnitFor, displayQtyIn, isKitchenRounded } from '../lib/scaling.js'
import { stepIngredientIndexes } from '../lib/stepIngredients.js'
import { cleanStepLinks, explicitStepLink } from '../lib/stepLinks.js'
import { ingredientIdentity, joinAmounts, onceAcrossSteps } from '../lib/stepNeedsOnce.js'
import { aisleFor, getCategories, primaryCategory } from '../lib/categories.js'
import { EditIcon, TrashIcon, HeartIcon, CategoryIcon, ShareIcon } from '../components/icons.jsx'
import { RecipeDetailSkeleton } from '../components/Skeleton.jsx'
import SafeImage from '../components/SafeImage.jsx'
import { useImageSnapshot } from '../lib/useImageSnapshot.js'
import { AddToPantryPrompt } from './RecipeEditor.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import PdfPreview from '../components/PdfPreview.jsx'
import { thud } from '../lib/haptics.js'
import { useOverscrollStretch } from '../lib/useOverscrollStretch.js'

function timeLabel(t) {
  if (!t || !t.value) return '—'
  return `${t.value} ${t.unit}`
}

export default function RecipeDetail() {
  const stretch = useOverscrollStretch()
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const { recipes, getRecipe, isInPantry, togglePantry, addGroceryItems, deleteRecipe, canWrite, updateRecipe } = useData()
  const toast = useToast()
  const goBack = useGoBack()
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  // Set when navigated here right after creating a recipe.
  const [showPantryPrompt, setShowPantryPrompt] = useState(!!location.state?.promptPantry)

  const [recipe, setRecipe] = useState(() => recipes.find((r) => r.id === id) || null)
  const [loading, setLoading] = useState(!recipe)

  // Scaling + cook-mode state
  const [factor, setFactor] = useState(1)
  // Reader-chosen display units, keyed by ingredient index. Viewing-session
  // only — never written back to the recipe.
  const [units, setUnits] = useState({})
  // The quantity field being typed in right now, held as raw text so it can be
  // emptied and retyped instead of snapping back to the scaled value.
  const [qtyDraft, setQtyDraft] = useState(null)
  const [checked, setChecked] = useState(() => new Set())
  const { cookMode, setCookMode } = useCookMode()
  const [activeStep, setActiveStep] = useState(0)
  // PDF share: `sharing` is the size ('page' | 'card') being built right now;
  // `readyPdfs` keeps each size's built file (and its page images) for the current
  // view so a second tap opens it straight away; `previewPdf` is the one on screen in
  // the preview (see openPdf). `pdfSize` is the reader's paper-size pick, full page
  // unless they switch it in the preview.
  const [sharing, setSharing] = useState(false)
  const [readyPdfs, setReadyPdfs] = useState({})
  const [previewPdf, setPreviewPdf] = useState(null)
  const [pdfSize, setPdfSize] = useState('page')
  const wakeRef = useRef(null)
  const stepRefs = useRef([])

  // Cook Mode is app-wide state (Layout hides the bottom tab bar while it's
  // on) — turn it off if this page is left without an explicit Exit tap.
  useEffect(() => () => setCookMode(false), [])

  // Arrived from the Cook tab: start in Cook Mode, then drop the flag from history so
  // a refresh or coming back to this entry doesn't force it on again. Exit works as
  // usual from here.
  useEffect(() => {
    if (!location.state?.cook) return
    setCookMode(true)
    const { cook, ...rest } = location.state
    navigate(location.pathname, { replace: true, state: Object.keys(rest).length ? rest : null })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Remember the last recipe opened, for the Cook tab.
  useEffect(() => { if (recipe?.id) recordOpened(recipe.id) }, [recipe?.id])

  useEffect(() => {
    let alive = true
    if (!recipe) {
      getRecipe(id).then((r) => {
        if (!alive) return
        setRecipe(r)
        setLoading(false)
      })
    }
    return () => { alive = false }
  }, [id])

  // Keep a fresh copy if the live list updates.
  useEffect(() => {
    const live = recipes.find((r) => r.id === id)
    if (live) setRecipe(live)
  }, [recipes, id])

  // Center the active step on screen as you move through Cook Mode.
  useEffect(() => {
    if (!cookMode) return
    const el = stepRefs.current[activeStep]
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [activeStep, cookMode])

  // ----- Wake Lock for Cook Mode -----
  useEffect(() => {
    async function acquire() {
      try {
        if ('wakeLock' in navigator) {
          wakeRef.current = await navigator.wakeLock.request('screen')
        }
      } catch { /* user may have denied or unsupported */ }
    }
    function release() {
      try { wakeRef.current?.release() } catch {}
      wakeRef.current = null
    }
    if (cookMode) acquire()
    else release()

    const onVis = () => { if (cookMode && document.visibilityState === 'visible') acquire() }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      release()
    }
  }, [cookMode])

  useImageSnapshot(recipe, user, updateRecipe)

  const original = recipe
  const scaledIngredients = useMemo(() => {
    if (!original) return []
    return original.ingredients.map((ing) => ({
      ...ing,
      qty: ing.qty === '' || ing.qty == null ? ing.qty : Number(ing.qty) * factor,
    }))
  }, [original, factor])

  if (loading) return <RecipeDetailSkeleton />
  if (!recipe) return <div className="py-20 text-center text-warm-soft">Recipe not found.</div>

  const inPantry = isInPantry(recipe.id)
  const stepLinks = cleanStepLinks(recipe.stepIngredientLinks, recipe.instructions.length, scaledIngredients.length)
  // Cook Mode: the amounts each step calls for, under its text. His own picks from the
  // editor when the step has any, else the ones its text names. onceAcrossSteps (the
  // shared final pass, stepNeedsOnce.js) keeps each ingredient, by normalized identity,
  // under only the first step that uses it; rows of the same ingredient fold into one line.
  const ingIdentity = (k) => (scaledIngredients[k]?.name ? ingredientIdentity(scaledIngredients[k].name) : '')
  const stepNeeds = cookMode
    ? onceAcrossSteps(
        recipe.instructions.map((step, i) =>
          explicitStepLink(stepLinks, i) ?? stepIngredientIndexes(step, scaledIngredients)),
        ingIdentity,
        scaledIngredients.map((_, k) => k),
      )
    : []
  const isOwner = user && recipe.authorId === user.uid
  const scaledServings = formatQty((recipe.servings || 1) * factor)

  // The unit an ingredient is currently shown in, and its quantity in that unit
  // (qtyIn: full precision, for math; shownQty: as displayed, fl oz -> cup rounded
  // to the nearest quarter/third, tbsp/tsp to the nearest half). A fl oz
  // ingredient, or a weighed one whose name is in the density table (butter,
  // flour, sugar...), starts in cup/tbsp/tsp.
  const nameOf = (i) => recipe.ingredients[i]?.name
  const unitFor = (i) => units[i] || defaultUnitFor(recipe.ingredients[i]?.qty, recipe.ingredients[i]?.unit, nameOf(i))
  const autoConverted = (i) => !units[i] && unitFor(i) !== abbreviateUnit(recipe.ingredients[i]?.unit)
  const qtyIn = (i, qty) => convertQty(qty, recipe.ingredients[i]?.unit, unitFor(i), nameOf(i))
  const shownQty = (i, qty) => displayQtyIn(qty, recipe.ingredients[i]?.unit, unitFor(i), nameOf(i))
  // A converted cup amount reads as a fraction in the field ("3/4", not "0.75");
  // parseQty reads it back when typed over.
  const qtyFieldText = (i, qty) => unitFor(i) === 'cup' && isKitchenRounded(recipe.ingredients[i]?.unit, 'cup', nameOf(i))
    ? formatQty(shownQty(i, qty))
    : String(shownQty(i, qty))

  // An ingredient's scaled amount as text, in the unit its row shows. `friendly`
  // (the PDF) uses the auto unit from formatIngredient for a row the reader hasn't
  // switched, the way the row's grey hint reads.
  function amountText(ing, i, friendly) {
    if (ing.qty === '' || ing.qty == null) return ''
    if (!friendly || units[i] || autoConverted(i)) return `${formatQty(shownQty(i, ing.qty))} ${unitFor(i)}`.trim()
    const pretty = formatIngredient(ing)
    return [pretty.qtyLabel, abbreviateUnit(pretty.unit)].filter(Boolean).join(' ')
  }

  // Edit one ingredient's quantity -> rescale everything. The field is free text
  // so it can be cleared; an empty or half-typed value just parks the draft and
  // leaves the current scale alone until a real number lands.
  function editIngredientQty(index, text) {
    setQtyDraft({ index, text })
    const typed = parseQty(text)
    if (typed === '' || !Number.isFinite(typed) || typed <= 0) return
    const orig = Number(recipe.ingredients[index].qty)
    if (!orig || orig <= 0) return
    // Typed in the display unit; convert back to the recipe's own unit to scale.
    const inBase = convertQty(typed, unitFor(index), recipe.ingredients[index].unit, nameOf(index))
    setFactor(Number(inBase) / orig)
  }

  function changeUnit(index, unit) {
    setUnits((u) => ({ ...u, [index]: unit }))
    setQtyDraft(null)
  }

  function changeServings(delta) {
    const base = recipe.servings || 1
    const current = Math.max(1, Math.round(base * factor))
    const target = Math.max(1, current + delta)
    setQtyDraft(null)
    setFactor(target / base)
  }

  function resetScale() {
    setQtyDraft(null)
    setUnits({})
    setFactor(1)
  }

  // Ingredient lines exactly as the reader is viewing them: scaled, and in whatever
  // unit they picked (or the friendly auto unit if they didn't pick one).
  function pdfIngredientLines() {
    return scaledIngredients
      .map((ing, i) => {
        if (!ing.name) return ''
        return [amountText(ing, i, true), ing.name].filter(Boolean).join(' ')
      })
      .filter(Boolean)
  }

  // Build the PDF for the current view at `size` (or reuse the one already built for
  // it) and open it in the preview; the preview's own Share button does the actual
  // share, and its size switch calls this again with the other size.
  async function openPdf(size) {
    if (sharing) return
    const viewKey = JSON.stringify([recipe, factor, units])
    let pdf = readyPdfs[size]?.key === viewKey ? readyPdfs[size] : null
    if (!pdf) {
      setSharing(size)
      try {
        const { buildRecipePdf } = await import('../lib/recipePdf.jsx')
        const { file, pages, aspect } = await buildRecipePdf({ recipe, ingredients: pdfIngredientLines(), servings: scaledServings, size })
        pdf = { key: viewKey, size, file, pages, aspect }
        setReadyPdfs((m) => ({ ...m, [size]: pdf }))
      } catch {
        return toast('Could not create the PDF')
      } finally {
        setSharing(false)
      }
    }
    setPdfSize(size)
    setPreviewPdf(pdf)
  }

  function toggleCheck(i) {
    setChecked((s) => {
      const n = new Set(s)
      n.has(i) ? n.delete(i) : n.add(i)
      return n
    })
  }

  async function doDelete() {
    setConfirmingDelete(false)
    try {
      await deleteRecipe(recipe.id)
      toast('Recipe deleted')
      goBack('/')
    } catch {
      toast('Could not delete recipe')
    }
  }

  async function handleAddToGrocery() {
    if (!canWrite) return toast('Log in to use the grocery list')
    // Send whatever the reader is looking at, units included.
    const items = scaledIngredients
      .map((ing, i) => ({ ing, i }))
      .filter(({ ing }) => ing.name)
      .map(({ ing, i }) => ({
        name: ing.name,
        qty: ing.qty === '' || ing.qty == null ? null : Math.round(Number(qtyIn(i, ing.qty)) * 100) / 100,
        unit: unitFor(i) || '',
        fromRecipe: recipe.title,
        fromRecipeId: recipe.id,
        category: aisleFor(ing.name),
      }))
    try {
      await addGroceryItems(items)
      thud()
      toast('Added to grocery list')
      // Land on the list you just changed — seeing the items arrive is the point,
      // and each line links back to this recipe.
      navigate('/grocery', { state: { from: `/recipe/${recipe.id}` } })
    } catch {
      toast('Could not add to grocery list')
    }
  }

  return (
    <div className={`animate-fadein ${cookMode ? 'text-[1.06rem]' : ''}`}>
      {/* Cook-mode exit bar pinned to the top (clears the Dynamic Island / status bar). */}
      {cookMode && (
        <div className="fixed inset-x-0 top-0 z-50 flex items-center justify-between border-b border-warm/10 bg-white/95 px-4 pb-2 pt-[calc(env(safe-area-inset-top)+0.5rem)] backdrop-blur sm:left-60">
          <span className="font-extrabold">Cook Mode</span>
          <button
            onClick={() => { setCookMode(false); setActiveStep(0) }}
            className="flex items-center gap-1 rounded-full bg-eggshell px-3 py-1.5 text-sm font-bold text-warm shadow-card active:scale-[.97]"
            aria-label="Exit Cook Mode"
          >Exit <X className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" /></button>
        </div>
      )}

      {/* Hero -- full-bleed: extends up through the status-bar/notch area, same amount
          `main`'s own top padding reserves for it (Layout.jsx's safe-area-inset-top),
          so there's no cream gap above the photo on a real phone (2026-10-21). Height
          grows by that same inset so the bottom edge (title, pills, etc. below) doesn't
          move -- only the photo gets taller/extends further up, not the whole layout. */}
      <div className="relative -mx-4 -mt-[calc(env(safe-area-inset-top)+1.25rem)] mb-4 h-[calc(14rem+env(safe-area-inset-top))] sm:-mx-8 sm:-mt-5 sm:h-56">
        {/* Stretchy header: during iOS pull-down overscroll the media grows upward by the
            overscroll amount (bottom edge anchored), so no cream gap shows above it. */}
        {/* Overscroll filler (2026-12-10 flag): a quick pull-down on iPhone rubber-bands the
            page faster than the stretch above repaints, which showed a cream band above the
            photo. This copy of the photo sits just ABOVE the hero, in the area iOS paints
            while overscrolled, so the top always reads as photo edge to edge. Invisible at rest. */}
        {!recipe.videoUrl && recipe.imageUrl && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-full h-[100vh] overflow-hidden sm:hidden">
            <SafeImage src={recipe.imageUrl} alt="" className="h-full w-full scale-110 object-cover object-bottom blur-md" fallback={<div className="h-full w-full bg-peach/40" />} />
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 overflow-hidden sm:rounded-b-3xl" style={{ height: `calc(100% + ${stretch}px)` }}>
        {recipe.videoUrl ? (
          <video src={recipe.videoUrl} controls playsInline className="h-full w-full bg-black object-cover" />
        ) : (
          <SafeImage src={recipe.imageUrl} alt={recipe.title} className="h-full w-full object-cover"
            fallback={
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-peach/50 to-surface-2 text-peach-dark">
                <CategoryIcon category={primaryCategory(recipe)} className="h-24 w-24" />
              </div>
            } />
        )}
        </div>
        {/* Pinned (2026-12-10 flag): on the phone the back button and the action buttons are
            fixed under the status bar, so they stay on screen and follow while you scroll
            down. Hidden in Cook Mode, whose own top bar takes that spot. On the desktop
            layout they stay inside the hero as before. */}
        <button
          onClick={() => goBack('/')}
          data-pinned-top
          className={`fixed left-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-30 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 shadow-card backdrop-blur sm:absolute sm:top-3 ${cookMode ? 'hidden' : ''}`}
          aria-label="Back"
        ><ChevronLeft className="h-5 w-5 text-warm" strokeWidth={2.2} aria-hidden="true" /></button>
        <div data-pinned-top className={`fixed right-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-30 flex gap-2 sm:absolute sm:top-3 ${cookMode ? 'hidden' : ''}`}>
          <button
            onClick={() => openPdf(pdfSize)}
            disabled={!!sharing}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-zinc-800 shadow-card backdrop-blur active:scale-[.94]"
            aria-label={sharing ? 'Creating PDF' : 'Share recipe as PDF'}
            aria-busy={!!sharing}
          >{sharing && !previewPdf
            ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-warm/20 border-t-peach-dark" aria-hidden="true" />
            : <ShareIcon className="h-5 w-5" />}</button>
          {isOwner && (
            <>
              <button
                onClick={() => navigate(`/recipe/${recipe.id}/edit`)}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-zinc-800 shadow-card backdrop-blur"
                aria-label="Edit recipe"
              ><EditIcon className="h-5 w-5" /></button>
              <button
                onClick={() => setConfirmingDelete(true)}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-red-600 shadow-card backdrop-blur"
                aria-label="Delete recipe"
              ><TrashIcon className="h-5 w-5" /></button>
            </>
          )}
          <button
            onClick={() => (canWrite ? togglePantry(recipe.id) : toast('Log in to save recipes'))}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-zinc-800 shadow-card backdrop-blur active:scale-[.94]"
            aria-label="Toggle pantry"
          ><HeartIcon filled={inPantry} className="h-5 w-5" /></button>
        </div>
      </div>

      <div className="mb-4">
        <div className="flex flex-wrap gap-2">
          {getCategories(recipe).map((c) => <span key={c} className="pill-peach">{c}</span>)}
        </div>
        <h1 className="mt-2 text-2xl font-extrabold leading-tight">{recipe.title}</h1>
        <p className="text-sm text-warm-soft">
          {recipe.pocketedFromName ? `Pocketed from ${recipe.pocketedFromName}` : `by ${recipe.authorName}`}
        </p>
      </div>

      {/* Stats */}
      <div className="mb-4 grid grid-cols-3 gap-2">
        <Stat label="Prep" value={timeLabel(recipe.prepTime)} />
        <Stat label="Cook" value={timeLabel(recipe.cookTime)} note={recipe.cookTimeNote} />
        <Stat label="Servings" value={scaledServings} />
      </div>

      {/* Cook mode toggle */}
      <label className="mb-5 flex items-center justify-between rounded-2xl bg-white p-4 shadow-card">
        <span className="font-bold">Cook Mode <span className="text-xs font-normal text-warm-soft">(keeps screen awake)</span></span>
        <input type="checkbox" className="peer sr-only" checked={cookMode}
          onChange={(e) => { setCookMode(e.target.checked); setActiveStep(0) }} />
        <span className="relative h-7 w-12 rounded-full bg-warm/20 transition peer-checked:bg-peach-dark
          after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
      </label>

      {/* Ingredients with scaling */}
      <section className="mb-6">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-xl font-extrabold">Ingredients</h2>
          <div className="flex items-center gap-2">
            <button onClick={() => changeServings(-1)} className="h-8 w-8 rounded-full bg-white shadow-card font-extrabold">−</button>
            <span className="min-w-[5rem] text-center text-sm font-bold">{scaledServings} servings</span>
            <button onClick={() => changeServings(1)} className="h-8 w-8 rounded-full bg-white shadow-card font-extrabold">+</button>
            {(factor !== 1 || Object.keys(units).length > 0) && (
              <button onClick={resetScale} className="ml-1 text-sm font-bold text-peach-dark underline">Reset</button>
            )}
          </div>
        </div>
        <p className="mb-2 text-xs text-warm-soft">Tip: edit any quantity and the rest scale to match. Tap a unit to switch it.</p>

        <ul className="card divide-y divide-warm/5 overflow-hidden">
          {scaledIngredients.map((ing, i) => {
            const isChecked = checked.has(i)
            const unit = unitFor(i)
            const options = compatibleUnits(recipe.ingredients[i]?.unit, nameOf(i))
            const hasQty = !(ing.qty === '' || ing.qty == null)
            const value = qtyDraft?.index === i
              ? qtyDraft.text
              : hasQty ? qtyFieldText(i, ing.qty) : ''
            return (
              <li key={i} className="flex items-center gap-3 p-3">
                <button
                  onClick={() => toggleCheck(i)}
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 ${
                    isChecked ? 'border-peach-dark bg-peach-dark text-white' : 'border-warm/30'
                  }`}
                  aria-label="Toggle ingredient"
                >{isChecked ? <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" /> : ''}</button>

                {hasQty ? (
                  <input
                    type="text"
                    inputMode="decimal"
                    value={value}
                    onChange={(e) => editIngredientQty(i, e.target.value)}
                    onFocus={(e) => e.target.select()}
                    onBlur={() => setQtyDraft(null)}
                    aria-label={`Amount of ${ing.name}`}
                    className="w-16 shrink-0 rounded-lg border border-warm/15 bg-eggshell px-2 py-1 text-center text-sm font-bold outline-none focus:border-peach-dark"
                  />
                ) : (
                  <span className="w-16 shrink-0 text-center text-sm text-warm-soft">—</span>
                )}

                {/* Unit sits right next to the amount, so qty+unit read together
                    before the (often long) ingredient name. */}
                {options.length > 1 ? (
                  <select
                    value={unit}
                    onChange={(e) => changeUnit(i, e.target.value)}
                    aria-label={`Unit for ${ing.name}`}
                    className="h-8 w-[4.5rem] shrink-0 rounded-lg border border-warm/15 bg-white px-1 text-center text-sm font-bold text-warm-soft outline-none focus:border-peach-dark"
                  >
                    {options.map((u) => <option key={u} value={u}>{u}</option>)}
                  </select>
                ) : unit ? (
                  <span className="w-[4.5rem] shrink-0 truncate text-center text-sm text-warm-soft">{unit}</span>
                ) : null}

                <span className={`min-w-0 flex-1 ${isChecked ? 'text-warm-soft line-through' : ''}`}>
                  {ing.name}
                </span>
              </li>
            )
          })}
        </ul>

        <button onClick={handleAddToGrocery} className="btn-ghost mt-3 w-full">
          Add to Grocery List
        </button>
      </section>

      {/* Instructions */}
      {/* No extra Cook Mode padding: <main> already reserves the tab bar's room at the
          bottom, which clears the (shorter) Prev/Next bar. */}
      <section>
        <h2 className="mb-2 text-xl font-extrabold">Instructions</h2>
        <ol className="space-y-3">
          {recipe.instructions.map((step, i) => {
            const active = cookMode && i === activeStep
            const needs = stepNeeds[i] || []
            return (
              <li
                key={i}
                ref={(el) => (stepRefs.current[i] = el)}
                onClick={() => cookMode && setActiveStep(i)}
                className={`flex gap-3 rounded-2xl p-4 transition ${
                  active ? 'bg-peach text-warm shadow-card-hover' : 'bg-white shadow-card'
                } ${cookMode ? 'cursor-pointer' : ''}`}
              >
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${
                  active ? 'bg-white text-warm' : 'bg-peach/40'
                }`}>{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <span className={cookMode ? 'text-lg leading-relaxed' : ''}>{step}</span>
                  {needs.length > 0 && (
                    <ul className={`mt-2 space-y-0.5 border-t pt-2 text-sm ${active ? 'border-warm/15' : 'border-warm/10'}`}>
                      {needs.map((line) => (
                        <li key={line.id} className="flex gap-2" data-step-need={line.id}>
                          <span className="shrink-0 font-extrabold">
                            {joinAmounts(line.items.map((k) => amountText(scaledIngredients[k], k))) || '\u2014'}
                          </span>
                          <span className="min-w-0">{scaledIngredients[line.items[0]].name}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            )
          })}
        </ol>

        {/* Where an imported recipe came from. Only the label, never the raw URL. */}
        {/^https?:\/\//i.test(recipe.sourceUrl || '') && (
          <button
            onClick={() => window.open(recipe.sourceUrl, '_blank', 'noopener,noreferrer')}
            className="btn-ghost mt-4 w-full"
          ><ExternalLink className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" /> Original</button>
        )}
      </section>

      {/* Cook-mode step controls, flush with the bottom of the screen: the mobile tab
          bar is hidden in Cook Mode, so nothing sits under this. Its own padding
          clears the home indicator. */}
      {cookMode && (
        <div className="fixed inset-x-0 bottom-0 z-50 flex items-center gap-3 border-t border-warm/10 bg-white/95 p-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] backdrop-blur sm:left-60 sm:pb-3">
          <button
            onClick={() => setActiveStep((s) => Math.max(0, s - 1))}
            disabled={activeStep === 0}
            className="btn-ghost flex-1 disabled:opacity-40"
          ><ChevronLeft className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" /> Prev</button>
          <span className="text-sm font-bold text-warm-soft">
            Step {activeStep + 1}/{recipe.instructions.length}
          </span>
          <button
            onClick={() => setActiveStep((s) => Math.min(recipe.instructions.length - 1, s + 1))}
            disabled={activeStep === recipe.instructions.length - 1}
            className="btn-peach flex-1 disabled:opacity-40"
          >Next <ChevronRight className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" /></button>
        </div>
      )}

      {showPantryPrompt && !inPantry && (
        <AddToPantryPrompt
          onYes={async () => { await togglePantry(recipe.id); toast('Added to Pantry'); setShowPantryPrompt(false) }}
          onNo={() => setShowPantryPrompt(false)}
        />
      )}

      {previewPdf && (
        <PdfPreview
          file={previewPdf.file}
          pages={previewPdf.pages}
          size={previewPdf.size}
          aspect={previewPdf.aspect}
          building={sharing}
          onSizeChange={openPdf}
          title={recipe.title}
          onClose={() => setPreviewPdf(null)}
        />
      )}

      {confirmingDelete && (
        <ConfirmDialog
          message="Delete this recipe? This cannot be undone."
          confirmLabel="Delete"
          danger
          onConfirm={doDelete}
          onCancel={() => setConfirmingDelete(false)}
        />
      )}
    </div>
  )
}

function Stat({ label, value, note }) {
  return (
    <div className="card flex flex-col items-center py-3">
      <span className="text-xs font-bold uppercase tracking-wide text-warm-soft">{label}</span>
      <span className="text-lg font-extrabold">{value}</span>
      {note && <span className="px-1 text-center text-[11px] font-bold leading-tight text-warm-soft">{note}</span>}
    </div>
  )
}
