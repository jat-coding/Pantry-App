// Server-side Cook plan generation. Same pattern as recipe.js: runs only in the
// Vercel function (api/cook-plan.js) or the Vite dev middleware; the Anthropic key is
// read from process.env and never reaches the browser.

import Anthropic from '@anthropic-ai/sdk'
import { normalizePlan, planPayload } from '../../src/lib/cookPlan.js'

// Latest Sonnet, per the standing "always use the latest model" rule (2026-11-09).
export const COOK_PLAN_MODEL = 'claude-sonnet-5-5'

const PLAN_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    steps: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          recipeId: { type: 'string' },
          text: { type: 'string' },
          startMin: { type: 'number' },
          minutes: { type: 'number' },
          estimated: { type: 'boolean' },
          handsOff: { type: 'boolean' },
          ovenTempF: { type: 'number' },
          equipment: { type: 'string' },
        },
        required: ['recipeId', 'text', 'startMin', 'minutes', 'estimated', 'handsOff', 'ovenTempF', 'equipment'],
      },
    },
    clashes: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: { issue: { type: 'string' }, fix: { type: 'string' } },
        required: ['issue', 'fix'],
      },
    },
  },
  required: ['steps', 'clashes'],
}

const INSTRUCTIONS =
  'You are planning a home cook\'s session that makes several recipes at once, finishing ' +
  'everything together at serve time. Build ONE combined timeline from the recipes below.\n' +
  '- Keep every real step of every recipe (you may split a step into a hands-on part and a ' +
  'hands-off part, e.g. "Put in oven" then "Bake 25 min"). Keep step text short and in the ' +
  'cook\'s voice. recipeId is the recipe the step belongs to, or "" for a shared step such ' +
  'as preheating the oven for two dishes.\n' +
  '- startMin is minutes from the start of the session; minutes is the duration. Interleave ' +
  'to shorten the total: do hands-on work for one dish while another bakes, simmers, rests, ' +
  'chills or marinates. The cook has two hands: hands-on steps (handsOff false) must not ' +
  'overlap each other. Hands-off steps (handsOff true) may overlap anything.\n' +
  '- Work backward so dishes finish close to the same moment and nothing sits cold for long; ' +
  'the last step should end at the end of the session.\n' +
  '- estimated is true when the recipe text did not state that time and you estimated it.\n' +
  '- Be conservative with every duration. Assume a home cook working at a relaxed pace, not a ' +
  'chef: prep (chopping, measuring, mixing, shaping) takes longer than recipes claim, ovens ' +
  'and pans take a while to heat, and water takes a while to boil. When a recipe gives a ' +
  'range (10-12 min), use the top of it. When you estimate, round up. The app adds its own ' +
  'safety buffer on top, so do not add separate buffer or waiting steps.\n' +
  '- ovenTempF is the oven temperature in Fahrenheit for steps that use the oven, else 0. ' +
  'equipment names the main piece used ("oven", "large pot", "skillet", "stand mixer", or "").\n' +
  '- Assume ONE oven, a 4-burner stove and one of each pot/pan. In clashes, list every ' +
  'conflict (two oven temperatures, same pan needed by two dishes, more than 4 burners) with ' +
  'issue (what clashes) and fix (the order you chose). Schedule the fix you suggest. Return ' +
  'an empty clashes list if there are none.\n' +
  'Return only the JSON.'

function getClient() {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not configured on the server.')
  return new Anthropic({ apiKey })
}

export function buildPrompt(recipes) {
  const payload = planPayload(recipes)
  return `${INSTRUCTIONS}\n\nRECIPES:\n${JSON.stringify(payload)}`
}

function extractJson(text) {
  const s = String(text || '').trim()
  try { return JSON.parse(s) } catch { /* fall through */ }
  const a = s.indexOf('{'), b = s.lastIndexOf('}')
  if (a !== -1 && b > a) {
    try { return JSON.parse(s.slice(a, b + 1)) } catch { /* give up */ }
  }
  return null
}

// Exported for tests and for checking a raw model reply offline.
export function planFromText(text, recipes) {
  const parsed = extractJson(text)
  if (!parsed) throw new Error('The planner sent back something unreadable.')
  const plan = normalizePlan(parsed, recipes.map((r) => r.id))
  if (!plan.steps.length) throw new Error('The planner sent back an empty plan.')
  return plan
}

export async function buildCookPlan({ recipes } = {}) {
  if (!Array.isArray(recipes) || !recipes.length) throw new Error('Pick at least one recipe.')
  if (recipes.length > 8) throw new Error('Pick 8 recipes or fewer.')
  const client = getClient()
  const res = await client.messages.create({
    model: COOK_PLAN_MODEL,
    max_tokens: 4096,
    messages: [{ role: 'user', content: buildPrompt(recipes) }],
    output_config: { format: { type: 'json_schema', schema: PLAN_SCHEMA } },
  })
  const text = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('')
  return { ...planFromText(text, recipes), model: COOK_PLAN_MODEL }
}
