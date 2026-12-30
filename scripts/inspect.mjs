import { mkdirSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
mkdirSync('work', { recursive: true })
const host = await createServer({ server: { host: '127.0.0.1', port: 5763, hmr: false }, logLevel: 'error' })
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
  for (let row = 0; row < 4; row++) {
    const [url, report] = await p.evaluate(async (row) => {
      const { view: v, all, start } = window.yard,
        src = v.renderer.domElement
      const tile = document.createElement('canvas')
      const w = 560,
        h = 353,
        dx = 16,
        dy = 14,
        col = 5,
        sw = dx + col * (w + dx),
        sh = 98 + (row === 3 ? 2 : 3) * (h + 68)
      tile.width = sw
      tile.height = sh
      const c = tile.getContext('2d')
      c.fillStyle = '#14191e'
      c.fillRect(0, 0, sw, sh)
      c.fillStyle = '#ffba24'
      c.font = '800 45px "Barlow Condensed",Arial'
      c.fillText('YARDSHIFT', dx, 61)
      c.fillStyle = '#f0f3f4'
      c.font = '650 35px "Inter Tight Variable",Arial'
      c.fillText(['Lift trucks', 'Cranes', 'Construction', 'Access lifts'][row], 321, 59)
      c.textAlign = 'right'
      c.font = '500 26px "IBM Plex Mono",monospace'
      c.fillStyle = '#a1acb2'
      c.fillText('FLEET   /   0' + (row + 1) + '      •      0.8.0', sw - dx, 57)
      c.textAlign = 'left'
      const report = []
      const members = [
        [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 31, 32, 33, 34],
        [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 35, 36, 37, 38],
        [20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30],
        [39, 40, 41, 42, 43, 44, 45, 46, 47],
      ][row]
      for (let i = 0; i < members.length; i++) {
        const index = members[i],
          m = all[index]
        await start(m, 0)
        const s = yard.s
        if (s.m !== m || document.querySelector('#cause')) throw Error('Load failure ' + m.id)
        const cx = dx + (i % 5) * (w + dx),
          cy = 91 + Math.floor(i / 5) * (h + 68)
        // Press the live controls while holding a consistent test camera.
        const drive = m.heel
          ? { KeyE: 1, KeyI: 1 }
          : m.pivot
            ? { KeyA: 1, KeyE: 1 }
            : m.kind === 'tipper'
              ? { KeyW: 1 }
              : m.kind === 'roller'
                ? { KeyF: 1 }
                : { KeyE: 1 }
        for (let j = 0; j < 123; j++) s.tick(1 / 120, drive)
        if (m.access) {
          s.lift = 0.52
          s.extension = 0.21
          s.elbow = 0.57
          s.leg = m.legs ? 1 : 0
          s.updateTool()
        }
        s.lights = true
        let mesh = 0,
          tris = 0
        v.model.root.traverse((o) => {
          if (!o.isMesh) return
          mesh++
          tris += ((o.geometry.index?.count || o.geometry.attributes.position.count) / 3) * (o.count || 1)
        })
        for (let mode = 4; mode <= 6; mode++) {
          v.resetCamera(mode)
          v.draw(0)
          if (!v.camera.matrixWorld.elements.every(Number.isFinite) || !v.renderer.info.render.calls)
            throw Error('Invalid camera ' + m.id)
        }
        const tower = m.kind === 'tower' || m.id === 'kestrel' || m.kind === 'gantry'
        v.resetCamera(tower ? 0 : 4)
        if (!tower) {
          v.az = m.heel
            ? i === 1 || i === 7 || i === 3
              ? 1.24
              : -0.08
            : m.pivot
              ? i === 2
                ? 0.12
                : 1.5
              : m.kind === 'tipper'
                ? 0.11
                : m.kind === 'excavator'
                  ? 0.47
                  : m.kind === 'loader'
                    ? -0.05
                    : 1.46
          v.el = 0.099
          v.zoom = m.heel
            ? i === 3
              ? 1.1
              : 1.15
            : m.pivot
              ? m.id === 'atlas' || m.id === 'meridian'
                ? 1.05
                : 1.29
              : m.kind === 'excavator'
                ? 1.05
                : m.kind === 'loader'
                  ? 1.05
                  : 1.12
        } else {
          v.zoom = 0.83
          v.pitch = 0.235
        }
        if (m.access || m.rig) {
          v.resetCamera(0)
          v.zoom = m.access ? .968 : 1
        }
        v.draw(0)
        c.drawImage(src, cx, cy, w, h)
        c.fillStyle = '#ffba24'
        c.font = '600 20px "IBM Plex Mono",monospace'
        c.fillText(String(index + 1).padStart(2, '0'), cx + 1, cy + h + 36)
        c.fillStyle = '#fff'
        c.font = '600 25px "Inter Tight Variable",Arial'
        c.fillText(m.name, cx + 45, cy + h + 36)
        if (index === 30) {
          const views = ['Cab', 'Overhead', 'Pour view', 'Chute detail']
          for (let k = 0; k < 4; k++) {
            v.resetCamera([1, 2, 3, 6][k])
            v.draw(0)
            const sx = cx + (k + 1) * (w + dx)
            c.drawImage(src, sx, cy, w, h)
            c.fillStyle = '#b5c1c9'
            c.font = '500 22px "Inter Tight Variable",Arial'
            c.fillText('Transit MX 8   /   ' + views[k], sx + 1, cy + h + 36)
          }
        }
        report.push({ id: m.id, meshes: mesh, triangles: Math.round(tris), detailViews: 3 })
      }
      return [tile.toDataURL('image/jpeg', 0.953), report]
    }, row)
    console.log(JSON.stringify(report))
    await writeFile('work/fleet-' + row + '.jpg', Buffer.from(url.split(',')[1], 'base64'))
  }
  assert.deepEqual(errors, [])
  console.log('All 144 close views rendered without page or console errors.')
} finally {
  await browser.close()
  await host.close()
}
