import { build } from 'esbuild'
import { chromium } from 'playwright'
import { writeFile, readFile, mkdir } from 'node:fs/promises'
const js = (await build({ entryPoints: ['scripts/thumbnails.js'], bundle: true, write: false }))
  .outputFiles[0].text
const browser = await chromium.launch(
  process.env.BROWSER_EXE
    ? {
        executablePath: process.env.BROWSER_EXE,
        args: [
          '--use-angle=d3d11',
          '--ignore-gpu-blocklist',
          '--enable-gpu',
          '--disable-features=Vulkan',
          '--disable-brave-update',
          '--no-first-run',
        ],
      }
    : { args: ['--enable-unsafe-swiftshader'] },
)
try {
  const page = await browser.newPage()
  page.on('console', (msg) => console.log(msg.text().slice(0, 350)))
  page.on('pageerror', (err) => console.error(err))
  await page.setContent('<!doctype html><body></body>')
  await page.evaluate(
    (s) => (globalThis.YARDSHIFT_TITAN = s),
    'data:model/gltf-binary;base64,' + (await readFile('public/lifts/titan.glb')).toString('base64'),
  )
  await page.addScriptTag({ content: js })
  await mkdir('public/fleet', { recursive: true })
  for (let i = Number(process.argv[2] || 0); i < Number(process.argv[3] || 48); i++)
    try {
      const { url, id, count, tri } = await page.evaluate((i) => window.bake(i), i)
      console.log(id, count, tri)
      await writeFile('public/fleet/' + id + '.webp', Buffer.from(url.split(',')[1], 'base64'))
    } catch (e) {
      console.error(i, e)
      process.exitCode = 1
    }
} finally {
  await browser.close()
}
