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
  await p.goto(url + '#skyhook')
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

  assert.match(await p.locator('#machine').innerText(), /Kite/i)
  await checkHelper(true)
  await tap('#helper')
  await checkHelper(false)
  await snap('v11-touch-kite')
  await hold('KeyW', 1160)
  await p.waitForFunction(
    () =>
      parseFloat(
        [...document.querySelectorAll('.stat')]
          .find((o) => o.textContent.toLowerCase().includes('altitude'))
          .querySelector('strong').textContent,
      ) > 14.7,
  )
  console.log('Kite offline touch climb', await stat('Altitude'))
  await tap('#aux')
  await hold('KeyI', 1000)
  if (!(await p.locator('#telemetry').isVisible())) await tap('#gauges')
  await p.locator('#telemetry').waitFor({ state: 'visible' })
  await p.waitForFunction(() => /Heading/i.test(document.querySelector('#telemetry').textContent))
  console.log(await p.locator('#telemetry').innerText())
  const info = await p.locator('#telemetry').boundingBox()
  assert.ok(info && info.y > 45 && info.x >= 0 && info.x + info.width <= 844)
  await snap('v11-touch-instruments')
  await tap('#gauges')
  await select(1, 'harbour')
  await snap('v11-touch-tide')
  await hold('KeyD', 1230)
  await tap('#gauges')
  await p.waitForFunction(() => /Trim/i.test(document.querySelector('#telemetry').textContent))
  console.log('Tide touch slew and instruments', await p.locator('#telemetry').innerText())
  await tap('#gauges')
  await tap('#weather')
  await snap('v11-touch-dusk')
  await p.setViewportSize({ width: 390, height: 844 })
  await p.waitForTimeout(430)
  await tap('#weather')
  await hold('KeyW', 850)
  await snap('v11-touch-rain')
  await p.goto(url + '#harbour')
  await p.reload()
  await ready()
  assert.match(await p.locator('#machine').innerText(), /Tide/i)
  await p.setViewportSize({ width: 1440, height: 864 })
  await p.keyboard.press('3')
  await p.waitForTimeout(550)
  await snap('v11-offline-bridge')
  await p.keyboard.press('c')
  await p.keyboard.press('c')
  await p.waitForTimeout(350)
  await snap('v11-offline-crane-cab')
  await tap('#sound')
  await p.keyboard.down('d')
  await p.waitForTimeout(850)
  await p.keyboard.up('d')
  await tap('#sound')
  assert.deepEqual(errors, [])
  console.log(
    'PASS both offline entry points, flight, yaw, slew, weather, camera, instruments and touch controls',
  )
} catch (e) {
  console.log(errorsOr(e))
  await p.screenshot({ path: 'work/v11-offline-error.jpg' })
  throw e
} finally {
  await b.close()
}
function errorsOr(e) {
  return String(e).slice(0, 650)
}
