import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXE || undefined })
try {
  const p = await browser.newPage({ viewport: { width: 2000, height: 940 }, deviceScaleFactor: 1 })
  const capture = (id, label, hue, desc) =>
    `<figure><img src="data:image/jpeg;base64,${readFileSync('work/v6-' + id + '-turn.jpg').toString('base64')}"><figcaption><b style="color:${hue}">${label}</b>${desc}</figcaption></figure>`
  await p.setContent(`<!doctype html><html lang="en"><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;color:#f3f5f4;background:#14191e;font:26px Arial,sans-serif;padding:40px 40px 32px}header,main,figcaption,footer{display:flex;align-items:center;justify-content:space-between}header{margin-bottom:27px}aside{font:bold 23px Consolas;color:#ffbf37;letter-spacing:2px}h1{font-size:46px;margin:12px 0 0;letter-spacing:-1px}header span{font-size:26px;line-height:1.5;text-align:right;color:#c6d0d6}figure{margin:0;width:946px;background:#222b31;border-radius:14px;overflow:hidden}img{display:block;width:100%}figcaption{padding:25px 26px;line-height:35px;color:#d8e1e4}b{font-size:30px;letter-spacing:-.4px}footer{margin-top:30px;color:#adbbc4;font-size:24px;line-height:1.4}footer span{font:22px Consolas}</style>
<header><div><aside>YARDSHIFT   /   TITAN T30</aside><h1>How lift height changed the same turn</h1></div><span>Outdoor freight depot  ·  Helper off<br>900 kg pallet  ·  12.1 km/h on entry  ·  Same steering input</span></header>
<main>${capture('low', '0.53 m  ·  Upright', '#88e0b8', 'The pallet stayed on the forks.')}${capture('high', '2.80 m  ·  Rollover', '#ffbc48', 'The truck began to overturn.')}</main>
<footer>These two simulated runs do not establish a safe speed, lift height or load for any equipment.<span>0.6.0   /   CONTROL TEST</span></footer></html>`)
  await p.screenshot({ path: 'work/v6-turns.jpg', quality: 96 })
} finally {
  await browser.close()
}
