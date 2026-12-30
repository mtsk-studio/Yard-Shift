import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('work', { recursive: true })
const cfg = process.env.BROWSER_EXE
  ? {
      executablePath: process.env.BROWSER_EXE,
      args: [
        '--use-angle=d3d11',
        '--ignore-gpu-blocklist',
        '--enable-gpu',
        '--disable-features=Vulkan',
        '--disable-brave-update',
        '--no-first-run',
      ],
    }
  : { args: ['--enable-unsafe-swiftshader'] }
const b = await chromium.launch(cfg)
const uri = pathToFileURL(process.argv[2] || 'portable/Yardshift.html').href
const errors = []
async function open(mobile) {
  const p = await b.newPage({
    viewport: mobile ? { width: 844, height: 390 } : { width: 1440, height: 900 },
    hasTouch: mobile,
    isMobile: mobile,
    deviceScaleFactor: mobile ? 2 : 1,
  })
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e)
  })
  p.on('request', (r) => {
    if (r.url().startsWith('http')) errors.push('External ' + r.url())
  })
  p.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 200))
  })
  await p.context().setOffline(true)
  await p.goto(uri)
  await p.waitForFunction(
    () => document.querySelector('#loading').hidden || document.querySelector('#cause'),
    null,
    { timeout: 60000 },
  )
  assert.equal(await p.locator('#cause').count(), 0)
  await p.evaluate(() => document.fonts.ready)
  return p
}
async function shot(p, name) {
  await p.waitForTimeout(240)
  await p.screenshot({ path: 'work/' + name + '.jpg', quality: 93 })
}
try {
  const p = await open(false)
  console.log('Offline desktop launch passed')
  await shot(p, 'warehouse')
  const step = async (n) =>
    p.waitForFunction((n) => document.querySelector('#step').innerText.includes(n), n, { timeout: 15000 })
  const press = async (k, ms) => {
    await p.keyboard.down(k)
    await p.waitForTimeout(ms)
    await p.keyboard.up(k)
  }
  await p.keyboard.press('c')
  await shot(p, 'driver')
  await p.keyboard.press('c')
  await p.keyboard.press('c')
  await p.keyboard.press('c')
  await p.keyboard.down('w')
  await step('Lift the pallet')
  await p.keyboard.up('w')
  await p.waitForTimeout(230)
  await press('e', 600)
  await step('Deliver')
  await shot(p, 'lifted')
  await p.keyboard.down('w')
  await p.waitForFunction(() => document.querySelector('#hint').innerText.includes('Stop, level'), null, {
    timeout: 15000,
  })
  await p.keyboard.up('w')
  await press('Space', 430)
  await press('q', 890)
  await step('Withdraw')
  await press('s', 1800)
  await p.getByText('Drill complete', { exact: true }).first().waitFor({ state: 'attached' })
  await p.locator('#next').waitFor()
  await shot(p, 'complete')
  console.log('Keyboard TITAN delivery passed')
  await p.locator('#next').click()
  await p.locator('#loading').waitFor({ state: 'hidden' })
  await p.locator('#machine').click()
  for (const [tab, id] of [
    [0, 'forklifts'],
    [1, 'lifting'],
    [3, 'access-lifts'],
    [2, 'earthmoving'],
  ]) {
    await p.locator('[data-tab="' + tab + '"]').click()
    await p.waitForFunction(
      () =>
        Array.from(document.images).filter((i) => i.complete && i.naturalWidth > 0).length ===
        document.querySelectorAll('.vehicle').length,
    )
    await shot(p, id)
  }
  await p.locator('[data-unit="granite"]').click()
  await p.locator('#safety').click()
  for (const i of [1, 0, 1]) {
    await p.locator('[data-answer="' + i + '"]').click()
    await p.locator('#next').click()
  }
  await p.locator('[data-level="2"]').click()
  await p.locator('#loading').waitFor({ state: 'hidden' })
  await p.waitForFunction(() => document.querySelector('#notice').innerText.includes('Worker'))
  await press('Space', 2600)
  await shot(p, 'crossing')
  await p.keyboard.press('Escape')
  await p.locator('#resume').click()
  console.log('All thumbnails, safety quiz, crossing and pause passed')
  await p.locator('#machine').click()
  await p.locator('[data-tab="1"]').click()
  await p.locator('[data-unit="atlas"]').click()
  await p.locator('[data-level="0"]').click()
  await p.locator('#loading').waitFor({ state: 'hidden' })
  await shot(p, 'crane')
  await press('q', 1950)
  await p.waitForTimeout(880)
  await press('g', 100)
  await step('Hoist')
  await press('e', 1110)
  await step('Slew')
  await p.keyboard.down('d')
  await p.waitForFunction(() => /another [5678]°/.test(document.querySelector('#hint').innerText), null, {
    timeout: 9000,
  })
  await p.keyboard.up('d')
  await p.waitForTimeout(5700)
  await step('Land')
  await press('q', 1960)
  await p.waitForTimeout(1200)
  await press('g', 120)
  await p.locator('#next').waitFor({ timeout: 7000 })
  await shot(p, 'rigged')
  console.log('Keyboard Atlas slewing and delivery passed')
  await p.close()
  const mobile = await open(true)
  await shot(mobile, 'mobile')
  const cdp = await mobile.context().newCDPSession(mobile)
  async function touch(type, ...codes) {
    let touchPoints = []
    for (const [i, code] of codes.entries()) {
      const { x, y, width, height } = await mobile.locator('[data-key="' + code + '"]').boundingBox()
      touchPoints.push({ x: x + width / 2, y: y + height / 2, id: i })
    }
    await cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  }
  await touch('touchStart', 'KeyW', 'KeyE')
  await mobile.waitForTimeout(535)
  await shot(mobile, 'multitouch')
  assert.equal(await mobile.locator('#touch .pressed').count(), 2)
  const values = await mobile.locator('#gauges strong').allTextContents()
  assert.ok(parseFloat(values[0]) > 0.1 && parseFloat(values[1]) > 0.15, values.join(' / '))
  await touch('touchEnd')
  await mobile.waitForTimeout(650)
  assert.equal(await mobile.locator('#touch .pressed').count(), 0)
  await mobile.locator('#reset').tap()
  await mobile.locator('#restart').tap()
  await mobile.locator('#loading').waitFor({ state: 'hidden' })
  await mobile.setViewportSize({ width: 412, height: 865 })
  await shot(mobile, 'portrait')
  await mobile.locator('#machine').tap()
  await mobile.locator('[data-tab="2"]').tap()
  await mobile.locator('[data-unit="strata"]').tap()
  await mobile.locator('[data-level="0"]').tap()
  await mobile.locator('#loading').waitFor({ state: 'hidden' })
  await shot(mobile, 'excavator')
  console.log(
    'Offline mobile emulation, simultaneous drive + lift, release, reset, rotation and touch switching passed',
    values,
  )
  assert.deepEqual(errors, [])
  console.log('No external requests or page errors')
} finally {
  await b.close()
}
