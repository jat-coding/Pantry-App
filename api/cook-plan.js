// Vercel serverless function: POST /api/cook-plan
// Body: { recipes: [{ id, title, ingredients, instructions }] }
// Returns { steps, clashes, totalMinutes, model }. The Anthropic key stays on the server.

import { buildCookPlan } from './_lib/cookPlan.js'

export const config = { maxDuration: 60 }

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}
    res.status(200).json(await buildCookPlan(body))
  } catch (err) {
    res.status(500).json({ error: err?.message || 'Plan failed' })
  }
}
