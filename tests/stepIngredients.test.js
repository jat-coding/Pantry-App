import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stepIngredientIndexes } from '../src/lib/stepIngredients.js'
import { planStepNeeds } from '../src/lib/planIngredients.js'

const fx = (f) => JSON.parse(readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8'))
const names = (step, list, opts) => stepIngredientIndexes(step, list.map((name) => ({ name })), opts).map((i) => list[i])

const banana = ['softened unsalted butter', 'brown sugar', 'white sugar', 'molasses']
const sprouts = ['salt', 'black pepper', 'garlic powder', 'cayenne pepper (optional)']

test('shared head word: "brown and white sugar" matches both sugars', () => {
  for (const opts of [{}, { loose: true }]) {
    assert.deepEqual(names('Cream butter with brown and white sugar until fluffy', banana, opts),
      ['softened unsalted butter', 'brown sugar', 'white sugar'])
  }
})

test('shared head word works for lists and "or", and any head', () => {
  const l = ['black pepper', 'white pepper', 'pink pepper', 'salt']
  assert.deepEqual(names('Add black, white and pink pepper', l), ['black pepper', 'white pepper', 'pink pepper'])
  assert.deepEqual(names('Use brown or white sugar', banana), ['brown sugar', 'white sugar'])
})

test('shared head word does not swallow a real ingredient: "butter and brown sugar"', () => {
  assert.deepEqual(names('Beat butter and brown sugar', banana), ['softened unsalted butter', 'brown sugar'])
})

test('a bare "pepper" means the plain one, not the longer-named cayenne', () => {
  for (const opts of [{}, { loose: true }]) {
    assert.deepEqual(names('Add salt, pepper and garlic powder, toss well', sprouts, opts),
      ['salt', 'black pepper', 'garlic powder'])
  }
  assert.deepEqual(names('Stir in cayenne', sprouts, { loose: true }), ['cayenne pepper (optional)'])
  assert.deepEqual(names('Add black pepper and cayenne pepper', sprouts), ['black pepper', 'cayenne pepper (optional)'])
})

test('real model plan (banana bread + brussels sprouts): brown sugar, black pepper, once each', () => {
  const plan = fx('plan-banana-brussels.json')
  const dishes = [{ ...fx('recipe-banana-bread.json'), id: 'guest-r0' }, { ...fx('recipe-brussels-sprouts.json'), id: 'guest-r1' }]
  const needs = planStepNeeds(plan.steps, dishes).map((l) => l.map((x) => x.name))
  const at = (txt) => needs[plan.steps.findIndex((s) => s.text.startsWith(txt))]
  assert.deepEqual(at('Cream butter with brown and white sugar'), ['softened unsalted butter', 'brown sugar', 'white sugar'])
  assert.deepEqual(at('Add salt, pepper and garlic powder'), ['salt', 'black pepper', 'garlic powder'])
  assert.deepEqual(at('Stir in maple syrup, brown sugar and cayenne'), ['maple syrup', 'brown sugar', 'cayenne pepper (optional)'])
  const flat = needs.flatMap((l, i) => l.map((n) => `${plan.steps[i].recipeId}:${n}`))
  assert.equal(new Set(flat).size, flat.length)
})
