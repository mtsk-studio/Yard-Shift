import { mkdirSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
mkdirSync('work', { recursive: true })
const host = await createServer({ server: { host: '127.0.0.1', port: 5785, hmr: false }, logLevel: 'error' })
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
  const p = await browser.newPage({ viewport: { width: 1000, height: 630 } })
  p.setDefaultTimeout(120000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 400))
  })
  await p.goto(host.resolvedUrls.local[0])
  await p.waitForFunction(() => globalThis.yard?.s)
  await p.evaluate(() => document.fonts.ready)

  const report = await p.evaluate(async () => {
    const { Matrix4 } = await import('/node_modules/three/build/three.module.js')
    const out = []
    for (const m of yard.all) {
      if (m.pivot) continue
      await yard.start(m, 0)
      const { s, view: v } = yard
      const root = v.model.root
      const data = {
        id: m.id,
        checks: 0,
        floor: 100,
        top: 0,
        w: 0,
        lowAt: '',
        part: '',
        meshes: 0,
        matrices: 0,
        poses: [],
      }
      const base = new Matrix4(),
        extra = new Matrix4(),
        mat = new Matrix4(),
        inverse = new Matrix4()
      const cols = [new Map(), new Map()]
      const b = s.balance,
        taper = (b.side * (1 - b.rearRatio)) / (b.front + b.rear),
        n = Math.hypot(1, taper)
      function scan(label) {
        v.model.update(s, 1 / 120)
        root.updateMatrixWorld(true)
        inverse.copy(root.matrixWorld).invert()
        let lo = Infinity,
          hi = -Infinity,
          name = '',
          leastX = Infinity,
          mostX = -Infinity
        root.traverseVisible((obj) => {
          if (!obj.isMesh || !obj.geometry.attributes.position) return
          const arr = obj.geometry.attributes.position
          if (!data.checks) data.meshes++
          base.multiplyMatrices(inverse, obj.matrixWorld)
          const count = obj.isInstancedMesh ? obj.count : 1
          for (let i = 0; i < count; i++) {
            if (obj.isInstancedMesh) {
              obj.getMatrixAt(i, extra)
              mat.multiplyMatrices(base, extra)
            } else mat.copy(base)
            const e = mat.elements
            if (!e.every(Number.isFinite)) {
              ;(data.invalid ??= []).push(obj.name + ' / ' + obj.parent?.name)
              continue
            }
            data.matrices++
            for (let j = 0; j < arr.count; j++) {
              const x = arr.getX(j),
                y = arr.getY(j),
                z = arr.getZ(j)
              const h = e[1] * x + e[5] * y + e[9] * z + e[13],
                u = e[0] * x + e[4] * y + e[8] * z + e[12]
              const f = e[2] * x + e[6] * y + e[10] * z + e[14]
              for (let side = 0; side < 2; side++) {
                const key = Math.round(h * 100)
                const d = ((side ? u : -u) + taper * f) / n
                const p = cols[side].get(key)
                if (!p || d > p.d) cols[side].set(key, { d, h })
              }
              if (h < lo) {
                lo = h
                name = obj.name + ' / ' + obj.parent?.name
              }
              hi = Math.max(hi, h)
              leastX = Math.min(leastX, u)
              mostX = Math.max(mostX, u)
            }
          }
        })
        if (lo < data.floor) {
          data.floor = lo
          data.lowAt = label
          data.part = name
        }
        data.top = Math.max(data.top, hi)
        data.w = Math.max(data.w, mostX - leastX)
        data.poses.push([label, +lo.toFixed(4), +hi.toFixed(3)])
        data.checks++
      }
      scan('start')

      // Find the minimum centre-of-gravity height on the side of the machine.
      // Taking the maximum projection measures clearance to a tangent floor.
      // A left and right profile preserve asymmetric fittings such as side cabs.
      const angles = cols.map((col) => {
        let best = Infinity,
          theta = 0
        for (let i = 0; i <= 280; i++) {
          const a = ((50 + i * 0.2) * Math.PI) / 180,
            c = Math.cos(a),
            r = Math.sin(a)
          let h = -Infinity
          for (const p of col.values()) h = Math.max(h, (p.d - (b.z * taper) / n) * r + (b.h - p.h) * c)
          if (h < best) {
            theta = a
            best = h
          }
        }
        return +theta.toFixed(5)
      })
      out.push([m.id, angles])
    }
    return out
  })
  assert.deepEqual(errors, [])
  assert.equal(report.length, 34)
  console.log(
    report.map(([id, p]) => id + ' ' + p.map((a) => ((a * 180) / Math.PI).toFixed(1)).join(' / ')).join('\n'),
  )
  await writeFile('work/side-support.json', JSON.stringify(Object.fromEntries(report), null, 2))
} finally {
  await browser.close()
  await host.close()
}
