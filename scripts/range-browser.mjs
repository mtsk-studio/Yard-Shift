import { mkdirSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
mkdirSync('work', { recursive: true })
const host = await createServer({
  server: { host: '127.0.0.1', port: process.argv[2] ? 5894 : 5893, hmr: false },
  logLevel: 'error',
})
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
  const p = await browser.newPage({ viewport: { width: 960, height: 576 } })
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

  await p.evaluate(() => {
    yard.opt.sound = false
    yard.close()
  })
  if (await p.evaluate(() => yard.s.helper)) await p.keyboard.press('6')
  const ids = await p.evaluate(() => yard.all.map((m) => m.id))
  const out = []

  for (const id of ids) {
    if (process.argv[2] && !process.argv.includes(id)) continue
    const data = await p.evaluate(async (id) => {
      const y = yard,
        m = y.all.find((o) => o.id === id)
      const { exercise } = await import('/scripts/stroke.js')
      const { rigScan } = await import('/scripts/rig-scan.js')
      await y.start(m, 0, { percent: m.kind === 'mixer' ? 100 : 12 })
      const { s, view: v } = y
      if (s.m !== m || s.helper) throw Error('Wrong session or helper on ' + id)
      const probe = rigScan(v.model.root)
      const shots = {}
      const send = (type, code) =>
        window.dispatchEvent(
          new KeyboardEvent(type, {
            code,
            key: code.startsWith('Key') ? code.slice(3).toLowerCase() : code,
            bubbles: true,
            cancelable: true,
          }),
        )

      function frame(name) {
        v.orbit = true
        v.yawOffset = m.pivot ? -0.75 : m.access ? -1.19 : m.heel && name === 'high' ? 0.63 : 1.19
        v.pitch = m.pivot ? 0.34 : 0.265
        v.zoom = m.pivot || m.access ? 1.14 : m.heel ? 1.23 : 1.065
        if (name === 'home') v.yawOffset = -v.yawOffset
        v.draw(0)
        shots[name] = v.renderer.domElement.toDataURL('image/webp', 0.825).split(',')[1]
      }
      const row = exercise(s, {
        down(codes) {
          codes.forEach((code) => send('keydown', code))
          for (const code of codes) if (!y.keys[code]) throw Error('Key ' + code + ' ' + id)
          return y.keys
        },
        up(codes) {
          codes.forEach((code) => send('keyup', code))
        },

        sample(tag) {
          v.pose(1 / 120)
          probe.scan(s, tag)
          if (tag === 'stowed') frame('home')
          const pick = m.heel
            ? 'height'
            : m.pivot
              ? m.rig === 'air'
                ? 'hoverRef'
                : m.minExt === m.maxExt
                  ? 'boom'
                  : 'extension'
              : m.kind === 'roller'
                ? 'vibration'
                : m.kind === 'mixer'
                  ? 'chuteYaw'
                  : 'lift'
          if ((tag === pick || tag === 'end') && !shots.high) frame('high')
        },
      })
      return { ...row, shots, rig: probe.finish() }
    }, id)
    for (const [name, bytes] of Object.entries(data.shots))
      await writeFile('work/v11-' + id + '-' + name + '.webp', Buffer.from(bytes, 'base64'))
    delete data.shots
    out.push(data)
    const bad = data.tests.filter((t) => !t.ok)
    console.log(
      id,
      data.tests.length,
      data.frames,
      data.rig.moving,
      data.rig.min.toFixed(4),
      data.rig.member,
      bad.length ? 'MISS ' + bad[0].prop + ' ' + bad[0].value + ' ' + bad[0].reason : 'OK',
    )
    await writeFile('work/v11-browser-' + (process.argv[2] || 'fleet') + '.json', JSON.stringify(out))
    assert.deepEqual(errors, [])
  }
  if (out.some((r) => r.tests.some((t) => !t.ok) || r.event)) process.exitCode = 1
} finally {
  await browser.close()
  await host.close()
}
