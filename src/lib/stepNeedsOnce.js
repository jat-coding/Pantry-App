// THE one place that decides which ingredient lines show under which cook step, for every
// view that lists ingredients under steps (single-recipe Cook Mode in RecipeDetail.jsx and
// the combined Cook plan in CookPlan.jsx). Both views render only what onceAcrossSteps
// returns, so no code path can show an ingredient under two steps.
//
// History: 3 rounds of the same bug. v1.41.2 deduped by ingredient ROW index, so the same
// ingredient written as two rows ("2 tbsp maple syrup" + "1/4 cup Grade A maple syrup, for
// topping") or named differently between a saved pick and a text match still showed twice
// (Mr. Roni, 2026-11-29, Maple Sea Salt Banana Bread). Now the dedupe key is the
// ingredient's normalized identity: quantity, case, plural, "Grade A" and preparation
// descriptors are ignored. Display-only: saved recipes and links are never touched.

// Words that say how an ingredient is prepared or bought, never which ingredient it is.
// Deliberately narrower than stepIngredients.js' DESCRIPTORS: colour/kind words (brown vs
// white sugar, sea vs table salt, black vs cayenne pepper, salted vs unsalted butter) are
// kept, because those really are different ingredients.
const PREP_WORDS = new Set(('pure organic natural fresh freshly large small medium extra jumbo ' +
  'chopped diced minced sliced halved quartered mashed softened melted cold warm room ' +
  'temperature packed lightly firmly grated shredded crushed peeled optional finely roughly ' +
  'coarsely thinly divided cleaned trimmed rinsed drained cubed beaten ripe overripe ' +
  'plus more for to taste of the a an and or about approx approximately heaping level ' +
  'topping garnish serving drizzling sprinkling').split(' '))

const UNIT_WORDS = new Set(('cup cups c tbsp tbs tbl tablespoon tablespoons tsp teaspoon teaspoons ' +
  'oz ounce ounces fl lb lbs pound pounds g gram grams kg ml l liter liters litre litres pinch ' +
  'dash can cans package packages').split(' '))

function singular(w) {
  if (w.length <= 3) return w
  if (w.endsWith('ies')) return w.slice(0, -3) + 'y'
  if (/(oes|ches|shes|xes|sses)$/.test(w)) return w.slice(0, -2)
  if (w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1)
  return w
}

// "1/4 cup Grade A Maple Syrups (for topping)" -> "maple syrup".
export function ingredientIdentity(name) {
  const base = String(name || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .split(',')[0]
    .replace(/\bgrade\s+[a-z]\b/g, ' ')
  const words = base
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !PREP_WORDS.has(w) && !UNIT_WORDS.has(w))
    .map(singular)
  const id = words.join(' ')
  return id || base.replace(/\s+/g, ' ').trim()
}

// lists: one array of candidate items per step, in display order (step order, or clock
// order for the plan). identityOf(item): the dedupe key (callers prefix a recipe id when
// several recipes share a view, so the same ingredient in two dishes stays two lines).
// pool (optional): every item that could appear; rows sharing an identity are folded into
// the one line, so an ingredient split into two amounts still shows once, with both.
// Returns per step [{ id, items }]: each id appears in at most ONE step, at most once.
export function onceAcrossSteps(lists, identityOf, pool = []) {
  const siblings = new Map()
  for (const item of pool || []) {
    const id = identityOf(item)
    if (!id) continue
    if (!siblings.has(id)) siblings.set(id, [])
    if (!siblings.get(id).includes(item)) siblings.get(id).push(item)
  }
  const seen = new Set()
  return (lists || []).map((list) => {
    const lines = []
    for (const item of list || []) {
      const id = identityOf(item)
      if (!id || seen.has(id)) continue
      seen.add(id)
      // The row this step actually names leads (its name is the one shown), then the rest.
      const items = [item, ...(siblings.get(id) || []).filter((x) => x !== item)]
      lines.push({ id, items })
    }
    return lines
  })
}

// Cook Mode / plan display text for a line: one name, every amount ("2 tbsp + 1/4 cup").
export function joinAmounts(amounts) {
  const parts = []
  for (const a of amounts) if (a && !parts.includes(a)) parts.push(a)
  return parts.join(' + ')
}
