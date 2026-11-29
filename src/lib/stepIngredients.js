// Which ingredients a Cook Mode step calls for, by name: an ingredient matches when
// its name (minus anything after a comma or in brackets, e.g. "butter, softened")
// appears in the step's text as whole words (a plural s/es allowed), case-insensitive.
// If the full name doesn't appear, fall back to the name's last significant word
// (3+ letters) so "diced potatoes" still matches a step that just says "potatoes".
// There is no step-to-ingredient data model, so this is the whole link.
// Longer names claim their words first, so "flaky sea salt" in a step doesn't also
// count as "salt", and "brown sugar" doesn't also count as "sugar" -- and a shorter
// name's fallback can't run until every full name has had its turn.
// Returns indexes into `ingredients`, in recipe order.

function matchName(name) {
  return (name || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .split(',')[0]
    .replace(/\s+/g, ' ')
    .trim()
}

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Words that describe an ingredient rather than name it: never matched on their own.
const DESCRIPTORS = new Set(('fresh large small medium chopped diced minced sliced halved quartered ' +
  'ground whole dried boneless skinless bone unsalted salted extra virgin light dark kosher fine ' +
  'coarse sea raw cooked frozen canned baby white red green yellow black sweet hot cold warm room ' +
  'temperature packed softened melted grated shredded crushed peeled optional finely roughly thinly ' +
  'brown plus more for and the with into cup cups your choice such store bought cut pieces bite size ' +
  'style homemade leftover taste').split(' '))

// options.loose (the combined Cook plan only, 2026-11-23): its steps are the model's
// rewording ("Rub chicken", "Whisk in both sugars", "the vanilla"), so after the two
// passes above it also (a) gives a plural last word to every ingredient sharing it
// ("sugars" -> brown sugar AND white sugar) and (b) tries each other naming word of
// what's still unmatched ("bone-in chicken thighs" -> "chicken"). Single-recipe Cook
// Mode does not pass it, so its matches are unchanged.

// Shared head word written once for several modifiers: "brown and white sugar" means
// "brown sugar and white sugar", "black, white and pink pepper" likewise. Rewritten in the
// text (not appended) so the left-over bare head can't fall back onto an unrelated
// ingredient. Only when `w2 head` or `w1 head` is a real ingredient name and `w1` is not
// itself an ingredient's name or head word ("butter and brown sugar" stays as written).
function expandSharedHead(text, names) {
  const nameSet = new Set(names)
  const heads = new Set(names.map((n) => n.split(' ').pop()))
  const re = /(^|[^a-z0-9])([a-z]+)(?:\s*,\s*(?:and\s+|or\s+)?|\s+(?:and|or)\s+)(?!(?:and|or)\b)([a-z]+)\s+(?!(?:and|or)\b)([a-z]+)(?=$|[^a-z0-9])/
  for (let n = 0; n < 6; n++) {
    let changed = false
    text = text.replace(re, (m, lead, w1, w2, head) => {
      if (!heads.has(head) || heads.has(w1) || nameSet.has(w1)) return m
      if (!nameSet.has(`${w2} ${head}`) && !nameSet.has(`${w1} ${head}`)) return m
      changed = true
      return `${lead}${w1} ${head} and ${w2} ${head}`
    })
    if (!changed) break
  }
  return text
}

// How many words of a name say which kind it is (not DESCRIPTORS): "black pepper" 0,
// "cayenne pepper" 1. A bare "pepper" in a step means the plain one.
const qualifiers = (name) => name.split(/[^a-z]+/).slice(0, -1).filter((w) => w && !DESCRIPTORS.has(w)).length

export function stepIngredientIndexes(step, ingredients, options = {}) {
  const candidates = ingredients
    .map((ing, i) => ({ i, name: matchName(ing?.name) }))
    .filter((c) => c.name.length >= 3)
    .sort((a, b) => b.name.length - a.name.length)
  let text = expandSharedHead(` ${(step || '').toLowerCase()} `, candidates.map((c) => c.name))
  const hits = new Set()
  const claim = (re) => { text = text.replace(re, (m, lead) => lead + ' '.repeat(m.length - lead.length)) }
  // Pass 1: full names, longest first. Every full name gets its turn before any
  // last-word fallback, so "cayenne pepper"'s fallback ("pepper") can't eat the
  // "pepper" of "black pepper" when black pepper is named in full (2026-11-22).
  for (const c of candidates) {
    const re = new RegExp(`(^|[^a-z0-9])${escape(c.name)}(?:e?s)?(?=$|[^a-z0-9])`, 'g')
    if (!re.test(text)) continue
    hits.add(c.i)
    claim(re)
  }
  // Pass 2: last significant word, on what's left. Names sharing a last word ("black pepper",
  // "cayenne pepper") go plainest first, so a bare "pepper" is the plain one, not whichever
  // name is longer; groups otherwise stay longest name first.
  const groupAt = new Map()
  candidates.forEach((c, n) => { const w = c.name.split(' ').pop(); if (!groupAt.has(w)) groupAt.set(w, n) })
  const pass2 = candidates.map((c, n) => ({ c, n, g: groupAt.get(c.name.split(' ').pop()), q: qualifiers(c.name) }))
    .sort((a, b) => a.g - b.g || a.q - b.q || a.n - b.n).map((x) => x.c)
  for (const c of pass2) {
    if (hits.has(c.i)) continue
    const lastWord = c.name.split(' ').pop()
    if (lastWord.length < 3 || lastWord === c.name) continue
    const fallbackRe = new RegExp(`(^|[^a-z0-9])${escape(lastWord)}(?:e?s)?(?=$|[^a-z0-9])`, 'g')
    if (!fallbackRe.test(text)) continue
    hits.add(c.i)
    if (options.loose && new RegExp(`(^|[^a-z0-9])${escape(lastWord)}e?s(?=$|[^a-z0-9])`).test(text)) {
      for (const o of candidates) if (!hits.has(o.i) && o.name.split(' ').pop() === lastWord) hits.add(o.i)
    }
    claim(fallbackRe)
  }
  // Pass 3 (loose only): any other naming word, longest name first, on what's left.
  if (options.loose) {
    for (const c of candidates) {
      if (hits.has(c.i)) continue
      const words = c.name.split(/[^a-z]+/).filter((w) => w.length >= 3 && !DESCRIPTORS.has(w))
        .sort((a, b) => b.length - a.length)
      for (const w of words) {
        const re = new RegExp(`(^|[^a-z0-9])${escape(w)}(?:e?s)?(?=$|[^a-z0-9])`, 'g')
        if (!re.test(text)) continue
        hits.add(c.i)
        claim(re)
        break
      }
    }
  }
  return [...hits].sort((a, b) => a - b)
}
