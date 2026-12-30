import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
mkdirSync('work', { recursive: true })
const uri = pathToFileURL(process.argv[2] || 'portable/Yardshift.html').href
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
try {
  const errors = []
  for (const touch of [true, false]) {
    const p = await b.newPage({
      viewport: touch ? { width: 390, height: 844 } : { width: 1366, height: 768 },
      hasTouch: touch,
      isMobile: touch,
      deviceScaleFactor: 1,
    })
    p.setDefaultTimeout(75000)
    p.on('pageerror', (e) => errors.push(String(e)))
    p.on('console', (v) => {
      if (v.type() === 'error') errors.push(v.text().slice(0, 400))
    })
    p.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url())
    })
    await p.context().setOffline(true)
    await p.goto(uri)
    const click = async (sel) => (touch ? p.locator(sel).tap() : p.locator(sel).click())
    const choose = async (n, id) => {
      await p.locator('#loading').waitFor({ state: 'hidden' })
      await click('#machine')
      await click('[data-tab="' + n + '"]')
      await click('[data-unit="' + id + '"]')
      await click('[data-level="0"]')
      await p.locator('#loading').waitFor({ state: 'hidden' })
    }
    const shoot = async (name) => {
      await p.waitForTimeout(410)
      await p.screenshot({ path: 'work/' + name + '.jpg', quality: 93 })
    }
    const checkPads = async () => {
      const issues = await p.evaluate(() => {
        const fails = []
        for (const b of document.querySelectorAll('#touch button,#gauges,.cameras button')) {
          if (!b.offsetWidth) continue
          const { x, y, width: w, height: h } = b.getBoundingClientRect()
          if (
            x < -0.5 ||
            x + w > innerWidth + 0.5 ||
            y + h > innerHeight + 0.5 ||
            !b.contains(document.elementFromPoint(x + w / 2, y + h / 2))
          )
            fails.push(b.outerHTML.slice(0, 66))
        }
        return fails
      })
      assert.deepEqual(issues, [])
    }
    await choose(0, 'flt-vector')
    if (touch) {
      const session = await p.context().newCDPSession(p)
      const hold = async (key) => {
        const box = await p.locator('[data-key="Key' + key + '"]').boundingBox()
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2, id: 0 }],
        })
        await p.waitForTimeout(560)
        await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
        await p.waitForTimeout(450)
      }
      await checkPads()
      await click('#aux')
      await checkPads()
      await hold('I')
      await hold('Y')
      await click('[data-key="KeyK"]')
      await click('[data-key="KeyN"]')
      await shoot('touch-aux')
      const rows = await p.locator('#telemetry b').allTextContents()
      console.log('Touch shift, spacing and parking', rows)
      assert.ok(parseFloat(rows[2]) > 3 && parseFloat(rows[3]) < 557 && rows[1] === 'Park')
      assert.ok((await p.locator('#telemetry').innerText()).includes('Lights on'))
      await click('#aux')
      await p.setViewportSize({ width: 844, height: 390 })
      await choose(2, 'strata')
      await click('#aux')
      await hold('U')
      await checkPads()
      assert.ok(parseFloat((await p.locator('#telemetry b').allTextContents())[4]) < 0)
      await shoot('stick-aux')
      await choose(2, 'stride')
      await click('#aux')
      await click('[data-key="KeyJ"]')
      await click('#aux')
      await click('[data-key="KeyF"]')
      await p.waitForTimeout(400)
      assert.ok((await p.locator('#gauges').innerText()).includes('High'))
      console.log('Touch stick, amplitude and vibration passed')
    } else {
      await p.keyboard.press('1')
      await shoot('vector-detail')
      await p.keyboard.press('2')
      await p.waitForTimeout(450)
      assert.equal(await p.locator('#camera span').innerText(), 'Cab detail')
      await p.keyboard.press('3')
      await shoot('fork-detail')
      await choose(1, 'brutus')
      await p.keyboard.press('3')
      await shoot('block-detail')
      await choose(2, 'terra')
      await p.keyboard.press('c')
      await p.keyboard.press('n')
      await p.keyboard.press('t')
      await shoot('truck-interior')
      assert.ok(await p.locator('#rearscreen').isVisible())
      await p.keyboard.press('c')
      await p.waitForTimeout(200)
      assert.ok(!(await p.locator('#rearscreen').isVisible()))
      console.log('Inspection cameras, lamp, gauges and rear monitor passed')
    }
    await p.close()
  }
  assert.deepEqual(errors, [])
  console.log('No external requests, page or console errors')
} finally {
  await b.close()
}
