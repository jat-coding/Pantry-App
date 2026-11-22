// check-jsx-imports.test.js -- standing-questions 2026-10-20 item 7 (queue "2026-09-19
// 12:21": RecipeCard used SafeImage without importing it; vite build passed anyway and it
// shipped to prod, v1.17.1). Reproduces that exact shape in a throwaway fixture dir,
// cleaned up after each test. Run: npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import path from 'node:path'
import os from 'node:os'

const SCRIPT = path.resolve('scripts/check-jsx-imports.mjs')

function run(dir) {
  try {
    const out = execFileSync('node', [SCRIPT, dir], { encoding: 'utf8' })
    return { code: 0, out }
  } catch (e) {
    return { code: e.status, out: (e.stdout || '') + (e.stderr || '') }
  }
}

test('the real v1.17.1 shape: a component used in JSX with no import -> caught', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'jsx-check-'))
  writeFileSync(path.join(dir, 'RecipeCard.jsx'), `
export default function RecipeCard({ recipe }) {
  return <div><SafeImage src={recipe.image} /><h3>{recipe.title}</h3></div>
}
`)
  const { code, out } = run(dir)
  assert.equal(code, 1)
  assert.match(out, /SafeImage\s+not imported or defined/)
  rmSync(dir, { recursive: true })
})

test('the same file, import added -> passes', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'jsx-check-'))
  writeFileSync(path.join(dir, 'RecipeCard.jsx'), `
import SafeImage from '../components/SafeImage.jsx'
export default function RecipeCard({ recipe }) {
  return <div><SafeImage src={recipe.image} /><h3>{recipe.title}</h3></div>
}
`)
  const { code } = run(dir)
  assert.equal(code, 0)
  rmSync(dir, { recursive: true })
})

test('a component passed through destructured data (not a missing import) -> no false positive', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'jsx-check-'))
  writeFileSync(path.join(dir, 'List.jsx'), `
const STEPS = [{ Icon: null, title: 'a' }]
export default function List() {
  return STEPS.map(({ Icon, title }) => <Icon key={title} />)
}
`)
  const { code } = run(dir)
  assert.equal(code, 0)
  rmSync(dir, { recursive: true })
})

test('a component passed as a plain (non-destructured) parameter -> no false positive', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'jsx-check-'))
  writeFileSync(path.join(dir, 'Toggle.jsx'), `
function row(label, Icon) {
  return <div>{label}<Icon /></div>
}
export default row
`)
  const { code } = run(dir)
  assert.equal(code, 0)
  rmSync(dir, { recursive: true })
})

test('the real Pantry src/ tree has zero false positives', () => {
  const { code, out } = run('src')
  assert.equal(code, 0, out)
})
