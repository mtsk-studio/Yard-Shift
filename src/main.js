import { climates as skies, skyName, station } from './crane-stations.js'
import { projectLab, projectReport } from './project-ui.js'
import { fastTransit } from './installation.js'
import { rackCount } from './racking.js'
import { challengeStart, weather as challengeWeather } from './challenges.js'
import { jobStart, climates } from './jobs.js'
import { review } from './review.js'
let playback
import { loadLab, report } from './lab-ui.js'
import { thumbstick, gamepad } from './analogue.js'
const stick = thumbstick()
import { facts } from './field-guide.js'
import './ui.css'
import { View } from './view.js'
import { clamp, drills } from './sim.js'
import { groups, fleet as units } from './fleet.js'
import { lifts } from './lifts.js'
import { cranes, trucks } from './heavy.js'
import { controls, FX } from './controls.js'
import { $, $$, icon, hud, setup, two, showWeather } from './hud.js'
import { safety, about } from './safety.js'
const labels = ['Lift trucks', 'Cranes', 'Construction', 'Access lifts'],
  cats = groups,
  all = units
const image = (id) => globalThis.YARDSHIFT_FLEET?.[id] || './fleet/' + id + '.webp'
const time = (n) => two(Math.floor(n / 60)) + ':' + two(Math.floor(n % 60))
const opt = {
  helper: true,
  weather: 'day',
  quality: 'Auto',
  markers: true,
  map: true,
  sound: true,
  volume: 82,
  touch: false,
  analogue: false,
  pad: false,
}
let record = {},
  s,
  view,
  busy = true,
  frame,
  accum = 0,
  dirty = true
try {
  Object.assign(opt, JSON.parse(localStorage.yardshiftPrefs || '{}'))
  record = JSON.parse(localStorage.yardshiftLog || '{}')
} catch {}
opt.volume = Number.isFinite(opt.volume) ? clamp(opt.volume, 0, 100) : 82
const persist = () => {
  try {
    localStorage.yardshiftPrefs = JSON.stringify(opt)
    localStorage.yardshiftLog = JSON.stringify(record)
  } catch {}
}
const fx = new FX(),
  keys = {},
  pointers = new Map(),
  touches = new Map(),
  modal = $('#modal'),
  load = $('#loading'),
  scene = $('#scene')
// Timestamp digital valve changes so a brief stroke between slow frames
// still gets its own physics steps, and a release cannot run for a whole frame.
const edges = []
function pressKey(code) {
  if (!keys[code]) edges.push({ code, at: performance.now(), down: 1 })
  keys[code] = 1
}
function releaseKey(code) {
  // A quick tap can begin and end between physics steps.
  const pending =
    (code === 'KeyJ' && (s?.m.pivot || s?.m.kind === 'roller') && !s?.wasJ) ||
    (code === 'KeyG' && !s?.wasG) ||
    (code === 'KeyF' && s?.m.kind === 'roller' && !s.wasF)
  if (keys[code] && !pending) {
    const at = performance.now()
    const press = s?.project && edges.findLast((e) => e.code === code && e.down)
    edges.push({ code, at: press ? Math.max(at, press.at + 12) : at, down: 0 })
    if (press && at < press.at + 12) edges.sort((a, b) => a.at - b.at)
  }
  keys[code] = pending && keys[code] ? 2 : 0
}
function clearKeys() {
  releaseTask()
  pulse = null
  edges.length = 0
  stick.clear()
  for (const k in keys) delete keys[k]
  touches.clear()
  pointers.clear()
  for (const b of $$('.pressed')) b.classList.remove('pressed')
  if (view) view.backwards = false
}
function close() {
  if (modal.open) modal.close()
  dirty = true
  frame = performance.now()
  clearKeys()
}
function failure(e) {
  console.error(e)
  busy = true
  load.hidden = false
  load.innerHTML =
    '<div class="brand">YARD <span>SHIFT</span></div><span>Could not start the 3D yard. Check WebGL 2 and hardware acceleration.</span><span id="cause"></span><button class="solid">Retry</button>'
  $('#cause').textContent = e.message
  $('#loading button').onclick = () => location.reload()
}
async function start(m, level = 0, lab = null, guided = false) {
  fx.set(false, s, keys)
  if (guided) {
    opt.helper = true
    persist()
  }
  close()
  document.activeElement?.blur()
  busy = true
  load.hidden = false
  await new Promise((res) => requestAnimationFrame(res))
  try {
    s = await view.load(m, level, lab)
    setup(s, opt)
    view.lastMotion = view.lastDraw = performance.now()
    hud(view, performance.now(), true)
    load.hidden = true
    busy = false
    dirty = true
    accum = 0
    frame = performance.now()
  } catch (e) {
    failure(e)
  }
}
// A completed run may open this dialog while the finger is still down on a
// control. Consume that release without dismissing the new result or pressing
// a button underneath. Keyboard and assistive activation have detail zero.
let pressedInDialog = false
modal.addEventListener('pointerdown', () => (pressedInDialog = true), true)
modal.addEventListener(
  'click',
  (e) => {
    if (e.detail && !pressedInDialog) {
      e.preventDefault()
      e.stopImmediatePropagation()
    }
    pressedInDialog = false
  },
  true,
)
function show(title, html, wide = false, sub = 'Yard Shift') {
  pressedInDialog = false
  clearKeys()
  if (s?.done && !s.event && !modal.open) fx.finish()
  else fx.set(false, s, keys)
  modal.className = wide ? 'wide' : ''
  modal.innerHTML = `<div class="spread"><div><div class="eyebrow">${sub}</div><h2 id="dialogTitle">${title}</h2></div><button class="close" title="Close" aria-label="Close">${icon('X')}</button></div>${html}`
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
  $('.close').onclick = () => (s.done ? menu() : close())
}
function fleet(tab = cats.findIndex((v) => v.includes(s.m))) {
  const icons = ['Forklift', 'Construction', 'Truck', 'ArrowUpFromLine']
  const categories = labels
    .map(
      (name, i) => `<button data-tab="${i}">${icon(icons[i])}${name}<span>${cats[i].length}</span></button>`,
    )
    .join('')
  show(
    'Choose machine',
    `<div class="libraryTools">
      <div class="tabs" role="group" aria-label="Machine categories">${categories}</div>
      <label class="finder">${icon('Search')}
        <input type="search" id="findMachine" placeholder="Search all machines" aria-label="Search all machines" autocomplete="off" spellcheck="false" />
      </label>
    </div>
    <div id="matches" role="status" hidden></div>
    <div class="fleet"></div>`,
    true,
    'Equipment library  /  ' + all.length + ' machines',
  )
  const input = $('#findMachine')
  const normal = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '')
  const aliases = {
    summit700: 'wind farm turbine windmill fan blade large crawler heavy lift',
    highline: 'high-rise skyscraper building tower climb extension mast girder',
    skyhook: 'helicopter aerial crane',
    harbour: 'floating crane vessel',
    mixer: 'concrete cement mixer',
    tandem: 'tandem lift',
  }
  const render = () => {
    const terms = input.value.trim().split(/\s+/).map(normal).filter(Boolean)
    const rows = terms.length
      ? all.filter((m) => {
          const group = cats.findIndex((group) => group.includes(m))
          const haystack = normal(
            [m.name, m.desc, labels[group], m.kind, aliases[m.id], m.heel ? 'forklift flt' : ''].join(' '),
          )
          return terms.every((term) => haystack.includes(term))
        })
      : cats[tab]
    for (const b of $$('[data-tab]')) {
      const selected = !terms.length && Number(b.dataset.tab) === tab
      b.classList.toggle('active', selected)
      b.setAttribute('aria-pressed', String(selected))
    }
    const matches = $('#matches')
    matches.hidden = !terms.length
    matches.textContent = rows.length
      ? rows.length + (rows.length === 1 ? ' match' : ' matches') + ' across all categories'
      : 'No matching machines. Try a model name or equipment type.'
    const grid = $('.fleet')
    grid.innerHTML = rows
      .map(
        (m) =>
          `<button class="vehicle ${m === s.m ? 'active' : ''}" data-unit="${m.id}" ${m === s.m ? 'aria-current="true"' : ''}>
        ${m === s.m ? '<span class="tick">' + icon('Check') + '</span>' : ''}
        <img alt="" src="${image(m.id)}" /><strong>${m.name}</strong><span class="sub">${m.desc}</span>
      </button>`,
      )
      .join('')
    grid.scrollTop = 0
    modal.scrollTop = 0
    for (const b of $$('[data-unit]')) b.onclick = () => choose(all.find((m) => m.id === b.dataset.unit))
  }
  for (const b of $$('[data-tab]'))
    b.onclick = () => {
      tab = Number(b.dataset.tab)
      input.value = ''
      render()
    }
  input.oninput = render
  input.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing && $$('[data-unit]').length === 1) {
      e.preventDefault()
      choose(all.find((m) => m.id === $('[data-unit]').dataset.unit))
    }
  }
  render()
}
function choose(m) {
  const first = jobStart(m),
    menuItems = drills(m),
    expert = first + challengeStart(m)
  const extra = rackCount(m),
    lastJob = menuItems.length - extra
  const modeFor = (i) => (i < first || i >= lastJob ? 'base' : i < expert ? 'shift' : 'challenge')
  const heading = (i) =>
    i < first || i >= lastJob
      ? (m.project ? 'Project ' : 'Practice ') + two(i >= lastJob ? first + i - lastJob + 1 : i + 1)
      : i >= expert
        ? 'Challenge ' + two(i - expert + 1) + ' · ' + challengeWeather[i - expert]
        : 'Shift ' +
          two(i - first + 1) +
          ' · ' +
          climates[i - first] +
          ' · ' +
          (i - first < 2 ? 'Core' : i - first < 5 ? 'Advanced' : 'Expert')
  const done = menuItems.filter((_, i) => record[m.id + i]).length
  const places =
    m.project || m.access || m.rig
      ? []
      : m.heel
        ? [[5, 'Outdoor yard'], ...(m.variant === 'jack' ? [] : [[6, 'Load a flatbed']])]
        : [
            [
              4,
              m.pivot
                ? 'Steel frame erection'
                : m.kind === 'excavator'
                  ? 'Wet clay excavation'
                  : 'Terminal works',
            ],
          ]
  const destinations = places.length
    ? `<div class="destinations">${places.map(([i, text]) => `<button data-route="${i}">${text} →</button>`).join('')}</div>`
    : ''
  show(
    m.name,
    `<p>${m.desc} · ${m.project ? 'Heavy lift projects' : m.heel ? 'Warehouse & outdoor' : m.rig ? 'Special lifts' : m.access ? 'Work at height' : m.pivot ? 'Yard & building' : 'Civil works'}</p>${facts(m)}
    <div class="jobToggle" ${m.project ? 'hidden' : ''} role="group" aria-label="Exercise type">
      <button data-mode="base">Practice <b>${first + extra}</b></button>
      <button data-mode="shift">Full shifts <b>${expert - first}</b></button>
      <button data-mode="challenge">Challenges <b>${lastJob - expert}</b></button>
    </div>
    <div id="shortcuts">${destinations}</div>
    <div id="jobList">${menuItems
      .map(
        ([n, d], i) =>
          `<button class="option ${s.m === m && s.level === i ? 'active' : ''}" data-level="${i}"><div class="eyebrow">${heading(i)} ${record[m.id + i] ? ' · Completed' : ''}</div><strong>${n}</strong><span class="sub">${d}</span></button>`,
      )
      .join(
        '',
      )}</div><div class="actions"><button id="backFleet">${icon('Grid2x2')} All machines</button><button id="safety">${icon('ShieldCheck')} Safety check</button></div>`,
    false,
    done + ' / ' + menuItems.length + ' completed',
  )
  const switchMode = (mode) => {
    for (const b of $$('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === mode))
    for (const b of $$('[data-level]')) b.hidden = modeFor(+b.dataset.level) !== mode
    $('#shortcuts').hidden = mode !== 'base'
    modal.scrollTop = 0
  }
  for (const b of $$('[data-mode]')) b.onclick = () => switchMode(b.dataset.mode)
  switchMode(modeFor(s.m === m ? s.level : 0))
  for (const b of $$('[data-route]')) b.onclick = () => start(m, +b.dataset.route)
  for (const b of $$('[data-level]')) b.onclick = () => start(m, +b.dataset.level)
  $('#backFleet').onclick = () => fleet(cats.findIndex((a) => a.includes(m)))
  $('#safety').onclick = () => safety(m, show, choose)
}
function helper() {
  if (!s || busy || playback || s.event) return
  opt.helper = s.helper = !s.helper
  if (!s.helper) {
    s.hold = false
    s.alertEnd = 0
  }
  if (s.helper && !s.lab) s.motion = null
  persist()
  hud(view, performance.now(), true)
  dirty = true
}
function lab() {
  if (s.project) return projectLab(s, show, start, close)
  loadLab(s, show, start, close)
}
function menu() {
  if (playback) {
    playback.ended()
    return
  }
  if (s.done && (!s.helper || s.lab || s.event)) return choose(s.m)
  show(
    s.done ? 'Run complete' : 'Practice paused',
    `<p>${s.m.name} · ${s.title} · ${time(s.clock)}</p><div class="actions">${s.done ? '' : '<button class="primary" id="resume">' + icon('Play') + ' Resume</button>'}<button id="restart">${icon('RotateCcw')} Restart</button></div><div class="actions"><button id="choose">${icon('Flag')} Drills</button><button id="garage">${icon('Grid2x2')} Machines</button></div><div class="actions"><button id="guide">${icon('Gamepad2')} Controls</button><button id="prefs">${icon('Settings')} Settings</button></div><div class="actions"><button id="check">${icon('ShieldCheck')} Safety check</button><button id="full">${icon('Maximize')} Full screen</button></div><div class="actions"><button id="labMenu">Load lab</button><button id="toggleMenu">Helper ${s.helper ? 'on' : 'off'}</button></div>${s.project ? '<p class="note">Rehearse one lift from a checkpoint · Unscored</p><div class="actions"><button id="pickStart">From pickup</button><button id="jointStart">Final connection</button></div>' : ''}<p class="note">For simulated control practice only. Fictional equipment limits and simplified physics. This cannot qualify you to operate real equipment.</p>`,
  )
  $('.close').onclick = s.done ? () => choose(s.m) : close
  if (!s.done) $('#resume').onclick = close
  $('#restart').onclick = () => start(s.m, s.level, s.lab)
  if (s.project) {
    $('#pickStart').onclick = () => start(s.m, s.level, { practice: 'pickup', weather: s.weather })
    $('#jointStart').onclick = () => start(s.m, s.level, { practice: 'connection', weather: s.weather })
  }
  $('#garage').onclick = () => fleet()
  $('#labMenu').onclick = lab
  $('#toggleMenu').onclick = () => {
    helper()
    menu()
  }
  $('#choose').onclick = () => choose(s.m)
  $('#guide').onclick = help
  $('#prefs').onclick = settings
  $('#check').onclick = () => safety(s.m, show, choose)
  $('#full').onclick = full
}
function help() {
  const list = [
    ...controls(s.m),
    ['C', '', 'Cycle views'],
    ['4', '', 'Cycle daylight, dusk, rain and wind'],
    ...(s.project
      ? [
          ['0', '', 'Cab detail / operator seat'],
          ['9', '', 'Follow the current operation'],
        ]
      : []),
    ['5', '', 'Load and stability lab'],
    ['6', '', 'Helper on / off'],
    ['7', '', 'Hide or show map, drill and instruments'],
    [
      '1 2 3',
      '',
      s.project
        ? s.project.wind
          ? 'Carrier / head / blade flange'
          : 'Climbing frame / trolley / girder seat'
        : s.m.rig === 'float'
          ? 'Vessel / crane cab / bridge'
          : s.m.rig === 'air'
            ? 'Airframe / cockpit / sling camera'
            : 'Inspect frame / cab / attachment',
    ],
    ['T', '', 'Expand live instruments'],
    ['Drag', '', 'Orbit or look around'],
    ['Scroll', '', 'Zoom · pinch on touch'],
    ['M', '', 'Select machine'],
    ['Esc', '', 'Pause or resume'],
  ]
  if (!s.m.pivot) list.push(['B', '', 'Horn'], ['L', '', 'Look back in cab or chase'])
  show(
    'Controls',
    `<p>${s.m.desc} · ${s.title}</p>${facts(s.m)}${list
      .map(
        ([k, n, a]) =>
          `<div class="guide"><span>${a}</span><div>${k
            .split(' ')
            .map((key) => '<kbd>' + key + '</kbd>')
            .join('')}</div></div>`,
      )
      .join(
        '',
      )}<p>Hold controls to move. Use Creep for fine adjustments. Settings offers a touch stick and standard gamepad input. Push the stick farther for a stronger response. Click the gauges for live instruments. On touch screens, tap Aux for the second control bank. Tap the drill panel to change the exercise. Drag to look around and cycle the camera to reset the view.</p>${opt.pad ? '<p>Use the left stick for motion and the right for tools. A operates the horn or rig, LB engages creep, RB brakes, clicking the left stick toggles Park, and X toggles the roller. Use triggers for reach or excavator slew. D-pad up extends the excavator stick and down pulls it in.</p>' : ''}<p class="note">${s.project ? (s.project.wind ? 'Pitch rolls the blade about its long axis. Line up the orange index marks. Once the guides engage, R feeds the studs and J secures the flange.' : 'Raise the collar with E, feed with R and seat with Q. Pin the left and right sides with A and D, retract with F and confirm with J. At the roof engage the guides with J, seat with Q and bolt each end with A and D.') + ' Tap the yellow action for one short movement or hold it to keep moving. Lower with Q to transfer weight. G releases the unloaded rig. Holding G in free operation can drop a suspended load. Use 8 for faster clear hoists.' : s.m.access || s.m.rig ? s.m.note : s.m.heel ? (s.helper ? 'Pickup is automatic when both forks are aligned. Raise to collect. Stop at B, level the forks, lower and reverse clear.' : 'Helper is off. Fork contact, load centre and entry depth determine whether the load is supported. Press 6 or tap Helper to restore guidance.') : s.m.pivot ? 'Lower to the rigging, wait for sway to settle and press G. Hoist clear before moving. Lower at B, wait and press G again.' : s.clay ? 'Set Tip near 40%. Reach out (I), lower (Q), pull in (U) and curl (Z). Each pass collects only what the teeth cut. Lift clear (E), centre reach, slew (R / F) and tip (X). Partial deliveries add up.' : 'Follow the active step. The marker measures from the working attachment or the rear discharge point.'}</p><div class="actions"><button id="check">Safety check</button><button id="back" class="primary">Done</button></div>`,
    false,
    s.m.name,
  )
  $('#check').onclick = () => safety(s.m, show, choose)
  $('#back').onclick = close
}
function setWeather(mode) {
  if (s.project?.weatherLock) {
    s.warn('Conditions fixed for this challenge')
    dirty = true
    return
  }
  view.setWeather(mode)
  if (!s.project) opt.weather = s.weather
  showWeather(s)
  persist()
  dirty = true
}
function changeWeather() {
  setWeather(skies[(skies.indexOf(s.weather) + 1) % skies.length])
}
function settings() {
  show(
    'Settings',
    `<div class="guide">Conditions<select aria-label="Conditions" id="conditions" ${s.project?.weatherLock ? 'disabled' : ''}>${skies.map((v, i) => '<option value="' + v + '" ' + (s.weather === v ? 'selected' : '') + '>' + skyName[v] + (s.project?.weatherLock ? ' · Fixed' : '') + '</option>').join('')}</select></div><div class="guide">Graphics<select aria-label="Graphics" id="quality">${['Auto', 'Ultra', 'High', 'Low'].map((l) => `<option ${opt.quality === l ? 'selected' : ''}>${l}</option>`).join('')}</select></div>${Object.entries(
      {
        sound: 'Machine and impact sounds',
        map: 'Site map',
        markers: 'Target markers',
        touch: 'Always show touch controls',
        analogue: 'Analogue touch stick',
        pad: 'Standard gamepad',
      },
    )
      .map(
        ([k, n]) =>
          `<label class="guide">${n}<input type="checkbox" data-opt="${k}" ${opt[k] ? 'checked' : ''}></label>`,
      )
      .join(
        '',
      )}<label class="guide" for="volume">Sound level <output id="levelValue">${opt.volume}%</output><input id="volume" type="range" min="0" max="100" value="${opt.volume}"></label><p>Auto adapts to frame time. High and Ultra smooth fine edges. Ultra uses more GPU memory. Low disables live shadows.</p><p class="note">Practice only. The simulated limits are fictional. Use the applicable manual and supervised training for real equipment.</p><div class="actions"><button id="about">Sources & credits</button><button id="back" class="primary">Done</button></div>`,
  )
  $('#volume').oninput = (e) => {
    opt.volume = +e.target.value
    $('#levelValue').textContent = opt.volume + '%'
    fx.volume(opt.volume / 100)
    persist()
  }
  $('#conditions').onchange = (e) => setWeather(e.target.value)
  $('#quality').onchange = (e) => {
    opt.quality = e.target.value
    view.resize()
    dirty = true
    persist()
  }
  for (const b of $$('[data-opt]'))
    b.onchange = () => {
      opt[b.dataset.opt] = b.checked
      enableAudio()
      setup(s, opt)
      persist()
    }
  $('#back').onclick = close
  $('#about').onclick = () => about(show, settings)
}
function debrief(s) {
  const j = s.job
  if (!j?.task) return ''
  const note = s.clay
    ? 'Delivered ' +
      s.clay.delivered.toFixed(2) +
      ' m³ · Outside target ' +
      s.clay.spilled.toFixed(2) +
      ' m³. ' +
      (s.clay.spilled > 0.001
        ? 'Check stick reach and let rotation stop before tipping.'
        : 'Compare the material cut with the volume delivered.')
    : s.m.pivot
      ? 'Peak sway was ' +
        s.peakSwing.toFixed(1) +
        '°. Watch how early braking changes the time it takes the load to settle.'
      : j.stations
        ? 'Held ' +
          j.rounds +
          ' targets within ' +
          j.task.tolerance +
          ' m. Compare how small changes at the base affect the platform at full extension.'
        : j.strips
          ? 'Finished ' +
            j.rounds +
            ' passes within the marked corridor. Watch how the tool tracks the centre line as you correct your steering.'
          : 'Peak in the slow zones was ' +
            ((j.zonePeak || 0) * 3.6).toFixed(1) +
            ' km/h. ' +
            (j.zonePeak > 1.2
              ? 'Begin slowing before the marked zone.'
              : s.coneCount
                ? 'Check clearance at both ends before steering in.'
                : 'Compare how much distance you needed to stop at each gate.')
  return '<p class="reflection">' + note + '</p>'
}
function results() {
  if (s.project) {
    if (!s.lab && !s.event) {
      record[s.m.id + s.level] = (record[s.m.id + s.level] || 0) + 1
      persist()
    }
    return projectReport(s, show, start, choose, time)
  }
  if ((!s.helper && !s.job) || s.lab || s.event) {
    report(s, show, start, lab, choose)
    if ($('#review'))
      $('#review').onclick = () => {
        close()
        enableAudio()
        playback = review(
          s,
          view,
          () => {
            playback = null
            results()
          },
          (rate) => fx.set(opt.sound && rate > 0, s, keys, view, rate),
        )
      }
    return
  }
  record[s.m.id + s.level] = (record[s.m.id + s.level] || 0) + 1
  persist()
  show(
    s.job?.task ? 'Challenge complete' : s.job ? 'Shift complete' : 'Drill complete',
    `<p>${s.m.name} · ${s.title}</p>${debrief(s)}${s.job ? '<div class="guide">Work completed<strong>' + (s.job.gates.length ? s.job.next + (s.job.next === 1 ? ' gate' : ' gates') : s.job.rounds + ' stages') + '</strong></div>' : ''}<div class="guide">Practice time <strong>${time(s.clock)}</strong></div>${s.m.pivot ? '<div class="guide">Peak sway <strong>' + s.peakSwing.toFixed(1) + '°</strong></div><div class="guide">Peak utilisation <strong>' + Math.round(s.peakLoad * 100) + '%</strong></div>' : '<div class="guide">Peak speed <strong>' + (s.peakSpeed * 3.6).toFixed(1) + ' km/h</strong></div><div class="guide">Cone contacts <strong>' + s.coneCount + '</strong></div>'}<div class="guide">Safety interventions <strong>${s.issues.length}</strong></div>${s.issues.map((v) => `<p>${time(v.at)} · ${v.text}</p>`).join('')}<div class="guide">Minimum stability margin <strong>${Math.round(100 * (1 - s.maxRisk))}%</strong></div><div class="guide">Contacts <strong>${s.contacts}</strong></div>${s.m.kind === 'mixer' ? '<div class="guide">Placed concrete <strong>' + s.poured.toFixed(2) + ' m³</strong></div>' : ''}<p class="note">This run measures practice progress only. It does not assess operator competence.</p><div class="actions"><button id="again">Repeat</button><button id="next" class="primary">${s.level + 1 < drills(s.m).length ? 'Next drill' : 'Change machine'}</button></div>`,
    false,
    'Practice report',
  )
  $('#again').onclick = () => start(s.m, s.level, s.lab)
  $('#next').onclick = () => (s.level + 1 < drills(s.m).length ? start(s.m, s.level + 1) : fleet())
}
function reset() {
  if (!s.started) return start(s.m, s.level, s.lab)
  show(
    'Restart drill?',
    `<p>Your current run will start over. Completed drills stay saved.</p><div class="actions"><button id="cancel">Cancel</button><button class="primary" id="restart">Restart</button></div>`,
  )
  $('#cancel').onclick = close
  $('#restart').onclick = () => start(s.m, s.level, s.lab)
}
async function full() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    show(
      'Full screen unavailable',
      '<p>This browser does not allow full screen here. Use its own view controls to enlarge the yard.</p>',
    )
  }
}
function enableAudio() {
  if (opt.sound) {
    try {
      fx.init()
      fx.volume(opt.volume / 100)
    } catch {
      opt.sound = false
    }
  }
}
// Mobile browsers may give user activation on release instead of press.
addEventListener('pointerup', () => {
  if (opt.sound && !document.hidden && (opt.pad || (fx.a && fx.a.state !== 'running'))) enableAudio()
})
function sound() {
  opt.sound = !opt.sound
  if (!opt.sound) fx.set(false, s, keys)
  enableAudio()
  persist()
  $('#sound').setAttribute('aria-pressed', String(opt.sound))
  $('#sound').innerHTML = icon(opt.sound ? 'Volume2' : 'VolumeX')
  dirty = true
}
function displayInfo() {
  if (!s || busy || s.event) return
  const hidden = (view.hideInfo = !view.hideInfo)
  document.body.classList.toggle('quietHud', hidden)
  const button = $('#displayInfo'),
    label = hidden ? 'Show information' : 'Hide information'
  button.innerHTML = icon(hidden ? 'EyeOff' : 'Eye')
  button.title = label + ' (7)'
  button.setAttribute('aria-label', label)
  button.setAttribute('aria-pressed', String(hidden))
  dirty = true
  hud(view, performance.now(), true)
}
function cabView() {
  if (!s?.project || busy) return
  view.resetCamera(view.mode === 8 ? 1 : 8)
  dirty = true
}
function workView() {
  if (!s?.project) return
  view.resetCamera(view.mode === 7 ? 0 : 7)
  dirty = true
}
function transit() {
  if (!s?.project || busy || s.event) return
  s.project.speedup = s.project.speedup === 1 ? 4 : 1
  dirty = true
}
function camera() {
  view.resetCamera(view.mode >= 4 ? 0 : (view.mode + 1) % 4)
  dirty = true
}
for (const [id, fn] of Object.entries({
  lab,
  transit,
  cabView,
  workView,
  helper,
  weather: changeWeather,
  machine: () => fleet(),
  drill: () => choose(s.m),
  pause: menu,
  help,
  reset,
  settings,
  displayInfo,
  sound,
  camera,
  detail: () => {
    view.resetCamera(
      s.project
        ? view.mode === 8
          ? 4
          : view.mode === 4
            ? 5
            : view.mode === 5
              ? 6
              : 8
        : view.mode < 4
          ? 4
          : view.mode === 6
            ? 0
            : view.mode + 1,
    )
    dirty = true
  },
  fullscreen: full,
  map: () => {
    const open = $('#map').classList.toggle('big')
    $('#map').setAttribute('aria-expanded', String(open))
    $('#map').title = open ? 'Collapse map' : 'Expand map'
    dirty = true
  },
}))
  $('#' + id).onclick = fn
modal.oncancel = (e) => {
  e.preventDefault()
  s.done ? choose(s.m) : close()
}
modal.onclick = (e) => {
  if (e.target !== modal) return
  const b = modal.getBoundingClientRect()
  if (e.x < b.left || e.x > b.right || e.y < b.top || e.y > b.bottom) s.done ? choose(s.m) : close()
}
function telemetry() {
  if (view.hideInfo) displayInfo()
  const t = $('#telemetry')
  t.hidden = !t.hidden
  $('#gauges').setAttribute('aria-expanded', String(!t.hidden))
  dirty = true
}
$('#gauges').onclick = telemetry
function buttons(k) {
  if (k === 'Key8') transit()
  if (k === 'KeyB' && !s.m.pivot) s.hornTime = 0.22
  if (k === 'KeyK' && !s.m.pivot) {
    if (!s.parked && Math.abs(s.speed) > 0.14) s.warn('Stop before setting parking brake')
    else {
      s.parked = !s.parked
      s.warn(s.parked ? 'Parking brake set' : 'Parking brake released')
    }
  } else if (k === 'KeyN') {
    s.lights = !s.lights
    s.warn(s.lights ? 'Work lights on' : 'Work lights off')
  } else if (k === 'KeyL') view.backwards = true
}
const inputCode = (e) =>
  e.code && e.code !== 'Unidentified'
    ? e.code
    : /^[a-z]$/i.test(e.key)
      ? 'Key' + e.key.toUpperCase()
      : /^\d$/.test(e.key)
        ? 'Digit' + e.key
        : e.key
const keyFor = (k) =>
  ({ ArrowUp: 'KeyW', ArrowLeft: 'KeyA', ArrowRight: 'KeyD', ArrowDown: 'KeyS', ShiftRight: 'ShiftLeft' })[
    k
  ] || k
addEventListener('keydown', (e) => {
  if (playback) {
    if (e.code === 'Escape') playback.ended()
    return
  }
  if (busy || e.metaKey || e.ctrlKey || e.altKey || modal.open) return
  if (e.key === 'Tab' || e.key === 'Enter') return
  e.preventDefault()
  if (e.repeat) return
  const k = keyFor(inputCode(e))
  if (/^Digit[123]$/.test(k)) {
    view.resetCamera(3 + Number(k.at(-1)))
    dirty = true
    return
  }
  const fn = {
    Digit0: cabView,
    Digit9: workView,
    Digit8: transit,
    Digit7: displayInfo,
    Digit6: helper,
    Digit5: lab,
    Digit4: changeWeather,
    Escape: menu,
    KeyH: help,
    KeyC: camera,
    KeyT: telemetry,
    KeyM: () => fleet(),
    KeyP: menu,
    KeyV: sound,
  }[k]
  if (fn) {
    fn()
    return
  }
  buttons(k)
  pressKey(k)
  dirty = true
  enableAudio()
})
addEventListener('keyup', (e) => {
  releaseKey(keyFor(inputCode(e)))
  if (e.code === 'KeyL' && view) view.backwards = false
  dirty = true
})
// Bind to the pressed code, since the label may change before release.
const taskButton = $('#liftAction')
let taskPress, taskStart, taskPointer, pulse
function stationKey() {
  if (!s?.project || s.done || s.event) return null
  const op = station(s)
  return op ? 'Key' + op[0] : null
}
function releaseTask(e) {
  if (!taskPress || (e && taskPointer !== e.pointerId)) return
  // A short touch drives one bounded stroke of the current operation. A
  // held control stops on release, at the stage boundary or on focus loss.
  if (e?.type === 'pointerup' && s.time - taskStart < 0.115 && stationKey() === taskPress) {
    pulse = { code: taskPress, end: taskStart + (taskPress === 'KeyG' ? 0.04 : 0.55), phase: s.phase }
  }
  releaseKey(taskPress)
  taskPress = null
  taskButton.classList.remove('pressed')
  dirty = true
}
taskButton.onpointerdown = (e) => {
  if (busy || modal.open || s?.event || taskPress || stationKey() !== taskButton.dataset.key) return
  e.preventDefault()
  taskButton.setPointerCapture(e.pointerId)
  taskPointer = e.pointerId
  pulse = null
  taskStart = s.time
  taskPress = taskButton.dataset.key
  taskButton.classList.add('pressed')
  pressKey(taskPress)
  dirty = true
  enableAudio()
}
taskButton.onpointerup = taskButton.onlostpointercapture = taskButton.onpointercancel = releaseTask
taskButton.onclick = (e) => {
  if (e.detail || busy || modal.open || taskPress || stationKey() !== taskButton.dataset.key) return
  pulse = { code: stationKey(), end: s.time + 0.55, phase: s.phase }
  dirty = true
}
$('#touch').onpointerdown = (e) => {
  if (busy || modal.open || s?.event) return
  if (stick.start(e)) {
    dirty = true
    enableAudio()
    return
  }
  if (e.target.closest('#aux')) {
    const b = $('#aux'),
      on = b.getAttribute('aria-pressed') !== 'true'
    clearKeys()
    b.setAttribute('aria-pressed', String(on))
    $('.primaryBank').hidden = on
    $('.auxBank').hidden = !on
    if (!view.hideInfo && !s.clay && $('#telemetry').hidden === on) telemetry()
    return
  }
  const b = e.target.closest('[data-key]')
  if (!b || busy || modal.open) return
  e.preventDefault()
  b.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, b)
  b.classList.add('pressed')
  buttons(b.dataset.key)
  pressKey(b.dataset.key)
  dirty = true
  enableAudio()
}
$('#touch').addEventListener('pointermove', stick.update)
for (const type of ['pointerup', 'lostpointercapture', 'pointercancel'])
  $('#touch').addEventListener(type, (e) => {
    stick.end(e)
    const b = pointers.get(e.pointerId)
    if (!pointers.delete(e.pointerId)) return
    if (![...pointers.values()].includes(b)) {
      releaseKey(b.dataset.key)
      if (b.dataset.key === 'KeyL') view.backwards = false
      b.classList.remove('pressed')
    }
  })
scene.onpointerdown = (e) => {
  if (modal.open || busy) return
  scene.setPointerCapture(e.pointerId)
  touches.set(e.pointerId, e)
  enableAudio()
}
scene.onpointermove = (e) => {
  const old = touches.get(e.pointerId)
  if (!old) return
  const other = [...touches.values()].find((t) => t.pointerId !== e.pointerId)
  if (other) {
    const dist = (t) => Math.hypot(t.clientX - other.clientX, t.clientY - other.clientY)
    view.zoomBy(Math.max(0.1, dist(old)) / Math.max(0.1, dist(e)))
  } else view.rotate(e.clientX - old.clientX, e.clientY - old.clientY)
  touches.set(e.pointerId, e)
  dirty = true
}
scene.onpointerup = scene.onlostpointercapture = scene.onpointercancel = (e) => touches.delete(e.pointerId)
scene.onwheel = (e) => {
  if (!busy) {
    view.zoomBy(Math.exp(clamp(e.deltaY * 0.001, -0.22, 0.22)))
    dirty = true
  }
}
addEventListener('resize', () => {
  if (!view) return
  view.resize()
  if (s && !busy) {
    if (pointers.size || touches.size || taskPress || pulse) clearKeys()
    setup(s, opt)
  }
  dirty = true
})
addEventListener('blur', () => {
  clearKeys()
  if (s && s.started && !busy && !modal.open) menu()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clearKeys()
    fx.set(false, s, keys)
    if (!modal.open && !busy) menu()
  }
})
scene.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  if (!busy) menu()
})
scene.addEventListener('webglcontextrestored', () => {
  location.reload()
})
function loop(now) {
  requestAnimationFrame(loop)
  if (busy || !s || modal.open || document.hidden) return
  const elapsed = (now - frame) * 0.001
  const dt = clamp(elapsed, 0, 0.125)
  frame = now
  if (playback) {
    playback.frame(dt)
    return
  }
  let active = keys
  const touchAxis = stick.read(s.m)
  if (touchAxis) active = { ...touchAxis, ...Object.fromEntries(Object.entries(keys).filter(([, v]) => v)) }
  if (opt.pad && navigator.getGamepads) {
    const controller = Array.from(navigator.getGamepads()).find((p) => p?.mapping === 'standard')
    if (controller) {
      const park = !!controller.buttons[10]?.pressed
      if (park && !s.wasPadPark) buttons('KeyK')
      s.wasPadPark = park
      active = { ...active, ...gamepad(s.m, controller) }
    }
  }
  const step = 1 / 120
  if (
    !dirty &&
    !edges.length &&
    !s.started &&
    !['float', 'air'].includes(s.m.rig) &&
    !Object.values(active).some(Boolean) &&
    !s.project &&
    s.weather !== 'wind' &&
    s.weather !== 'squall' &&
    s.weather !== 'rain' &&
    !s.deck &&
    s.hornTime === 0
  ) {
    // Preserve the sub-step phase even while the first frame is parked.
    accum = (accum + dt) % step
    return
  }
  accum += dt
  let next = 0
  const transitions = active === keys && edges.length > 0
  if (transitions) {
    active = { ...keys }
    for (let i = edges.length - 1; i >= 0; i--) active[edges[i].code] = 1 - edges[i].down
  }
  while (accum + 1e-10 >= step) {
    if (transitions) {
      const at = now - 1000 * accum
      while (next < edges.length && edges[next].at <= at + 1e-6) {
        const edge = edges[next++]
        active[edge.code] = edge.down
      }
    }
    if (
      pulse &&
      (s.time >= pulse.end || s.phase !== pulse.phase || stationKey() !== pulse.code || active.Space)
    )
      pulse = null
    s.tick(step, pulse ? { ...active, [pulse.code]: 1 } : active)
    if (s.project) {
      s.project.fast = fastTransit(s, active)
      if (s.project.fast)
        for (let i = 1; i < s.project.speedup && fastTransit(s, active); i++) s.tick(step, active)
    }
    accum -= step
  }
  if (!transitions || next === edges.length) edges.length = 0
  else if (next) edges.splice(0, next)
  if (taskPress && stationKey() !== taskPress) releaseTask()
  if (s.event && !s.inputsReleased) {
    clearKeys()
    s.inputsReleased = true
  }
  if (s.wasJ && keys.KeyJ === 2) keys.KeyJ = 0
  if (s.wasG && keys.KeyG === 2) keys.KeyG = 0
  if (s.m.kind === 'roller' && s.wasF && keys.KeyF === 2) keys.KeyF = 0
  fx.set(opt.sound, s, active, view)
  // Hold a lower presentation rate at rest without stopping the fixed-step
  // solver, sounds or UI. Any input or independent motion wakes it immediately.
  const moving =
    dirty ||
    s.event ||
    s.done ||
    s.worker ||
    s.traffic?.speed ||
    s.weather === 'rain' ||
    s.weather === 'squall' ||
    s.weather === 'wind' ||
    (s.project
      ? s.project.speed > 0.035 ||
        Math.abs(s.lineV) > 0.01 ||
        Math.abs(s.vy) > 0.015 ||
        s.project.opening ||
        s.project.held ||
        Math.abs(s.project.rollRate) > 0.01 ||
        pulse
      : s.m.pivot) ||
    s.m.kind === 'mixer' ||
    s.vibrate ||
    s.drop ||
    s.loose ||
    s.clay?.flights.length ||
    s.clay?.relax > 0 ||
    s.clay?.binTime > 0 ||
    Math.abs(s.speed) > 0.001 ||
    Math.abs(s.lateralSpeed) > 0.001 ||
    s.tipAngle > 0 ||
    s.spill ||
    s.impact > 0.01 ||
    s.pump ||
    Object.values(active).some(Boolean)
  if (moving) view.lastMotion = now
  const resting = !moving && now - (view.lastMotion ?? now) > 1600
  if (!resting || now - view.lastDraw >= 66) {
    view.draw(Math.min(0.125, Math.max(dt, (now - (view.lastDraw ?? now)) * 0.001)))
    view.lastDraw = now
    if (s.started && !s.event && !resting && !document.hidden) view.profile(elapsed)
  }
  hud(view, now, dirty)
  dirty = false
  if (s.done) results()
}
async function init() {
  try {
    await new Promise((resolve) => requestAnimationFrame(resolve))
    view = new View(scene, opt)
    // README and classroom links number drills from one, e.g. #titan/5.
    const [entry, number] = location.hash.toLowerCase().slice(1).split('/')
    const selected = units.find((m) => m.id === entry)
    const machine = selected || lifts[0]
    const drill = /^\d{1,2}$/.test(number) ? Number(number) : 0
    const level = selected && drill > 0 && drill <= drills(machine).length ? drill - 1 : 0
    await start(machine, level)
    if (import.meta.env?.DEV)
      globalThis.yard = {
        get s() {
          return s
        },
        view,
        opt,
        all,
        start,
        keys,
        menu,
        close,
        hud,
        fleet,
      }
    requestAnimationFrame(loop)
  } catch (e) {
    failure(e)
  }
}
init()
