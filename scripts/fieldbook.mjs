import { readFileSync as read, writeFileSync as write, existsSync, mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import { groups } from '../src/fleet.js'
mkdirSync('work', { recursive: true })
const dir = existsSync('work/v8-tow-rest.jpg') ? 'work/' : 'verification/'
const jpg = (key) => 'data:image/jpeg;base64,' + read(dir + 'v8-' + key + '.jpg').toString('base64')
const trials = JSON.parse(read(dir + 'v8-trials.json', 'utf8'))
const geo = JSON.parse(read(dir + 'v8-geometry.json', 'utf8'))
const notes = read('FLEET-UPDATE.md', 'utf8').split('\n')
const records = groups.flatMap((family, index) =>
  family
    .filter((m) => !['air', 'float'].includes(m.rig))
    .map((m) => {
      const t = trials.find((v) => v.id === m.id),
        g = geo.find((v) => v.id === m.id)
      const text = notes
        .find((v) => v.startsWith('| ' + m.name + ' |'))
        .split(' | ')[1]
        .split(' |')[0]
        .trim()
        .replace('heights above', 'heights in Pallet contact')
      const views = ['rest', 'motion', 'detail', 'inside'].map((key) => jpg(m.id + '-' + key))
      return {
        group: index,
        id: m.id,
        name: m.name,
        desc: m.desc,
        text,
        views,
        part: t.part,
        heavy: t.heavy,
        glance: t.glance.toFixed(2),
        energy: t.energy.toFixed(2),
        outcome: t.tilt.outcome,
        poses: g.checks,
      }
    }),
)
if (records.length !== 46) throw Error('Missing machine')
// Encode the views once for the small-screen offline inspection copy.
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_EXE || undefined,
  args: ['--disable-gpu', '--no-first-run', '--disable-brave-update'],
})
try {
  const tab = await browser.newPage()
  await tab.context().setOffline(true)
  for (const unit of records) {
    unit.views = await tab.evaluate(async (srcs) => {
      const cv = document.createElement('canvas')
      cv.width = 1100
      cv.height = 660
      const g = cv.getContext('2d')
      g.imageSmoothingQuality = 'high'
      let results = []
      for (const src of srcs) {
        const pic = new Image()
        pic.src = src
        await pic.decode()
        g.drawImage(pic, 0, 0, cv.width, cv.height)
        results.push(cv.toDataURL('image/webp', 0.826))
      }
      return results
    }, unit.views)
  }
} finally {
  await browser.close()
}
const font = read(
  'node_modules/@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2',
).toString('base64')
const doc = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Yardshift 0.8.0 • Fleet inspection</title>
<style>
@font-face{font-family:Inter;src:url(data:font/woff2;base64,${font})}*{box-sizing:border-box}
body{margin:0;background:#10151a;color:#f6f9fc;font:16px/1.42 Inter,Arial,sans-serif;--y:#ffbc32;--edge:1px solid #344048;--muted:#abc0cb}
button,a,select{font:inherit;text-decoration:none;color:inherit}button,select{background:#1e272e;border:var(--edge);border-radius:6px;padding:10px 15px;cursor:pointer}
a{color:var(--y)}button:hover,select:hover{border-color:var(--y)}button[aria-pressed=true]{background:var(--y);border-color:var(--y);color:#151719;font-weight:700}
header{display:flex;align-items:center;gap:17px;border-bottom:var(--edge);padding:17px 3vw}header strong{color:var(--y);font-size:23px;font-weight:900;letter-spacing:-.9px;font-style:italic}
header a{margin-left:auto;font-weight:600}.k,dt,#count{font:12px/1.45 Consolas,monospace;text-transform:uppercase;color:var(--muted);letter-spacing:1.3px}
main{width:min(1490px,94vw);margin:24px auto}nav,#modes,.row{display:flex;align-items:center;gap:7px;flex-wrap:wrap}nav{border-bottom:var(--edge);padding-bottom:19px;margin-bottom:22px}#count{margin-left:auto}
#content{display:grid;grid-template-columns:minmax(0,1fr) minmax(310px,29%);gap:29px}
h1{font-weight:690;line-height:1.08;font-size:clamp(29px,3vw,48px);letter-spacing:-.032em;margin:12px 0 6px}p{margin:9px 0 20px;color:#cedae1}#intro{color:var(--y);font-weight:550}img{display:block;width:100%;background:#0b0e10;border-radius:6px;aspect-ratio:5/3;object-fit:contain}#modes{margin-top:12px}
.row{flex-wrap:nowrap}.row button{font-weight:700;font-size:19px;line-height:1.15}.row select{flex:1;min-width:0;width:0;font-weight:650}
aside{padding-top:2px}dl{display:grid;grid-template-columns:1fr 1fr;gap:15px 12px;margin:20px 0;padding:17px 0;border-top:var(--edge);border-bottom:var(--edge)}
dd{margin:4px 0 0;font-size:19px;font-weight:650}dt{font-size:11px;letter-spacing:1px}.small{font-size:14px;color:var(--muted);line-height:1.48}
footer{border-top:var(--edge);margin-top:22px;padding:15px 0}#proof{width:min(100%,1210px);margin:auto}#proof img{aspect-ratio:auto}#proof h1{font-size:31px}#proof button{margin-bottom:12px}#proof p{max-width:925px} [hidden]{display:none!important}
@media(max-width:950px){#content{display:flex;flex-direction:column;gap:15px}aside{display:contents}aside .row{order:-1}h1{margin:0}.row{width:100%}p,dl{margin:0}.k{display:none}header strong{font-size:20px}header a{font-size:14px}#count{display:none}main{margin:16px auto}button,select{padding:10px 12px}#modes,nav{font-size:14px}nav{margin-bottom:16px;padding-bottom:15px}#modes button{flex:1;padding:10px 5px}#proof p{margin:14px 0}}
</style></head><body>
<header><strong>YARDSHIFT</strong><span class="k">Fleet inspection &nbsp; / &nbsp; 0.8.0</span><a href="Yardshift-0.8.0.html">Open simulator ↗</a></header>
<main><nav aria-label="Equipment family"><button id="push">Pallet contact</button><span id="count">46 MACHINES &nbsp; / &nbsp; 184 VIEWS</span></nav>
<section id="proof" hidden><h1>The same drive input at two fork heights</h1><p>Both runs used TITAN T30 with Helper off. In the lower test, the pallet moved 2.80 m in the direction of travel. In the higher test, it rotated away from the forks and settled on its side. These heights and outcomes apply to this particular simulation.</p><button id="toTruck">Inspect TITAN →</button><img alt="TITAN contacts the pallet at 0.30 m and 1.00 m" src="${jpg('push-proof')}"></section>
<section id="content"><div><img id="photo" alt=""><div id="modes" aria-label="Camera"><button>Overview</button><button>Working</button><button>Detail</button><button>Operator</button></div></div>
<aside><div class="row"><button id="back" aria-label="Previous machine">←</button><select id="unit" aria-label="Machine"></select><button id="next" aria-label="Next machine">→</button></div>
<h1 id="name"></h1><div id="intro"></div><p id="note"></p>
<dl><div><dt>Contact probe</dt><dd id="part"></dd></div><div><dt>Geometry poses</dt><dd id="poses"></dd></div>
<div><dt>Slower impact</dt><dd id="slow"></dd></div><div><dt>Faster impact</dt><dd id="fast"></dd></div>
<div><dt>182% demand</dt><dd id="heavy"></dd></div><div><dt>Stability trial</dt><dd id="outcome"></dd></div></dl>
<div class="small">These are separate Helper-off trials. The two impact tests start at 0.68 and 2.75 m/s. Crane tests move the suspended load. The stability trial applies an extreme simulated cross slope where applicable. Working views use staged positions to show the mechanism.</div></aside>
</section>
<footer class="small">Simulation only. The 46 revised machines are shown here. The two specialist cranes are included in the full 48-machine physics report. Sampled poses cannot establish complete clearance or real equipment limits.</footer>
</main>
<script>
const units=${JSON.stringify(records)}, $=id=>document.getElementById(id)
let i=0,view=0,showProof=false
const nav=document.querySelector('nav'),modes=[...document.querySelectorAll('#modes button')]
const family=['Lift trucks','Cranes','Construction','Access lifts'].map((name,j)=>{
 const b=document.createElement('button');b.textContent=name;b.onclick=()=>{view=0;choose(units.findIndex(d=>d.group===j))};nav.insertBefore(b,$('count'));return b
})
function selectMode(v){
 view=v;$('photo').src=units[i].views[v];$('photo').alt=units[i].name+' / '+modes[v].textContent
 modes.forEach((m,j)=>m.setAttribute('aria-pressed',j===v))
}
function choose(n){
 i=(n+units.length)%units.length;const d=units[i]
 $('proof').hidden=true;$('content').hidden=false;showProof=false
 $('push').setAttribute('aria-pressed',false)
 family.forEach((b,j)=>b.setAttribute('aria-pressed',d.group===j))
 const sel=$('unit');sel.replaceChildren()
 units.forEach((m,j)=>{if(m.group===d.group)sel.add(new Option(m.name,j))});sel.value=i
 for(const key of ['name','part','heavy','outcome','poses'])$(key).textContent=d[key]
 $('intro').textContent=d.desc;$('note').textContent=d.text
 $('slow').textContent=d.glance+' kJ';$('fast').textContent=d.energy+' kJ'
 selectMode(view)
}
$('unit').onchange=e=>choose(+e.target.value)
$('back').onclick=()=>choose(i-1);$('next').onclick=()=>choose(i+1)
modes.forEach((b,j)=>b.onclick=()=>selectMode(j))
$('push').onclick=()=>{showProof=true;$('content').hidden=true;$('proof').hidden=false;$('push').setAttribute('aria-pressed',true);family.forEach(b=>b.setAttribute('aria-pressed',false))}
$('toTruck').onclick=()=>{view=1;choose(0)}
document.onkeydown=e=>{if(e.target.tagName==='SELECT'||showProof)return;if(e.key==='ArrowLeft')choose(i-1);if(e.key==='ArrowRight')choose(i+1)}
choose(units.findIndex(m=>m.id==='joint'))
</script></body></html>`
write('work/Yardshift-0.8.0-Inspection.html', doc)
console.log('Wrote', records.length, 'machines,', doc.length, 'characters')
