import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXE || undefined })
try {
  const p = await browser.newPage({ viewport: { width: 1424, height: 900 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.context().setOffline(true)
  await p.goto(pathToFileURL(resolve('work/Yardshift-0.11.0-Trials.html')).href)
  await p.waitForFunction(() => document.querySelector('#frame').naturalWidth > 500)
  await p.evaluate(() => document.fonts.ready)
  await p.screenshot({ path: 'work/v11-viewer.jpg' })
  const n = await p.evaluate(async () => {
    let count = 0
    for (const m of data) {
      for (const key of Object.keys(m.img)) {
        show(data.indexOf(m), modes.indexOf(key))
        await $('frame').decode()
        if (
          m.combined.length !== 3 ||
          m.combined.some((v) => v.hits) ||
          !$('probe').textContent.includes('165%')
        )
          throw Error('Combined runs unavailable for ' + m.id)
        if (
          key === 'high' &&
          document.querySelectorAll('#readings tbody tr').length !== m.stroke.tests.length
        )
          throw Error(m.id + ' readings')
        if (
          $('frame').naturalWidth < 500 ||
          !$('result').textContent ||
          $('stats').textContent.includes('NaN') ||
          $('caption').textContent.includes('undefined')
        )
          throw Error(m.id)
        count++
      }
    }
    return count
  })
  assert.equal(n, 316)
  await p.locator('#group').selectOption('0')
  await p.locator('#search').fill('orion')
  await p.getByRole('button', { name: 'Loaded turn' }).click()
  assert.match(await p.locator('h1').innerText(), /Orion/)
  await p.setViewportSize({ width: 390, height: 844 })
  await p.locator('#mobile').selectOption('38')
  await p.getByRole('button', { name: 'Travel limits' }).click()
  await p.locator('#frame').evaluate((img) => img.decode())
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await p.screenshot({ path: 'work/v11-viewer-phone.jpg' })
  assert.deepEqual(errors, [])
  console.log(n, 'frames decoded offline. Machine filter, trial switch and mobile layout passed.')
} finally {
  await browser.close()
}
