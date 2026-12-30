import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_EXE || undefined,
  args: ['--disable-gpu', '--no-first-run', '--disable-brave-update'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1420, height: 870 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  await page.context().setOffline(true)
  await page.goto(pathToFileURL(process.argv[2] || 'work/Yardshift-0.8.0-Inspection.html').href, {
    timeout: 120000,
  })
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'work/v8-book.jpg', quality: 91 })
  const total = await page.evaluate(async () => {
    const photo = document.querySelector('#photo')
    let count = 0
    const ids = new Set()
    for (let k = 0; k < 46; k++) {
      const n = document.querySelector('h1#name').textContent
      ids.add(n)
      if (document.querySelector('#note').textContent.length < 8) throw Error(n)
      for (const b of document.querySelectorAll('#modes button')) {
        b.click()
        await photo.decode()
        if (!photo.naturalWidth || !photo.alt.startsWith(n)) throw Error(n)
        count++
      }
      document.querySelector('#next').click()
    }
    return [ids.size, count]
  })
  assert.deepEqual(total, [46, 184])
  await page.locator('#push').click()
  await page.locator('#proof img').evaluate((i) => i.decode())
  await page.locator('#toTruck').click()
  assert.equal(await page.locator('#name').innerText(), 'TITAN T30')
  await page.setViewportSize({ width: 360, height: 800 })
  await page.screenshot({ path: 'work/v8-book-touch.jpg', quality: 90, fullPage: true })
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  assert.deepEqual(errors, [])
  console.log('PASS 46 records, 184 views, pallet comparison and navigation at 1420 and 360 px')
} finally {
  await browser.close()
}
