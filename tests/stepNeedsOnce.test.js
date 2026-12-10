import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { ingredientIdentity, onceAcrossSteps, joinAmounts } from '../src/lib/stepNeedsOnce.js'
import { stepIngredientIndexes } from '../src/lib/stepIngredients.js'
import { cleanStepLinks, explicitStepLink } from '../src/lib/stepLinks.js'
import { planStepNeeds } from '../src/lib/planIngredients.js'

// Exactly how RecipeDetail.jsx builds Cook Mode lines.
function cookModeLines(r) {
  const links = cleanStepLinks(r.stepIngredientLinks, r.instructions.length, r.ingredients.length)
  return onceAcrossSteps(
    r.instructions.map((s, i) => explicitStepLink(links, i) ?? stepIngredientIndexes(s, r.ingredients)),
    (k) => (r.ingredients[k]?.name ? ingredientIdentity(r.ingredients[k].name) : ''),
    r.ingredients.map((_, k) => k),
  ).map((lines) => lines.map((l) => r.ingredients[l.items[0]].name))
}
const countRepeats = (lists) => {
  const ids = lists.flat().map(ingredientIdentity)
  return ids.length - new Set(ids).size
}

// Mr. Roni's real Maple Sea Salt Banana Bread (2026-11-29 read-only export), steps 7-10.
const banana = {
  ingredients: [
    { qty: 4, unit: 'fl oz', name: 'buttermilk' },
    { qty: 2, unit: 'fl oz', name: 'Grade A maple syrup' },
    { qty: 1, unit: 'tsp', name: 'flaky sea salt' },
    { qty: 0.18, unit: 'oz', name: 'salt' },
  ],
  instructions: [
    'Add the buttermilk half at a time, mixing thoroughly after each addition. Then add the maple syrup.',
    'Pour the batter into the prepared loaf pan.',
    'Remove from the oven and immediately pour the maple syrup over the top.',
    'Sprinkle the flaky sea salt over the top and let cool completely before slicing.',
  ],
  stepIngredientLinks: { 0: [0, 1] },
}

test('maple syrup (banana bread): once, under the buttermilk step, with or without a saved pick', () => {
  assert.deepEqual(cookModeLines(banana), [['buttermilk', 'Grade A maple syrup'], [], [], ['flaky sea salt']])
  assert.deepEqual(cookModeLines({ ...banana, stepIngredientLinks: {} }), [['buttermilk', 'Grade A maple syrup'], [], [], ['flaky sea salt']])
})

test('maple syrup split into two rows with different wording still shows once, both amounts', () => {
  const r = { ...banana, stepIngredientLinks: {}, ingredients: [
    { qty: 4, unit: 'fl oz', name: 'buttermilk' },
    { qty: 2, unit: 'tbsp', name: 'Maple Syrup' },
    { qty: 0.25, unit: 'cup', name: 'pure grade A maple syrups (for topping)' },
  ] }
  const lines = onceAcrossSteps(
    r.instructions.map((s) => stepIngredientIndexes(s, r.ingredients)),
    (k) => ingredientIdentity(r.ingredients[k].name), [0, 1, 2])
  assert.deepEqual(lines.map((l) => l.map((x) => x.items)), [[[0], [1, 2]], [], [], []])
})

test('balsamic vinegar (Brussels sprouts 11/22): steps 14 and 15 both name it, shows under 14 only', () => {
  const r = { stepIngredientLinks: {},
    ingredients: [{ qty: 2, unit: 'lb', name: 'Brussels sprouts (cleaned)' }, { qty: 3, unit: 'tbsp', name: 'balsamic vinegar' }],
    instructions: ['Halve the Brussels sprouts.', 'Drizzle the balsamic vinegar over the sprouts.', 'Toss again in the balsamic vinegar.'] }
  assert.deepEqual(cookModeLines(r), [['Brussels sprouts (cleaned)'], ['balsamic vinegar'], []])
})

test('identity ignores quantity, case, plural, Grade A and prep words; keeps real kinds apart', () => {
  const same = ['Grade A maple syrup', 'maple syrup', 'Maple Syrups', '1/4 cup pure maple syrup, divided', 'maple syrup (for topping)']
  assert.equal(new Set(same.map(ingredientIdentity)).size, 1)
  assert.equal(ingredientIdentity('balsamic vinegar'), ingredientIdentity('Balsamic Vinegar (3 tbsp)'))
  assert.equal(ingredientIdentity('mashed bananas'), ingredientIdentity('ripe banana'))
  for (const [a, b] of [['brown sugar', 'white sugar'], ['flaky sea salt', 'salt'], ['black pepper', 'cayenne pepper'],
    ['garlic cloves', 'ground cloves'], ['buttermilk', 'milk']]) {
    assert.notEqual(ingredientIdentity(a), ingredientIdentity(b), `${a} vs ${b}`)
  }
})

test('combined plan: same ingredient under two plan steps of one dish shows once; two dishes stay two', () => {
  const bread = { id: 'b', ingredients: [{ qty: 2, unit: 'fl oz', name: 'Grade A maple syrup' }, { qty: 1, unit: 'tbsp', name: 'maple syrup' }] }
  const sprouts = { id: 's', ingredients: [{ qty: 2, unit: 'tbsp', name: 'maple syrup' }, { qty: 3, unit: 'tbsp', name: 'balsamic vinegar' }] }
  const steps = [
    { recipeId: 'b', text: 'Stir in the maple syrup.' },
    { recipeId: 's', text: 'Whisk the maple syrup and balsamic vinegar.' },
    { recipeId: 'b', text: 'Pour the maple syrup over the loaf.' },
    { recipeId: 's', text: 'Drizzle with more balsamic vinegar and maple syrup.' },
  ]
  const n = planStepNeeds(steps, [bread, sprouts])
  assert.deepEqual(n.map((l) => l.map((x) => `${x.recipeId} ${x.amount} ${x.name}`)),
    [['b 1 tbsp + 1/4 cup maple syrup'], ['s 2 tbsp maple syrup', 's 3 tbsp balsamic vinegar'], [], []])
})

test('joinAmounts drops blanks and duplicates', () => {
  assert.equal(joinAmounts(['2 tbsp', '', '2 tbsp', '1/4 cup']), '2 tbsp + 1/4 cup')
  assert.equal(joinAmounts(['']), '')
})

test('no view renders step ingredients without the shared once-only pass', () => {
  // Every page that matches step text to ingredients for display must go through onceAcrossSteps
  // (directly or via planStepNeeds). The recipe editor's picker is the one exception: it edits links.
  const dir = new URL('../src/pages/', import.meta.url)
  for (const f of readdirSync(dir)) {
    const src = readFileSync(new URL(f, dir), 'utf8')
    if (f === 'RecipeEditor.jsx') continue
    if (/stepIngredientIndexes\(|explicitStepLink\(/.test(src)) assert.match(src, /onceAcrossSteps\(/, f)
  }
  assert.match(readFileSync(new URL('../src/lib/planIngredients.js', import.meta.url), 'utf8'), /onceAcrossSteps\(/)
  assert.equal(countRepeats(cookModeLines(banana)), 0)
})
