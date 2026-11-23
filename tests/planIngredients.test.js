import { test } from 'node:test'
import assert from 'node:assert/strict'
import { planStepNeeds, cookAmountText } from '../src/lib/planIngredients.js'

const sprouts = {
  id: 'a', title: 'Sprouts',
  ingredients: [
    { qty: 2, unit: 'lb', name: 'brussels sprouts' },
    { qty: 3, unit: 'tbsp', name: 'balsamic vinegar' },
    { qty: 1, unit: 'tsp', name: 'black pepper' },
    { qty: '', unit: '', name: 'salt' },
  ],
}
const chicken = {
  id: 'b', title: 'Chicken',
  ingredients: [
    { qty: 4, unit: '', name: 'chicken thighs' },
    { qty: 1, unit: 'tsp', name: 'salt' },
    { qty: 2, unit: 'tbsp', name: 'balsamic vinegar' },
  ],
}

test('each ingredient once, under its first step in plan order', () => {
  const steps = [
    { recipeId: 'b', text: 'Season the chicken thighs with salt.' },
    { recipeId: 'a', text: 'Halve the brussels sprouts and toss with salt and black pepper.' },
    { recipeId: 'a', text: 'Roast the sprouts, then drizzle with balsamic vinegar.' },
    { recipeId: 'a', text: 'Toss the sprouts in more balsamic vinegar and pepper.' },
    { recipeId: 'b', text: 'Glaze the chicken with balsamic vinegar.' },
  ]
  const n = planStepNeeds(steps, [sprouts, chicken]).map((l) => l.map((x) => x.key))
  assert.deepEqual(n, [['b:0', 'b:1'], ['a:0', 'a:2', 'a:3'], ['a:1'], [], ['b:2']])
  const flat = n.flat()
  assert.equal(new Set(flat).size, flat.length)
})

test('a step only matches its own recipe; shared steps match every dish', () => {
  const steps = [
    { recipeId: '', text: 'Measure out the salt for both dishes.' },
    { recipeId: 'a', text: 'Add salt.' },
  ]
  const n = planStepNeeds(steps, [sprouts, chicken])
  assert.deepEqual(n.map((l) => l.map((x) => x.key)), [['a:3', 'b:1'], []])
})

test('amounts use the Cook Mode auto unit', () => {
  assert.equal(cookAmountText({ qty: 3, unit: 'tbsp', name: 'balsamic vinegar' }), '3 tbsp')
  assert.equal(cookAmountText({ qty: '', unit: '', name: 'salt' }), '')
  assert.equal(cookAmountText({ qty: 4, unit: 'fl oz', name: 'milk' }), '1/2 cup')
})

test('does not touch the recipes or steps', () => {
  const steps = [{ recipeId: 'a', text: 'Roast the brussels sprouts.' }]
  const before = JSON.stringify([steps, sprouts, chicken])
  planStepNeeds(steps, [sprouts, chicken])
  assert.equal(JSON.stringify([steps, sprouts, chicken]), before)
})

test('loose matching for reworded plan steps (plan only)', () => {
  const cookies = { id: 'c', title: 'Cookies', ingredients: [
    { qty: 1, unit: 'cup', name: 'brown sugar' }, { qty: 0.5, unit: 'cup', name: 'white sugar' },
    { qty: 2, unit: 'tsp', name: 'vanilla extract' }, { qty: 6, unit: '', name: 'bone-in chicken thighs' },
  ] }
  const steps = [
    { recipeId: 'c', text: 'Whisk in both sugars, then the vanilla' },
    { recipeId: 'c', text: 'Rub chicken with oil' },
    { recipeId: 'c', text: 'Sprinkle in more sugar' },
  ]
  assert.deepEqual(planStepNeeds(steps, [cookies]).map((l) => l.map((x) => x.key)), [['c:0', 'c:1', 'c:2'], ['c:3'], []])
})
