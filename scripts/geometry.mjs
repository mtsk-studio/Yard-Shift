import { mkdirSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
mkdirSync('work', { recursive: true })
const host = await createServer({ server: { host: '127.0.0.1', port: 5784, hmr: false }, logLevel: 'error' })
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
    const { seatRig } = await import('/src/ground-contact.js')
    const { default: sides } = await import('/src/side-support.json')
    const out = []
    for (const m of yard.all) {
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
      for (const [keys, duration] of m.heel
        ? [
            ['QZ', 1],
            ['EXR', 2],
            ['ERU', 3],
            ['EI', 6],
            ['QF', 9],
            ['Z', 1],
          ]
        : m.pivot
          ? [
              ['ER', 2],
              ['WA', 2],
              ['AU', 1],
              ['DSQ', 3],
              ['F', 3],
              ['R', 4],
            ]
          : m.access
            ? [
                ['G', 2.3],
                ['E', 2],
                ['EU', 3],
                ['RE', 4],
                ['RX', 3],
                ['QI', 4],
                ['FQZ', 3],
              ]
            : m.kind === 'mixer'
              ? [
                  ['E', 3],
                  ['R', 2],
                  ['XF', 2],
                  ['F', 1],
                  ['Q', 3],
                  ['Z', 1],
                ]
              : [
                  ['Q', 3],
                  ['E', 2],
                  ['ER', 2],
                  ['UX', 2],
                  ['ZI', 2],
                  ['QF', 3],
                ]) {
        s.helper = false
        const k = Object.fromEntries([...keys].map((a) => ['Key' + a, 1]))
        for (let i = 0; i < duration * 120 && !s.done; i++) s.tick(1 / 120, k)
        scan(keys)
      }
      if (!m.pivot) {
        const original = root.position.clone(),
          rot = root.quaternion.clone()
        const { Vector3, Quaternion } = await import('/node_modules/three/build/three.module.js')
        data.ground = []
        s.tipDir = [1, 0]
        s.pivotDistance = s.balance.side
        for (const a of [0.09, 0.52, 1.21, 1.49, -sides[m.id][0], sides[m.id][1]]) {
          const angle = Math.abs(a),
            dir = Math.sign(a)
          const b = s.balance,
            taper = (b.side * (1 - b.rearRatio)) / (b.front + b.rear)
          const v = a < 0 || a === sides[m.id][1] ? taper : 0
          const n = Math.hypot(1, v)
          s.tipDir = [dir / n, v / n]
          s.pivotDistance = (b.side - b.front * v) / n
          s.tipAngle = angle
          root.quaternion.setFromAxisAngle(new Vector3(v / n, 0, -dir / n), angle)
          const pivot = new Vector3(dir / n, 0, v / n).multiplyScalar(s.pivotDistance)
          root.position.copy(pivot).sub(pivot.clone().applyQuaternion(root.quaternion))
          const rise = seatRig(root, s)
          root.updateMatrixWorld(true)
          let floor = Infinity
          root.traverseVisible((o) => {
            if (!o.isMesh) return
            const arr = o.geometry.attributes.position
            for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) {
              if (o.isInstancedMesh) {
                o.getMatrixAt(i, extra)
                mat.multiplyMatrices(o.matrixWorld, extra)
              } else mat.copy(o.matrixWorld)
              const e = mat.elements
              for (let j = 0; j < arr.count; j++)
                floor = Math.min(floor, e[1] * arr.getX(j) + e[5] * arr.getY(j) + e[9] * arr.getZ(j) + e[13])
            }
          })
          data.ground.push([a, rise, floor])
        }
        root.quaternion.copy(rot)
        root.position.copy(original)
        s.tipAngle = 0
      }
      out.push(data)
    }
    return out
  })
  await writeFile('work/v9-geometry.json', JSON.stringify(report, null, 2))
  for (const r of report)
    console.log(r.id, r.floor.toFixed(3), r.lowAt, r.part.slice(0, 50), r.top.toFixed(1), r.meshes)
  for (const r of report) if (r.invalid) console.log('INVALID', r.id, [...new Set(r.invalid)].slice(0, 4))
  assert.ok(report.every((r) => !r.invalid && r.meshes > 0 && Number.isFinite(r.top)))
  console.log('Ground test minimum', Math.min(...report.flatMap((r) => r.ground?.map((g) => g[2]) || [])))
  assert.ok(
    report.every((r) => r.id === 'harbour' || r.floor > -0.0005),
    'Unexplained ground penetration',
  )
  assert.ok(
    report.every((r) => !r.ground || r.ground.every((g) => g[2] > -0.0005)),
    'Overturned geometry below floor',
  )
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    report.length,
    'machines',
    report.reduce((n, r) => n + r.checks, 0),
    'poses',
    report.reduce((n, r) => n + r.matrices, 0),
    'transforms',
  )
} finally {
  await browser.close()
  await host.close()
}
