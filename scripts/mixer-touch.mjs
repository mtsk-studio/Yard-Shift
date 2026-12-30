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

  for (const sel of ['#machine', '[data-tab="2"]', '[data-unit="mixer"]', '[data-level="0"]']) await tap(sel)
  await ready()
  await tap('#pause')
  await tap('#labMenu')
  await tap('#excess')
  assert.match(await p.locator('#batch').textContent(), /29,760 kg/)
  await tap('#rated')
  assert.match(await p.locator('#batch').textContent(), /19,200 kg/)
  await tap('#applyLab')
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
  const step = (text) =>
    p.waitForFunction((text) => document.querySelector('#step').textContent.includes(text), text)
  console.log('Offline mixer lab loaded', await p.locator('#step').innerText())
  for (const key of 'EFRZ') assert.ok(await p.locator('#touch [data-key="Key' + key + '"]').isVisible(), key)
  await press('KeyS')
  await step('Extend')
  await p.waitForFunction(() => Number(document.querySelector('.mainstat strong').textContent) < 1.55)
  await release()
  await press('Space')
  await p.waitForFunction(() => Number(document.querySelector('.mainstat strong').textContent) === 0)
  await release()
  console.log('Reversed and stopped')
  await press('KeyE')
  await step('Reverse drum')
  await p.waitForTimeout(500)
  await release()
  await press('KeyX')
  await p.waitForTimeout(4700)
  await snap('v6-mixer-touch')
  await step('Stow')
  await release()
  await press('KeyQ')
  await p.locator('#retry').waitFor()
  await release()
  assert.match(await p.locator('h2').textContent(), /Test complete/)
  await tap('#review')
  await p.locator('#motion').waitFor()
  await p.locator('#motion button').first().tap()
  await p.locator('#motion input').fill('91')
  await p.waitForTimeout(240)
  await snap('v6-replay-touch')
  await p.locator('#motion button').last().tap()
  await p.locator('#retry').waitFor()
  assert.deepEqual(errors, [])
  console.log(
    'PASS 844x390 offline mixer, lab presets, rated delivery, touch replay and return. No external requests or page errors.',
  )
} catch (e) {
  console.log((await p.locator('body').innerText()).slice(0, 1100))
  await p.screenshot({ path: 'work/mix-issue.jpg' })
  throw e
} finally {
  await b.close()
}
