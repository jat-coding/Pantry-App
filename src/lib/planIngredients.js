// Combined Cook plan: the ingredient amounts each plan step calls for, shown under the
// step (Mr. Roni, 2026-11-23: same as single-recipe Cook Mode, each ingredient once,
// under the first step that uses it).
//
// The plan's steps are the model's rewrite of the recipes' steps, so there is no saved
// step -> ingredient link to reuse; the step text is matched against ITS OWN recipe's
// ingredients with the same matcher Cook Mode uses (stepIngredients.js), in its loose mode
// for reworded text ("Rub chicken" -> bone-in chicken thighs). A shared step
// (recipeId "", e.g. "Chop the onions for both dishes") is matched against every dish.
// Rows are keyed by recipe + ingredient row, so the same ingredient in two recipes is two
// rows, each shown once. Steps are in timeline order, so "first" means first on the clock.
// Display only: nothing here writes to a recipe or to the cached plan.

import { stepIngredientIndexes } from './stepIngredients.js'
import { abbreviateUnit, defaultUnitFor, displayQtyIn, formatQty } from './scaling.js'

// An ingredient's amount as Cook Mode shows it for a row nobody has switched:
// the auto unit (cup/tbsp/tsp for fl oz and known weighed staples), rounded to kitchen
// measures. '' when the row has no quantity.
export function cookAmountText(ing) {
  const qty = ing?.qty
  if (qty === '' || qty == null) return ''
  const unit = defaultUnitFor(qty, ing.unit, ing.name)
  const shown = displayQtyIn(qty, ing.unit, unit, ing.name)
  return `${formatQty(shown)} ${abbreviateUnit(unit) || ''}`.trim()
}

// steps: plan steps ({ recipeId, text }) in timeline order. dishes: the picked recipes.
// Returns one list per step: [{ key, recipeId, amount, name }].
export function planStepNeeds(steps, dishes) {
  const byId = new Map((dishes || []).map((d) => [String(d.id), d]))
  const seen = new Set()
  return (steps || []).map((s) => {
    const rid = String(s?.recipeId || '')
    const pool = rid && byId.has(rid) ? [byId.get(rid)] : (rid ? [] : [...byId.values()])
    const out = []
    for (const d of pool) {
      const ings = d.ingredients || []
      for (const k of stepIngredientIndexes(s?.text || '', ings, { loose: true })) {
        const ing = ings[k]
        if (!ing?.name) continue
        const key = `${d.id}:${k}`
        if (seen.has(key)) continue
        seen.add(key)
        out.push({ key, recipeId: String(d.id), amount: cookAmountText(ing), name: ing.name })
      }
    }
    return out
  })
}
