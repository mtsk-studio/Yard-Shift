import { station } from './crane-stations.js'
import { degree, climbLift, sectionTravel } from './installation.js'
const { abs, hypot, round, cos, sin } = Math
const tonnes = (n) => (n / 1000).toFixed(1) + ' t'
const pct = (n) => Math.floor(n * 100) + '%'
const find = (id) => document.getElementById(id)
const write = (el, value) => {
  if (el.textContent !== value) el.textContent = value
}
// A green indication always comes from the exact predicate used by the rig.
// Give the operator the correction at both lifting points, plus actual drift.
export function alignment(s, touch) {
  const p = s.project,
    w = p.wind,
    t = s.phase,
    op = station(s)
  const txt = (code, name) => (touch ? name : code)
  const up = txt('E', 'Lift'),
    down = txt('Q', 'Lower')
  const a = txt('A', '←'),
    d = txt('D', '→')
  const out = txt(w ? 'S' : 'R', w ? '↓' : 'Out'),
    inward = txt(w ? 'W' : 'F', w ? '↑' : 'In')
  const actionKey = op ? txt(op[0], op[2]) : ''
  const fmt = (v, n = 2) => abs(v).toFixed(n)
  const yaw = p.yaw / degree,
    roll = p.roll / degree
  const angle = p.deltaA / degree,
    h = p.yGap
  const speed = Math.max(p.speed, abs(s.vy))
  const distance = t === 1 ? p.hookError : p.lateral
  const trial = t === 1 ? 'Pickup' : w ? 'Root' : 'Ends'
  const showAngle = abs(angle) > 0.078
  const showRadius = abs(p.deltaR) > 0.055
  const working = t === 3 && !w && !p.inGuide
  let ready = false,
    action = '',
    data = '',
    progress = 0
  if (!t) {
    action = touch ? op[1] + ' · Tap or hold' : 'Hold ' + actionKey + ' · ' + op[1]
    data = [
      'Jack ' + p.jack.toFixed(2) + ' / 6.32 m',
      'Section ' + (p.insert * sectionTravel).toFixed(2) + ' / ' + sectionTravel + ' m',
      'Gap ' + fmt(p.jack - 6) + ' m',
      'Left pins ' + pct(p.pins[0]),
      'Right pins ' + pct(p.pins[1]),
      'Rails in ' + pct(p.rails),
      '4 pins seated · Rails clear',
    ][p.stage]
    progress = p.climb
  } else if (t === 1 && w && (p.opening || p.pendingGrip || (!p.held && p.clamp))) {
    action = p.opening
      ? 'Opening the yoke'
      : p.pendingGrip
        ? 'Settling on the blade'
        : touch
          ? 'Tap Open to reset the jaws'
          : 'Jaws empty · G to open'
    data = p.opening || p.pendingGrip ? 'Wait for the pads' : 'No blade held'
    progress = p.opening ? 1 - p.clamp : p.clamp
  } else if (t === 1 && p.held) {
    action = w ? 'Closing yoke' : 'Engaging both shackle pins'
    data =
      pct(p.clamp) +
      (w && !s.helper ? (touch ? ' · Tap Rig to reverse' : ' · G to reverse') : ' · Keep controls neutral')
    progress = p.clamp
  } else if ((t === 1 && p.onPick) || (t === 3 && p.ready)) {
    ready = true
    action = touch
      ? 'Tap to ' + op[1].toLowerCase()
      : (t === 1 ? 'Tap ' : 'Press ') + actionKey + ' · ' + op[1]
    data =
      t === 1
        ? tonnes(s.mass) + ' gross · ' + tonnes(s.rating) + ' limit'
        : w
          ? 'Indexed · Feed next'
          : 'In guides · Lower next'
  } else if (t === 1 || t === 3) {
    const skew = w && t === 1 && abs(p.fit.angle) >= 0.045
    const pitch = w && t === 3 && abs(roll) >= 1.5
    const twist = t === 3 && abs(yaw) >= (w ? 0.85 : 1.45)
    const settling = !showAngle && !showRadius && distance > (w ? 0.27 : 0.21)
    const steering = showAngle || showRadius
    const canLower = t === 1 || w || p.inGuide
    const adjusted = working ? Math.max(0, p.travelHeight - p.load.y) : h
    const lift = abs(adjusted) > (t === 1 ? 0.1 : 0.16) && !p.turnFirst
    const floating = t === 3 && p.inGuide && p.vertical
    action = skew
      ? 'Turn the yoke parallel to the blade'
      : p.turnFirst
        ? 'Slew clear of the boom first'
        : floating
          ? 'Stop all axes and settle'
          : steering
            ? 'Align the ' + (t === 1 ? 'rig' : w ? 'blade root' : 'girder above the roof')
            : twist
              ? 'Rotate the load in plan'
              : pitch
                ? 'Roll the blade to align the index'
                : settling
                  ? 'Hold to damp swing'
                  : lift
                    ? adjusted < 0
                      ? 'Lower at creep speed'
                      : 'Raise to working height'
                    : 'Stop and steady the rig'
    const hints = []
    if (skew)
      hints.push(
        txt(p.fit.angle > 0 ? 'Z' : 'X', p.fit.angle > 0 ? 'Yaw −' : 'Yaw +') +
          ' ' +
          fmt(p.fit.angle / degree, 1) +
          '°',
      )
    if (showAngle) hints.push((angle > 0 ? a : d) + ' ' + fmt(angle, 1) + '°')
    if (showRadius) hints.push((p.deltaR > 0 ? out : inward) + ' ' + fmt(p.deltaR) + 'm')
    if (lift && (canLower || adjusted > 0)) hints.push((adjusted > 0 ? up : down) + ' ' + fmt(adjusted) + 'm')
    if (twist) hints.push(txt(yaw > 0 ? 'Z' : 'X', yaw > 0 ? 'Yaw −' : 'Yaw +') + ' ' + fmt(yaw, 1) + '°')
    if (pitch)
      hints.push(txt(roll > 0 ? 'F' : 'R', roll > 0 ? 'Pitch −' : 'Pitch +') + ' ' + fmt(roll, 1) + '°')
    data = hints.join('  ·  ') || txt('Space', 'Hold') + ' · Damp sway'
    data += '\n' + trial + ' ' + fmt(distance) + ' m · ' + fmt(speed) + ' m/s'
  } else if (t === 2) {
    action = p.grip?.strength < 1 ? 'Uneven grip · Lower and regrip' : 'Hold ' + up + ' to lift clear'
    data = 'Raise ' + fmt(p.travelHeight - p.load.y, 1) + ' m · ' + pct(s.usage) + ' load'
  } else if (t === 4) {
    action = touch ? op[1] + ' · Tap or hold' : 'Hold ' + actionKey + ' · ' + op[1]
    progress = p.seat < 1 ? p.seat : p.lock
    data =
      p.seat < 1 ? (w ? 'Insertion ' : 'Seating ') + pct(p.seat) : pct(p.lock) + ' secured · Rig attached'
  } else if (t === 5) {
    action = 'Hold ' + down + ' to unload slings'
    progress = p.slack
    data = pct(p.slack) + ' transferred · ' + tonnes(s.payload) + ' on hook'
  } else if (t === 6) {
    action = p.opening ? 'Opening rig' : 'Tap ' + actionKey + ' to release'
    data = 'Supported · ' + tonnes(s.mass - p.rigMass) + ' fixed'
    ready = !p.opening
    progress = 1 - p.clamp
  } else if (t === 7) {
    action = 'Raise clear with ' + up
    data = fmt(Math.max(0, s.hook.y - s.goal.y - p.rigHeight), 1) + ' / 3.1 m · Rig free'
  }
  return { action, data, ready, progress }
}
export function projectHud(s, touch) {
  const p = s.project,
    ui = alignment(s, touch),
    offset = p.wind ? 1 : 0
  write(
    find('stage'),
    p.practice
      ? 'Rehearsal'
      : s.phase === 0
        ? 'Climb ' + (p.stage + 1) + ' / 7'
        : p.bays.length > 1
          ? 'Girder ' + Math.min(p.bays.length, p.index + 1) + ' / ' + p.bays.length
          : Math.min(s.phase + 1 - offset, s.steps.length - offset) + ' / ' + (s.steps.length - offset),
  )
  write(find('step'), s.steps[s.phase] || 'Installation complete')
  write(find('hint'), ui.action)
  const gauge = find('alignment')
  write(gauge, ui.data)
  gauge.classList.toggle('ready', ui.ready)
  find('segments')
    .querySelectorAll('i')
    .forEach((el, i) => el.classList.toggle('lit', i + offset <= s.phase))
  const b = find('transit')
  write(b, p.speedup === 1 ? 'Transit 1×' : p.fast ? 'Hoist 4×' : 'Transit 4×')
  b.setAttribute('aria-pressed', String(p.speedup === 4))
  const wind = find('anemometer')
  write(
    wind,
    (s.wind.x >= 0 ? '↘ ' : '↙ ') + p.windNow.toFixed(1) + ' m/s' + (p.weatherLock ? ' · Fixed' : ''),
  )
  const pitch = find('pitchMeter')
  pitch.hidden = !p.wind || s.phase > 4
  if (!pitch.hidden) {
    const degrees = p.roll / degree
    find('bladeIndex').style.transform = 'rotate(' + -degrees + 'deg)'
    write(find('pitchValue'), (degrees > 0 ? '+' : '') + degrees.toFixed(1) + '°')
    pitch.classList.toggle('indexed', abs(degrees) < 1.5)
    write(
      find('pitchHint'),
      s.phase === 1
        ? 'Blade on stands'
        : abs(degrees) < 1.5
          ? 'Index matched'
          : (touch ? 'Pitch ' + (degrees > 0 ? '−' : '+') : degrees > 0 ? 'F' : 'R') + ' to roll',
    )
  }
  const op = station(s)
  const button = find('liftAction')
  button.hidden = !op || s.done
  if (op) {
    button.dataset.key = 'Key' + op[0]
    button.title = op[1] + (op[0] === 'G' ? ' · Tap once' : ' · Tap to step or hold to move')
    write(button, (touch ? '' : op[0] + '  ·  ') + op[1])
    button.style.setProperty('--stroke', pct(ui.progress))
  }
}
export function projectMap(c, s) {
  const p = s.project,
    w = p.wind
  c.save()
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.clearRect(0, 0, 440, 358)
  c.translate(w ? 173 : 220, w ? 247 : 229)
  const k = w ? 3.05 : 4.72
  c.scale(k, k)
  function line(a, b, color, size) {
    c.beginPath()
    c.moveTo(a.x, a.z)
    c.lineTo(b.x, b.z)
    c.strokeStyle = color
    c.lineWidth = size / k
    c.stroke()
  }
  function dot(q, color, r, ring = false) {
    c.beginPath()
    c.arc(q.x, q.z, r / k, 0, Math.PI * 2)
    if (ring) {
      c.strokeStyle = color
      c.lineWidth = 4 / k
      c.stroke()
    } else {
      c.fillStyle = color
      c.fill()
    }
  }
  for (let i = -90; i <= 90; i += 10) {
    line({ x: i, z: -90 }, { x: i, z: 90 }, '#ffffff12', 1.4)
    line({ x: -90, z: i }, { x: 90, z: i }, '#ffffff12', 1.4)
  }
  c.fillStyle = '#647482'
  if (w) dot({ x: -10, z: -p.setback - 7 }, '#647482', 13)
  else c.fillRect(7, -24, 24, 24)
  const a = { x: 0, z: 0 }
  dot(a, '#e8edf3', 11)
  line(a, s.head, '#ffbc25', 6)
  line(s.head, s.hook, '#ff814b', 4)
  const span = (u, angle, t) => ({ x: u.x + t * cos(angle), z: u.z - t * sin(angle) })
  const beam = (u, angle, col) => line(span(u, angle, -p.offset), span(u, angle, p.length - p.offset), col, 8)
  beam(s.goal, 0, '#4dd9bc')
  beam(p.load, p.yaw, '#ffac3b')
  dot(s.hook, '#fff', 8)
  dot(p.aim, '#4eeac0', 17, true)
  c.restore()
}
export function projectReadings(s) {
  const p = s.project
  const row = (name, val) => '<div>' + name + '<b>' + val + '</b></div>'
  return (
    row('Gross', tonnes(s.mass)) +
    row('At radius', tonnes(s.rating)) +
    row('Wind', hypot(s.wind.x, s.wind.z).toFixed(1) + ' m/s') +
    row('Per fall', s.tension.toFixed(1) + ' kN') +
    row('Swing', s.swing.toFixed(1) + '°') +
    row('Drift', p.speed.toFixed(2) + ' m/s') +
    row(
      p.wind ? 'Root error' : 'End error',
      (p.wind ? p.rootError : Math.max(p.rootError, p.farError)).toFixed(2) + ' m',
    ) +
    row('Hoist', s.lineV.toFixed(2) + ' m/s') +
    '<span>' +
    pct(s.usage) +
    ' demand · ' +
    pct(s.stability) +
    ' margin</span>'
  )
}
export function projectLab(s, show, start, close) {
  const p = s.project
  show(
    'Load and stability lab',
    '<p>' +
      s.m.name +
      ' · ' +
      s.title +
      '</p><div class="guide">At pickup radius <strong>' +
      tonnes(s.reference) +
      '</strong></div>' +
      '<label class="guide" for="gross">Gross lift <b id="trial"></b></label><input style="width:100%" type="range" id="gross" min="' +
      Math.ceil(((p.rigMass + 1000) / s.reference) * 100) +
      '" max="200" value="' +
      round((100 * s.mass) / s.reference) +
      '">' +
      (p.wind
        ? '<label class="guide" for="ground">Mat support <b id="supportVal"></b></label><input type="range" style="width:100%" min="35" max="100" id="ground" value="' +
          round(100 * s.support) +
          '">'
        : '') +
      '<p>Gross lift includes ' +
      tonnes(p.rigMass) +
      ' of rigging. Capacity varies with radius. Helper is ' +
      (s.helper
        ? 'on. The limiter blocks an overloaded pickup.'
        : 'off. An overload can cause a dropped load.') +
      '</p><p class="note">Fictional training limits. This simulation cannot be used to plan lifts.</p>' +
      '<div class="actions"><button id="labCancel">Back</button><button id="trialStart" class="primary">Run test</button></div>',
  )
  const update = () => {
    find('trial').textContent =
      tonnes((s.reference * find('gross').value) / 100) + ' · ' + find('gross').value + '%'
    if (p.wind) find('supportVal').textContent = find('ground').value + '%'
  }
  find('gross').oninput = update
  if (p.wind) find('ground').oninput = update
  update()
  find('labCancel').onclick = close
  find('trialStart').onclick = () =>
    start(s.m, s.level, {
      percent: +find('gross').value,
      support: p.wind ? +find('ground').value : 100,
      weather: s.weather,
    })
}
export function projectReport(s, show, start, choose, time) {
  const p = s.project,
    repeat = !!(s.event || s.lab)
  const row = (name, value) => '<div class="guide">' + name + '<strong>' + value + '</strong></div>'
  show(
    s.event?.title || (p.practice ? 'Rehearsal complete' : 'Installation complete'),
    '<p>' +
      s.m.name +
      ' · ' +
      s.title +
      '</p>' +
      (s.event ? '<p>' + s.event.reason + '</p>' : '') +
      (p.wind
        ? row('Blade span', p.length + ' m') + row('Hub height', p.hub + ' m')
        : row('Mast extension', climbLift(p).toFixed(1) + ' m')) +
      row('Connections secured', p.done.length + ' / ' + (p.practice ? 1 : p.bays.length)) +
      row('Gross lift', tonnes(s.mass)) +
      row('Peak utilisation', pct(s.peakUsage)) +
      row('Peak wind', p.peakWind.toFixed(1) + ' m/s') +
      row('Helper interventions', String(s.issues.length)) +
      (p.failed
        ? row('Contact energy', (p.failed.energy / 1000).toFixed(1) + ' kJ') +
          '<p class="reflection">' +
          p.failed.effect +
          '</p>'
        : '') +
      row('Peak swing', s.peakSwing.toFixed(1) + '°') +
      row('Lowest stability margin', pct(1 - s.maxRisk)) +
      (s.issues.length ? '<p class="reflection">Last intervention · ' + s.issues.at(-1).text + '</p>' : '') +
      (!s.event
        ? '<p class="reflection">' +
          (p.wind
            ? 'Discuss how the blade tip moved while the root approached the hub. What changed as the wind picked up?'
            : 'Which end would make contact first if the girder rotated? How did the hook load change as the seats took the weight?') +
          '</p>'
        : '') +
      row('Simulated time', time(s.clock)) +
      '<p class="note">Training simulation only. Results do not establish competence or real equipment limits.</p>' +
      '<div class="actions"><button id="projects">Projects</button><button id="again">Repeat</button><button class="primary" id="advance">' +
      (repeat ? 'Reset project' : s.level === 9 ? 'All projects' : 'Next project') +
      '</button></div>',
    false,
    p.practice ? 'Unscored rehearsal' : s.lab ? 'Test report' : 'Lift report',
  )
  find('projects').onclick = () => choose(s.m)
  find('again').onclick = () => start(s.m, s.level, s.lab)
  find('advance').onclick = () =>
    repeat ? start(s.m, s.level) : s.level === 9 ? choose(s.m) : start(s.m, s.level + 1)
}
