import { skyName } from './crane-stations.js'
import { projectHud, projectMap, projectReadings } from './project-ui.js'
import { bedHeight, quota } from './soil.js'
import { checkpoint, gateLabel, gateDistance } from './jobs.js'
import { status } from './lab-ui.js'
import { controls, hint, mapDraw, toCode } from './controls.js'
import { rad, craneHeight } from './sim.js'
import {
  createElement,
  ChevronDown,
  Settings,
  Maximize,
  Pause,
  Flag,
  Video,
  Package,
  Warehouse,
  Expand,
  RotateCcw,
  Gamepad2,
  Forklift,
  Truck,
  Construction,
  Volume2,
  VolumeX,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  ArrowUpFromLine,
  MoveDiagonal,
  Weight,
  X,
  Check,
  ShieldCheck,
  Play,
  Gauge,
  MoveHorizontal,
  Anchor,
  HardHat,
  CircleStop,
  Sun,
  Sunset,
  CloudRain,
  Wind,
  Eye,
  EyeOff,
  ScanSearch,
  Search,
  Grid2x2,
} from 'lucide'
const icons = {
  ChevronDown,
  Settings,
  Maximize,
  Pause,
  Flag,
  Video,
  Package,
  Warehouse,
  Expand,
  RotateCcw,
  Gamepad2,
  Forklift,
  Truck,
  Construction,
  Volume2,
  VolumeX,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  ArrowUpFromLine,
  MoveDiagonal,
  Weight,
  X,
  Check,
  ShieldCheck,
  Play,
  Gauge,
  MoveHorizontal,
  Anchor,
  HardHat,
  CircleStop,
  Sun,
  Sunset,
  CloudRain,
  Wind,
  Eye,
  EyeOff,
  ScanSearch,
  Search,
  Grid2x2,
}
export const $ = (sel) => document.querySelector(sel),
  $$ = (sel) => Array.from(document.querySelectorAll(sel)),
  two = (n) => String(n).padStart(2, '0')
const cache = {}
export const icon = (name) => (cache[name] ??= createElement(icons[name]).outerHTML)
for (const el of $$('[data-i]')) el.innerHTML = icon(el.dataset.i)
const ctx = $('#map canvas').getContext('2d')
const stat = (i, k, v, u = '') =>
  `<div class="stat"><label>${icon(i)}${k}</label><strong>${v}<em>${u}</em></strong></div>`
function instrument(s) {
  const m = s.m
  if (s.project)
    return (
      stat('ArrowUpFromLine', s.phase ? 'Hook' : 'Jib', (s.phase ? s.hook : s.head).y.toFixed(1), 'm') +
      stat('MoveHorizontal', 'Radius', Math.hypot(s.head.x, s.head.z).toFixed(1), 'm') +
      stat('Gauge', 'Demand', Math.round(s.usage * 100) + '%') +
      stat('Weight', 'On hook', (s.payload / 1000).toFixed(1), 't')
    )
  if (m.rig === 'tandem')
    return (
      stat('Weight', 'Hoist A', Math.round(s.mass * s.fill * (1 - s.share)), 'kg') +
      stat('Weight', 'Hoist B', Math.round(s.mass * s.fill * s.share), 'kg') +
      stat('Gauge', 'Trim', s.trim.toFixed(2), 'm') +
      stat('ArrowUpFromLine', 'Hook', s.hook.y.toFixed(1), 'm')
    )
  if (m.pivot)
    return (
      stat('ArrowUpFromLine', 'Hook', s.hook.y.toFixed(1), 'm') +
      stat(
        'MoveHorizontal',
        m.rig === 'air' ? 'Altitude' : m.kind === 'gantry' ? 'Travel' : 'Radius',
        (m.rig === 'air'
          ? s.head.y
          : m.kind === 'gantry'
            ? s.extension
            : Math.hypot(s.head.x, s.head.z)
        ).toFixed(1),
        'm',
      ) +
      stat('MoveDiagonal', 'Sway', s.swing.toFixed(1) + '°') +
      stat('Weight', 'Load', s.loaded ? s.mass : 0, 'kg')
    )
  const v = Math.abs(s.speed * 3.6)
  let h = `<div class="mainstat"><div class="gear">${s.parked ? 'P' : v < 0.1 ? 'N' : s.speed < 0 ? 'R' : 'F'}</div><div><strong>${v.toFixed(1)}</strong><em>km/h</em></div></div>`
  if (m.access)
    return (
      h +
      stat('ArrowUpFromLine', 'Lift', Math.round(s.lift * 100) + '%') +
      stat(
        'MoveHorizontal',
        s.inspected ? 'Stow' : m.legs && s.leg < 0.99 ? 'Legs' : 'Reach',
        Math.round(100 * (m.legs && s.leg < 0.99 ? s.leg : s.extension)) + '%',
      ) +
      (m.boom ? stat('Gauge', 'Slew', Math.round(s.slew / rad) + '°') : '')
    )
  if (m.kind === 'mixer')
    return (
      h +
      stat('Gauge', 'Drum', s.rpm.toFixed(1), 'rpm') +
      stat('Weight', 'Mix', (Math.min(8, s.mass / 2400) * s.fill).toFixed(2), 'm³')
    )
  if (m.heel)
    h +=
      stat('ArrowUpFromLine', 'Forks', s.height.toFixed(2), 'm') +
      stat('MoveDiagonal', 'Tilt', Math.round(s.tilt / rad) + '°')
  else if (m.kind === 'roller')
    return (
      h +
      stat('Gauge', 'Vibration', s.vibrate ? (s.highAmplitude ? 'High' : 'Low') : 'Off') +
      stat('MoveHorizontal', 'Strip', Math.round((s.passes / 12) * 100), '%')
    )
  else
    h += stat(
      'ArrowUpFromLine',
      m.kind === 'tipper' ? 'Body' : m.kind === 'dozer' ? 'Blade' : 'Arm',
      Math.round(s.lift * 100),
      '%',
    )
  if (s.clay)
    return (
      h +
      stat('MoveHorizontal', 'Reach', Math.round(100 * s.stick), '%') +
      stat('RotateCcw', 'Tip', Math.round(100 * s.curl), '%') +
      stat('Weight', 'Bucket', Math.round(100 * s.fill), '%')
    )
  if (m.kind === 'dozer') return h + stat('MoveHorizontal', 'Strip', Math.round((s.passes / 12) * 100), '%')
  return h + stat('Weight', 'Load', Math.round(s.mass * s.fill), 'kg')
}
let prev,
  lastMap = -Infinity,
  lastHud = 0
export const isTouch = (opt) => opt.touch || matchMedia('(pointer:coarse)').matches || innerWidth <= 680
export function showWeather(s) {
  const mode = s.weather
  const name = skyName[mode]
  const b = $('#weather')
  b.title = name + (s.project?.weatherLock ? ' · Fixed challenge' : ' · Change conditions (4)')
  b.innerHTML =
    icon({ day: 'Sun', dusk: 'Sunset', rain: 'CloudRain', wind: 'Wind', squall: 'CloudRain' }[mode]) +
    '<span>' +
    name +
    '</span>'
  b.setAttribute('aria-label', b.title)
}
export function setup(s, opt) {
  document.body.classList.remove('incident')
  document.body.classList.toggle('install', !!s.project)
  $('#liftAction').hidden = true
  $('#alignment').hidden = $('#transit').hidden = !s.project
  $('#drill').classList.remove('priority')
  document.body.classList.toggle('touch', isTouch(opt))
  $('#machine i').innerHTML = icon(
    s.m.heel ? 'Forklift' : s.m.pivot ? 'Construction' : s.m.access ? 'ArrowUpFromLine' : 'Truck',
  )
  $('#machine span').textContent = s.m.name
  $('#location span').textContent = s.zone
  $('#location b').innerHTML = icon(s.m.heel ? 'Warehouse' : 'HardHat')
  $('#title').textContent = s.title
  $('#index').textContent = s.project
    ? 'Project ' + two(s.level + 1)
    : s.job?.task
      ? 'Challenge ' + two(s.job.task.index + 1)
      : s.job
        ? 'Shift ' + two(s.job.i + 1)
        : 'Practice ' + two(s.bay ? (s.bay.reverse ? 9 : 8) : s.level + 1)
  $('#segments').innerHTML = '<i></i>'.repeat(
    s.steps.length - (s.project?.wind ? 1 : 0) + (s.job?.gates.length || 0) + (s.job?.park ? 1 : 0),
  )
  $('#map').hidden = !opt.map
  $('#map').classList.remove('big')
  $('#map').setAttribute('aria-expanded', 'false')
  $('#map').title = 'Expand map'
  $('#sound').setAttribute('aria-pressed', String(opt.sound))
  showWeather(s)
  $('#sound').innerHTML = icon(opt.sound ? 'Volume2' : 'VolumeX')
  $('#touch').classList.toggle('excavating', !!s.clay)
  s.concealed = false
  const full = controls(s.m)
  const split = full.findIndex((a) => a[0] === 'Shift') + 1
  const list = full.slice(0, split),
    extras = full.slice(split)
  $('#gauges').title = 'Show live instruments (T)'
  $('#gauges').setAttribute('aria-expanded', 'false')
  $('#telemetry').hidden = true
  const legend = s.clay ? [...list.slice(0, 3), list[4], list[3], ...list.slice(5)] : list
  $('#keys').innerHTML = legend
    .map(
      ([k, n], i) =>
        `<div class="keyset ${!s.project && i >= 5 && k !== 'R F' ? 'optional' : ''}">${k
          .split(' ')
          .map((v) => '<kbd>' + v + '</kbd>')
          .join('')}<span>${n}</span></div>`,
    )
    .join('')
  const btn = (k, i, t = '') =>
    `<button data-key="${toCode(k)}" aria-label="${t || k}" class="${k === 'Space' ? 'stop' : ''}">${i ? icon(i) : ''}${t}</button>`
  const aux = extras
    .map(
      ([k, n, a, t, u]) =>
        '<div>' +
        k
          .split(' ')
          .map((h, i) => btn(h, null, i ? u : t))
          .join('') +
        '</div>',
    )
    .join('')
  const move = s.m.rig === 'air' || !s.m.pivot || s.m.kind === 'boom'
  const joystick = '<button id="stick" aria-label="Analogue control"><i></i></button>'
  const free = list.filter((a) => !['W S', 'A D', 'Shift', 'Space'].includes(a[0]))
  $('#touch').innerHTML =
    `<div class="pad"><button id="aux" aria-pressed="false">Aux</button>${move ? btn('W', 'ArrowUp') : '<i></i>'}${s.m.pivot ? '<i></i>' : btn('L', null, 'Rear')}${btn('A', 'ArrowLeft')}${btn('Space', 'CircleStop', s.m.pivot ? 'Hold' : 'Brake')}${btn('D', 'ArrowRight')}${btn('Shift', null, 'Creep')}${move ? btn('S', 'ArrowDown') : '<i></i>'}${s.m.pivot ? '<i></i>' : btn('B', null, 'Horn')}</div><div class="hydro primaryBank">${free
      .map(
        ([k, n, a, t, u]) =>
          '<div>' +
          k
            .split(' ')
            .map((h, j) =>
              btn(
                h,
                !j
                  ? u
                    ? k === 'R F'
                      ? s.m.kind === 'excavator'
                        ? 'ArrowLeft'
                        : 'ArrowRight'
                      : 'ArrowUp'
                    : 'Anchor'
                  : k === 'R F'
                    ? s.m.kind === 'excavator'
                      ? 'ArrowRight'
                      : 'ArrowLeft'
                    : 'ArrowDown',
                j ? u : t,
              ),
            )
            .join('') +
          '</div>',
      )
      .join('')}</div><div class="hydro auxBank" hidden>${aux}</div>`
  if (opt.analogue) {
    $('#touch .pad').innerHTML =
      joystick +
      '<button id="aux" aria-pressed="false">Aux</button>' +
      (s.m.pivot ? '<i></i>' : btn('L', null, 'Rear')) +
      btn('Space', 'CircleStop', s.m.pivot ? 'Hold' : 'Brake') +
      btn('Shift', null, 'Creep') +
      (s.m.pivot ? '<i></i>' : btn('B', null, 'Horn'))
  }
}
export function hud(view, now, force = false) {
  const { s, opt } = view
  const gate = !s.project && checkpoint(s)
  // Keep the scene visible until motion ends. Diagnosis belongs in the report.
  if (s.event) {
    if (!s.concealed) {
      document.body.classList.add('incident')
      s.concealed = true
    }
    return
  }
  if (now - lastHud > 90 || force) {
    lastHud = now
    document.body.classList.toggle('manual', !s.helper)
    $('#helper').setAttribute('aria-pressed', String(s.helper))
    const helperText = s.helper ? 'On' : 'Off'
    if ($('#helper b').textContent !== helperText) $('#helper b').textContent = helperText
    if (s.project) {
      status(s)
      projectHud(s, isTouch(opt))
    } else if (!view.hideInfo) {
      const j = s.job,
        slots = $$('#segments i').length
      const offset = s.m.kind === 'tipper' || s.m.kind === 'mixer' ? 0 : 2
      const current = j?.delivered
        ? slots - 1
        : gate && j?.gates.length
          ? offset + j.next
          : s.phase + (j?.next || 0)
      $('#stage').textContent =
        j && s.clay?.sand
          ? 'Path ' + s.source.path + ' · ' + s.source.section + '/' + j.rounds / 2
          : j?.rounds > 1
            ? 'Part ' + (j.round + 1) + ' / ' + j.rounds
            : two(Math.min(current + 1, slots)) + ' / ' + two(slots)
      const waiting = s.helper && (s.traffic?.active || s.traffic?.before) && !s.traffic.ok
      $('#drill').classList.toggle('priority', !!(waiting || s.worker || s.parked))
      $('#step').textContent = gate
        ? gateLabel(s, gate)
        : !s.helper && !s.job
          ? 'Free operation · ' +
            (s.m.pivot
              ? 'SWL ' + Math.round(s.rating).toLocaleString('en-GB') + ' kg'
              : s.clay
                ? Math.round(s.clay.volume * s.clay.density).toLocaleString('en-GB') + ' kg in bucket'
                : s.mass.toLocaleString('en-GB') + ' kg')
          : waiting
            ? 'Yield at the crossing'
            : s.worker
              ? 'Wait for the worker to clear'
              : s.steps[s.phase] || 'Drill complete'
      if (s.clay && j && !s.done)
        $('#step').textContent +=
          ' · ' +
          Math.min(
            100,
            Math.floor(
              (100 * (s.clay.credit + s.clay.marked + s.clay.flights.reduce((sum, p) => sum + p.marked, 0))) /
                quota(s),
            ),
          ) +
          '% of cut'
      $('#hint').textContent = !s.helper
        ? ''
        : s.worker
          ? s.started
            ? 'Watch the crossing and stay stopped.'
            : 'Stay stopped and press ' + (isTouch(opt) ? (s.m.pivot ? 'Hold' : 'Brake') : 'Space') + '.'
          : hint(s, isTouch(opt))
      $$('#segments i').forEach((el, i) => el.classList.toggle('lit', i <= current))
    }
    if ($('#camera span').textContent !== view.name) $('#camera span').textContent = view.name
    $('#camera').setAttribute('aria-label', 'Cycle camera · ' + view.name)
    if (s.project) {
      const cab = $('#cabView')
      const label = view.mode === 8 ? 'Operator seat' : 'Cab detail'
      if (cab.textContent !== label) cab.textContent = label
      cab.setAttribute('aria-pressed', String(view.mode === 8))
    }
    $('#workView').setAttribute('aria-pressed', String(view.mode === 7))
    $('#detail').classList.toggle('on', (view.mode >= 4 && view.mode < 7) || view.mode === 8)
    $('#notice').textContent = s.project
      ? s.alertEnd > s.time
        ? s.alert
        : s.usage > 1
          ? 'Overload · ' + Math.round(100 * s.usage) + '%'
          : ''
      : status(s) || (s.worker ? 'Worker crossing · Stop and wait' : '')
    const active = (key, state) =>
      document.querySelector('[data-key="' + key + '"]')?.classList.toggle('latched', !!state)
    active('KeyK', s.parked)
    active('KeyN', s.lights)
    active('KeyF', s.m.kind === 'roller' && s.vibrate)
    active('KeyJ', s.m.pivot ? s.jack > 0.97 : s.highAmplitude)
    if (view.hideInfo) return
    const t = $('#telemetry')
    if (!t.hidden) {
      const text = s.project ? projectReadings(s) : readings(s)
      if (text !== view.lastReadings) t.innerHTML = view.lastReadings = text
    }
    const gauges = instrument(s)
    if (gauges !== prev) {
      $('#gauges').innerHTML = gauges
      prev = gauges
    }
    if (opt.map && (force || now - lastMap > 145)) {
      lastMap = now
      if (s.project) projectMap(ctx, s)
      else mapDraw(ctx, s, $('#map').classList.contains('big'))
    }
  }
  if (view.hideInfo) return
  const el = $('#marker')
  if (s.project) {
    const p = s.project,
      point = s.phase === 1 ? s.source : p.wind ? { ...s.goal, x: s.goal.x - p.offset } : s.goal
    const { x, y, behind } = view.project(point, point.y + (p.wind ? 2.3 : 1.1))
    el.hidden =
      !s.helper ||
      !opt.markers ||
      behind ||
      view.mode > 2 ||
      s.phase === 0 ||
      s.phase > 3 ||
      s.done ||
      y < 112 ||
      y > innerHeight - 70 ||
      x < 65 ||
      x > innerWidth - 65
    if (!el.hidden) {
      el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%,-100%)'
      el.querySelector('span').textContent = s.phase === 1 ? 'Pickup' : p.wind ? 'Blade root' : 'Roof bay'
    }
    return
  }
  const h = gate
    ? gate.y + 0.24
    : s.clay && s.phase === 0
      ? bedHeight(s.clay, s.source.x, s.source.z) + 0.22
      : s.m.access
        ? s.target.y + 0.21
        : s.m.pivot
          ? s.loaded
            ? 0.28 + (s.platform ? s.goal.y : s.deck)
            : 2.22 + (s.platform ? s.source.y : 0)
          : s.m.heel
            ? s.loaded
              ? s.goal.y + 0.19
              : 1.35
            : 0.96
  const { x, y, behind } = view.project(gate || s.target, h)
  el.hidden =
    (s.m.pivot && (view.mode === 1 || view.mode === 3) && s.phase === 0) ||
    view.mode >= 4 ||
    !s.helper ||
    !opt.markers ||
    behind ||
    s.done ||
    (s.m.heel && !gate && (s.phase === 1 || s.phase === 3)) ||
    (s.m.pivot && s.phase === 1 && !gate) ||
    y < 74 ||
    y > innerHeight - 60 ||
    x < 57 ||
    x > innerWidth - 57
  if (!el.hidden) {
    el.style.transform = `translate(${Math.round(x)}px,${Math.round(Math.max(innerHeight < 540 ? 93 : 119, y))}px) translate(-50%,-100%)`
    el.querySelector('span').textContent =
      s.m.pivot && s.phase === 0
        ? Math.max(0, s.hook.y - craneHeight - s.source.y).toFixed(1) + ' m ↓'
        : (gate ? gateDistance(s, gate) : s.distance).toFixed(1) + ' m'
  }
}

function readings(s) {
  const m = s.m,
    f = (n, u = ' m', d = 2) => n.toFixed(d) + u
  const rows = m.access
    ? [
        ['Platform', f(s.tool.y)],
        ...(['knuckle', 'spider'].includes(m.style) ? [['Joint', f(s.elbow * 100, '%', 0)]] : []),
        ...(m.boom
          ? [
              ['Slew', f(s.slew / rad, '°', 0)],
              ['Radius', f(Math.hypot(s.tool.x - s.x, s.tool.z - s.z))],
            ]
          : []),
        ...(m.scissor ? [['Deck out', f(s.extension * m.reach)]] : []),
        ['Lift rate', f(s.platformVy || 0, ' m/s')],
        ['Payload', f(s.mass, ' kg', 0)],
        ['Supports', m.legs ? f(s.leg * 100, '%', 0) : 'Tyres'],
      ]
    : m.pivot
      ? [
          ['Line', f(s.rope)],
          ['Per fall', f(s.tension, ' kN', 1)],
          [
            m.rig === 'air' ? 'Airspeed' : m.kind === 'gantry' ? 'Traverse' : 'Slew',
            m.rig === 'air'
              ? f(Math.hypot(s.slideV + s.wind.x, s.extV + s.wind.z), ' m/s', 1)
              : m.kind === 'gantry'
                ? f(s.slide)
                : f((s.slew / rad) % 360, '°', 1),
          ],
          [
            m.rig === 'air' ? 'Bank' : m.kind === 'boom' ? 'Boom' : 'Trolley',
            m.rig === 'air'
              ? f(s.bank / rad, '°', 1)
              : m.kind === 'boom'
                ? f(s.boom / rad, '°', 1)
                : f(s.extension),
          ],
          ['Hoist', f(s.lineV, ' m/s')],
          ['Utilisation', f(s.loadRatio * 100, '%', 0)],
        ]
      : [
          [
            m.drive === 'articulated' ? 'Joint' : m.drive === 'skid' ? 'Turn' : 'Steer',
            m.drive === 'skid'
              ? f(s.turn / rad, '°/s', 0)
              : f(
                  (s.steer / rad) * (m.drive === 'articulated' ? (m.kind === 'roller' ? 0.78 : 0.76) : 1),
                  '°',
                  0,
                ),
          ],
          ['Brake', s.parked ? 'Park' : s.braking ? 'On' : 'Off'],
          ...(m.heel
            ? [
                ['Side shift', f(s.sideShift * 1000, ' mm', 0)],
                ['Fork centres', f(s.forkSpacing * 1000, ' mm', 0)],
                ['Reach', f(s.reach)],
                ['Utilisation', f(s.loadRatio * 100, '%', 0)],
              ]
            : m.kind === 'roller'
              ? [
                  ['Drum', f(s.vibration * 100, '%', 0)],
                  ['Strip', f(s.passes)],
                ]
              : m.kind === 'dozer'
                ? [
                    ['Pitch', f((s.curl * 0.26) / rad, '°', 0)],
                    ['Strip', f(s.passes)],
                  ]
                : m.kind === 'mixer'
                  ? [
                      ['Chute', f(s.lift * 100, '%', 0)],
                      ['Swing', f(s.chuteYaw / rad, '°', 0)],
                      ['Poured', f(s.poured, ' m³')],
                      ['Flow', f(s.spill, ' m³/s')],
                    ]
                  : m.kind === 'tipper'
                    ? [
                        ['Body', f((s.lift * 0.95) / rad, '°', 1)],
                        ['Hopper', f(s.fill * 100, '%', 0)],
                      ]
                    : [
                        ['Teeth', f(s.tool.y)],
                        ['Bucket', f(s.fill * 100, '%', 0)],
                        ...(m.kind === 'excavator'
                          ? [
                              [
                                'Stick trim',
                                f((s.stick * (s.stick < 0 ? 0.5 - 0.15 * s.lift : 0.67)) / rad, '°', 0),
                              ],
                              ['Slew', f((s.slew / rad) % 360, '°', 0)],
                            ]
                          : [
                              ['Curl', f((1 - s.curl) * 100, '%', 0)],
                              ['Arm', f(s.lift * 100, '%', 0)],
                            ]),
                      ]),
        ]
  if (m.rig === 'float') rows.push(['List', f(s.list / rad, '°', 1)], ['Heave', f(s.heave)])
  if (m.rig === 'air')
    rows.push(
      ['Altitude', f(s.head.y)],
      ['Climb', f(s.altitudeRate, 'm/s', 1)],
      ['Rotor', f(s.rotorSpeed * 181, ' rpm', 0)],
      ['Power', f(s.airPower * 100, '%', 0)],
      ['Heading', f((360 + (((s.heading / rad) * -1) % 360)) % 360, '°', 0)],
    )
  if (m.rig === 'float') rows.push(['Trim', f(s.trimHull / rad, '°', 1)])
  if (m.pivot) rows.push(['SWL', f(s.rating, ' kg', 0)])
  if (s.clay)
    rows.push(
      ['Excavated', f(s.clay.removed, ' m³')],
      ['In bucket', f(s.clay.volume * 1000, ' L', 1)],
      ['Cut depth', f(s.clay.depth * 100, ' cm', 1)],
      ['Outside target', f(s.clay.spilled, ' m³')],
      ['Delivered', f(s.clay.delivered, ' m³')],
    )
  if (m.pivot)
    rows.push(
      ['Wind', f(Math.hypot(s.wind.x, s.wind.z), ' m/s', 1)],
      m.rig === 'air' ? ['Pitch', f(s.airPitch / rad, '°', 1)] : ['Deck', f(s.deck)],
    )
  else
    rows.push(
      ['Ground', s.surface],
      ['Grip', f(s.grip * 100, '%', 0)],
      ['Stop est.', f(s.brakeDistance)],
      ['Slip', f(s.slip * 100, '%', 0)],
    )
  if (s.jack != null) rows.push(['Jacks', s.jack >= 0.99 ? 'Set' : s.jack < 0.01 ? 'Stowed' : 'Moving'])
  if (!s.helper) {
    if (m.pivot) rows.push(['Slack', f(s.slack || 0)], ['Hoist stress', f(100 * s.breakage, '%', 0)])
    else rows.push(['Brake', f(100 * s.brakePressure, '%', 0)], ['Wheel lift', f(s.liftGap * 1000, ' mm', 0)])
    if (m.heel)
      rows.push(
        [
          'Pallet',
          s.loaded
            ? 'On forks'
            : s.pushing
              ? 'Pushing'
              : s.drop
                ? 'Dropped'
                : Math.hypot(s.freeVx, s.freeVz) > 0.03
                  ? 'Sliding'
                  : 'At rest',
        ],
        [
          'Load motion',
          f(s.loaded ? Math.hypot(s.slideSideV, s.slideFrontV) : Math.hypot(s.freeVx, s.freeVz), ' m/s', 2),
        ],
      )
    if (['loader', 'excavator', 'tipper'].includes(m.kind))
      rows.push(['Spill', f((s.spilled || s.dropLoss) * 100, '%', 1)])
    if (s.strike?.component)
      rows.push(['Contact', s.strike.component], ['Mean force', f(s.strike.force, ' kN', 1)])
  }
  rows.push(['Margin', f(s.stability * 100, '%', 0)], ['Impacts', String(s.contacts)])
  return (
    rows.map(([n, v]) => '<div>' + n + '<b>' + v + '</b></div>').join('') +
    '<span>' +
    (s.lights ? 'Lights on' : 'Lights off') +
    ' · ' +
    (s.precise ? 'Creep' : 'Standard') +
    ' · ' +
    Math.round(s.usage * 100) +
    '% demand' +
    '</span>'
  )
}
