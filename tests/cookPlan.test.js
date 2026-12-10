import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  planPayload, selectionKey, normalizePlan, ovenClashes, schedule, runningDuring,
  formatDuration, defaultServeClock, clockToDate,
} from '../src/lib/cookPlan.js'
import { planFromText, buildPrompt } from '../api/_lib/cookPlan.js'

const A = { id: 'a', title: 'Cookies', imageUrl: 'x', notes: 'long private notes', ingredients: [{ qty: 2, unit: 'cup', name: 'flour' }, { qty: '', unit: '', name: 'salt' }], instructions: ['Mix.', 'Bake 12 min.'] }
const B = { id: 'b', title: 'Roast veg', ingredients: [{ qty: 1, unit: 'lb', name: 'carrots' }], instructions: ['Roast at 425F.'] }

test('payload sends only id, title, ingredient lines and steps', () => {
  const [p] = planPayload([A])
  assert.deepEqual(Object.keys(p).sort(), ['id', 'ingredients', 'steps', 'title'])
  assert.deepEqual(p.ingredients, ['2 cup flour', 'salt'])
  assert.deepEqual(p.steps, ['Mix.', 'Bake 12 min.'])
  assert.ok(!buildPrompt([A]).includes('long private notes'))
})

test('selection key ignores pick order but changes when a recipe is edited', () => {
  assert.equal(selectionKey([A, B]), selectionKey([B, A]))
  assert.notEqual(selectionKey([A, B]), selectionKey([A]))
  const edited = { ...A, instructions: ['Mix.', 'Bake 14 min.'] }
  assert.notEqual(selectionKey([A, B]), selectionKey([edited, B]))
})

test('normalizePlan coerces, sorts by start and computes total', () => {
  const p = normalizePlan({
    steps: [
      { recipeId: 'b', text: 'Roast', startMin: 10, minutes: 30, handsOff: true, estimated: false, ovenTempF: 425 },
      { recipeId: 'a', text: 'Mix dough', startMin: 0, minutes: '8' },
      { recipeId: 'zzz', text: 'Preheat', startMin: -5, minutes: 0 },
      { recipeId: 'a', text: '   ', startMin: 3, minutes: 3 },
    ],
    clashes: [{ issue: '', fix: 'x' }],
  }, ['a', 'b'])
  assert.deepEqual(p.steps.map((s) => s.text), ['Mix dough', 'Preheat', 'Roast'])
  assert.equal(p.steps[1].recipeId, '') // unknown id -> shared step
  assert.equal(p.steps[1].minutes, 1) // clamped to at least a minute
  assert.equal(p.steps[0].estimated, true) // missing -> treated as an estimate
  assert.equal(p.steps[2].estimated, false)
  assert.equal(p.totalMinutes, 40)
  assert.deepEqual(p.steps.map((s) => s.id), ['s0', 's1', 's2'])
  assert.equal(p.clashes.length, 0)
})

test('different oven temps at the same time are flagged even if the model missed it', () => {
  const steps = [
    { recipeId: 'a', text: 'Bake cookies', startMin: 0, minutes: 12, ovenTempF: 375 },
    { recipeId: 'b', text: 'Roast veg', startMin: 5, minutes: 30, ovenTempF: 425 },
  ]
  const p = normalizePlan({ steps, clashes: [] }, ['a', 'b'])
  assert.equal(p.clashes.length, 1)
  assert.match(p.clashes[0].issue, /375°F and 425°F/)
  // back to back is fine
  assert.equal(ovenClashes(normalizePlan({ steps: [steps[0], { ...steps[1], startMin: 12 }] }, ['a', 'b']).steps).length, 0)
  // the model already named an oven clash: no duplicate
  assert.equal(normalizePlan({ steps, clashes: [{ issue: 'One oven, two temps', fix: 'Cookies first' }] }, ['a', 'b']).clashes.length, 1)
})

test('schedule works backward from serve time, or forward from start now', () => {
  const plan = normalizePlan({ steps: [
    { recipeId: 'a', text: 'Mix', startMin: 0, minutes: 10 },
    { recipeId: 'a', text: 'Bake', startMin: 10, minutes: 50, handsOff: true },
  ] }, ['a'])
  const serve = new Date('2026-11-22T18:30:00').getTime()
  const t = schedule(plan, serve, 'serve')
  assert.equal(t.serveAt, serve)
  assert.equal(t.startAt, serve - 60 * 60000)
  assert.equal(t.steps[1].at, serve - 50 * 60000)
  const now = new Date('2026-11-22T17:00:00').getTime()
  const s = schedule(plan, now, 'start')
  assert.equal(s.startAt, now)
  assert.equal(s.serveAt, now + 60 * 60000)
})

test('runningDuring names the other dish that is cooking hands-off', () => {
  const plan = normalizePlan({ steps: [
    { recipeId: 'b', text: 'Roast', startMin: 0, minutes: 30, handsOff: true, equipment: 'oven' },
    { recipeId: 'a', text: 'Mix dough', startMin: 5, minutes: 10 },
    { recipeId: 'b', text: 'Toss veg', startMin: 30, minutes: 2 },
  ] }, ['a', 'b'])
  const mix = plan.steps.find((s) => s.text === 'Mix dough')
  assert.equal(runningDuring(mix, plan.steps).text, 'Roast')
  assert.equal(runningDuring(plan.steps.find((s) => s.text === 'Toss veg'), plan.steps), null)
})

test('planFromText reads fenced JSON and rejects empty or junk replies', () => {
  const p = planFromText('Here you go:\n```json\n{"steps":[{"recipeId":"a","text":"Mix","startMin":0,"minutes":5}],"clashes":[]}\n```', [A])
  assert.equal(p.steps.length, 1)
  assert.throws(() => planFromText('sorry', [A]), /unreadable/)
  assert.throws(() => planFromText('{"steps":[],"clashes":[]}', [A]), /empty/)
})

test('time helpers', () => {
  assert.equal(formatDuration(45), '45 min')
  assert.equal(formatDuration(60), '1 hr')
  assert.equal(formatDuration(95), '1 hr 35 min')
  assert.equal(defaultServeClock(new Date('2026-11-22T17:05:00')), '18:15')
  const now = new Date('2026-11-22T23:00:00')
  assert.equal(clockToDate('01:00', now).getDate(), 23) // 1am typed at 11pm = tomorrow
  assert.equal(clockToDate('22:30', now).getDate(), 22) // a bit ago = today (shows "passed")
  assert.equal(clockToDate('bad', now), null)
})

test('buffers pad prep 25%, cook 15%, at least 2 min, keep order and overlaps, add slack before serve', async () => {
  const { withBuffers, BUFFER } = await import('../src/lib/cookPlan.js')
  const plan = normalizePlan({ steps: [
    { recipeId: 'a', text: 'Mix dough', startMin: 0, minutes: 20 },
    { recipeId: 'a', text: 'Bake', startMin: 20, minutes: 40, handsOff: true, ovenTempF: 350 },
    { recipeId: 'b', text: 'Chop veg', startMin: 25, minutes: 10 },
    { recipeId: 'b', text: 'Plate', startMin: 60, minutes: 3 },
  ] }, ['a', 'b'])
  const b = withBuffers(plan)
  const by = (t) => b.steps.find((s) => s.text === t)
  for (const s of b.steps) {
    const pct = s.handsOff ? BUFFER.cook : BUFFER.prep
    assert.ok(s.minutes >= s.baseMinutes + Math.max(s.baseMinutes >= 5 ? 2 : 1, Math.ceil(s.baseMinutes * pct)), `${s.text} padded`)
    assert.equal(s.padMinutes, s.minutes - s.baseMinutes)
  }
  assert.ok(by('Mix dough').minutes >= 25) // 20 + 25%
  assert.ok(by('Bake').minutes >= 46) // 40 + 15%
  assert.ok(by('Chop veg').minutes >= 12) // 10 + 2 min floor (25% = 2.5 -> 3)
  // order kept, the bake still starts when mixing ends, chopping still happens during the bake
  assert.deepEqual(b.steps.map((s) => s.text), plan.steps.map((s) => s.text))
  assert.equal(by('Bake').startMin, by('Mix dough').startMin + by('Mix dough').minutes)
  assert.equal(runningDuring(by('Chop veg'), b.steps).text, 'Bake')
  // hands-on steps still don't overlap
  const on = b.steps.filter((s) => !s.handsOff)
  for (let i = 1; i < on.length; i++) assert.ok(on[i].startMin >= on[i - 1].startMin + on[i - 1].minutes)
  // slack before serve, clamped 5..15, and the visible buffer total adds up
  assert.ok(b.slackMinutes >= 5 && b.slackMinutes <= 15)
  assert.equal(b.totalMinutes, b.workMinutes + b.slackMinutes)
  assert.equal(b.bufferMinutes, b.totalMinutes - plan.totalMinutes)
  assert.ok(b.workMinutes > plan.totalMinutes)
  // scheduled against 7pm: last step finishes slack minutes early
  const serve = new Date('2026-11-22T19:00:00').getTime()
  const t = schedule(b, serve, 'serve')
  assert.equal(t.serveAt, serve)
  assert.equal(t.readyAt, serve - b.slackMinutes * 60000)
  const lastEnd = Math.max(...t.steps.map((s) => s.at + s.minutes * 60000))
  assert.equal(lastEnd, t.readyAt)
  // idempotent (cached plan re-rendered) and empty-safe
  assert.equal(withBuffers(b), b)
  assert.equal(withBuffers({ steps: [] }).totalMinutes, 0)
})

test('model prompt asks for conservative durations', () => {
  assert.match(buildPrompt([A]), /conservative/i)
  assert.match(buildPrompt([A]), /top of it/)
})
