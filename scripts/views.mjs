import { mkdirSync } from 'node:fs'
mkdirSync('work', { recursive: true })
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { writeFile } from 'node:fs/promises'
const serve = await createServer({ server: { port: 5695, host: '127.0.0.1', hmr: false }, logLevel: 'error' })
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
  const p = await b.newPage({ viewport: { width: 576, height: 324 } })
  p.setDefaultTimeout(120000)
  p.on('console', (msg) => {
    if (msg.type() === 'error') console.error(msg.text().slice(0, 400))
  })
  p.on('pageerror', (e) => console.error(e))
  await p.goto(serve.resolvedUrls.local[0])
  await p.waitForFunction(() => window.yard?.s)
  const all = await p.evaluate(async () => {
    const views = [],
      { view: v, all, start } = yard
    for (let t = 0; t < 4; t++) {
      const tile = document.createElement('canvas')
      tile.width = 1440
      tile.height = 972
      views.push(tile)
    }
    for (const [index, m] of all.entries()) {
      await start(m, 0)
      if (yard.s.m !== m || document.getElementById('cause'))
        throw Error(m.id + ' / ' + document.getElementById('cause')?.textContent)
      const s = yard.s
      for (let i = 0; i < 4; i++) {
        const x = (index % 5) * 288,
          y = Math.floor(index / 5) * 162
        v.resetCamera(i)
        v.draw(0)
        const c = views[i].getContext('2d')
        c.drawImage(v.renderer.domElement, x, y, 288, 162)
        c.fillStyle = '#000000c0'
        c.fillRect(x, y, 75, 17)
        c.fillStyle = '#fff'
        c.font = '12px Arial'
        c.fillText(m.id, x + 3, y + 12)
      }
    }
    return views.map((c) => c.toDataURL('image/jpeg', 0.88))
  })
  for (const [i, url] of all.entries())
    await writeFile('work/sheet' + i + '.jpg', Buffer.from(url.split(',')[1], 'base64'))
} finally {
  await b.close()
  await serve.close()
}
