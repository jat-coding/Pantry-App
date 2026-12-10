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
import { ingredientIdentity, joinAmounts, onceAcrossSteps } from './stepNeedsOnce.js'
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
// Returns one list per step: [{ key, recipeId, amount, name }]. The final once-only pass is
// the shared onceAcrossSteps (stepNeedsOnce.js), keyed by recipe + normalized ingredient
// identity, so the same ingredient in one dish never shows under two plan steps even when
// it is written as two rows or the model rewords it.
export function planStepNeeds(steps, dishes) {
  const byId = new Map((dishes || []).map((d) => [String(d.id), d]))
  const rows = new Map()
  const row = (d, k) => {
    const key = `${d.id}:${k}`
    if (!rows.has(key)) rows.set(key, { key, recipeId: String(d.id), ing: (d.ingredients || [])[k] })
    return rows.get(key)
  }
  const pool = []
  for (const d of byId.values()) (d.ingredients || []).forEach((ing, k) => { if (ing?.name) pool.push(row(d, k)) })
  const candidates = (steps || []).map((s) => {
    const rid = String(s?.recipeId || '')
    const dishPool = rid && byId.has(rid) ? [byId.get(rid)] : (rid ? [] : [...byId.values()])
    const out = []
    for (const d of dishPool) {
      const ings = d.ingredients || []
      for (const k of stepIngredientIndexes(s?.text || '', ings, { loose: true })) {
        if (ings[k]?.name) out.push(row(d, k))
      }
    }
    return out
  })
  const identityOf = (r) => (r.ing?.name ? `${r.recipeId}:${ingredientIdentity(r.ing.name)}` : '')
  return onceAcrossSteps(candidates, identityOf, pool).map((lines) => lines.map((line) => ({
    key: line.items[0].key,
    identity: line.id,
    recipeId: line.items[0].recipeId,
    amount: joinAmounts(line.items.map((r) => cookAmountText(r.ing))),
    name: line.items[0].ing.name,
  })))
}
