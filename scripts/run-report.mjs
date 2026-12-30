import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
mkdirSync('work',{recursive:true})
const read = (f) => readFileSync(existsSync('work/' + f) ? 'work/' + f : 'verification/' + f)
const { facts, records } = JSON.parse(read('v11-results.json'))
const font = readFileSync(
  'node_modules/@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2',
).toString('base64')
const range = JSON.parse(read('v11-browser-fleet.json'))
const corrections = JSON.parse(readFileSync('scripts/contacts.json'))
const combined = JSON.parse(read('v11-coupled-fleet.json'))
const shots = ['delivery', 'fast', 'overload', 'balance', 'corner', 'push']
let n = 0
for (const r of records) {
  r.fixes=corrections.filter(c=>c.id===r.id)
  r.combined=combined.filter(t=>t.id===r.id).map(({percent,poses,run,checks,new:hits})=>({percent,poses,kg:run.kg,incident:run.event,checks,hits:hits.length,trace:run.trace}))
  r.img = {}
  r.stroke = range.find((x) => x.id === r.id)
  if (!r.stroke || r.stroke.helper || r.stroke.event || r.stroke.tests.some((t) => !t.ok))
    throw Error('Travel incomplete ' + r.id)
  for (const k of ['high', 'home']) {
    r.img[k] = 'data:image/webp;base64,' + read('v11-' + r.id + '-' + k + '.webp').toString('base64')
    n++
  }
  for (const name of shots.slice(0, r.group === 0 ? 6 : 4)) {
    r.img[name] = 'data:image/webp;base64,' + read('v11-' + r.id + '-' + name + '.webp').toString('base64')
    n++
  }
  delete r.under
}
console.log(records.length, 'machines', n, 'images')
writeFileSync(
  'work/Yardshift-0.11.0-Trials.html',
  `<!DOCTYPE html><html lang=en><meta charset=utf-8><meta name="viewport" content="width=device-width, initial-scale=1"><title>Yardshift · Test yard</title>
<style>
@font-face{font-family:Inter;src:url(data:font/woff2;base64,${font})}*{box-sizing:border-box}
:root{--ink:#eff2f3;--sub:#b0bbc2;--line:#303c44;--amber:#ffbd49;color-scheme:dark}
body{margin:0;background:#10161b;color:var(--ink);font:16px/1.42 Inter,Arial,sans-serif}
header,.toolbar,.bar,nav,.line{display:flex;align-items:center;gap:12px}header{height:68px;background:#161f25;border-bottom:1px solid var(--line);padding:0 3vw;justify-content:space-between}
#logo{font-size:20px;font-weight:850;letter-spacing:-.7px;display:flex;align-items:center;gap:13px}#logo:before{content:"";width:37px;height:21px;display:block;transform:skewX(-25deg);background:repeating-linear-gradient(90deg,var(--amber) 0 9px,transparent 9px 14px)}
small,label,.eyebrow,summary{font:600 11px/1.4 ui-monospace,Consolas,monospace;letter-spacing:.095em;text-transform:uppercase;color:var(--sub)}
small b,.eyebrow,a{color:var(--amber)}a{text-decoration:none;font-weight:650}a:hover{text-decoration:underline}
main{max-width:1510px;margin:auto;display:grid;grid-template-columns:273px minmax(0,1fr);gap:clamp(20px,3vw,46px);padding:24px 3vw}aside{height:calc(100dvh - 118px);position:sticky;top:18px;display:flex;flex-direction:column}
button,select,input{font:inherit;cursor:pointer;color:inherit;padding:10px 13px;border-radius:6px;background:#1b252d;border:1px solid var(--line)}input{cursor:text}
button:hover{background:#2a3840}button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--amber)}button[aria-pressed=true]{color:#141b20;background:var(--amber);font-weight:720;border-color:var(--amber)}
#search,#group{width:100%;margin:0 0 10px}#list{overflow:auto;scrollbar-width:thin;padding-right:5px}#list button{display:block;width:100%;text-align:left;border:0;margin:0 0 4px;background:transparent;font-size:15px;padding:11px 8px}#list button:hover{background:#25323b}#list button[aria-pressed=true]{background:#3d3323;color:#ffd486}#list span{opacity:.65;font:13px monospace;margin-right:12px} #list strong{font-size:13px;opacity:.65}
#count{margin:5px 0 10px}h1{font-size:clamp(27px,3vw,42px);margin:0 0 8px;letter-spacing:-.038em;line-height:1.14}nav{justify-content:space-between}nav button{font-size:20px;padding:5px 14px}.toolbar{flex-wrap:wrap;margin:12px 0 16px;gap:7px}.toolbar button{font-size:14px;padding:8px 13px}
.stage{display:grid;grid-template-columns:minmax(0,1fr) 235px;background:#182127;border:1px solid #33414b;border-radius:9px;overflow:hidden}img{display:block;width:100%;object-fit:contain;align-self:center;cursor:zoom-in;background:#0c1114}
article{padding:18px}article div{border-top:1px solid var(--line);padding:11px 0}article small{display:block;margin-bottom:4px;font-size:10px}article b{font-size:20px;letter-spacing:-.02em}article div:first-child{border:0;padding-top:0}#result{font-size:19px;color:#ffca6e;font-weight:700;margin:13px 0 2px}p{margin:4px 0 12px;color:#ccd6db;font-size:15px}details{border-top:1px solid var(--line);padding:13px 0;font-size:14px}summary{cursor:pointer}details p,footer{font-size:14px;margin-top:10px;color:var(--sub)}.bar{flex-wrap:wrap;margin:9px 0}code{font-size:12px;background:#23303a;border-radius:4px;padding:6px 9px}footer{border-top:1px solid var(--line);padding:16px 0}#mobile{display:none}dialog{background:#0d1318;border:none;padding:0;max-width:98vw;max-height:98vh}dialog::backdrop{background:#05090bea}dialog img{max-height:94vh;cursor:zoom-out}#keys{margin-top:12px}button:disabled{display:none}
@media(max-width:1080px){.stage{display:block}article{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px 16px}article div{padding:0;border:0}article b{font-size:17px}aside{width:224px}main{grid-template-columns:224px minmax(0,1fr)}}
@media(max-width:760px){aside,header small{display:none}main{display:block;padding:14px}header{height:54px;padding:0 14px}header a{font-size:14px}#mobile{display:block;width:100%;margin:0 0 15px}.toolbar button{font-size:13px;padding:9px}nav button{padding:5px 10px}article b{font-size:16px}#logo{font-size:17px}}

#readings{overflow-x:auto;margin-bottom:12px}table{border-collapse:collapse;font-size:14px;width:100%;text-align:right;font-variant-numeric:tabular-nums}th,td{padding:9px 8px;border-top:1px solid var(--line)}th{color:var(--sub);font-weight:550}td:first-child,th:first-child{text-align:left}td:last-child{color:#8adbb0}td:nth-child(2){color:var(--amber);font-weight:700}.notes{font-size:13px;color:var(--sub);overflow-wrap:anywhere}#members{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:7px 22px;margin-top:10px}.member{border-bottom:1px solid #27313b;padding:7px 2px;display:flex;justify-content:space-between;gap:8px;overflow-wrap:anywhere}.member b{color:var(--amber)}
@media(max-width:640px){td,th{font-size:12px;padding:8px 3px}.timecol{display:none}td:first-child{max-width:105px}article div{min-width:0}code{font-size:11px}}
</style>
<header><div id=logo>Yardshift</div><small>Field trials &nbsp; / &nbsp; 0.11.0 &nbsp; / &nbsp; <b>Helper off</b></small><a href="Yardshift-0.11.0.html">Open simulator ↗</a></header>
<main><aside><input id=search placeholder="Find a machine" aria-label="Find a machine"><select id=group aria-label="Equipment group"></select><small id=count></small><div id=list></div></aside>
<section><select id=mobile aria-label="Select machine"></select><nav><div><div class=eyebrow id=category></div><h1 id=name></h1></div><div class=line><button id=prev aria-label="Previous machine">←</button><button id=next aria-label="Next machine">→</button></div></nav>
<div class=toolbar id=tabs></div>
<div class=stage><img id=frame tabindex=0 alt=""><article id=stats></article></div>
<div id=result></div><p id=caption></p>
<div id=readings></div>
<details><summary>Actuated parts in the range run</summary><div class=notes>Counts show local transforms seen changing. A single transform can move a whole assembly. Pinned or flexible parts can share a name.</div><div id=members></div></details>
<details><summary>Control sequence &amp; timings</summary><div id=keys></div></details>
<details><summary>Moving parts &amp; clearances</summary><div id=probe></div></details>
<details><summary>How the trials were run</summary>
<p>${facts.count} automated runs on 48 machines. Each run started in the browser at the first drill with Helper off. Scripted keyboard events drove the normal controls, with the simulation advanced in 1/120 second steps. All frames show the 3D scene without the interface. The view may show an earlier step than the final result.</p>
<p>Both impact runs add an orange wall. Cranes swing a suspended load into it. The other machines drive into it. Creep and faster contact speeds are measured along the impact normal. The 182% load lab setting tests demand outside the nominal range. The work demand on the dozer and roller represents the simulated resistance or ballast.</p>
<p>The stability trial uses an extreme virtual slope for ground vehicles and an offset load with support and motion changes on lifting rigs. A fixed installation or aircraft can respond through line force or flight motion. A slope can trigger an incident before pickup. Each forklift also turns on level ground with a raised load.</p></details>
<p>The separate operating range run holds a key until a target, obstruction or limit is reached. Steering targets are wheel angles and continuous rotation is exercised through a full turn where available. Each test begins in drill one with a 12% load setting, except the mixer at 100%. Crane travel is tested with a free hook. Limits are simulated. The triangle scan repeats the range inputs on open ground, at control transitions and roughly every 0.4 seconds during long strokes. It records first intersections for changing mesh pairs, including intended joints.</p>
<footer>Simulator data only. These fictional limits and failures cannot certify a machine, lift plan or operator.</footer></section></main>
<dialog id=zoom><img id=big alt="Enlarged trial scene"></dialog>
<script>
const data=${JSON.stringify(records)},$=id=>document.getElementById(id),groups=['Lift trucks','Cranes','Construction','Access lifts'],titles=['Working drill','Impact','Overload','Stability','Loaded turn','Pallet push','Travel limits','Start position'],modes=['delivery','fast','overload','balance','corner','push','high','home']
let current=Math.max(0,data.findIndex(m=>m.id===location.hash.slice(1))),tab=0,visible=[]
const fixed=(n,i=2)=>Number(n).toFixed(i),num=n=>n.toLocaleString('en-US'),deg=n=>fixed(n,1)+'°'
$('group').innerHTML=['All machines',...groups].map((g,i)=>'<option value="'+(i-1)+'">'+g+'</option>').join('')
$('mobile').innerHTML=data.map((r,i)=>'<option value="'+i+'">'+r.name+'</option>').join('')
const button=(text,pressed,fn)=>{let b=document.createElement('button');b.innerHTML=text;b.setAttribute('aria-pressed',pressed);b.onclick=fn;return b}
function menu(){
 const term=$('search').value.toLowerCase(),g=+$('group').value
 visible=data.map((r,i)=>i).filter(i=>(g<0||data[i].group===g)&&(data[i].name+' '+data[i].id+' '+data[i].task).toLowerCase().includes(term))
 $('count').textContent=visible.length+' of 48 machines'
 $('list').replaceChildren(...visible.map(i=>button('<span>'+String(i+1).padStart(2,'0')+'</span>'+data[i].name,i===current,()=>show(i,tab))))
}
function show(index,mode){
 current=index
 const m=data[index],q=m.rows,[d,l,f,o,b,t,c,p]=q
 tab=(mode===4||mode===5)&&!c?0:mode
 const r=[d,f,o,b,c,p,d,d][tab],stroke=m.stroke,scan=stroke.rig
 $('mobile').value=index
 $('category').textContent=groups[m.group]+'  /  '+d.place+'  /  Helper off'
 $('name').textContent=m.name
 $('tabs').replaceChildren(...[6,7,0,1,2,3,...(c?[4,5]:[])].map(i=>button(titles[i],tab===i,()=>show(index,i))))
 const frame=$('frame')
 frame.src=m.img[modes[tab]];frame.alt=m.name+' in the '+titles[tab].toLowerCase()+' trial'
 let values=[],caption='',heading=r.arrested?'Roll arrested by '+r.arrested.against.toLowerCase():r.event||'No incident',labels=r.issues.filter(v=>/relief/i.test(v))
 const mass=num(r.kg)+' kg',time=fixed(r.seconds,1)+' s',demand=Math.round(100*r.peakDemand)+'%'

 const labelsForAxis={travel:'Wheel travel',slide:m.rig==='air'?'Lateral flight':'Trolley',steer:'Steering',crabAngle:'Crab steering',height:'Fork height',sideShift:'Sideshift',reach:'Fork reach',forkSpacing:'Fork spacing',tilt:'Mast tilt',stick:'Dipper',lift:m.id==='mixer'?'Chute stroke':'Lift',elbow:'Elbow',rope:'Rope length',heading:'Heading',hoverRef:'Height setting',leg:'Stabilisers',jack:'Outriggers',trim:'Hoist trim',extension:m.rig==='air'?'Flight path':m.group===3?'Extension':'Reach',boom:'Boom angle',hook:'Hook clearance',slew:'Slew',curl:'Tool angle',chuteYaw:'Chute swing',rpm:'Drum speed',vibration:'Vibration'}
 const fmt=(prop,v)=>['slew','heading','boom','steer','tilt','crabAngle','chuteYaw'].includes(prop)?deg(v*180/Math.PI):['leg','jack','lift','elbow','vibration','stick','curl'].includes(prop)||(m.group===3&&prop==='extension')?fixed(v*100,1)+'%':prop==='rpm'?fixed(v,1)+' rpm':fixed(v,3)+' m'
 $('readings').innerHTML=''
 $('members').innerHTML=scan.parts.map(([label,n])=>'<div class=member><span>'+label+'</span><b>'+n+'</b></div>').join('')
 if(tab>=6){
  heading=tab===6?'Travel limits · '+stroke.tests.length+' targets reached':'Start position · Helper off'
  values=[['Control checks',stroke.tests.length+' / '+stroke.tests.length],['Simulation time',fixed(stroke.n/120,1)+' s'],['Poses examined',num(stroke.frames)],['Mesh pair tests',num(m.pair.checks)]]
  caption=tab===6?'The image shows one operating position. The table follows the full sequence, including reversals. Percentages describe control travel.':'The same machine before the first input. Switch to Travel limits to compare the working position.'
  if(tab===6)$('readings').innerHTML='<table><thead><tr><th>Control</th><th>Key</th><th>Target</th><th>Reached</th><th class=timecol>Time</th><th>Test</th></tr></thead><tbody>'+stroke.tests.map(v=>'<tr><td>'+(labelsForAxis[v.prop]||v.prop)+'</td><td>'+(v.keys==='!'?'Brake':v.keys||'Auto')+'</td><td>'+fmt(v.prop,v.target)+'</td><td>'+fmt(v.prop,v.value)+'</td><td class=timecol>'+fixed(v.time)+' s</td><td>'+(v.ok?'Pass':'Check')+'</td></tr>').join('')+'</tbody></table><p class=notes>Targets for continuous motion are checkpoints. The next simulation step can carry a moving part just past a checkpoint. Automatic travel includes deployment following a toggle.</p>'
 }else if(tab===0){
 heading=m.task+' · Completed'
 values=[[m.group===1?'Suspended load':m.rating,mass],['Elapsed',time],['Peak demand',demand],[m.group===1?'Peak sway':'Top speed',m.group===1?deg(r.maxSway):fixed(r.peakSpeed)+' m/s']]
 caption='A frame from the first drill. The run met the completion criteria with Helper off.'
 }else if(tab===1){
 heading=(f.contact.component||'Suspended load')+' · Wall contact'
 values=[['Creep speed',fixed(l.hitSpeed)+' m/s'],['Faster contact',fixed(f.hitSpeed)+' m/s'],['Creep energy',fixed(l.impact)+' kJ'],['Faster contact',fixed(f.impact)+' kJ']]
 caption='The frame shows the faster of the two strikes. Energy uses the effective contact mass and the speed toward the wall.'
 }else if(tab===2){
 heading=r.event||labels[0]||'Continued under load'
 values=[['Lab target','182%'],[m.group===1?'Test load':m.rating,mass],['Peak demand',demand],['Peak tip angle',deg(r.maxTip)]]
 caption='Demand changes during operation. The simulator can limit hydraulic travel, lose stability or separate a suspended load.'
 if(r.event&&labels.length)caption=labels[0]+'. '+caption
 if(m.id==='mixer')caption='The virtual overload batch increases inertia. The operator reverses the drum, returns it to mixing speed and stows the chute.'
 if(m.id==='ridge'||m.id==='stride')caption='This test increases the simulated working demand. This machine has no suspended load.'
 }else if(tab===3||tab===4){
 values=[[m.group===1?'Suspended load':m.rating,mass],['Load setting',r.labs.percent+'%'],[m.rig==='air'?'Peak bank':m.rig==='float'?'Peak list':'Peak tip angle',deg(['air','float'].includes(m.rig)?r.maxTilt:r.maxTip)],[m.group===1?'Peak sway':'Top speed',m.group===1?deg(r.maxSway):fixed(r.peakSpeed)+' m/s']]
 caption=tab===4?'A separate level-ground run with the load raised before acceleration, turning and braking.':r.labs.slope?'A '+r.labs.slope+'° simulated cross-slope with offset load. The machine can overturn before reaching the pickup.':'Offset loading with the applicable slew, trolley, support or flight controls. The result depends on the mounting and load path.'
 if(r.arrested)caption+=' '+r.arrested.part+' contact arrested the roll at '+deg(r.arrested.angle*180/Math.PI)+'.'
 }else{
 heading=r.event||'Pallet displaced'
 values=[['Pallet mass',mass],['Forward motion',fixed(r.shift)+' m'],['Reverse pitch',deg(r.highPitch*180/Math.PI)],['Top speed',fixed(r.peakSpeed)+' m/s']]
 caption='The operator drove the raised forks into the face of the load. The displacement is measured along the original approach.'
 }
 $('stats').innerHTML=values.map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')
 $('result').textContent=heading;$('caption').textContent=caption
 function sequence(r){return '<small>'+r.type+' · '+fixed(r.seconds,2)+' s</small><div class=bar>'+r.trace.map(([k,t])=>'<code>'+k.replace('+',' + Shift').replace('!','Space').replace('·','Idle')+' '+fixed(t/120)+'s</code>').join('')+'</div>'}
 $('keys').innerHTML=tab>=6?sequence({...stroke,type:'Range',seconds:stroke.n/120}):(tab===1?sequence(l):'')+sequence(r)+sequence(t)
 $('probe').innerHTML='<p>'+m.poses+' poses · '+num(m.transforms)+' mesh transforms · '+m.moving+' changing local transforms. '+(m.warnings.join(' · ')||'No floor or tested wall overlap above 0.5 mm in applicable checks.')+'</p><p>'+m.pair.poses+' additional movement samples · '+num(m.pair.checks)+' triangle mesh pair checks. Contact candidates include pins, rollers, nested beams and sliding seals. Some can be cosmetic intersections. Sampling cannot establish complete clearance.</p><p>New contact pairs · '+(m.pair.new.map(v=>v[0]).join(' &nbsp; · &nbsp; ')||'None detected')+'</p><p>Also present at rest · '+(m.pair.initial.join(' &nbsp; · &nbsp; ')||'None detected')+'</p>'
 $('probe').insertAdjacentHTML('afterbegin','<h3>Combined controls · Helper off</h3>'+m.combined.map(v=>'<p><b>'+v.percent+'% · '+num(v.kg)+' kg</b> &nbsp; '+(v.incident||'Input sequence ended')+'<br>'+v.poses+' poses · '+num(v.checks)+' pair checks · '+v.hits+' new groups</p>').join('')+(m.fixes.length?'<h3>Contact repairs</h3>'+m.fixes.map(c=>'<p><b>'+c.index+' · '+c.pair+'</b><br>'+c.correction+'</p>').join(''):'')+'<h3>Working trials</h3>')
 menu()
 $('list').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
 history.replaceState(null,'','#'+m.id)
}
function step(d){if(visible.length)show(visible[(visible.indexOf(current)+d+visible.length)%visible.length],tab)}
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1)
$('mobile').onchange=e=>{$('group').value='-1';$('search').value='';show(+e.target.value,tab)}
$('search').oninput=$('group').onchange=()=>{menu();if(visible.length&&!visible.includes(current))show(visible[0],tab)}
$('frame').onclick=()=>{$('big').src=$('frame').src;$('zoom').showModal()}
$('frame').onkeydown=e=>{if(e.key==='Enter')$('frame').click()}
$('zoom').onclick=()=>$('zoom').close()
onkeydown=e=>{if(!['INPUT','SELECT'].includes(e.target.nodeName)&&!$('zoom').open&&e.key.startsWith('Arrow')){if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)}}
show(current,6)
</script></html>`,
)
