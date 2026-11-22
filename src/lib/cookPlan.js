// Cook plan: one combined, interleaved timeline for several recipes.
//
// Pure helpers shared by the server (api/_lib/cookPlan.js, which asks Claude for the
// plan) and the client (src/pages/CookPlan.jsx, which schedules it against a serve
// time and keeps tick state). No DOM, no Firebase, so node:test can cover it.
//
// The model returns each step as an offset from the plan's start (startMin) plus a
// duration. Clock times are computed here, never by the model, so changing the serve
// time is instant and never re-calls the API.

// Only what the planner needs, to keep tokens small: title, ingredient lines, steps.
export function planPayload(recipes) {
  return (recipes || []).map((r) => ({
    id: String(r.id),
    title: String(r.title || 'Untitled').slice(0, 120),
    ingredients: (r.ingredients || [])
      .map((i) => [i?.qty, i?.unit, i?.name].filter((x) => x !== '' && x != null && x !== 0).join(' ').trim())
      .filter(Boolean)
      .slice(0, 40),
    steps: (r.instructions || []).map((s) => String(s || '').trim()).filter(Boolean).slice(0, 40)
      .map((s) => s.slice(0, 400)),
  }))
}

// FNV-1a over the payload: same recipes with the same content -> same key, in any
// selection order. Editing a recipe changes the key, so a stale plan is never reused.
export function selectionKey(recipes) {
  const payload = planPayload(recipes).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  const s = JSON.stringify(payload)
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return `v1-${h.toString(36)}-${payload.length}`
}

const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d)
const clampInt = (v, lo, hi, d) => Math.min(hi, Math.max(lo, Math.round(num(v, d))))

// Coerce whatever the model sent into a safe shape, sorted by start, with
// deterministic oven-clash checks added on top of the model's own clash list.
export function normalizePlan(raw, recipeIds = []) {
  const o = raw && typeof raw === 'object' ? raw : {}
  const ids = new Set(recipeIds.map(String))
  const steps = (Array.isArray(o.steps) ? o.steps : [])
    .map((s, i) => {
      const recipeId = ids.has(String(s?.recipeId)) ? String(s.recipeId) : ''
      const temp = num(s?.ovenTempF, 0)
      return {
        id: `s${i}`,
        recipeId,
        text: String(s?.text || '').trim(),
        startMin: clampInt(s?.startMin, 0, 24 * 60, 0),
        minutes: clampInt(s?.minutes, 1, 24 * 60, 5),
        estimated: s?.estimated !== false,
        handsOff: !!s?.handsOff,
        ovenTempF: temp > 0 ? Math.round(temp) : null,
        equipment: String(s?.equipment || '').trim().slice(0, 40),
      }
    })
    .filter((s) => s.text)
    .sort((a, b) => a.startMin - b.startMin || (a.handsOff === b.handsOff ? 0 : a.handsOff ? 1 : -1))
    .map((s, i) => ({ ...s, id: `s${i}` }))

  const totalMinutes = steps.reduce((m, s) => Math.max(m, s.startMin + s.minutes), 0)
  const clashes = (Array.isArray(o.clashes) ? o.clashes : [])
    .map((c) => ({ issue: String(c?.issue || '').trim(), fix: String(c?.fix || '').trim() }))
    .filter((c) => c.issue)
  for (const c of ovenClashes(steps)) {
    if (!clashes.some((x) => /oven/i.test(x.issue))) clashes.push(c)
  }
  return { steps, clashes, totalMinutes }
}

// Two different recipes need the one oven at different temperatures at overlapping
// times. The model is asked to avoid this; this catches it when it doesn't.
export function ovenClashes(steps) {
  const out = []
  const oven = steps.filter((s) => s.ovenTempF)
  for (let i = 0; i < oven.length; i++) {
    for (let j = i + 1; j < oven.length; j++) {
      const a = oven[i], b = oven[j]
      if (a.recipeId === b.recipeId || a.ovenTempF === b.ovenTempF) continue
      const overlap = a.startMin < b.startMin + b.minutes && b.startMin < a.startMin + a.minutes
      if (overlap) {
        out.push({
          issue: `Oven clash: ${a.ovenTempF}°F and ${b.ovenTempF}°F are needed at the same time.`,
          fix: 'Bake one first, then change the oven temperature, or hold the finished dish in a warm spot.',
        })
      }
    }
  }
  return out.slice(0, 1)
}

// Clock times. mode 'serve': the last step ends at `at`. mode 'start': the first
// step starts at `at`. Returns ms timestamps.
// With a buffered plan (withBuffers), readyAt is when the last step should finish and
// serveAt is readyAt plus the slack gap, so food is ready a few minutes early.
export function schedule(plan, at, mode = 'serve') {
  const t = new Date(at).getTime()
  const total = plan?.totalMinutes || 0
  const work = plan?.workMinutes ?? total
  const start = mode === 'start' ? t : t - total * 60000
  return {
    startAt: start,
    readyAt: start + work * 60000,
    serveAt: start + total * 60000,
    steps: (plan?.steps || []).map((s) => ({ ...s, at: start + s.startMin * 60000 })),
  }
}

// For a hands-on step, the hands-off step from another dish that is running while
// it happens ("while Lasagna bakes"). Null when nothing overlaps.
export function runningDuring(step, steps) {
  if (step.handsOff) return null
  return steps.find((o) => o !== step && o.handsOff && o.recipeId !== step.recipeId &&
    o.startMin <= step.startMin && step.startMin < o.startMin + o.minutes) || null
}

export function formatDuration(min) {
  const m = Math.max(0, Math.round(min))
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60), r = m % 60
  return r ? `${h} hr ${r} min` : `${h} hr`
}

// Next serve time default: one hour from now, rounded up to the next quarter hour,
// as "HH:MM" for <input type="time">.
export function defaultServeClock(now = new Date(), leadMin = 60) {
  const d = new Date(now.getTime() + leadMin * 60000)
  d.setSeconds(0, 0)
  d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

// "HH:MM" -> the next time that clock reads (today, or tomorrow if it already passed
// more than 12 hours ago, so 1:00 typed at 11pm means tonight-ish, not this morning).
export function clockToDate(hhmm, now = new Date()) {
  const [h, m] = String(hhmm || '').split(':').map(Number)
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null
  const d = new Date(now)
  d.setHours(h, m, 0, 0)
  if (d.getTime() < now.getTime() - 12 * 3600000) d.setDate(d.getDate() + 1)
  return d
}

// ---- Timing buffers (Mr. Roni, 2026-11-22: "give some buffers as I'm sure the cook
// times and prep times aren't entirely accurate").
//
// Applied on the client to whatever plan the model (or the cache) returned, so older
// cached plans get buffers too and tuning the numbers never re-calls the API.
//
// Each step is padded: hands-on (prep) by 25%, hands-off (cooking, baking, resting) by
// 15%, at least 2 minutes for any step of 5+ minutes (1 minute for shorter ones). The
// padding is done by stretching the plan's time axis, not by moving steps one at a
// time, so the model's order, overlaps and "meanwhile" pairings stay exactly as they
// were. Then a slack gap is added before the eat-at time so food is ready a few
// minutes early.
export const BUFFER = { prep: 0.25, cook: 0.15, minPad: 2, minPadShort: 1, slackPct: 0.1, slackMin: 5, slackMax: 15 }

const stepPad = (s, b) => {
  const pct = s.handsOff ? b.cook : b.prep
  const floor = s.minutes >= 5 ? b.minPad : b.minPadShort
  return Math.max(floor, Math.ceil(s.minutes * pct))
}

export function withBuffers(plan, b = BUFFER) {
  const steps = plan?.steps || []
  if (!steps.length) return { ...plan, steps: [], workMinutes: 0, slackMinutes: 0, bufferMinutes: 0, baseMinutes: 0, totalMinutes: 0 }
  if (plan.buffered) return plan

  // Time axis breakpoints: every step start and end.
  const pts = [...new Set(steps.flatMap((s) => [s.startMin, s.startMin + s.minutes]).concat(0))].sort((x, y) => x - y)
  const seg = [] // one per gap between breakpoints
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], z = pts[i + 1]
    const active = steps.filter((s) => s.startMin < z && a < s.startMin + s.minutes)
    // Stretch by the most uncertain thing happening in that stretch; idle gaps stay as-is.
    const f = active.length ? Math.max(...active.map((s) => (s.handsOff ? b.cook : b.prep))) : 0
    seg.push({ a, z, len: (z - a) * (1 + f), extra: 0 })
  }
  // Round the running total, not each slice, so rounding doesn't pile up.
  const mapper = () => {
    const at = new Map([[pts[0], 0]])
    let t = 0, extra = 0
    seg.forEach((g) => { t += g.len; extra += g.extra; at.set(g.z, Math.round(t) + extra) })
    return at
  }
  // Make sure every step got at least its own pad; top up its last stretch if not.
  let at = mapper()
  for (const s of steps) {
    const end = s.startMin + s.minutes
    const short = s.minutes + stepPad(s, b) - (at.get(end) - at.get(s.startMin))
    if (short > 0) {
      const g = seg.find((x) => x.z === end)
      g.extra = Math.max(g.extra, short)
    }
  }
  at = mapper()

  const out = steps.map((s) => {
    const startMin = at.get(s.startMin)
    const minutes = at.get(s.startMin + s.minutes) - startMin
    return { ...s, startMin, minutes, baseMinutes: s.minutes, padMinutes: minutes - s.minutes }
  })
  const baseMinutes = steps.reduce((m, s) => Math.max(m, s.startMin + s.minutes), 0)
  const workMinutes = out.reduce((m, s) => Math.max(m, s.startMin + s.minutes), 0)
  const slackMinutes = Math.min(b.slackMax, Math.max(b.slackMin, Math.round(workMinutes * b.slackPct)))
  return {
    ...plan,
    buffered: true,
    steps: out,
    baseMinutes,
    workMinutes,
    slackMinutes,
    bufferMinutes: workMinutes - baseMinutes + slackMinutes,
    totalMinutes: workMinutes + slackMinutes,
  }
}
