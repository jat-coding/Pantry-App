// Same ingredient used in two parts of a recipe must read as two parts, not as an import
// duplicate (Crispy Chicken Caesar Salad Croissants, 2026-11-29). Run: npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { coerceRecipe } from '../api/_lib/recipe.js'

const row = (name, qty = 1, unit = 'tsp') => ({ qty, unit, name })
const head = (name) => ({ qty: 0, unit: '', name })

test('repeated ingredient under different headings gets part labels', () => {
  const r = coerceRecipe({ ingredients: [
    head('For the dressing:'), row('garlic, minced', 2, 'cloves'), row('salt'),
    head('For the garlic butter:'), row('garlic, minced', 1, 'clove'), row('parsley', 1, 'tbsp'),
  ] })
  assert.deepEqual(r.ingredients.map((i) => i.name),
    ['garlic, minced (for dressing)', 'salt', 'garlic, minced (for garlic butter)', 'parsley'])
  assert.equal(r.ingredients[0].qty, 2)
})

test('non-repeated and headingless rows are untouched; no row is dropped or merged', () => {
  const a = coerceRecipe({ ingredients: [row('salt'), row('pepper'), row('salt')] })
  assert.deepEqual(a.ingredients.map((i) => i.name), ['salt', 'pepper', 'salt'])
  const b = coerceRecipe({ ingredients: [head('For the sauce:'), row('salt'), row('pepper')] })
  assert.deepEqual(b.ingredients.map((i) => i.name), ['salt', 'pepper'])
})
