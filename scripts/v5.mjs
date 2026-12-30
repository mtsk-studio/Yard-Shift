import { mkdirSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
mkdirSync('work', { recursive: true })
const host = await createServer({ server: { host: '127.0.0.1', port: 5788, hmr: false }, logLevel: 'error' })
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
  const p = await browser.newPage({ viewport: { width: 1280, height: 768 } })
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

  const shot = (name) => p.screenshot({ path: 'work/v6-' + name + '.jpg', quality: 91 })
  await shot('start')
  await p.locator('#helper').click()
  assert.equal(await p.evaluate(() => yard.s.helper), false)
  await p.evaluate(() => {
    const { s, view } = yard
    s.x = 0.465
    for (const [k, t] of [
      [{ KeyW: 1 }, 2.0],
      [{ Space: 1 }, 0.6],
      [{ KeyE: 1 }, 1.25],
    ])
      for (let i = 0; i < t * 120; i++) s.tick(1 / 120, k)
    view.draw(0)
    yard.hud(view, performance.now(), true)
  })
  console.log('Pallet', await p.evaluate(() => [yard.s.event?.title, yard.s.z, yard.s.boxRoll]))
  assert.equal(await p.evaluate(() => yard.s.event?.title), 'Pallet tipped')
  await shot('pallet')
  for (const seconds of [1, 8]) {
    const turn = await p.evaluate(async (seconds) => {
      await yard.start(yard.all[0], 5)
      const { s, view } = yard
      const run = (duration, keys, stop) => {
        for (let j = 0; j < 120 * duration && !s.done && !stop?.(); j++) s.tick(1 / 120, keys)
      }
      run(33, { KeyW: 1, ShiftLeft: 1 }, () => s.fork.z <= s.source.z + 0.235)
      run(1.2, { Space: 1 })
      run(seconds, { KeyE: 1 })
      run(2.8, { KeyW: 1 })
      const speed = s.speed
      run(2, { KeyW: 1, KeyD: 0.59 })
      view.draw(0)
      yard.hud(view, performance.now(), true)
      return { speed, height: s.height, outcome: s.event?.title || 'Upright', angle: s.tipAngle }
    }, seconds)
    console.log('Matched turn', turn)
    assert.equal(turn.outcome, seconds === 1 ? 'Upright' : 'Side rollover')
    await shot(seconds === 1 ? 'low-turn' : 'high-turn')
  }
  await p.evaluate(() => {
    const { s, view } = yard
    for (let i = 0; i < 134; i++) s.tick(1 / 120, {})
    view.draw(0)
    yard.hud(view, performance.now(), true)
  })
  await shot('rest')
  const runs = [
    ['titan', 0, 'collapse'],
    ['flt-orion', 0, 'orion'],
    ['titan', 6, 'flatbed'],
    ['compass', 5, 'depot'],
    ['atlas', 4, 'frame'],
    ['atlas', 0, 'outrigger'],
    ['strata', 4, 'mud'],
    ['bridge', 0, 'bridge'],
    ['tandem', 0, 'pair'],
    ['skyhook', 0, 'sky'],
    ['harbour', 0, 'port'],
    ['deck', 0, 'deck'],
    ['roughdeck', 0, 'rough'],
    ['joint', 0, 'joint'],
    ['lance', 0, 'boom'],
    ['service', 1, 'service'],
    ['arachne', 0, 'spider'],
    ['push', 0, 'push'],
    ['selfmast', 0, 'mast'],
    ['tow', 0, 'trailer'],
    ['picker', 0, 'picker'],
    ['aisle', 0, 'aisle'],
    ['pallet', 0, 'jack'],
  ]
  for (const [id, i, name] of runs) {
    const data = await p.evaluate(
      async ([id, i, name]) => {
        const y = yard,
          m = y.all.find((a) => a.id === id)
        await y.start(m, i)
        if (document.querySelector('#cause')) throw Error(document.body.innerText.slice(-300))
        const { view, s } = y
        if (name === 'collapse') {
          s.x = 0
          s.z = 8.85
          s.yaw = -Math.PI / 2
          for (let n = 0; n < 389 && !s.done; n++) s.tick(1 / 120, { KeyW: 1 })
          s.seenEvent = true
          view.orbit = true
          view.yawOffset = 1.05
          view.pitch = 0.48
          view.zoom = 1.72
        }
        if (m.access) {
          s.z = 1.8
          s.lift = s.targetLift
          s.elbow = s.targetBend
          s.leg = m.legs ? 1 : 0
          s.extension = s.targetReach
          s.slew = s.targetSlew
          s.updateTool()
        }
        if (name === 'outrigger') {
          for (let t = 0; t < 477; t++) s.tick(1 / 120, { KeyJ: 1 })
          if (s.jack > 0.29) throw Error('Jacks did not move')
          view.resetCamera(4)
        }
        if (name === 'orion') {
          view.resetCamera(6)
          view.az = -0.52
          view.zoom = 1.32
        }
        if (name === 'flatbed') {
          s.z = -6.25
          s.loaded = true
          s.fill = 1
          s.phase = 2
          s.height = 1.38
          s.updateFork()
        }
        view.draw(0)
        y.hud(view, performance.now(), true)
        return [m.name, s.event?.title, s.zone, view.renderer.info.render.calls]
      },
      [id, i, name],
    )
    console.log(...data)
    await shot(name)
  }
  await p.locator('#machine').click()
  await p.locator('[data-tab="3"]').click()
  await p.waitForFunction(() =>
    [...document.querySelectorAll('.vehicle img')].every((v) => v.complete && v.naturalWidth > 0),
  )
  await shot('catalog')
  assert.deepEqual(errors, [])
  console.log('PASS worksite and equipment browser captures')
} finally {
  await browser.close()
  await host.close()
}
