import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
mkdirSync('work', { recursive: true })
const url = pathToFileURL(process.argv[2] || 'portable/Yardshift.html').href
const b = await chromium.launch({
  executablePath: process.env.BROWSER_EXE || undefined,
  args: process.env.BROWSER_EXE
    ? [
        '--use-angle=d3d11',
        '--ignore-gpu-blocklist',
        '--enable-gpu',
        '--disable-features=Vulkan',
        '--disable-brave-update',
        '--no-first-run',
      ]
    : ['--enable-unsafe-swiftshader'],
})
const p = await b.newPage({
  viewport: { width: 844, height: 390 },
  hasTouch: true,
  isMobile: true,
  deviceScaleFactor: 1,
})
try {
  const errors = []
  p.on('pageerror', (err) => {
    console.log(err.stack?.slice(0, 400))
    errors.push(err.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300))
  })
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  p.setDefaultTimeout(75000)
  const tap = async (sel) => p.locator(sel).tap()
  const snap = async (name) => p.screenshot({ path: 'work/' + name + '.jpg', quality: 94 })
  const ready = () => p.locator('#loading').waitFor({ state: 'hidden' })
  await p.context().setOffline(true)
  await p.goto(url)
  await ready()

  const session = await p.context().newCDPSession(p)
  const press = async (key) => {
    const selector = '#touch [data-key="' + key + '"]'
    const point = await p.locator(selector).evaluate((b) => {
      const r = b.getBoundingClientRect(),
        x = r.left + r.width / 2,
        y = r.top + r.height / 2
      return b.contains(document.elementFromPoint(x, y)) ? { x, y, id: 1 } : null
    })
    assert.ok(point, 'unreachable control ' + key)
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
  }
  const release = () => session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })

  const hold = async (key, ms) => {
    await press(key)
    await p.waitForTimeout(ms)
    await release()
    await p.waitForTimeout(400)
  }
  const checkHelper = async (val) =>
    p.waitForFunction(
      (v) => document.querySelector('#helper').getAttribute('aria-pressed') === String(v),
      val,
      { timeout: 7500 },
    )
  const stat = async (name) =>
    p.locator('.stat').filter({ hasText: name }).locator('strong').first().textContent()
  const select = async (tab, id, route = '[data-level="0"]') => {
    for (const sel of ['#machine', '[data-tab="' + tab + '"]', '[data-unit="' + id + '"]', route])
      await tap(sel)
    await ready()
    await p.waitForTimeout(600)
  }
  await checkHelper(true)
  await tap('#helper')
  await checkHelper(false)
  await tap('#machine')
  for (const [tab, n] of [14, 14, 11, 9].entries()) {
    await tap('[data-tab="' + tab + '"]')
    await p.waitForFunction(
      (n) =>
        document.querySelectorAll('.vehicle img').length === n &&
        [...document.querySelectorAll('.vehicle img')].every((v) => v.complete && v.naturalWidth > 0),
      n,
      { timeout: 8000 },
    )
  }
  console.log('All 48 offline thumbnails loaded')
  await tap('[data-unit="arachne"]')
  await tap('[data-level="0"]')
  await ready()
  await checkHelper(false)
  await tap('#aux')
  await hold('KeyG', 300)
  await hold('KeyU', 1500)
  await tap('#aux')
  await hold('KeyE', 2100)
  console.log('Spider lift', await stat('Lift'), await p.locator('#gauges').innerText())
  assert.ok(parseFloat(await stat('Lift')) > 1)
  await snap('v11-spider-mobile')
  await p.setViewportSize({ width: 360, height: 800 })
  await select(1, 'tandem')
  await checkHelper(false)
  await tap('#aux')
  await hold('KeyU', 850)
  console.log('Second hoist trim', await stat('Trim'))
  assert.ok(parseFloat(await stat('Trim')) > 0.01)
  await snap('v11-tandem-mobile')
  await tap('#helper')
  await checkHelper(true)
  await p.setViewportSize({ width: 844, height: 390 })
  await tap('#helper')
  await checkHelper(false)
  await select(1, 'atlas')
  await tap('#aux')
  await hold('KeyJ', 460)
  await tap('#gauges')
  await p.waitForFunction(() => document.querySelector('#telemetry').innerText.includes('Moving'), null, {
    timeout: 4000,
  })
  console.log('Mobile crane stabiliser command and live pressure panel passed')
  await snap('v11-jacks-mobile')
  await tap('#gauges')
  await tap('#helper')
  await checkHelper(true)
  await p.setViewportSize({ width: 360, height: 800 })
  await select(0, 'titan', '[data-route="6"]')
  await checkHelper(true)
  console.log('Dispatch', await p.locator('#step').innerText())
  await snap('v11-dispatch-mobile')
  assert.deepEqual(errors, [])
  console.log('PASS offline touch operation in landscape and portrait')
} catch (e) {
  await p.screenshot({ path: 'work/v11-touch-fail.jpg' })
  throw e
} finally {
  await b.close()
}
