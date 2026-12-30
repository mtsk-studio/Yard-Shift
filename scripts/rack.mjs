import { mkdirSync } from 'node:fs'
mkdirSync('work', { recursive: true })
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
const serve = await createServer({ server: { port: 5650, host: '127.0.0.1', hmr: false }, logLevel: 'error' })
await serve.listen()
const b = await chromium.launch({
  executablePath: process.env.BROWSER_EXE || undefined,
  args: !process.env.BROWSER_EXE
    ? ['--enable-unsafe-swiftshader']
    : [
        '--use-angle=d3d11',
        '--ignore-gpu-blocklist',
        '--enable-gpu',
        '--disable-features=Vulkan',
        '--disable-brave-update',
        '--no-first-run',
      ],
})
try {
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } })
  p.on('pageerror', (e) => console.error(e))
  await p.goto(serve.resolvedUrls.local[0])
  await p.waitForFunction(() => globalThis.yard?.s)
  const shot = async (n) => {
    await p.waitForTimeout(180)
    await p.screenshot({ path: 'work/' + n + '.jpg', quality: 90 })
  }
  const press = async (k, ms) => {
    await p.keyboard.down(k)
    await p.waitForTimeout(ms)
    await p.keyboard.up(k)
  }
  const drive = async (k, f, t = 20000) => {
    await p.keyboard.down(k)
    await p.waitForFunction(f, null, { timeout: t })
    await p.keyboard.up(k)
  }
  await p.locator('#drill').click()
  await p.locator('[data-level="3"]').click()
  await p.waitForFunction(() => yard.s.level === 3)
  await drive('w', () => yard.s.phase === 1)
  await press('Space', 410)
  await press('e', 510)
  await drive('w', () => yard.s.distance < 1.57)
  await press('Space', 400)
  await p.keyboard.press('c')
  await p.keyboard.press('c')
  await p.keyboard.press('c')
  await drive('e', () => yard.s.height > 1.24)
  await shot('rack-approach')
  await drive('w', () => yard.s.near)
  await press('Space', 330)
  await shot('rack-aligned')
  await press('q', 850)
  await shot('rack-placed')
  await drive('s', () => yard.s.distance > 1.67)
  await press('Space', 450)
  await press('q', 2300)
  assert.ok(await p.evaluate(() => yard.s.done))
  console.log('TITAN elevated delivery and retraction passed')
  await p.evaluate(() => yard.start(yard.all[22]))
  await shot('quarry')
  await p.evaluate(() => yard.start(yard.all[17]))
  await shot('tower')
  await p.keyboard.press('c')
  await shot('tower-cab')
} finally {
  await b.close()
  await serve.close()
}
