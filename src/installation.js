// High-rise and wind farm exercises. Metres, kg, radians, seconds. The
// performance envelopes are fictional for training, never equipment charts.
import { climb, connection, projectWind } from './crane-stations.js'
export { projectWind }
import { startDamage, damageStep, roofContact } from './crane-contact.js'
import { padFit, supportHeight, gripStep, carriedBlade } from './blade-grip.js'
import { impact } from './impacts.js'
const { abs, cos, sin, hypot, min, max, PI, atan2, exp } = Math
export const degree = PI / 180
const limit = (x, a, b) => max(a, min(x, b))
const approach = (a, b, r) => a + limit(b - a, -r, r)
const point = (x, y, z) => ({ x, y, z })
const range = (p) => hypot(p.x, p.z)
const angle = (p) => atan2(-p.x, -p.z)
const wrap = (a) => atan2(sin(a), cos(a))
const windJobs = [
  ['The final blade', 104, 58, 0, 0, 1.2, 36],
  ['East ridge', 108, 62, 5, 0, 2.1, 39],
  ['Pitch index', 106, 60, -7, 12, 2.4, 40],
  ['Far pad', 110, 65, 9, -8, 2.8, 47],
  ['Gust front', 108, 63, -8, -13, 5.8, 38],
  ['Twilight connection', 112, 66, 13, 16, 3.5, 42],
  ['Rain on the ridge', 105, 64, -11, -18, 4.3, 45],
  ['Long rotor', 114, 70, 8, 22, 4, 43],
  ['Crosswind approach', 112, 68, -12, 18, 6.1, 48],
  ['North summit', 114, 72, 15, -24, 5.2, 44],
]
const towerJobs = [
  ['First rooftop girder', [1], 0, 1.1],
  ['West bay', [0], 9, 2],
  ['Outer reach', [2], -12, 2.5],
  ['South frame', [4], 15, 3.1],
  ['Twilight pair', [1, 2], -10, 3.4],
  ['Shear line', [6, 7], 11, 4.6],
  ['Rain deck', [3, 4], -14, 5],
  ['Return swing', [8, 0], 19, 4.5],
  ['Closing span', [3, 4, 5], -17, 6],
  ['Crown steel', [6, 7, 8], 21, 6.5],
]
export function installationList(m) {
  const wind = m.project === 'wind'
  return (wind ? windJobs : towerJobs).map(([name, size, length, , , gust], i) => {
    const breeze = wind ? gust : towerJobs[i][3]
    const job = wind
      ? length + ' m blade · ' + size + ' m hub'
      : 'Climb 6 m · ' + size.length + (size.length > 1 ? ' girders' : ' girder')
    return [
      name,
      job +
        ' · ' +
        (i === 9 ? 'Fixed wind + rain' : (i === 8 ? 'Fixed wind · ' : '') + breeze.toFixed(1) + ' m/s'),
    ]
  })
}
export const girderGoal = (i) => point(11 + (i % 3) * 8, 72.45, -20 + Math.floor(i / 3) * 6)
export function installRating(m, r) {
  return m.project === 'wind' ? min(94000, 2220000 / max(20, r)) : min(40000, 550000 / max(9, r))
}
export const climbLift = (p) => p.jack
export const sectionTravel = 8.24
export const insertFraction = (p) => p.insert
export function projectHead(s) {
  const p = s.project
  const r = p.wind ? 2.5 + 132 * cos(s.boom) : s.extension
  const y = p.wind ? 5.5 + 132 * sin(s.boom) : 80 + climbLift(p)
  return point(-r * sin(s.slew), y, -r * cos(s.slew))
}
export const stagingPoint = (level, index) =>
  point(-15 - index * 6, 1.06, -25 + (level % 3) * 2.5 + index * 5.3)
function nextPiece(s) {
  const p = s.project
  s.source = p.wind
    ? point(35 + (s.level % 3) * 2, 2.7, -11 - (s.level % 4) * 2)
    : stagingPoint(s.level, p.index)
  s.goal = p.wind ? point(-10 + 3 + p.offset, p.hub, -p.setback) : girderGoal(p.bays[p.index])
  // The yoke finishes the last metre axially. First guide the studs to a
  // stand-off point so a vertical approach cannot cut through the hub.
  p.dock = { ...s.goal, x: s.goal.x + (p.wind ? 1.15 : 0) }
  p.load = { ...s.source }
  p.yaw = p.rigYaw = p.startYaw
  p.grip = null
  p.guided = p.releaseArmed = false
  p.pendingGrip = p.list = p.ropeSlack = 0
  p.roll = p.startRoll
  p.lock = p.clamp = p.seat = p.slack = 0
  p.secured = false
  p.turn = p.rollRate = p.releaseHeld = p.dwell = p.trim = 0
  p.ready = p.onPick = false
  p.held = false
  p.opening = false
  s.loaded = false
  s.fill = 0
  s.phase = 1
}
export function initInstallation(s, settings) {
  const m = s.m,
    wind = m.project === 'wind',
    i = s.level
  const [, hub, length, yaw, roll, gust, setback] = windJobs[i]
  const [, bays, skew, breeze] = towerJobs[i]
  const p = (s.project = {
    wind,
    hub,
    length: wind ? length : 8,
    offset: wind ? length * 0.29 : 4,
    setback,
    windSpeed: wind ? gust : breeze,
    bays: wind ? [0] : bays,
    index: 0,
    done: [],
    startYaw: (wind ? yaw : skew) * degree,
    startRoll: wind ? roll * degree : 0,
    rigHeight: wind ? 7.8 : 4.65,
    rigMass: wind ? 10600 : 1050,
    climb: wind ? 1 : 0,
    jack: 0,
    stage: 0,
    lastStage: 0,
    insert: 0,
    pins: [0, 0],
    rails: 0,
    stroke: 0,
    practice: settings?.practice,
    weatherLock: i >= 8,
    peakWind: 0,
    speedup: 1,
    instant: 0,
    stress: 0,
    rootError: 0,
    failed: null,
  })
  s.steps = [
    wind ? 'Check the yoke' : 'Climb the mast',
    wind ? 'Grip the blade' : 'Rig the girder',
    'Hoist clear',
    wind ? 'Align blade root' : 'Align both bearings',
    wind ? 'Fasten the flange' : 'Secure the joints',
    'Transfer the load',
    'Release the rig',
    'Hoist the rig clear',
  ]
  nextPiece(s)
  s.phase = wind ? 1 : 0
  if (p.practice) {
    if (!wind)
      Object.assign(p, {
        climb: 1,
        insert: 1,
        stage: 7,
        lastStage: 7,
        jack: 6,
        rails: 1,
        pins: [1, 1],
        stroke: 1,
      })
    s.phase = 1
    if (p.practice === 'connection') {
      // A suspended start just outside the guides. Roll trim is left to
      // the operator. Use the same solver and contact tests as a full run.
      s.phase = 3
      p.load = { ...p.dock, y: p.dock.y + (wind ? 0.07 : 0.165) }
      p.yaw = 0
      p.clamp = 1
      s.loaded = true
      s.fill = 1
    }
  }
  s.slew = angle(p.load)
  s.extension = wind ? 132 : range(p.load)
  s.boom = wind ? Math.acos((range(p.load) - 2.5) / 132) : 0
  s.head = projectHead(s)
  s.hook = { ...p.load, y: p.load.y + p.rigHeight + (s.loaded ? 0 : 1.7) }
  s.vx =
    s.vz =
    s.swing =
    s.vy =
    s.peakForce =
    s.contacts =
    s.impactPeak =
    s.peakUsage =
    s.peakLoad =
    s.maxRisk =
    s.tipAngle =
    s.incidentTime =
    s.usage =
    s.impactEnergy =
      0
  s.z = s.deck = s.sideAccel = s.slope = 0
  s.stability = 1
  s.special = false
  s.rope = s.head.y - s.hook.y
  s.rating = Math.round(installRating(m, range(s.head)))
  s.reference = Math.round(installRating(m, range(s.source)))
  s.mass =
    settings?.percent != null
      ? Math.round((settings.percent * s.rating) / 100)
      : wind
        ? Math.round(13840 * (length / 58) ** 2.45) + p.rigMass
        : 6450 + i * 480 + p.rigMass
  s.support = wind ? (settings?.support ?? 100) / 100 : 1
  s.lab = settings
  s.history = []
  s.racks = []
  s.solids = []
  s.edge = 'working'
  s.weather =
    settings?.weather && !p.weatherLock
      ? settings.weather
      : i === 9
        ? 'squall'
        : (wind ? i === 5 : i === 4)
          ? 'dusk'
          : i === 6
            ? 'rain'
            : 'day'
  s.radius = 0.4
  s.profile = m.hoist
  s.weatherStart = s.weather
  projectWind(s)
  projectDemand(s)
  updateAim(s)
}
function updateAim(s) {
  const p = s.project
  let aim = s.phase <= 1 ? s.source : p.dock
  if (p.grip && (s.phase === 2 || s.phase === 3)) {
    const g = p.grip
    aim = {
      x: aim.x + g.along * cos(p.yaw) + g.across * sin(p.yaw),
      z: aim.z + g.across * cos(p.yaw) - g.along * sin(p.yaw),
      y: aim.y + g.up + 0.45 * g.slip,
    }
  }
  p.aim = { ...aim, y: aim.y + p.rigHeight - (s.phase === 5 ? 0.63 : 0) + (s.phase === 7 ? 4 : 0) }
  p.yGap = p.aim.y - s.hook.y
  p.deltaR = range(aim) - range(s.head)
  p.deltaA = wrap(angle(aim) - s.slew)
  p.turnFirst = p.wind && s.phase === 3 && abs(p.deltaA) > 19 * degree
  const q = p.load,
    dx = q.x - (s.phase > 3 ? s.goal.x : p.dock.x),
    dz = q.z - s.goal.z
  const off = p.wind ? p.offset : 4
  p.dx = dx + off * (1 - cos(p.yaw))
  p.dz = dz + off * sin(p.yaw)
  p.dy = q.y - s.goal.y
  p.rootError = hypot(p.dx, p.dz, p.dy)
  p.farError = hypot(dx - off * (1 - cos(p.yaw)), dz - off * sin(p.yaw), p.dy)
  p.hookError = hypot(aim.x - s.hook.x, aim.z - s.hook.z)
  p.speed = hypot(s.vx, s.vz)
  const close = abs(p.yaw) < degree * (p.wind ? 0.85 : 1.45) && abs(p.roll) < degree * 1.5
  p.horizontal = hypot(p.dx, p.dz)
  p.otherEnd = hypot(dx - off * (1 - cos(p.yaw)), dz - off * sin(p.yaw))
  p.lateral = p.wind ? p.horizontal : max(p.horizontal, p.otherEnd)
  p.inGuide = p.lateral < (p.wind ? 0.27 : 0.21) && close
  p.still =
    p.speed < 0.19 &&
    abs(s.lineV) < 0.13 &&
    abs(s.vy) < 0.16 &&
    abs(s.slewV) < 0.006 &&
    abs(s.extV) < 0.14 &&
    abs(s.boomV) < 0.0014 &&
    abs(p.turn) < 0.012 &&
    abs(p.rollRate) < 0.012
  p.vertical = p.wind ? abs(p.dy) <= 0.21 : p.dy >= -0.025 && p.dy <= 0.24
  p.ready = s.phase === 3 && p.inGuide && p.vertical && p.still
  if (s.phase === 1 && p.wind) p.fit = padFit(s)
  p.onPick =
    s.phase === 1 &&
    p.still &&
    (p.wind
      ? !p.opening &&
        !p.held &&
        !p.clamp &&
        p.hookError < 0.35 &&
        abs(p.yGap) < 0.16 &&
        abs(p.fit.angle) < 0.045 &&
        min(p.fit.left, p.fit.right) > 0.69
      : p.hookError < 0.21 && abs(p.yGap) < 0.115)
}
export function projectDemand(s) {
  const p = s.project
  const radius = range(s.hook)
  s.rating = installRating(s.m, max(radius, range(s.head)))
  const mass = s.loaded ? s.mass - (s.mass - p.rigMass) * p.slack : p.rigMass
  const airborne = s.hook.y > s.source.y + p.rigHeight + 0.02 || s.phase > 2
  const effective =
    (airborne || s.lineV > 0 ? mass : p.rigMass) * (1 + limit(p.instant / 9.81, -0.16, 0.24)) +
    mass * ((s.slewV ** 2 * radius) / 9.81)
  s.usage = effective / s.rating
  s.loadRatio = s.usage
  s.stability = 1 - s.usage * (p.wind ? 0.82 / max(0.35, s.support) : 0.88)
  s.maxRisk = max(s.maxRisk, 1 - s.stability)
  s.peakUsage = s.peakLoad = max(s.peakLoad, s.usage)
  s.peakSwing = max(s.peakSwing, s.swing)
  s.payload = mass
  s.tension = p.ropeSlack > 0.004 ? 0 : (effective * 9.81) / 1000 / s.profile.falls
  s.peakForce = max(s.peakForce, s.tension)
}
function failure(s, title, reason, drop = false) {
  if (s.event) return
  const p = s.project
  s.event = { title, reason }
  s.contacts++
  s.incidentTime = 0
  startDamage(s, title, drop)
  s.slewV = s.boomV = s.extV = s.lineV = 0
}
// Named obstacles use the actual load span. The per-end tests keep a long blade
// from passing through the tower when its centre is still well clear of it.
function obstacle(s, q) {
  const p = s.project
  const co = cos(p.yaw),
    si = sin(p.yaw)
  if (p.wind) {
    const along = limit((-10 - q.x) * co + (p.setback + 7 + q.z) * si, -p.offset, p.length - p.offset)
    if (q.y < p.hub + 3 && hypot(q.x + co * along + 10, q.z - si * along + p.setback + 7) < 4.35)
      return 'Tower strike'
    const atHub = limit((-10 - q.x) * co + (p.setback + q.z) * si, -p.offset, p.length - p.offset)
    if (abs(q.y - p.hub) < 3.35 && hypot(q.x + co * atHub + 10, q.z - si * atHub + p.setback) < 3.18)
      return 'Hub strike'
    const nearest = limit(-q.x * co + q.z * si, -p.offset, p.length - p.offset)
    if (q.y < 10 && hypot(q.x + co * nearest, q.z - si * nearest) < 9) return 'Carrier strike'
    // At each elevation the two installed blades project to the left of
    // the hub. Test a capsule around the full span of the approaching blade.
    const dy = abs(q.y - p.hub)
    if (dy <= 0.866 * (p.length + 3) + 2) {
      const rx = -10 - dy / Math.sqrt(3)
      const line = limit((rx - q.x) * co + (q.z + p.setback) * si, -p.offset, p.length - p.offset)
      if (hypot(q.x + co * line - rx, q.z - si * line + p.setback) < 3.15) return 'Rotor strike'
    }
    if (q.y < 2.24) return 'Blade ground contact'
  } else {
    return roofContact(s, q)
  }
  return ''
}
// In addition to the load, check the bare spreader, hoist line and boom.
// The rotor is locked, so its two mounted arms intersect a horizontal plane
// at a known X. Both the boom and its fall line are linear between pins.
function rigContact(s) {
  const p = s.project,
    b = s.hook,
    h = s.head
  if (!p.wind) {
    // Flexible tails can slack against the roof. Only the rigid spreader
    // strikes it during withdrawal.
    if (!s.loaded && b.y - 2.05 < 72.91 && b.x > 3.8 && b.x < 34.2 && b.z > -24.65 && b.z < 0.65)
      return 'Spreader strike'
    if (!s.loaded && abs(b.x) < 4.55 && abs(b.z) < 2.15) return 'Mast strike'
    return ''
  }
  // The rope and boom cross the locked rotor plane at most once per member.
  const plane = (x0, y0, z0, pad) => {
    const dz = h.z - z0
    const u = abs(dz) < 0.001 ? 1 : limit((-p.setback - z0) / dz, 0, 1)
    const x = x0 + (h.x - x0) * u,
      y = y0 + (h.y - y0) * u
    if (abs(z0 + dz * u + p.setback) > pad + 1.15 || x > -7 + pad) return false
    const dy = abs(y - p.hub)
    return dy <= 0.866 * (p.length + 3) + pad && abs(x + 10 + dy / Math.sqrt(3)) < 2.4 + pad
  }
  if (plane(-2.5 * sin(s.slew), 5.5, -2.5 * cos(s.slew), 2.1)) return 'Boom strike'
  if (plane(b.x, b.y, b.z, 0.28)) return 'Rope strike'
  const r = range(h),
    u = limit((10 * sin(s.slew) + (p.setback + 7) * cos(s.slew) - 2.5) / (r - 2.5), 0, 1)
  const d = 2.5 + u * (r - 2.5)
  if (
    5.5 + (h.y - 5.5) * u < p.hub + 4 &&
    hypot(10 - d * sin(s.slew), p.setback + 7 - d * cos(s.slew)) < 4.85
  )
    return 'Boom strike'
  if (!s.loaded && b.y < p.hub + 9 && hypot(b.x + 10, b.z + p.setback + 7) < 6.4) return 'Yoke strike'
  if (s.loaded && s.phase < 4 && p.load.y > 5.5) {
    const distance = 2.5 + ((r - 2.5) * (b.y - p.rigHeight - 5.5)) / (h.y - 5.5)
    const x = -distance * sin(s.slew) - b.x,
      z = -distance * cos(s.slew) - b.z
    const co = cos(p.yaw),
      si = sin(p.yaw),
      along = limit(x * co - z * si, -p.offset, p.length - p.offset)
    if (hypot(x - along * co, z + along * si) < 2.62) return 'Blade against boom'
  }
  return ''
}
// Variable-length suspended pendulum. The rope constraint projects velocity
// relative to the moving head. The aerodynamic load varies with blade attitude.
function swing(s, dt, old, payout, bottom) {
  const p = s.project,
    h = s.head,
    q = s.hook,
    dx = h.x - old.x,
    dz = h.z - old.z
  const projected = p.wind ? p.length * (0.65 + 1.85 * abs(cos(p.roll))) : 8.6
  const area = (s.loaded ? projected : 0) + (p.wind ? 10.2 : 1.5)
  const mass = s.loaded ? s.mass : p.rigMass
  const ux = s.wind.x - s.vx,
    uz = s.wind.z - s.vz
  const drag = (0.5 * 1.225 * 1.14 * area * hypot(ux, uz)) / mass
  // Air drag is relative to the wind. A damping line opposes velocity
  // relative to the moving hoist, so long ropes no longer lag metres behind
  // a constant-speed trolley due to artificial world-space friction.
  const natural = Math.sqrt(9.81 / max(3.6, s.rope))
  const damp = natural * (p.brake ? 1.65 : s.helper ? 1.01 : 0.29)
  const nearWork =
    (s.phase === 1 && (p.hookError < 1.6 || hypot(s.source.x - h.x, s.source.z - h.z) < 0.5)) ||
    (s.phase === 3 && p.hookError < 1.6)
  const tag = nearWork && (p.brake || s.helper || p.guided) && (!s.loaded || abs(p.yGap) < 11)
  const guide = tag ? 1.52 : 0
  // As opposed pads start to bear on a supported blade, tangential slip
  // encounters friction. No force is applied to an empty yoke.
  const padDrag =
    p.wind && p.held && p.fit && min(p.fit.left, p.fit.right) > 0.2
      ? 12 * limit((p.clamp - 0.38) * 3, 0, 1)
      : 0
  const fx = drag * ux,
    fz = drag * uz
  p.airForce = (hypot(fx, fz) * mass) / 1000
  s.vx += (fx - damp * (s.vx - dx / dt) - guide * (q.x - h.x + 1.38 * s.vx)) * dt
  s.vz += (fz - damp * (s.vz - dz / dt) - guide * (q.z - h.z + 1.38 * s.vz)) * dt
  s.vx *= exp(-padDrag * dt)
  s.vz *= exp(-padDrag * dt)
  s.vy -= 9.81 * dt
  const x = q.x + s.vx * dt - h.x,
    z = q.z + s.vz * dt - h.z,
    y = q.y + s.vy * dt - h.y
  const length = max(0.001, hypot(x, y, z))
  const a = x / length,
    b = y / length,
    c = z / length
  const excess = max(
    0,
    (s.vx - dx / dt) * a + (s.vy - (h.y - old.y) / dt) * b + (s.vz - dz / dt) * c - payout,
  )
  if (length >= s.rope) {
    s.vx -= a * excess
    s.vy -= b * excess
    s.vz -= c * excess
    q.x = h.x + a * s.rope
    q.z = h.z + c * s.rope
    q.y = h.y + b * s.rope
  } else {
    q.x += s.vx * dt
    q.z += s.vz * dt
    q.y += s.vy * dt
  }
  if (q.y <= bottom) {
    if (s.vy < -0.45) impact(s, 'metal', -s.vy, mass)
    q.y = bottom
    s.vy = max(0, s.vy)
    // The spreader hangs above its flexible shackle tails. During a
    // controlled approach they can slide into line under tag-line tension.
    const friction = tag ? 2.5 : 14
    s.vx *= exp(-dt * friction)
    s.vz *= exp(-dt * friction)
  }
  p.ropeSlack = max(0, s.rope - hypot(q.x - h.x, q.z - h.z, q.y - h.y))
  s.swing = atan2(hypot(q.x - h.x, q.z - h.z), max(0.01, h.y - q.y)) / degree
}
function drive(s, k, dt, axis) {
  const p = s.project,
    h = s.head,
    old = s.rope
  const bx = s.hook.x,
    by = s.hook.y,
    bz = s.hook.z,
    previousSwing = s.swing
  const slow = k.ShiftLeft ? 0.13 : 1
  const atRisk = s.loaded && s.usage > 0.935
  s.precise = !!k.ShiftLeft
  const locked = s.phase >= 4 && s.phase <= 6
  p.brake = !!k.Space
  const reach = p.wind ? axis('KeyS', 'KeyW') : axis('KeyR', 'KeyF')
  let slew = axis('KeyA', 'KeyD'),
    lift = axis('KeyE', 'KeyQ')
  let radial = reach
  const scale = slow * (s.loaded ? 0.83 : 1)
  const pinning = p.held && (!p.wind || (p.guided && s.helper))
  if (locked || p.brake || pinning) {
    radial = slew = 0
  }
  if ((locked && s.phase !== 5) || p.brake || pinning) lift = 0
  if (s.helper && p.pendingGrip && !p.brake) {
    radial = slew = 0
    lift = limit(p.yGap * 1.5, -0.36, 0.36)
  }
  if (s.phase === 5) lift = min(0, lift)
  if (s.helper) {
    if (s.phase === 2 || s.phase === 7 || (s.phase === 1 && p.onPick && !k.ShiftLeft)) {
      slew = radial = 0
    }
    if (s.phase === 1 && p.hookError < 0.5 && lift < 0) lift *= limit((-p.yGap * 1.2) / slow, 0, 1)
    if (
      s.loaded &&
      lift > 0 &&
      s.phase === 2 &&
      s.mass > s.rating * (p.wind ? min(1, s.support / 0.82) : 1)
    ) {
      lift = 0
      s.warn(
        p.wind
          ? 'Load limiter · Check gross lift and mat support'
          : 'Load limiter · Check gross lift at this radius',
        true,
      )
    }
    if (s.phase === 3 || s.phase === 1) {
      const err = wrap(angle(p.aim) - s.slew)
      const dr = range(p.aim) - range(h)
      if (abs(err) < 0.0009 && abs(s.slewV) < 0.002 && !k.ShiftLeft) slew = 0
      if (abs(dr) < 0.035 && abs(s.extV) < 0.11 && abs(s.boomV) < 0.001 && !k.ShiftLeft) radial = 0
      if (err * slew >= 0) slew *= limit((abs(err) * 12) / slow, 0, 1)
      if (dr * radial >= 0) radial *= limit((abs(dr) * 0.61) / slow, 0, 1)
    }
  }
  if (s.helper && atRisk) {
    radial = min(radial, 0)
    if (s.stability < 0.04 || s.usage > 1) lift = min(0, lift)
  }
  const rate = p.wind ? 0.046 : 0.067
  s.slewV = approach(s.slewV, slew * rate * scale, dt * rate * (p.brake ? 1.9 : 0.74))
  s.slew = wrap(s.slew + s.slewV * dt)
  if (p.wind) {
    s.boomV = approach(s.boomV, -radial * 0.0095 * scale, 0.008 * dt)
    s.boom = limit(s.boom + s.boomV * dt, 63 * degree, 81.5 * degree)
  } else {
    s.extV = approach(s.extV, radial * 1.67 * scale, dt * 1.32)
    s.extension = limit(s.extension + s.extV * dt, 6, 62)
  }
  s.head = projectHead(s)
  const velocity = s.lineV
  const overRoof = !p.wind && s.hook.x > 3 && s.hook.x < 35.5 && s.hook.z > -25 && s.hook.z < 1.5
  const landing = overRoof && p.lateral < 0.235 && abs(p.yaw) < 0.031
  // The upper clearance plane is a training aid. Without the helper,
  // non-aligned loads encounter actual steelwork on the way down.
  const limitY = (landing ? 72.45 : s.loaded ? 73.58 : 72.85) + p.rigHeight
  const atSource = hypot(s.hook.x - s.source.x, s.hook.z - s.source.z) < 0.38
  const support = p.wind && s.phase === 1 ? supportHeight(s) : null
  // Approach a higher obstruction from the side at the current height.
  // Changing the support surface must never reel in metres of line.
  const stop =
    support ??
    (s.phase === 7 && p.hookError < 1.5
      ? s.goal.y + p.rigHeight - 0.73
      : s.phase === 1 && p.hookError < 1
        ? s.source.y + p.rigHeight
        : s.phase === 5
          ? s.goal.y + p.rigHeight - 0.73
          : overRoof && (s.helper || landing) && s.hook.y >= limitY - 0.015
            ? limitY
            : s.loaded && (atSource || s.helper)
              ? s.source.y + p.rigHeight + (p.grip?.up || 0)
              : p.rigHeight + (p.wind ? 0.65 : 0.25))
  const floor = min(by, stop)
  if (s.helper && s.phase === 3) {
    if (lift > 0 && p.wind && p.yGap > -0.02) lift *= limit((p.yGap * 0.98) / slow, 0, 1)
    if (lift > 0 && p.turnFirst) {
      lift *= limit(((26 - p.load.y) * 0.8) / slow, 0, 1)
      if (p.load.y >= 25) s.warn('Slew toward the hub to clear the boom')
    }
    if (!p.wind && landing && lift < 0) lift = max(lift, -limit(((p.dy - 0.095) * 0.9) / slow, 0, 1))
    if (lift < 0 && p.yGap < 0.02) lift *= limit((-p.yGap * 0.85) / slow, 0, 1)
    if (!p.wind && lift < 0 && !landing && p.load.y > 73.3)
      lift *= limit(((p.load.y - 73.68) * 0.83) / slow, 0, 1)
    if (lift < 0 && overRoof) lift = max(lift, -limit(((s.hook.y - floor) * 0.9) / slow, 0, 1))
  }
  const v = p.wind ? 1.22 : 1.65
  const vmax = s.phase === 5 ? 0.25 : v * scale
  s.lineV = approach(s.lineV, lift * vmax, dt * (s.phase === 5 ? 0.52 : p.brake ? 2.4 : 1.04))
  p.instant = (s.lineV - velocity) / dt
  // Separate drum travel from the contact projection. Only the actual
  // winch speed may enter the velocity constraint. Slack carries no force.
  const down = max(0, by - floor)
  const payout = limit(-s.lineV, (3.6 - old) / dt, down / dt)
  s.rope = old + payout * dt
  if (overRoof && landing && !locked && s.hook.y <= floor + 0.016 && s.lineV < -0.54 && !s.helper) {
    failure(
      s,
      'Hard landing',
      'The rig struck the upper steelwork at speed. Check both bearings and lower in creep.',
    )
    return
  }
  if ((s.rope <= 3.6 && s.lineV > 0) || (s.hook.y <= floor + 0.01 && s.lineV < 0)) s.lineV = 0
  if (locked) {
    const w = p.seat * p.seat * (3 - 2 * p.seat)
    s.hook.x = p.before.hook.x * (1 - w) + p.dock.x * w
    s.hook.z = p.before.hook.z * (1 - w) + p.dock.z * w
    s.hook.y =
      s.phase === 4
        ? p.before.hook.y * (1 - w) + (s.goal.y + p.rigHeight) * w
        : limit(s.head.y - s.rope, s.goal.y + p.rigHeight - 0.73, s.goal.y + p.rigHeight)
    if (s.phase === 4) s.rope = hypot(s.head.x - s.hook.x, s.head.y - s.hook.y, s.head.z - s.hook.z)
    s.vx = s.vy = s.vz = 0
    s.swing = 0
    p.ropeSlack = 0
  } else {
    swing(s, dt, h, payout, floor)
    const nextSupport = support == null ? stop : supportHeight(s)
    if (nextSupport > stop + 0.25 && s.hook.y < nextSupport - 0.005) {
      // Side of the blade intercepted a low jaw. Stop horizontal travel,
      // retain vertical control, and let the operator hoist away.
      s.hook.x = bx
      s.hook.z = bz
      s.vx = s.vz = 0
      s.warn('Pad against blade · Raise clear')
    }
    if (s.phase === 1 && p.wind && !pinning) {
      const yaw = p.brake ? 0 : axis('KeyX', 'KeyZ')
      p.turn = approach(p.turn, 0.113 * yaw * slow, dt * 0.26)
      p.rigYaw = wrap(p.rigYaw + p.turn * dt)
      if (s.helper && !yaw && abs(p.rigYaw - p.startYaw) < 0.05)
        p.rigYaw = p.startYaw + (p.rigYaw - p.startYaw) * exp(-dt * 4)
    }
  }
  const startYaw = p.yaw,
    startRoll = p.roll
  let strike = locked ? '' : rigContact(s)
  if (!strike && s.loaded && s.phase < 4) {
    let yaw = axis('KeyX', 'KeyZ'),
      roll = axis('KeyR', 'KeyF')
    if (p.brake) yaw = roll = 0
    if (s.helper) {
      if (yaw * p.yaw <= 0) yaw *= limit((abs(p.yaw) * 12) / slow, 0, 1)
      if (roll * p.roll <= 0) roll *= limit((abs(p.roll) * 11) / slow, 0, 1)
    }
    p.turn = approach(p.turn, 0.113 * yaw * slow, dt * 0.22)
    p.yaw = wrap(p.yaw + p.turn * dt)
    if (p.wind) {
      p.rollRate = approach(p.rollRate, roll * 0.21 * slow, dt * 0.68)
      p.roll = limit(p.roll + p.rollRate * dt, -0.91, 0.91)
    }
    if (s.helper && !yaw && abs(p.yaw) < 0.019) p.yaw *= exp(-5 * dt)
    if (s.helper && !roll && abs(p.roll) < 0.025) p.roll *= exp(-5 * dt)
    const work = p.wind ? carriedBlade(s, dt) : point(s.hook.x, s.hook.y - p.rigHeight, s.hook.z)
    if (p.grip?.slip >= 0.42) {
      p.load = work
      failure(
        s,
        'Blade slipped',
        'Uneven grip let the blade slide out of the pads as the saddles unloaded.',
        true,
      )
      return
    }
    strike = obstacle(s, work)
    if (!strike) p.load = work
  }
  if (strike) {
    if (!s.helper) {
      failure(
        s,
        strike,
        'A crane component or suspended part contacted an obstacle. Check the whole span, line and approach height.',
      )
      return
    }
    s.warn('Clearance · Raise or move away', true)
    p.yaw = startYaw
    p.roll = startRoll
    p.turn = p.rollRate = 0
    s.slew = angle(h)
    if (p.wind) s.boom = Math.acos((range(h) - 2.5) / 132)
    else s.extension = range(h)
    s.head = h
    s.rope = old
    s.hook.x = bx
    s.hook.y = by
    s.hook.z = bz
    s.swing = previousSwing
    s.vx = s.vz = s.vy = s.slewV = s.extV = s.boomV = s.lineV = p.instant = 0
  }
  s.pump = abs(lift) + abs(radial) + abs(slew) + abs(p.turn) * 6
}
export function tickInstallation(s, dt, k) {
  const p = s.project,
    axis = (a, b) => (k[a] || 0) - (k[b] || 0)
  if (s.event) {
    damageStep(s, dt)
    return
  }
  s.started ||= Object.values(k).some(Boolean)
  if (s.started) s.clock += dt
  const G = k.KeyG && !s.wasG
  s.wasG = !!k.KeyG
  s.wasJ = !!k.KeyJ
  projectWind(s)
  if (s.phase === 0) {
    climb(s, k, dt)
    updateAim(s)
    return
  }
  drive(s, k, dt, axis)
  if (s.event) return
  projectDemand(s)
  updateAim(s)
  if (s.usage > 1 || s.stability < 0) p.stress += dt * (max(0, s.usage - 1) * 3 + max(0, -s.stability) * 5)
  else p.stress = max(0, p.stress - dt)
  if (s.helper && p.stress > 0.28) {
    p.stress = 0.28
    s.warn('Load limiter · Reduce radius or lower the load', true)
  }
  if (p.stress > 0.62) {
    failure(
      s,
      s.stability < 0 && p.wind ? 'Support overload' : 'Hoist overload',
      'The applied moment or rope force exceeded the simulated envelope at this radius.',
      s.loaded,
    )
    return
  }
  if (s.phase === 1) {
    if (p.wind) gripStep(s, dt, G)
    else if (G && !p.held) {
      if (p.onPick) {
        p.held = true
        p.anchor = { ...s.hook }
        s.alertEnd = 0
        impact(s, 'metal', 0.65, 1200)
      } else
        s.warn(
          p.hookError > 0.21
            ? 'Align both lifting points'
            : abs(p.yGap) > 0.115
              ? 'Check pickup height'
              : 'Stop the rig before coupling',
        )
    }
    if (p.held && !p.wind) {
      p.clamp = min(1, p.clamp + dt / 1.9)
      // Pin the lower fittings before taking the weight. The part stays on
      // its saddles while the spreader takes up the initial free play.
      const t = p.clamp * p.clamp * (3 - 2 * p.clamp)
      s.hook.x = p.anchor.x * (1 - t) + s.source.x * t
      s.hook.z = p.anchor.z * (1 - t) + s.source.z * t
      s.hook.y = p.anchor.y * (1 - t) + (s.source.y + p.rigHeight) * t
      s.rope = hypot(s.head.x - s.hook.x, s.head.y - s.hook.y, s.head.z - s.hook.z)
      s.vx = s.vz = s.vy = s.lineV = s.slewV = s.boomV = s.extV = 0
      if (p.clamp === 1) {
        s.phase = 2
        s.loaded = true
        s.fill = 1
        p.held = false
        impact(s, 'metal', 0.54, 860)
      }
    }
  } else if (s.phase === 2 || s.phase === 3) {
    if (s.phase === 2 && p.load.y >= (p.wind ? 12 : 74)) s.phase = 3
    if (!k.KeyG) p.releaseArmed = true
    if (
      G &&
      p.wind &&
      !s.helper &&
      s.phase === 2 &&
      p.load.y <= s.source.y + 0.04 &&
      hypot(p.load.x - s.source.x, p.load.z - s.source.z) < 0.46
    ) {
      s.loaded = false
      s.fill = 0
      s.phase = 1
      p.load = { ...s.source }
      p.rigYaw = p.yaw + (p.grip?.angle || 0)
      p.yaw = p.startYaw
      p.roll = p.startRoll
      p.grip = null
      p.list = 0
      p.opening = true
      p.releaseArmed = false
      s.alertEnd = 0
    } else if (p.ready && (k.KeyJ || G)) {
      s.phase = 4
      s.alertEnd = 0
      s.slewV = s.extV = s.boomV = p.turn = p.rollRate = s.lineV = 0
      p.before = { ...p.load, hook: { ...s.hook }, yaw: p.yaw, roll: p.roll }
      p.seat = 0
      impact(s, 'metal', 0.44, 510)
    } else if (k.KeyG && (p.releaseArmed || !p.wind)) {
      if (!s.helper && p.load.y > s.source.y + 0.28) {
        p.releaseHeld += dt
        if (p.releaseHeld > 0.65) {
          failure(s, 'Load released', 'The rig opened before the connection carried the load.', true)
          return
        }
        s.warn('Unsecured · Holding Rig will release the load')
      } else if (G)
        s.warn(
          s.phase === 2
            ? 'Hoist clear of the saddles'
            : p.inGuide
              ? 'Set height and let the load settle'
              : 'Align the load before engaging the guides',
        )
    } else {
      p.releaseHeld = 0
      if (k.KeyJ && !p.ready)
        s.warn(
          !p.inGuide
            ? 'Check both position and angle'
            : !p.vertical
              ? 'Check the seating height'
              : 'Stop movement and let the load settle',
        )
    }
  } else if (s.phase === 4) {
    connection(s, dt, k)
    if (G) s.warn(p.seat < 1 ? 'Seat the load before release' : 'Secure all connections before release')
  } else if (s.phase === 5) {
    p.slack = limit((s.goal.y + p.rigHeight - s.hook.y) / 0.6, 0, 1)
    if (G) s.warn('Pay out slack before releasing the rig')
    if (p.slack >= 1) {
      s.phase = 6
      s.lineV = 0
    }
  } else if (s.phase === 6 && (G || p.opening)) {
    p.opening = true
    p.clamp = max(0, p.clamp - dt / 0.76)
    if (!p.clamp) {
      p.opening = false
      s.alertEnd = 0
      s.phase = 7
      s.loaded = false
      s.fill = 0
      p.done.push({ ...s.goal })
      impact(s, 'metal', 0.65, 970)
    }
  } else if (s.phase === 7 && s.hook.y >= s.goal.y + p.rigHeight + 3.1) {
    if (++p.index === p.bays.length || p.practice) s.complete()
    else nextPiece(s)
  }
  updateAim(s)
  if (s.time >= (s.sampleTime || 0)) {
    s.history.push([s.clock, s.stability, s.usage, 0])
    if (s.history.length > 85) s.history.shift()
    s.sampleTime = s.time + 0.25
  }
}
// Fast transit advances the same 120 Hz solver. Drop back to real time near
// either endpoint, when braking or with any simultaneous positioning input.
export function fastTransit(s, k) {
  const p = s.project
  if (
    p.speedup !== 4 ||
    s.done ||
    s.event ||
    s.phase < 1 ||
    s.phase > 3 ||
    k.Space ||
    k.ShiftLeft ||
    k.KeyA ||
    k.KeyD ||
    k.KeyS ||
    k.KeyW ||
    k.KeyR ||
    k.KeyF ||
    k.KeyX ||
    k.KeyZ ||
    k.KeyG ||
    k.KeyJ
  )
    return false
  const goingUp = s.phase !== 1 && k.KeyE && !k.KeyQ,
    returning = s.phase === 1 && k.KeyQ && !k.KeyE
  const y = s.hook.y - p.rigHeight
  return !!(
    (goingUp || returning) &&
    p.speed < 0.65 &&
    s.usage < 0.95 &&
    s.stability > 0.12 &&
    !p.turnFirst &&
    y > s.source.y + 4 &&
    y < s.goal.y - 6
  )
}
