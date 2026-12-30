import { chromium } from 'playwright'
import { createServer } from 'vite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
fs.mkdirSync('work', { recursive: true })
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
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.setDefaultTimeout(80000)
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.stack?.slice(0, 500))
  })
  page.on('console', (e) => {
    if (e.type() === 'error') {
      errors.push(e.text().slice(0, 400))
      console.log(e.text().slice(0, 400))
    }
  })
  await page.goto(host.resolvedUrls.local[0])
  await page.waitForFunction(() => window.yard?.s || document.querySelector('#cause'))
  assert.equal(await page.locator('#cause').count(), 0)
  const scenarios = [
    ['warehouse', 0, 0, 'day', 0, []],
    [
      'forks',
      1,
      4,
      'dusk',
      0,
      [
        ['KeyW', 8],
        ['Space', 0.4],
        ['KeyE', 0.64],
        ['Space', 2.8],
      ],
    ],
    [
      'traffic',
      20,
      3,
      'day',
      0,
      [
        ['KeyW', 1.57],
        ['Space', 2.84],
      ],
    ],
    [
      'excavation',
      26,
      3,
      'rain',
      0,
      [
        ['KeyQ', 1.55],
        ['KeyE', 2.75],
        ['KeyF', 2.23],
      ],
    ],
    [
      'rig',
      10,
      3,
      'dusk',
      0,
      [
        ['KeyQ', 2.2],
        ['Space', 1],
        ['KeyG', 0.15],
        ['KeyE', 2.2],
      ],
    ],
    ['tower', 17, 3, 'day', 0, []],
    ['hand', 25, 0, 'dusk', 4, [['KeyE', 1.35]]],
    ['loader', 23, 0, 'rain', 0, [['KeyW', 2.7]]],
    [
      'cab',
      21,
      3,
      'rain',
      1,
      [
        ['KeyW', 1.3],
        ['Space', 1.54],
      ],
    ],
    [
      'compactor',
      29,
      0,
      'day',
      0,
      [
        ['KeyF', 0.12],
        ['KeyW', 13.6, true],
      ],
    ],
    ['rack', 8, 0, 'day', 4, []],
    ['orion', 6, 0, 'day', 4, []],
  ]
  for (const [id, idx, level, weather, mode, keys] of scenarios) {
    const result = await page.evaluate(
      async ({ idx, level, weather, mode, keys }) => {
        const y = window.yard,
          v = y.view
        y.opt.weather = weather
        await y.start(y.all[idx], level)
        if (document.querySelector('#cause')) throw Error(document.querySelector('#cause').innerText)
        const s = y.s
        v.resetCamera(mode)
        for (const [code, sec, creep] of keys) {
          for (let n = 0; n < sec * 120; n++) {
            s.tick(1 / 120, { [code]: 1, ShiftLeft: creep ? 1 : 0 })
            if (!(n % 6)) v.groundFX.update(0.05)
          }
        }
        v.draw(0)
        y.hud(v, performance.now(), true)
        return [
          s.m.id,
          s.phase,
          s.traffic?.x,
          s.msg,
          v.renderer.info.render.calls,
          v.renderer.info.memory.geometries,
        ]
      },
      { idx, level, weather, mode, keys },
    )
    await page.waitForTimeout(155)
    await page.screenshot({ path: 'work/c3-' + id + '.jpg', quality: 94 })
    console.log(id, JSON.stringify(result))
  }
  assert.deepEqual(errors, [])
  console.log('All 12 environment captures passed')
} finally {
  await browser.close()
  await host.close()
}
