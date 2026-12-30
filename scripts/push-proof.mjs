import { mkdirSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
mkdirSync('work', { recursive: true })
const host = await createServer({ server: { host: '127.0.0.1', port: 5876, hmr: false }, logLevel: 'error' })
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

  const [data, results] = await p.evaluate(async () => {
    const can = document.createElement('canvas'),
      w = 662,
      h = 397,
      g = 17,
      ctx = can.getContext('2d')
    can.width = (w + g) * 3 + g
    can.height = 1156
    const yellow = '#ffb719',
      white = '#f6f8fa',
      pale = '#b4bfc5',
      black = '#12191e'
    ctx.fillStyle = black
    ctx.fillRect(0, 0, can.width, can.height)
    const label = (text, x, y, color = white, size = 26, mono = false, right = false) => {
      ctx.fillStyle = color
      ctx.font = mono
        ? '500 ' + size + 'px "IBM Plex Mono",monospace'
        : '650 ' + size + 'px "Inter Tight Variable",Arial'
      ctx.textAlign = right ? 'right' : 'left'
      ctx.fillText(text, x, y)
    }
    label('YARDSHIFT', g, 52, yellow, 37)
    label('TITAN T30   /   Pallet contact', 300, 52, white, 37)
    label('HELPER OFF    •    120 Hz    /    0.8.0', can.width - g, 48, pale, 23, true, true)
    const evidence = []
    for (const [row, height] of [
      [0, 0.3],
      [1, 1.0],
    ]) {
      const y = yard
      await y.start(
        y.all.find((m) => m.id === 'titan'),
        0,
      )
      const { s, view: v } = y
      s.helper = false
      s.height = height
      s.updateFork()
      const origin = s.source.z
      v.follow = () => {
        const c = v.camera
        c.position.set(6.68, 1.91, 0.46)
        c.fov = 41
        c.updateProjectionMatrix()
        c.lookAt(0, 1.13, 0.14)
        c.updateMatrixWorld()
      }
      const top = 135 + row * 519
      label(
        row ? '02     High contact     /     1.00 m' : '01     Low contact     /     0.30 m',
        g,
        top - 19,
        white,
        28,
      )
      label(
        row ? 'The load rotates away and settles on its side.' : 'The load slides forward on the skids.',
        can.width - g,
        top - 19,
        yellow,
        26,
        false,
        true,
      )
      let col = 0
      for (let i = 1; i <= 360; i++) {
        s.tick(1 / 120, { KeyW: 1 })
        if (![240, 298, 360].includes(i)) continue
        const left = g + (w + g) * col
        v.draw(0)
        ctx.drawImage(v.renderer.domElement, left, top, w, h)
        const angle = (-s.boxPitch * 180) / Math.PI
        evidence.push({
          height,
          seconds: i / 120,
          forward: origin - s.source.z,
          pitch: angle,
          speed: s.speed,
        })
        label(['Approach', 'In motion', 'Result'][col], left, top + h + 34, white, 25)
        label(
          (i / 120).toFixed(2) +
            ' s     ' +
            (origin - s.source.z).toFixed(2) +
            ' m     ' +
            angle.toFixed() +
            '°',
          left + w,
          top + h + 34,
          pale,
          21,
          true,
          true,
        )
        col++
      }
      if (!row && (Math.abs(s.boxPitch) > 0.01 || origin - s.source.z < 1)) throw Error('Slide')
      if (row && (s.boxPitch > -1.54 || origin - s.source.z < 0.4)) throw Error('Fall')
      delete v.follow
    }
    label(
      'Same drive input and load. Readings show time, forward displacement of the pallet and rotation away from the truck.',
      g,
      can.height - 20,
      pale,
      23,
    )
    return [can.toDataURL('image/jpeg', 0.949).split(',')[1], evidence]
  })
  console.log(JSON.stringify(results, null, 2))
  assert.deepEqual(errors, [])
  await writeFile('work/v8-push-proof.jpg', Buffer.from(data, 'base64'))
  console.log('PASS')
} finally {
  await browser.close()
  await host.close()
}
