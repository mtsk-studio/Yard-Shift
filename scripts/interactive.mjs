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
  p.setDefaultTimeout(30000)
  const tap = async (sel) => p.locator(sel).tap()
  const snap = async (name) => p.screenshot({ path: 'work/' + name + '.jpg', quality: 94 })
  const ready = () => p.locator('#loading').waitFor({ state: 'hidden' })
  await p.context().setOffline(true)
  await p.goto(url)
  await ready()
  await tap('#pause')
  await tap('#prefs')
  for (let id of ['analogue', 'sound']) await tap('[data-opt="' + id + '"]')
  await tap('#back')
  const session = await p.context().newCDPSession(p)
  const move = async (prop = 0.72) => {
    const rect = await p.locator('#stick').boundingBox()
    const point = (pos) => ({
      x: rect.x + rect.width / 2,
      y: rect.y + rect.height * (0.5 - 0.375 * pos),
      id: 0,
    })
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point(0)] })
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point(prop)] })
    await p.waitForFunction(() => parseFloat(document.querySelector('.mainstat strong')?.textContent) > 0.25)
    const speed = await p.locator('.mainstat strong').innerText()
    await snap('touch-stick')
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await p.waitForFunction(() => document.querySelector('#stick i').style.transform === '')
    await p.waitForFunction(() => parseFloat(document.querySelector('.mainstat strong').textContent) === 0)
    console.log('Touch stick drive and release', speed, 'km/h to stop')
  }
  await move()
  for (const name of ['Dusk', 'Rain']) {
    await tap('#weather')
    assert.match(await p.locator('#weather').getAttribute('aria-label'), new RegExp(name))
  }
  for (const sel of ['#machine', '[data-tab="2"]', '[data-unit="granite"]', '[data-level="3"]'])
    await tap(sel)
  await ready()
  assert.match(await p.locator('#weather').getAttribute('aria-label'), /Rain/)
  assert.ok(await p.locator('#hint').isVisible())
  assert.match(await p.locator('#hint').textContent(), /Tap Horn/)
  await tap('#touch [data-key="KeyB"]')
  await p.waitForFunction(() => document.querySelector('#hint').textContent.includes('other vehicle'))
  await p.waitForTimeout(3000)
  await snap('crossing-new')
  console.log('Crossing red', await p.locator('#hint').textContent())
  await p.waitForFunction(() => !document.querySelector('#step').textContent.includes('Yield'))
  console.log(
    'Crossing green',
    await p.locator('#step').textContent(),
    await p.locator('#hint').textContent(),
  )
  await p.setViewportSize({ width: 360, height: 800 })
  await p.waitForTimeout(800)
  await snap('touch-portrait')
  const issues = await p.evaluate(() =>
    [...document.querySelectorAll('#touch button,#gauges,.cameras button')]
      .filter((b) => {
        if (!b.offsetWidth) return false
        const { x, y, width: w, height: h } = b.getBoundingClientRect()
        return (
          x < -0.5 ||
          x + w > innerWidth + 0.5 ||
          y + h > innerHeight + 0.5 ||
          !b.contains(document.elementFromPoint(x + w / 2, y + h / 2))
        )
      })
      .map((b) => b.outerHTML.slice(0, 90)),
  )
  assert.deepEqual(issues, [])
  assert.deepEqual(errors, [])
  console.log('PASS offline touch, weather, audio initialization, horn and traffic. No page errors.')
} catch (e) {
  await p.screenshot({ path: 'work/interactive-error.jpg' })
  console.log((await p.locator('body').innerText()).slice(0, 620))
  throw e
} finally {
  await b.close()
}
