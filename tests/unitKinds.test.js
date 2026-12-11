// 2026-12-10 flag: each ingredient only gets its typical measurements.
import test from 'node:test'
import assert from 'node:assert/strict'
import { compatibleUnits, defaultUnitFor, measureKind } from '../src/lib/scaling.js'

const LIQUID_ONLY = ['fl oz', 'pt', 'qt', 'gal', 'ml', 'L']
const BATCH = [
  // [qty, unit, name, kind, default unit]
  [1, 'cup', 'milk', 'liquid', 'cup'],
  [8, 'oz', 'whole milk', 'liquid', 'cup'],
  [2, 'cup', 'all-purpose flour', 'dry', 'cup'],
  [1, 'cup', 'sugar', 'dry', 'cup'],
  [2, 'tbsp', 'olive oil', 'liquid', 'tbsp'],
  [1, 'tbsp', 'butter', 'dry', 'tbsp'],
  [8, 'oz', 'butter', 'dry', 'cup'],
  [1, 'cup', 'shredded cheddar cheese', 'dry', 'cup'],
  [8, 'oz', 'cream cheese', 'dry', 'oz'],
  [10.5, 'oz', 'french onion soup, condensed', 'dry', 'oz'],
  [1, 'can', 'cream of mushroom soup', 'count', 'can'],
  [1, '', 'medium yellow onion, halved and thinly sliced', 'count', ''],
  [2, '', 'eggs', 'count', ''],
  [3, 'cloves', 'garlic', 'count', 'cloves'],
  [1, 'tsp', 'paprika', 'dry', 'tsp'],
  [1, 'tsp', 'Worcestershire sauce', 'liquid', 'tsp'],
  [2, 'cups', 'chicken broth', 'liquid', 'cup'],
  [1, 'tsp', 'vanilla extract', 'liquid', 'tsp'],
  [0.25, 'cup', 'honey', 'liquid', 'cup'],
  [24, 'oz', 'lean ground beef', 'dry', 'oz'],
  [0.5, 'cup', 'plain bread crumbs', 'dry', 'cup'],
  [250, 'ml', 'flour', 'dry', 'cup'],
  [500, 'ml', 'water', 'liquid', 'ml'],
  [1, 'pint', 'blueberries', 'dry', 'pt'],
  [24, 'oz', 'spaghetti sauce', 'liquid', 'oz'], // jar net weight: weight units only,
  [6, 'slices', 'swiss cheese or provolone', 'count', 'slices'],
]

for (const [qty, unit, name, kind, def] of BATCH) {
  test(`${qty} ${unit} ${name}`, () => {
    assert.equal(measureKind(unit, name), kind, 'kind')
    const opts = compatibleUnits(unit, name)
    if (kind === 'count') assert.deepEqual(opts, [], 'count items get no picker')
    if (kind === 'dry') for (const u of opts) assert.ok(!LIQUID_ONLY.includes(u) || u === 'pt' && unit === 'pint', `dry item offered ${u}`)
    if (kind === 'liquid' && (/^(tsp|tbsp|cups?|ml|l|fl oz)$/i.test(unit) || unit === 'oz' && name.includes('milk'))) for (const u of LIQUID_ONLY) assert.ok(opts.includes(u), `liquid missing ${u}`)
    assert.equal(defaultUnitFor(qty, unit, name), def, 'default unit')
    if (opts.length) assert.ok(opts.includes(defaultUnitFor(qty, unit, name)), 'default is in the picker')
  })
}
