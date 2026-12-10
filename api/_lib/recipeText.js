// Deterministic text cleanup for imported recipes, shared by the server import
// (api/_lib/recipe.js coerceRecipe), the JSON-LD import (src/lib/jsonld.js), the
// editor load (src/lib/recipeShape.js) and the saved-recipe repair script.
// Dependency-free on purpose (runs in Node and the browser).
//
// Mr. Roni, 2026-11-20 recipe audit: every problem below was found on real saved
// recipes (HTML entities, "($0.99)" prices, "(, finely chopped)", "((Note 3))",
// an "Instructions" heading saved as a step, and qty 0 showing as "0").

const NAMED_ENTITIES = {
  nbsp: ' ', amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', ndash: '–', mdash: '—',
  rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…', deg: '°', frac12: '½',
  frac14: '¼', frac34: '¾', times: '×', reg: '', trade: '', copy: '',
}

// "&nbsp;" / "&#39;" / "&#x2019;" -> characters, and drop any stray HTML tags.
export function decodeHtml(s) {
  let out = String(s ?? '')
  // Two passes catch double-encoded text ("&amp;nbsp;").
  for (let pass = 0; pass < 2; pass++) {
    out = out
      .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
      .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/&([a-z]+\d*);/gi, (m, name) => (name.toLowerCase() in NAMED_ENTITIES ? NAMED_ENTITIES[name.toLowerCase()] : m))
  }
  return out.replace(/<[^>]{1,200}>/g, ' ').replace(/ /g, ' ')
}

// Remove the "(" at `open` and its matching ")".
function dropParenPair(s, open) {
  let depth = 0
  for (let i = open; i < s.length; i++) {
    if (s[i] === '(') depth++
    else if (s[i] === ')') {
      depth--
      if (depth === 0) return s.slice(0, open) + s.slice(open + 1, i) + s.slice(i + 1)
    }
  }
  return s.slice(0, open) + s.slice(open + 1) // unmatched: just drop the "("
}

export function cleanIngredientName(name) {
  let s = decodeHtml(name).replace(/\s+/g, ' ').trim()
  // Shopping prices: "cooked rice ($0.99)".
  s = s.replace(/\s*\(\s*\$\s?\d+(?:\.\d+)?\s*\)/g, '')
  // Footnote references: "((Note 3))", "(note 2)", "(see note)".
  s = s.replace(/\s*\(+\s*(?:see\s+)?notes?(?:\s*\d+)?\s*\)+/gi, '')
  // A note that opens with a comma: "coriander (, finely chopped)" -> "coriander, finely chopped".
  for (let guard = 0; guard < 10; guard++) {
    const i = s.search(/\(\s*,/)
    if (i < 0) break
    s = dropParenPair(s, i)
  }
  // Doubled parens: "((2 large lemons))" -> "(2 large lemons)"; "((or 1 cube" -> "(or 1 cube".
  for (let guard = 0; guard < 10 && /\(\(([^()]*)\)\)/.test(s); guard++) s = s.replace(/\(\(([^()]*)\)\)/g, '($1)')
  s = s.replace(/\(\(/g, '(').replace(/\)\)(?=\s*$)/, ')')
  // Balance anything still open: "(or 1 cube crumbled" -> "(or 1 cube crumbled)".
  const open = (s.match(/\(/g) || []).length - (s.match(/\)/g) || []).length
  if (open > 0) s += ')'.repeat(open)
  s = s.replace(/\(\s*\)/g, '') // empty "()"
  s = s.replace(/\s+,/g, ',').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')')
  s = s.replace(/\*+(?=\s|$|,)/g, '') // footnote asterisks: "taco seasoning*"
  return s.replace(/\s+/g, ' ').replace(/[\s,;]+$/, '').trim()
}

// Headings and page furniture that importers hand back as a "step".
const STEP_HEADING = /^(instructions?|directions?|method|steps?|preparation|prep|how to make( it| this)?|to make|nutrition( facts| information| info)?|notes?|recipe notes|tips?|equipment|ingredients?)\s*:?$/i

export function isStepHeading(step) {
  const s = String(step ?? '').trim()
  if (!s) return false
  if (STEP_HEADING.test(s)) return true
  // "For the glaze:" / "Assembly:" -- short, ends with a colon, no sentence in it.
  return s.length <= 40 && /:\s*$/.test(s) && !/[.!?]/.test(s)
}

// One step's text: entities decoded, spaces collapsed, leading "1." / "Step 2:" removed.
export function cleanStep(step) {
  return decodeHtml(step)
    .replace(/[ \t]+/g, ' ')
    .replace(/^\s*(?:step\s*\d+\s*[:.)-]?|\d+\s*[.)]|\d+\s*:)\s+/i, '')
    .trim()
}

// qty 0 means "no amount" everywhere it came from (the import schema forces a
// number, so "salt, to taste" arrived as 0); a blank qty shows nothing instead of "0".
export function blankZeroQty(q) {
  if (q === '' || q == null) return ''
  const n = Number(q)
  return Number.isFinite(n) && n !== 0 ? n : ''
}

// Ingredient string -> {qty, unit, name}
const UNITS = ['cup', 'cups', 'c', 'tbsp', 'tbs', 'tbsps', 'tablespoon', 'tablespoons', 'tsp', 'tsps',
  'teaspoon', 'teaspoons', 'oz', 'ounce', 'ounces', 'lb', 'lbs', 'pound', 'pounds', 'g', 'gram', 'grams',
  'kg', 'kilogram', 'kilograms', 'ml', 'milliliter', 'milliliters', 'l', 'liter', 'liters', 'litre', 'litres',
  'pt', 'pint', 'pints', 'qt', 'quart', 'quarts', 'gal', 'gallon', 'gallons',
  'clove', 'cloves', 'pinch', 'pinches', 'dash', 'dashes', 'can', 'cans', 'jar', 'jars', 'slice', 'slices',
  'stick', 'sticks', 'package', 'packages', 'pkg', 'pkgs', 'bunch', 'bunches', 'sprig', 'sprigs', 'head', 'heads',
  'bottle', 'bottles', 'packet', 'packets', 'bag', 'bags', 'box', 'boxes', 'carton', 'cartons', 'container',
  'containers', 'tub', 'tubs', 'envelope', 'envelopes', 'pouch', 'pouches']

// Long unit words -> the short forms the rest of the app uses ("c." -> cup).
const UNIT_SHORT = {
  c: 'cup', cups: 'cup', tbs: 'tbsp', tbsps: 'tbsp', tablespoon: 'tbsp', tablespoons: 'tbsp',
  tsps: 'tsp', teaspoon: 'tsp', teaspoons: 'tsp', ounce: 'oz', ounces: 'oz', pound: 'lb', pounds: 'lb',
  lbs: 'lb', gram: 'g', grams: 'g', kilogram: 'kg', kilograms: 'kg', milliliter: 'ml', milliliters: 'ml',
  l: 'L', liter: 'L', liters: 'L', litre: 'L', litres: 'L', pint: 'pt', pints: 'pt', quart: 'qt',
  quarts: 'qt', gallon: 'gal', gallons: 'gal',
}

const FRACTION_MAP = { '½': 0.5, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 0.25, '¾': 0.75, '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875 }

const num = (t) => {
  if (/^\d+\/\d+$/.test(t)) { const [a, b] = t.split('/'); return Number(b) ? Number(a) / Number(b) : null }
  if (/^\d*\.?\d+$/.test(t)) return Number(t)
  return null
}

function unitAt(tokens, idx) {
  const two = `${tokens[idx] || ''} ${tokens[idx + 1] || ''}`.toLowerCase().replace(/\./g, '')
  if (/^(fl|fluid) (oz|ounce|ounces)$/.test(two)) return { unit: 'fl oz', used: 2 }
  const t = (tokens[idx] || '').toLowerCase().replace(/\.$/, '')
  if (t && UNITS.includes(t)) {
    return { unit: UNIT_SHORT[t] || t, used: 1 }
  }
  return null
}

// Raw parse, no row cleanup: liftAmountFromName uses this so cleanup never re-enters itself.
function parseIngredientLineRaw(line) {
  const original = cleanIngredientName(line)
  let s = original
  // "1½" -> "1 0.5", "½" -> "0.5"; every glyph, not just the first.
  for (const [glyph, val] of Object.entries(FRACTION_MAP)) s = s.split(glyph).join(` ${val} `)
  // A range "3-4" / "3 – 4" / "3 to 4": use the low end, keep the high end as a note.
  let upTo = ''
  s = s.replace(/^\s*(\d+(?:\.\d+)?(?:\s+\d+\/\d+)?)\s*(?:-|–|—|to)\s*(\d+(?:\.\d+)?)(?=\s|$)/i, (_, a, b) => { upTo = b; return a })
  const tokens = s.trim().split(/\s+/).filter(Boolean)
  let idx = 0
  let acc = 0
  let matched = false
  while (idx < tokens.length) {
    const n = num(tokens[idx])
    if (n == null) break
    acc += n
    matched = true
    idx++
  }
  const qty = matched ? Math.round(acc * 1000) / 1000 : ''
  let unit = ''
  const u = matched ? unitAt(tokens, idx) : null
  if (u) { unit = u.unit; idx += u.used }
  let name = cleanIngredientName(tokens.slice(idx).join(' '))
  if (upTo && name) name = `${name} (up to ${upTo})`
  // "1 (15 oz) can black beans" -> 15 oz black beans; notes in parens dropped.
  return { qty, unit, name: name || original }
}

export function parseIngredientLine(line) {
  return cleanIngredientRow(parseIngredientLineRaw(line))
}

// A row whose amount never got lifted out of its name ("0.5 cup plain Greek yogurt",
// "3-4 slices bacon", "c. whole milk"): parse the name again. Rows that already have
// a unit, or whose name doesn't start with an amount, come back unchanged.
export function liftAmountFromName(ing) {
  const qty = blankZeroQty(ing.qty)
  const unit = String(ing.unit ?? '').trim()
  const name = cleanIngredientName(ing.name)
  if (!unit && qty === '' && /^(\d|[½⅓⅔¼¾⅛⅜⅝⅞])/.test(name)) {
    const p = parseIngredientLineRaw(name)
    if (p.qty !== '' && p.name) return { ...ing, qty: p.qty, unit: p.unit, name: p.name }
  }
  // qty set, unit word left on the front of the name: 2 | '' | 'c. stuffing mix'.
  if (!unit && qty !== '') {
    // A leading package size ('15oz. can black beans') is handled by liftPackageSize.
    if (SIZE_LEAD.test(name)) return { ...ing, qty, unit, name }
    const tokens = name.split(/\s+/)
    const u = unitAt(tokens, 0)
    if (u && tokens.length > u.used) return { ...ing, qty, unit: u.unit, name: tokens.slice(u.used).join(' ') }
  }
  return { ...ing, qty, unit, name }
}

// ---- Package sizes and parenthetical notes (Mr. Roni, 2026-12-10 flag) ----
// "(16 oz) bottle Italian dressing (I used Newman's Own brand)" was saved as qty 1, no
// unit, the whole line as the name. A package size is the real amount: it becomes the
// qty and unit ("16 oz Italian dressing"), times the package count, so it scales and
// shops. Notes in parentheses are dropped from the name, except the recipe-part label
// "(for the dressing)", "(optional)", "(up to 4)" and a per-piece size on a count row.

const SIZE_NUM = '(\\d+(?:\\.\\d+)?|\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+)(?:\\s*(?:-|–|to)\\s*\\d+(?:\\.\\d+)?)?'
const SIZE_UNIT = '(fl\\.?\\s*oz|fluid\\s+ounces?|oz|ounces?|lbs?|pounds?|g|grams?|kg|ml|l|liters?|litres?)'
const CONTAINER = '(cans?|jars?|bottles?|packages?|pkgs?|packets?|bags?|box(?:es)?|cartons?|containers?|tubs?|envelopes?|pouch(?:es)?|blocks?)'
const CONTAINER_UNIT = new RegExp(`^${CONTAINER}\\.?$`, 'i')
// "(16 oz) bottle Italian dressing", "15oz. can black beans", "16-ounce package pasta".
const SIZE_LEAD = new RegExp(`^\\(?\\s*${SIZE_NUM}\\s*-?\\s*${SIZE_UNIT}\\.?\\s*\\)?(?:\\s+${CONTAINER}\\b\\.?)?\\s+(.+)$`, 'i')
// A size alone in parens anywhere in the name: "mini pepperoni (5 oz)".
const SIZE_PAREN = new RegExp(`\\s*\\(\\s*${SIZE_NUM}\\s*-?\\s*${SIZE_UNIT}\\.?\\s*(?:each\\s*)?\\)`, 'i')

function sizeNum(t) {
  const parts = t.trim().split(/\s+/)
  let n = 0
  for (const p of parts) { const v = num(p); if (v == null) return null; n += v }
  return n
}

function sizeUnit(u) {
  const t = u.toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ')
  if (/^(fl ?oz|fluid ounces?)$/.test(t)) return 'fl oz'
  if (/^(oz|ounces?)$/.test(t)) return 'oz'
  if (/^(lbs?|pounds?)$/.test(t)) return 'lb'
  if (/^(g|grams?)$/.test(t)) return 'g'
  if (t === 'kg') return 'kg'
  if (t === 'ml') return 'ml'
  return 'L'
}

const round3 = (n) => Math.round(n * 1000) / 1000

export function liftPackageSize(ing) {
  const qty = blankZeroQty(ing.qty)
  const unit = String(ing.unit ?? '').trim()
  const name = String(ing.name ?? '').trim()
  const isContainer = !unit || CONTAINER_UNIT.test(unit)
  if (!isContainer) return { ...ing, qty, unit, name }
  const count = qty === '' ? 1 : qty
  const lead = name.match(SIZE_LEAD)
  // A leading size counts with no unit ("1 | '' | (16 oz) bottle ...") or a container unit.
  if (lead) {
    const n = sizeNum(lead[1])
    if (n) return { ...ing, qty: round3(count * n), unit: sizeUnit(lead[2]), name: lead[4].trim() }
  }
  // A size in parens only counts as the package size when the row is a container
  // ("1 package mini pepperoni (5 oz)"); "2 chicken breasts (8 oz)" keeps its count.
  if (unit) {
    const m = name.match(SIZE_PAREN)
    if (m && !/each/i.test(m[0])) {
      const n = sizeNum(m[1])
      const rest = cleanIngredientName(name.replace(m[0], ' '))
      if (n && rest) return { ...ing, qty: round3(count * n), unit: sizeUnit(m[2]), name: rest }
    }
  }
  return { ...ing, qty, unit, name }
}

// Parenthetical notes that stay: recipe-part labels, optional, ranges, a piece size.
const KEEP_NOTE = new RegExp(`^(for\\b.*|optional|up to .*|${SIZE_NUM}\\s*-?\\s*${SIZE_UNIT}\\.?(\\s+each)?)$`, 'i')

// Top-level "( ... )" groups out of a name: kept, folded to ", word", or dropped.
export function dropNoteParens(name) {
  let s = String(name ?? '')
  let out = ''
  let i = 0
  while (i < s.length) {
    if (s[i] !== '(') { out += s[i++]; continue }
    let depth = 0
    let j = i
    for (; j < s.length; j++) {
      if (s[j] === '(') depth++
      else if (s[j] === ')' && --depth === 0) break
    }
    const inner = s.slice(i + 1, j).trim()
    if (KEEP_NOTE.test(inner)) out += `(${inner})`
    // A one-word descriptor ("(unsweetened)", "(strained)") reads as ", unsweetened".
    else if (/^[a-z][a-z-]*$/i.test(inner) && !/^(or|and|such|like|eg|ie)$/i.test(inner)) out = `${out.replace(/[\s,]+$/, '')}, ${inner.toLowerCase()} `
    else out += ' '
    i = j + 1
  }
  const cleaned = out.replace(/\s+/g, ' ').replace(/\s+,/g, ',').replace(/,\s*,/g, ',').replace(/^[\s,]+|[\s,;]+$/g, '').trim()
  return cleaned || s.trim()
}

// THE one cleanup every path runs on an ingredient row: import (server and JSON-LD),
// video/photo transcription, the editor on load AND save, and the saved-recipe repair.
export function cleanIngredientRow(ing) {
  const o = ing && typeof ing === 'object' ? ing : { name: String(ing ?? '') }
  const q = o.qty === '' || o.qty == null ? '' : Number(o.qty)
  const base = liftAmountFromName({
    ...o,
    qty: Number.isFinite(q) ? blankZeroQty(q) : '',
    unit: typeof o.unit === 'string' ? o.unit.trim() : '',
    name: cleanIngredientName(typeof o.name === 'string' ? o.name : String(o.name ?? '')),
  })
  const sized = liftPackageSize(base)
  return { ...sized, name: dropNoteParens(sized.name) }
}
