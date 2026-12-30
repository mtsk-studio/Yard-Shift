import { mkdirSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
mkdirSync('work', { recursive: true })
const host = await createServer({ server: { host: '127.0.0.1', port: 5781, hmr: false }, logLevel: 'error' })
await host.listen()
const browser = await chromium.launch({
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
  const p = await browser.newPage({ viewport: { width: 1440, height: 864 } })
  p.setDefaultTimeout(120000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(0, 300))
      errors.push(m.text().slice(0, 400))
    }
  })
  await p.goto(host.resolvedUrls.local[0])
  await p.waitForFunction(() => globalThis.yard?.s)
  await p.evaluate(() => document.fonts.ready)

  const shot = async (name) => {
    await p.waitForTimeout(125)
    await p.screenshot({ path: 'work/v8-' + name + '.jpg', quality: 94 })
  }
  for (const id of ['skyhook', 'harbour']) {
    console.log('Loading', id)
    await p.evaluate(async (id) => {
      const y = yard
      await y.start(
        y.all.find((m) => m.id === id),
        0,
      )
      y.view.draw(0)
      y.hud(y.view, performance.now(), true)
    }, id)
    await shot(id)
    for (const [n, i] of [
      ['side', 4],
      ['detail', 5],
      ['cab', 1],
      ['overhead', 2],
      ['station', 6],
    ]) {
      await p.evaluate((i) => {
        yard.view.resetCamera(i)
        yard.view.draw(0)
      }, i)
      await shot(id + '-' + n)
    }
    console.log(
      await p.evaluate(() => {
        const y = yard,
          { view, s } = y
        view.resetCamera(0)
        s.helper = true
        const tick = (dur, k) => {
          for (let i = 0; i < 120 * dur; i++) s.tick(1 / 120, k)
        }
        tick(2.6, { KeyQ: 1 })
        tick(1, {})
        tick(0.1, { KeyG: 1 })
        tick(s.m.rig === 'float' ? 7.4 : 5.1, { KeyE: 1 })
        tick(1, {})
        s.helper = false
        tick(0.86, { KeyD: 1 })
        view.draw(0)
        y.hud(view, performance.now(), true)
        return [
          s.m.id,
          s.loaded,
          s.hook,
          s.list,
          s.bank,
          view.renderer.info.render.calls,
          view.renderer.info.render.triangles,
        ]
      }),
    )
    await shot(id + '-lift')
    await p.evaluate(() => {
      const { view, s } = yard
      view.resetCamera(0)
      if (s.m.rig === 'air') {
        for (let i = 0; i < 170; i++) s.tick(1 / 120, { KeyW: 1, KeyR: 0.58 })
        view.zoom = 0.967
        view.yawOffset = -2.29
        view.pitch = 0.092
      } else {
        for (let i = 0; i < 365; i++) s.tick(1 / 120, { KeyD: 1 })
        view.zoom = 1.014
        view.pitch = 0.216
        view.yawOffset = -1.342
      }
      view.orbit = true
      view.draw(0)
      yard.hud(view, performance.now(), true)
    })
    await shot(id + '-working')
  }
  assert.deepEqual(errors, [])
  console.log('PASS both specialist sites')
} finally {
  await browser.close()
  await host.close()
}
