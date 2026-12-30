import { mkdirSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
mkdirSync('work', { recursive: true })
const host = await createServer({
  server: { host: '127.0.0.1', port: process.argv[2] ? 5881 : 5879, hmr: false },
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
  const compare = process.env.INCIDENT_VIEWS
    ? JSON.parse(await readFile('work/v11-results.json', 'utf8')).records
    : null
  for (const id of ids) {
    if (process.argv[2] && !process.argv.includes(id)) continue
    const check = compare?.find((r) => r.id === id)
    const selected = check?.rows.filter(
      (q) => q.event && ['balance', 'overload', 'corner'].includes(q.type) && check.group !== 1,
    )
    if (compare && !selected.length) continue
    const data = await p.evaluate(
      async ({ id, pick }) => {
        const y = yard,
          m = y.all.find((o) => o.id === id)
        const { cycle, lab, trials } = await import('/scripts/cycles.js')
        const { rigScan } = await import('/scripts/rig-scan.js')
        const T = await import('/node_modules/three/build/three.module.js')
        let probe,
          frames = {},
          rows = []
        const send = (type, code) =>
          window.dispatchEvent(
            new KeyboardEvent(type, {
              code,
              key: code.startsWith('Key') ? code.slice(3).toLowerCase() : code,
              bubbles: true,
              cancelable: true,
            }),
          )
        for (const type of pick || trials(m)) {
          await y.start(m, 0, lab(m, type))
          const { s, view: v } = y
          if (s.m !== m || s.helper) throw Error('Wrong session or helper on ' + id)
          probe ??= rigScan(v.model.root)
          let fixture
          function frame() {
            v.yawOffset = s.event ? v.yawOffset : m.pivot ? -0.65 : 1.03
            if (!s.event) {
              v.orbit = true
              v.pitch = 0.38
            }
            if (s.rackFailure) {
              v.pitch = 0.59
              v.yawOffset = Math.atan2(-s.x, 1.4) - s.yaw
              v.zoom = 0.87
            }
            v.draw(0)
            frames[type] = v.renderer.domElement.toDataURL('image/webp', 0.84).split(',')[1]
          }
          const row = cycle(s, type, {
            down(codes) {
              codes.forEach((code) => send('keydown', code))
              for (const code of codes) if (!y.keys[code]) throw Error('Key ' + code + ' ' + id)
              return y.keys
            },
            up(codes) {
              codes.forEach((code) => send('keyup', code))
            },
            fixture(w) {
              fixture = w
              const b = new T.Mesh(
                new T.BoxGeometry(w.w, w.h, w.d),
                new T.MeshStandardMaterial({ color: 0xb2592b }),
              )
              b.position.set(w.x, w.h * 0.5, w.z)
              b.castShadow = true
              b.receiveShadow = true
              v.props.root.add(b)
            },
            sample(tag) {
              v.pose(0)
              if (!pick) probe.scan(s, type + ' ' + s.time.toFixed(2) + ' ' + tag, fixture)
            },
            mark() {
              if (type === 'fast' || type === 'delivery' || type === 'push') frame()
            },
            end() {
              if (type === 'overload' || type === 'balance' || type === 'corner') frame()
            },
          })
          rows.push(row)
        }
        return {
          id,
          name: m.name,
          kind: m.kind,
          rig: m.rig,
          capacity: m.capacity,
          rows,
          frames,
          ...probe.finish(),
        }
      },
      { id, pick: selected?.map((q) => q.type) },
    )
    if (selected)
      for (const q of data.rows) {
        const old = selected.find((t) => t.type === q.type)
        assert.equal(q.event, old.event)
        assert.equal(q.endAngle, old.endAngle)
        assert.deepEqual(q.trace, old.trace)
      }
    for (const [name, bytes] of Object.entries(data.frames))
      await writeFile('work/v11-' + id + '-' + name + '.webp', Buffer.from(bytes, 'base64'))
    if (selected) {
      console.log(id, data.rows.length, 'replayed')
      assert.deepEqual(errors, [])
      continue
    }
    delete data.frames
    out.push(data)
    const [d, l, f, o, b, t, c] = data.rows
    console.log(
      id,
      d.done && !d.event ? 'OK' : d.event || 'FAIL',
      l.contact?.name,
      l.hitSpeed.toFixed(2),
      f.hitSpeed.toFixed(2),
      o.event || o.issues?.[0]?.slice(0, 10),
      b.event || 'steady',
      c?.carry,
      c?.event,
      'floor',
      Math.round(data.min * 1000),
      'wall',
      Math.round(data.front * 1000),
      data.moving,
    )
    await writeFile('work/v11-' + (process.argv[2] || 'runs') + '.json', JSON.stringify(out))
    assert.deepEqual(errors, [])
  }
  if (!compare) assert.equal(out.length, process.argv[2] ? process.argv.length - 2 : 48)
} finally {
  await browser.close()
  await host.close()
}
