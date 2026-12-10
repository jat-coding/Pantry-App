// localStorage for the multi-recipe Cook plan: cached plans per selection, and the
// one active cooking session (which recipes, serve time, ticked steps) so a reload
// mid-cook lands back where he was. Same try/catch pattern as cookLaunch.js.

const PLAN_PREFIX = 'pantry-cook-plan:'
const PLAN_INDEX = 'pantry-cook-plan-index'
const SESSION_KEY = 'pantry-cook-session'
const MAX_PLANS = 8

const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null') } catch { return null } }
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* private mode / full */ } }
const drop = (k) => { try { localStorage.removeItem(k) } catch { /* ignore */ } }

export function cachedPlan(key) {
  return read(PLAN_PREFIX + key)
}

export function savePlan(key, plan) {
  write(PLAN_PREFIX + key, plan)
  const index = (read(PLAN_INDEX) || []).filter((k) => k !== key)
  index.push(key)
  while (index.length > MAX_PLANS) drop(PLAN_PREFIX + index.shift())
  write(PLAN_INDEX, index)
}

export function forgetPlan(key) {
  drop(PLAN_PREFIX + key)
}

// { ids: [...], key, mode: 'serve'|'start', at: ms, checked: { [stepId]: true } }
export function getSession() {
  return read(SESSION_KEY)
}

export function setSession(s) {
  write(SESSION_KEY, s)
}

export function endSession() {
  drop(SESSION_KEY)
}
