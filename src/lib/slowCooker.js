// Slow cooker / crock pot cook time read from the instructions (2026-12-10 flag:
// "Check at 2 hours" recipes saved with no cook time). Pure functions, shared by
// the importer (client + api/_lib/recipe.js), the editor save and the one-off
// repair of saved recipes.

const SLOW_RE = /\b(slow[\s-]?cook(er|ed|ing)?|crock[\s-]?pot|crockpot)\b/i
const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, half: 0.5 }
const NUM = '(\\d+(?:\\.\\d+)?|\\d+\\s*1\\/2|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)'
const RANGE = `${NUM}(?:\\s*(?:-|–|to|or)\\s*${NUM})?`
// Hours only: slow cooker times are hours; minute counts are finishing steps
// ("high for 10 minutes" to thicken) or Instant Pot settings.
const UNIT = '(hours?|hrs?)\\b'

function num(s) {
  if (s == null) return null
  const t = String(s).trim().toLowerCase()
  if (t in WORDS) return WORDS[t]
  const half = t.match(/^(\d+)\s*1\/2$/)
  if (half) return Number(half[1]) + 0.5
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}
const toHours = (n, unit) => (/^m/i.test(unit) ? n / 60 : n)

export function isSlowCookerRecipe(recipe) {
  const steps = Array.isArray(recipe?.instructions) ? recipe.instructions.join(' ') : ''
  return SLOW_RE.test(`${recipe?.title || ''} ${steps}`)
}

// { low: [from, to], high: [from, to], any: [from, to] } in hours, from the text.
export function slowCookerHours(text) {
  const out = {}
  const put = (key, a, b, unit) => {
    const from = num(a)
    if (from == null) return
    const to = num(b) ?? from
    const r = [toHours(Math.min(from, to), unit), toHours(Math.max(from, to), unit)]
    if (r[0] <= 0 || r[1] > 24) return
    if (!out[key]) out[key] = r
  }
  const s = String(text || '').replace(/\s+/g, ' ')
  // "on low for 6-8 hours", "low 4 to 6 hrs", "on HIGH, 3 hours"
  for (const m of s.matchAll(new RegExp(`\\b(low|high)\\b[^.;!?]{0,40}?\\b${RANGE}\\s*${UNIT}`, 'gi'))) put(m[1].toLowerCase(), m[2], m[3], m[4])
  // "6-8 hours on low"
  for (const m of s.matchAll(new RegExp(`\\b${RANGE}\\s*${UNIT}\\s*(?:on|at)\\s*(low|high)\\b`, 'gi'))) put(m[4].toLowerCase(), m[1], m[2], m[3])
  // "Check at 2 hours", "cook for 4 hours" (no setting named)
  if (!out.low && !out.high) {
    for (const m of s.matchAll(new RegExp(`\\b(?:cook|cooking|simmer|check|for|about|until|after)\\b[^.;!?]{0,30}?\\b${RANGE}\\s*${UNIT}`, 'gi'))) {
      if (/^h/i.test(m[3])) { put('any', m[1], m[2], m[3]); break }
    }
  }
  return out
}

const fmt = (n) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10))
const span = ([a, b]) => (a === b ? `${fmt(a)} hr` : `${fmt(a)}-${fmt(b)} hr`)

// The cook time the instructions give, or null. Low is preferred (what most crock
// pot recipes are written for), then high, then an unnamed setting; the start of a
// range ("check at") is the number shown, the full range goes in the note.
export function slowCookerCookTime(recipe) {
  if (!isSlowCookerRecipe(recipe)) return null
  // Many of his "Crockpot" recipes carry an Instant Pot version too ("LOW pressure
  // to 1 minute"): those steps are skipped.
  const steps = (Array.isArray(recipe.instructions) ? recipe.instructions : [])
    .filter((st) => !/instant\s*pot|pressure/i.test(String(st))).join(' ')
  const h = slowCookerHours(steps)
  const pick = h.low || h.high || h.any
  if (!pick) return null
  const hours = pick[0]
  const time = hours < 1 ? { value: Math.round(hours * 60), unit: 'min' } : { value: Math.round(hours * 2) / 2, unit: 'hr' }
  const parts = []
  if (h.low) parts.push(`Low ${span(h.low)}`)
  if (h.high) parts.push(`High ${span(h.high)}`)
  if (!h.low && !h.high && h.any[0] !== h.any[1]) parts.push(span(h.any))
  return { cookTime: time, note: parts.join(', ') }
}

const minutesOf = (t) => {
  const v = Number(t?.value)
  if (!Number.isFinite(v) || v <= 0) return 0
  return t?.unit === 'hr' ? v * 60 : v
}

// Returns the recipe with cookTime (and cookTimeNote) filled from its slow cooker
// instructions when the saved time is missing or shorter than what they say.
// `onlyIfMissing` (editor save): never overrides a time the cook typed in.
export function withSlowCookerTime(recipe, { onlyIfMissing = false } = {}) {
  const found = slowCookerCookTime(recipe)
  if (!found) return recipe
  const have = minutesOf(recipe.cookTime)
  const want = minutesOf(found.cookTime)
  if (have && (onlyIfMissing || have >= want)) return recipe
  return { ...recipe, cookTime: found.cookTime, ...(found.note ? { cookTimeNote: found.note } : {}) }
}
