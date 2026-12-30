import { mkdirSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
mkdirSync('work', { recursive: true })
const host = await createServer({ server: { host: '127.0.0.1', port: 5789, hmr: false }, logLevel: 'error' })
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

  const ids = process.argv.slice(2)
  const targets = ids.length
    ? ids
    : await p.evaluate(() => yard.all.filter((m) => !['air', 'float'].includes(m.rig)).map((m) => m.id))
  for (const id of targets) {
    const [frames, details] = await p.evaluate(async (id) => {
      const y = yard,
        m = y.all.find((a) => a.id === id)
      await y.start(m, 0)
      const { s, view: v } = y,
        frames = {}
      function capture(tag) {
        v.draw(0)
        frames[tag] = v.renderer.domElement.toDataURL('image/jpeg', 0.919).split(',')[1]
      }
      capture('rest')
      const tick = (keys, d) => {
        for (let t = 0; t < 120 * d; t++)
          s.tick(1 / 120, Object.fromEntries(keys.split('').map((a) => ['Key' + a, 1])))
      }
      s.helper = true
      if (m.access) {
        s.z = 1.8
        s.updateTool()
        if (m.legs) tick('G', 2.6)
        tick('E', s.targetLift * s.physical.cycle)
        if (s.targetBend) tick('U', 1.54)
        if (m.scissor || m.boom) tick('R', 1.35)
      } else if (m.heel) {
        s.z = m.heel + 0.6
        s.updateFork()
        tick('E', m.id === 'pallet' ? 1.71 : 2.26)
      } else if (m.pivot) {
        tick('Q', 3)
        tick('', 1)
        tick('G', 0.1)
        tick('E', 3.4)
        tick('D', 0.7)
      } else if (m.kind === 'mixer') tick('E', 2.54)
      else if (m.kind === 'roller') tick('F', 1)
      else if (m.kind === 'tipper') {
        s.helper = false
        tick('E', 1.6)
      } else tick('E', 1.4)
      tick('', 0.4)
      v.resetCamera(0)
      v.orbit = true
      v.pitch = 0.248
      v.zoom = m.access ? 1.016 : m.pivot ? 0.935 : m.kind === 'excavator' ? 1.09 : 0.988
      v.yawOffset = m.kind === 'gantry' ? 0.482 : m.pivot ? 1.09 : 1.26
      capture('motion')
      v.resetCamera(m.access ? 5 : 4)
      v.zoom = m.pivot ? 1.11 : 1.05
      capture('detail')
      v.resetCamera(1)
      capture('inside')
      return [
        frames,
        [s.event?.title || 'ready', s.loaded, s.lift, s.tool?.y, v.renderer.info.render.triangles],
      ]
    }, id)
    console.log(id, JSON.stringify(details))
    for (const [key, data] of Object.entries(frames))
      await writeFile('work/v8-' + id + '-' + key + '.jpg', Buffer.from(data, 'base64'))
  }
  assert.deepEqual(errors, [])
  console.log('PASS', targets.length, 'machines')
} finally {
  await browser.close()
  await host.close()
}
