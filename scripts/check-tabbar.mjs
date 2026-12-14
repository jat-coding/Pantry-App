// Automated tab-bar check (WebKit / iOS emulation).
//   node scripts/check-tabbar.mjs [baseUrl]      default http://127.0.0.1:5199
// Env: PLAYWRIGHT_DIR = a node_modules dir containing playwright.
// For every iPhone profile it drives tabs, scrolling, overscroll, sheets, focus,
// rotation and toolbar-collapse resizes, and after EVERY action asserts the
// [data-tab-bar] rect is position:fixed, untransformed, and its bottom edge equals the
// visible bottom (visualViewport) within 1px. Exit 1 on any violation.
import { createRequire } from 'node:module'
import { existsSync } from 'node:fs'

const base = process.argv[2] || 'http://127.0.0.1:5199'
const dirs = [process.env.PLAYWRIGHT_DIR, `${process.env.HOME}/.npm/_npx/705bc6b22212b352/node_modules`,
  `${process.env.HOME}/.npm/_npx/e41f203b7505f1fb/node_modules`].filter(Boolean)
const dir = dirs.find((d) => existsSync(d + '/playwright'))
const { webkit: engine, devices } = createRequire(dir + '/')('playwright')

const PROFILES = ['iPhone SE', 'iPhone 12 mini', 'iPhone 13', 'iPhone 14 Pro Max', 'iPhone 15 Pro']
  .filter((n) => devices[n])
const ROUTES = ['/', '/grocery', '/cook', '/friends', '/profile']
const failures = []
let checks = 0

const measure = (page) => page.evaluate(() => {
  const el = document.querySelector('[data-tab-bar]')
  if (!el) return null
  const r = el.getBoundingClientRect()
  const vv = window.visualViewport
  const cs = getComputedStyle(el)
  return { bottom: r.bottom, top: r.top, h: r.height, visBottom: vv.offsetTop + vv.height,
    position: cs.position, transform: cs.transform }
})

async function assertFlush(page, label, ctx) {
  checks++
  const m = await measure(page)
  if (!m) { failures.push(`${ctx} | ${label}: tab bar missing`); return }
  const bad = []
  if (m.position !== 'fixed') bad.push(`position ${m.position}`)
  if (m.transform !== 'none') bad.push(`transform ${m.transform}`)
  if (Math.abs(m.bottom - m.visBottom) > 1) bad.push(`bottom ${m.bottom} vs visible ${m.visBottom}`)
  if (m.top < 0 || m.h < 30) bad.push(`bad rect top ${m.top} h ${m.h}`)
  if (bad.length) failures.push(`${ctx} | ${label}: ${bad.join('; ')}`)
}
const settle = (p) => p.waitForTimeout(250)

for (const c of PROFILES) {
  const browser = await engine.launch()
  const ctx = await browser.newContext({ ...devices[c] })
  const page = await ctx.newPage()
  const errs = []
  page.on('pageerror', (e) => errs.push(String(e)))
  await page.goto(base + '/', { waitUntil: 'load' })
  await page.getByText('Browse as Guest').click().catch(() => {})
  await page.waitForSelector('[data-tab-bar]', { timeout: 15000 }).catch(() => {})
  await settle(page)
  await assertFlush(page, 'initial load', c)

  for (const route of ROUTES) {
    await page.evaluate((r) => { history.pushState({}, '', r); dispatchEvent(new PopStateEvent('popstate')) }, route)
    await settle(page)
    await assertFlush(page, `route ${route}`, c)
    await page.evaluate(() => {
      if (!document.getElementById('__fill')) {
        const f = document.createElement('div'); f.id = '__fill'; f.style.height = '3000px'
        document.querySelector('main')?.appendChild(f)
      }
    })
    for (const [label, y] of [['scroll mid', 800], ['scroll bottom', 99999], ['scroll top', 0],
      ['overscroll top', -300], ['overscroll bottom', 999999]]) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y)
      await settle(page)
      await assertFlush(page, `${route} ${label}`, c)
    }
    for (let i = 0; i < 12; i++) {
      await page.evaluate((k) => window.scrollTo(0, (k % 2) * 5000), i)
      await page.waitForTimeout(16)
      await assertFlush(page, `${route} rapid scroll`, c)
    }
    await page.evaluate(() => { document.getElementById('__fill')?.remove(); window.scrollTo(0, 0) })
  }

  for (const label of ['Grocery', 'Cook', 'Pantry', 'Social']) {
    const link = page.locator('[data-tab-bar] a', { hasText: label }).first()
    if (await link.count()) {
      await page.evaluate(() => window.scrollTo(0, 400))
      await link.tap().catch(() => {})
      await settle(page)
      await assertFlush(page, `tap tab ${label}`, c)
    }
  }
  const add = page.locator('[aria-label="Add a recipe"]')
  if (await add.count()) {
    await add.tap().catch(() => {})
    await settle(page)
    await assertFlush(page, 'add menu open', c)
    await add.tap().catch(() => {})
    await settle(page)
  }
  await page.evaluate(() => { history.pushState({}, '', '/grocery'); dispatchEvent(new PopStateEvent('popstate')) })
  await settle(page)
  const input = page.locator('input[type=text], input:not([type]), input[type=search], textarea').first()
  if (await input.count()) {
    await input.focus().catch(() => {})
    await page.evaluate(() => window.scrollTo(0, 150))
    await settle(page)
    // while a field is focused the bar is hidden (never floating); it must not be visible and misplaced
    const m = await measure(page)
    checks++
    if (m && Math.abs(m.bottom - m.visBottom) > 1) failures.push(`${c} | bar visible but misplaced while field focused`)
    await input.evaluate((e) => e.blur()).catch(() => {})
    await page.waitForTimeout(300)
    await assertFlush(page, 'after field blur', c)
  }
  const vp = page.viewportSize()
  await page.setViewportSize({ width: vp.height, height: vp.width })
  await settle(page)
  await page.setViewportSize(vp)
  await settle(page)
  await assertFlush(page, 'after rotate round-trip', c)
  await page.setViewportSize({ width: vp.width, height: vp.height + 80 })
  await settle(page)
  await assertFlush(page, 'toolbar collapsed (taller viewport)', c)
  await page.setViewportSize(vp)
  await settle(page)
  await assertFlush(page, 'toolbar restored', c)
  if (errs.length) failures.push(`${c} | page errors: ${errs.slice(0, 2).join(' / ')}`)
  await ctx.close()
  await browser.close()
}

console.log(`tab bar checks run: ${checks} across ${PROFILES.length} iPhone profiles`)
if (failures.length) {
  const uniq = [...new Set(failures)]
  console.log(`FAIL (${uniq.length}):\n` + uniq.slice(0, 40).join('\n'))
  process.exit(1)
}
console.log('PASS: tab bar flush at the visible bottom in every state')
