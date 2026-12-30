import { mkdirSync } from 'node:fs'
mkdirSync('work', { recursive: true })
import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const host = await preview({ preview: { host: '127.0.0.1', port: 5691 } })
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
  const errors = []
  p.on('pageerror', (e) => errors.push(String(e)))
  p.on('response', (r) => {
    if (r.status() > 399) errors.push(r.url())
  })
  await p.goto(host.resolvedUrls.local[0])
  await p.locator('#loading').waitFor({ state: 'hidden' })
  await p.locator('#machine').click()
  await p.locator('[data-tab="2"]').click()
  await p.locator('[data-unit="granite"]').click()
  await p.locator('[data-level="0"]').click()
  await p.locator('#loading').waitFor({ state: 'hidden' })
  assert.equal(await p.locator('#machine span').innerText(), 'Granite 18')
  await p.keyboard.down('Shift')
  await p.keyboard.down('w')
  await p.waitForFunction(() => document.querySelector('#step').innerText.includes('tip the load'), null, {
    timeout: 22000,
  })
  await p.keyboard.up('w')
  await p.keyboard.up('Shift')
  await p.keyboard.down('Space')
  await p.waitForTimeout(800)
  await p.keyboard.up('Space')
  await p.keyboard.down('e')
  await p.waitForFunction(() => document.querySelector('#step').innerText.includes('Lower the empty'), null, {
    timeout: 18000,
  })
  await p.keyboard.up('e')
  await p.screenshot({ path: 'work/tipper.jpg', quality: 93 })
  await p.keyboard.down('q')
  await p.locator('#next').waitFor({ timeout: 14000 })
  await p.keyboard.up('q')
  assert.deepEqual(errors, [])
  console.log('Built site booted and Granite 18 aggregate delivery passed without fetch or page errors.')
  const fallback = await b.newPage()
  await fallback.addInitScript(() => {
    const native = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...arg) {
      return type === 'webgl2' ? null : native.call(this, type, ...arg)
    }
  })
  await fallback.goto(host.resolvedUrls.local[0])
  await fallback.locator('#cause').waitFor({ timeout: 10000 })
  console.log('WebGL 2 unavailable state visible:', await fallback.locator('#cause').textContent())
} finally {
  await b.close()
  await host.close()
}
