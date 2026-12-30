import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
mkdirSync('work', { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 5784, hmr: false },
  logLevel: 'error',
})
await server.listen()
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
const p = await b.newPage({ viewport: { width: 1366, height: 820 } })
const errors = []
p.setDefaultTimeout(80000)
p.on('pageerror', (e) => {
  errors.push(e.message)
  console.log(e.stack?.slice(0, 600))
})
p.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text().slice(0, 230))
})
const snap = (name) => p.screenshot({ path: 'work/v6-lab-' + name + '.jpg', quality: 94 })
const ready = async () => {
  await p.waitForFunction(() => document.querySelector('#loading').hidden || document.querySelector('#cause'))
  assert.ok(!(await p.locator('#cause').count()))
}
const click = (sel) => p.locator(sel).click()
const step = (actions) =>
  p.evaluate((actions) => {
    const y = window.yard,
      s = y.s
    for (const [k, t] of actions) for (let i = 0; i < t * 120; i++) s.tick(1 / 120, k)
    y.view.draw(0)
    y.hud(y.view, performance.now(), true)
    return {
      event: s.event?.title,
      phase: s.phase,
      id: s.m.id,
      speed: s.speed,
      angle: s.tipAngle,
      load: s.mass,
      weight: s.payload,
      poured: s.poured,
      rpm: s.rpm,
      fill: s.fill,
      usage: s.usage,
      margin: s.stability,
      contacts: s.contacts,
      z: s.z,
    }
  }, actions)
try {
  await p.goto(server.resolvedUrls.local[0])
  await p.waitForFunction(() => window.yard?.s)
  await snap('warehouse')
  await click('#lab')
  await click('#excess')
  await snap('lab')
  await click('#applyLab')
  await ready()
  await step([
    [{ KeyW: 1 }, 9],
    [{ Space: 1 }, 0.7],
  ])
  const loss = await step([[{ KeyE: 1 }, 1.2]])
  console.log('TITAN', loss)
  assert.equal(loss.event, 'Overbalance')
  await snap('overbalance')
  await p.locator('#retry').waitFor()
  await snap('incident')
  await click('#review')
  await p.locator('#motion').waitFor()
  await p.locator('#motion button').first().click()
  await p.locator('#motion input').fill('75')
  await p.waitForTimeout(250)
  await snap('motion')
  await p.locator('#motion button').last().click()
  await p.locator('#normal').waitFor()
  assert.equal(await p.evaluate(() => yard.s.event?.title), 'Overbalance')
  console.log('Motion review, scrub and return passed')
  await click('#normal')
  await ready()
  assert.ok(await p.evaluate(() => !yard.s.lab && !yard.s.event))
  await click('#machine')
  await click('[data-tab="2"]')
  assert.equal(await p.locator('.vehicle').count(), 11)
  await click('[data-unit="mixer"]')
  await click('[data-level="0"]')
  await ready()
  await snap('mixer')
  await p.keyboard.down('s')
  await p.waitForFunction(() => window.yard.s.z < 0.39, null, { timeout: 45000 })
  await p.keyboard.up('s')
  await p.keyboard.down('Space')
  await p.waitForTimeout(620)
  await p.keyboard.up('Space')
  await p.keyboard.down('e')
  await p.waitForFunction(() => yard.s.lift > 0.98)
  await p.keyboard.up('e')
  await p.keyboard.press('c')
  await snap('mixer-cab')
  await p.keyboard.press('c')
  await p.keyboard.press('c')
  await p.keyboard.down('x')
  await p.waitForFunction(() => yard.s.poured > 0.6, null, { timeout: 18000 })
  await snap('pour')
  console.log('Mid-pour', await step([]))
  await p.waitForFunction(() => !yard.s.loaded)
  await p.keyboard.up('x')
  await p.keyboard.down('q')
  await p.locator('#next').waitFor({ timeout: 15000 })
  await p.keyboard.up('q')
  await snap('pour-done')
  console.log('Mixer keyboard delivery complete')
  await p.evaluate(async () => {
    await yard.start(yard.all[0], 0, { percent: 42, slope: 0, bias: 0, support: 100, obstacle: true })
  })
  const collision = await step([
    [{ KeyW: 1 }, 9],
    [{ Space: 1 }, 1],
    [{ KeyE: 1 }, 0.68],
    [{ KeyW: 1 }, 3.6],
  ])
  console.log('Pallet impact', collision)
  assert.ok(collision.contacts > 0)
  await snap('contact')
  await p.evaluate(async () => {
    await yard.start(yard.all[10], 0, { percent: 130, support: 44, slope: 0, bias: 0 })
  })
  await step([
    [{ KeyQ: 1 }, 3],
    [{}, 1.5],
    [{ KeyG: 1 }, 0.15],
  ])
  const rig = await step([[{ KeyE: 1 }, 1.75]])
  console.log('Crane', rig)
  assert.ok(rig.event)
  await snap('crane-tilt')
  await p.evaluate(async () => {
    await yard.start(yard.all[20], 0, { percent: 140, slope: 29, bias: 0.82, support: 100 })
  })
  const side = await step([[{ Space: 1 }, 2.95]])
  console.log('Truck', side)
  assert.equal(side.event, 'Side rollover')
  await snap('rollover')
  assert.deepEqual(errors, [])
  console.log('Load lab, mixer and incident views passed')
} catch (e) {
  await snap('fail')
  console.log(await step([]).catch(() => null))
  throw e
} finally {
  await b.close()
  await server.close()
}
