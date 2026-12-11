import test from 'node:test'
import assert from 'node:assert/strict'
import { slowCookerCookTime, withSlowCookerTime } from '../src/lib/slowCooker.js'

const r = (title, ...instructions) => ({ title, instructions, cookTime: { value: 0, unit: 'min' } })

test('his flagged recipe: "Check at 2 hours" is 2 hr', () => {
  const rec = r('Slow Cooker Lasagna', 'Layer ingredients in the bottom of your slow cooker as follows.', 'Cover and cook on low. Check at 2 hours if the pasta is done.')
  assert.deepEqual(withSlowCookerTime(rec).cookTime, { value: 2, unit: 'hr' })
})
test('low and high ranges', () => {
  const f = slowCookerCookTime(r('Crockpot Chili', 'Cook on low for 6-8 hours or on high for 3 to 4 hours.'))
  assert.deepEqual(f.cookTime, { value: 6, unit: 'hr' })
  assert.equal(f.note, 'Low 6-8 hr, High 3-4 hr')
})
test('hours before the setting, words and halves', () => {
  assert.deepEqual(slowCookerCookTime(r('Pot roast', 'Put it in the crock pot.', 'Cook 4 1/2 hours on high.')).cookTime, { value: 4.5, unit: 'hr' })
  assert.deepEqual(slowCookerCookTime(r('Beans in the crockpot', 'Cook on low about eight hours.')).cookTime, { value: 8, unit: 'hr' })
})
test('not a slow cooker recipe: untouched', () => {
  const rec = r('Oven chicken', 'Bake for 2 hours.')
  assert.equal(withSlowCookerTime(rec), rec)
})
test('a longer saved time is kept, a shorter one is raised, editor never overrides a typed time', () => {
  const rec = { ...r('Slow cooker ribs', 'Cook on low 8 hours.'), cookTime: { value: 10, unit: 'hr' } }
  assert.deepEqual(withSlowCookerTime(rec).cookTime, { value: 10, unit: 'hr' })
  const short = { ...rec, cookTime: { value: 30, unit: 'min' } }
  assert.deepEqual(withSlowCookerTime(short).cookTime, { value: 8, unit: 'hr' })
  assert.deepEqual(withSlowCookerTime(short, { onlyIfMissing: true }).cookTime, { value: 30, unit: 'min' })
})
test('Instant Pot steps and minute finishing steps are ignored', () => {
  const f = slowCookerCookTime(r('Crockpot Soup', 'Set SOUP button or LOW pressure to 1 minute.', 'Cover and cook on LOW for 3–4 hours or HIGH for 1–2 hours.', 'Let cook without the lid on high for 10 minutes.'))
  assert.deepEqual(f.cookTime, { value: 3, unit: 'hr' })
  assert.equal(f.note, 'Low 3-4 hr, High 1-2 hr')
})
