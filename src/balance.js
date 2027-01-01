// Fictional training profiles. Body local +X right, +Z rear, kg, m, s.
// contact half track, front support, rear support, unloaded centre height,
// longitudinal tare centre, rear half width ratio, rebound, sliding friction,
// load centre height (or bucket setback), upperworks moment in tonne-metres.
const spec = (side, front, rear, h, z, rearRatio, restitution, mu, centre, ballast = 0) => ({
  side,
  front,
  rear,
  h,
  z,
  rearRatio,
  restitution,
  mu,
  centre,
  ballast,
})
export const balanceProfiles = {
  titan: spec(0.552, 0.84, 0.82, 0.66, 0.21, 0.035, 0.092, 0.39, 0.58),
  'flt-metro': spec(0.463, 0.65, 0.644, 0.56, 0.13, 0.02, 0.083, 0.365, 0.55),
  'flt-vector': spec(0.711, 1.19, 0.68, 0.674, 0.25, 0.32, 0.079, 0.42, 0.56),
  'flt-scout': spec(0.695, 1.19, 0.51, 0.414, 0.021, 0.24, 0.061, 0.376, 0.52),
  'flt-atlas': spec(0.995, 1.29, 1.12, 0.98, 0.109, 0.061, 0.074, 0.451, 0.61),
  'flt-terra': spec(0.863, 1.095, 1.025, 0.948, 0.101, 0.073, 0.137, 0.402, 0.63),
  'flt-orion': spec(1.02, 1.388, 1.36, 1.052, 0.194, 0.55, 0.102, 0.38, 0.59),
  'flt-nova': spec(0.49, 0.681, 0.674, 0.633, 0.139, 0.032, 0.089, 0.403, 0.54),
  'flt-extend': spec(0.723, 1.295, 0.731, 0.681, 0.22, 0.36, 0.092, 0.397, 0.565),
  'flt-axis': spec(0.546, 0.796, 0.78, 0.602, 0.197, 0.043, 0.084, 0.391, 0.575),
  // Operational pad/track footprints. Slewing counterweight moment opposes the boom.
  atlas: spec(3.26, 3.3, 3.4, 1.816, -0.13, 1, 0.064, 0.45, 2.24, 28),
  summit: spec(3.16, 2.69, 2.72, 1.94, -0.09, 1, 0.078, 0.42, 2.28, 18.7),
  meridian: spec(3.14, 3.55, 3.29, 1.594, -0.33, 1, 0.069, 0.43, 2.051, 14.2),
  tundra: spec(2.26, 2.85, 2.9, 1.663, -0.01, 1, 0.042, 0.61, 2.04, 35),
  mantis: spec(2.87, 2.32, 2.26, 1.065, -0.071, 1, 0.088, 0.39, 1.59, 3.48),
  brutus: spec(2.41, 3.17, 3.15, 1.703, 0.041, 1, 0.053, 0.6, 2.31, 67.8),
  kestrel: spec(1.97, 1.97, 1.97, 4.78, 0, 1, 0.036, 0.56, 2.06, 22),
  spire: spec(1.93, 1.93, 1.93, 5.43, 0, 1, 0.038, 0.53, 2.33, 18.54),
  vertex: spec(1.88, 1.88, 1.88, 4.87, 0, 1, 0.043, 0.52, 2.15, 15.61),
  portal: spec(9.13, 1.58, 1.58, 5.95, 0, 1, 0.027, 0.25, 1.82, 0),
  granite: spec(1.093, 2.797, 2.214, 1.24, -0.97, 1, 0.132, 0.439, 2.03),
  terra: spec(1.342, 2.755, 3.54, 1.483, -0.93, 0.946, 0.158, 0.462, 2.5),
  quarry: spec(1.849, 2.463, 2.494, 1.93, -0.741, 1, 0.114, 0.512, 3.14),
  forge: spec(1.301, 1.57, 1.58, 1.39, 0.52, 0.72, 0.121, 0.425, 0.58),
  lynx: spec(0.768, 0.58, 0.58, 0.783, 0.18, 1, 0.132, 0.365, 0.288),
  bobtail: spec(0.891, 0.854, 0.847, 0.721, 0.159, 1, 0.057, 0.46, 0.32),
  strata: spec(1.438, 1.802, 1.811, 1.32, 0, 1, 0.046, 0.541, 0.337, 11.09),
  cobalt: spec(1.106, 1.387, 1.365, 1.518, 0.01, 0.65, 0.12, 0.395, 0.306, 5.12),
  ridge: spec(1.338, 1.64, 1.65, 1.356, 0.136, 1, 0.037, 0.604, 0.47),
  stride: spec(1.074, 1.525, 1.41, 1.32, 0.09, 0.857, 0.084, 0.42, 0.61),
  mixer: spec(1.072, 3.052, 2.959, 1.29, -0.664, 1, 0.111, 0.407, 2.539),
}
const { sin, cos, abs, min, max, sqrt, hypot, atan2, exp, PI } = Math
const clamp = (v, l, h) => max(l, min(h, v))
export const fixed = (m) =>
  ['highline', 'spire', 'vertex', 'kestrel', 'portal', 'bridge', 'tandem', 'skyhook'].includes(m.id)
export const earth = (m) => ['dozer', 'roller'].includes(m.kind)
// Tonnes at a reference distance are limited independently of hoist line pull.
// Working curves here are synthetic and have no status as manufacturer ratings.
const envelopes = {
  harbour: [330, 0.095],
  atlas: [164, 0.127],
  summit: [90, 0.116],
  meridian: [78, 0.133],
  tundra: [118, 0.103],
  mantis: [20, 0.188],
  brutus: [246, 0.035],
  kestrel: [98, 0.017],
  spire: [72, 0.032],
  vertex: [58, 0.029],
  portal: [0, 0],
}
export function craneRating(m, r, extension) {
  if (m.project) return installRating(m, r)
  if (m.kind === 'gantry') return m.capacity
  const [moment, penalty] = envelopes[m.id]
  const section = (extension - m.minExt) / max(1, m.maxExt - m.minExt)
  return min(m.capacity, (1000 * moment * (1 - section * penalty)) / max(1, r))
}
export function setupBalance(s, settings) {
  const m = s.m,
    b = (s.balance = balanceProfiles[m.id])
  s.lab = settings || null
  s.slope = m.pivot ? 0 : (clamp(+settings?.slope || 0, -42, 42) * PI) / 180
  s.bias = clamp(+settings?.bias || 0, -0.95, 0.95)
  s.support = m.pivot && !fixed(m) ? clamp((settings?.support ?? 100) / 100, 0.35, 1) : 1
  s.rating = m.pivot ? craneRating(m, hypot(s.head.x, s.head.z), s.extension) : m.capacity
  s.referenceRadius = m.pivot ? hypot(s.head.x, s.head.z) : 0
  s.insertionError = 0
  s.reference = Math.round(s.rating)
  const fraction = s.job
    ? s.job.fraction
    : m.pivot
      ? [0.46, 0.61, 0.79, 0.63, 0.58][s.level]
      : m.kind === 'mixer'
        ? [0.6, 0.74, 0.81, 1, 0.79][s.level]
        : earth(m)
          ? m.kind === 'roller'
            ? 0.91
            : 0.71
          : s.mass / m.capacity
  s.mass = Math.round(s.reference * (settings ? clamp(+settings.percent || 100, 5, 225) / 100 : fraction))
  // A bucket's volume is fixed by the shell. Lab settings vary effective
  // payload density for overload studies without enlarging the scoop.
  if (s.clay) {
    if (settings) s.clay.density = s.mass / s.clay.capacity
    else s.mass = Math.round(s.clay.capacity * s.clay.density)
  }
  s.payload = 0
  s.usage = s.peakUsage = s.contacts = s.impactEnergy = s.impactPeak = s.peakForce = s.hitCooldown = 0
  s.edgeRisk = s.maxRisk = s.normalRear = s.normalFront = s.normalLeft = s.normalRight = 0
  s.tipAngle =
    s.tipVelocity =
    s.incidentTime =
    s.impactX =
    s.impactZ =
    s.recoil =
    s.scrub =
    s.rollKick =
    s.dropLoss =
      0
  s.stability = 1
  s.cog = { x: 0, y: b.h, z: b.z }
  s.event = null
  s.loose = null
  s.strike = null
  s.history = []
  s.sampleTime = 0
  s.palletSlide = s.palletSide = s.slideFrontV = s.slideSideV = 0
  s.tipDir = [1, 0]
  s.pivotDistance = b.side
  s.frontLift = s.liftGap = s.massCentres = s.dynamicLoad = s.verticalAccel = s.previousVertical = 0
  s.supportFactor = 0
  s.restAngle = null
  s.rollout = null
  s.leftLift = 0
  assess(s, 0)
}
function loseLoad(s, reason) {
  const p = s.source
  const [tx, tz] = s.tipDir,
    angle = s.tipAngle
  const dx = p.x - s.x,
    dz = p.z - s.z
  const wx = cos(s.yaw) * tx + sin(s.yaw) * tz,
    wz = cos(s.yaw) * tz - sin(s.yaw) * tx
  const lever = dx * wx + dz * wz - s.pivotDistance
  const displacement = lever * (cos(angle) - 1) + p.y * sin(angle)
  const tangential = s.tipVelocity * ((p.y + 0.522) * cos(angle) - lever * sin(angle))
  const outward = tx * tangential + (s.rollout?.side || 0)
  const forward = s.slideFrontV - tz * tangential
  if (angle > 0) {
    p.x += wx * displacement
    p.z += wz * displacement
    p.y = max(0, p.y * cos(angle) - lever * sin(angle))
    s.boxRoll = -tx * angle
    s.boxPitch = tz * angle + s.tilt
  }
  s.loose = {
    x: p.x,
    y: p.y,
    z: p.z,
    yaw: p.yaw || 0,
    roll: clamp(-tx * s.tipVelocity - 1.71 * s.slideSideV, -3.25, 3.25),
    pitch: clamp(tz * s.tipVelocity - 1.67 * max(0, s.slideFrontV), -3.25, 3.25),
    vx: -sin(s.yaw) * (s.speed + forward) + cos(s.yaw) * (s.slideSideV + outward),
    vy: s.liftV - s.tipVelocity * (lever * cos(angle) + (p.y + 0.522) * sin(angle)),
    vz: -cos(s.yaw) * (s.speed + forward) - sin(s.yaw) * (s.slideSideV + outward),
  }
  s.loaded = false
  s.fill = 0
  cue(s, 'slip', max(0.77, hypot(s.loose.vx, s.loose.vz)), s.mass, s.loose)
  if (!s.event && s.m.heel) s.rollout = { v: s.speed, side: s.lateralSpeed || 0, yaw: s.turn }
  if (!s.event)
    incident(
      s,
      reason,
      'The pallet moved beyond the support of the forks. Review fork entry, tilt and braking.',
    )
}
export function incident(s, title, reason) {
  if (s.event) return
  if (s.m.pivot) s.restHead = { ...s.head }
  s.event = {
    title,
    reason,
    speed: abs(s.speed),
    usage: s.usage,
    risk: s.edgeRisk,
    weight: s.payload,
    at: s.clock,
  }
  if (title === 'Platform overload' || title === 'Unequal hoists') cue(s, 'strain', 1.7, s.profile.kg)
  s.incidentTime = 0
  s.stillTime = 0
  s.done = false
  s.warn(title, true)
  s.speed = s.turn = s.throttle = s.liftV = s.lineV = s.slewV = s.vibration = 0
}
function looseStep(s, dt) {
  const a = s.loose
  if (!a) return
  a.vy -= 9.81 * dt
  a.y += a.vy * dt
  a.x += a.vx * dt
  a.z += a.vz * dt
  if (!s.helper) {
    const dx = s.source.x,
      dz = s.source.z
    rotatePallet(s, a, s.source, dt, 0)
    a.x += s.source.x - dx
    a.z += s.source.z - dz
  }
  const contactHeight = 0.6 * abs(sin(s.boxRoll) * cos(s.boxPitch)) + 0.585 * abs(sin(s.boxPitch))
  if (a.y <= contactHeight) {
    if (a.vy < -0.65) impact(s, 'pallet', -a.vy, s.mass, a)
    if (-a.vy > 1.15) {
      a.pitch *= 0.22
      a.roll *= 0.22
    }
    a.y = contactHeight
    a.vy = max(0, -a.vy * 0.128)
    a.vx *= exp(-dt * 6)
    a.vz *= exp(-dt * 6)
  }
  const base = 0.6 * abs(sin(s.boxRoll) * cos(s.boxPitch)) + 0.585 * abs(sin(s.boxPitch))
  // Once the forks lose contact, continue resolving the actual load
  // footprint against walls and rack posts, including during a side fall.
  if (!s.helper) {
    const prev = s.contact,
      roll = s.boxRoll,
      pitch = s.boxPitch
    const ox = -0.522 * sin(roll),
      oz = 0.522 * sin(pitch) * cos(roll)
    const center = { x: a.x + cos(a.yaw) * ox + sin(a.yaw) * oz, z: a.z - sin(a.yaw) * ox + cos(a.yaw) * oz }
    const w = 1.2 * abs(cos(roll)) + 1.044 * abs(sin(roll))
    const d = 1.17 * abs(cos(pitch)) + (1.044 * abs(cos(roll)) + 1.2 * abs(sin(roll))) * abs(sin(pitch))
    for (let i = 0; i < 3; i++) {
      if (
        !testShape(s, center, w, d, a.yaw, max(0, a.y - base), 2 * base + 1.044 * abs(cos(roll) * cos(pitch)))
      )
        break
      const { nx, nz, depth } = s.contact
      a.x += nx * (depth + 1e-6)
      center.x += nx * (depth + 1e-6)
      a.z += nz * (depth + 1e-6)
      center.z += nz * (depth + 1e-6)
      const vn = min(0, nx * a.vx + nz * a.vz)
      a.vx -= nx * vn * 1.05
      a.vz -= nz * vn * 1.05
    }
    s.contact = prev
  }
  Object.assign(s.source, { x: a.x, y: max(base, a.y), z: a.z, yaw: a.yaw })
}
import { installRating } from './installation.js'
import { behaviour } from './response.js'
import { rotatePallet } from './pallet.js'
import { testShape } from './contact.js'
function grip(s, dt, lat) {
  const b = s.balance
  const friction =
    (s.helper
      ? b.mu
      : behaviour[s.m.id].mu *
        (1 - 0.295 * s.wetness) *
        cos(s.tilt) *
        max(0.53, 1 + s.verticalAccel / 9.81)) * 9.81
  const front = -s.acceleration - 9.81 * sin(s.tilt) - s.impactZ
  const drift = (v, force) => Math.sign(v + force * dt) * max(0, abs(v + force * dt) - dt * friction)
  s.slideSideV = drift(s.slideSideV, lat + s.impactX)
  s.slideFrontV = drift(s.slideFrontV, front)
  s.palletSlide = max(-0.03, s.palletSlide + dt * s.slideFrontV)
  s.palletSide += dt * s.slideSideV
  if (s.palletSlide <= -0.03) s.slideFrontV = max(0, s.slideFrontV)
  s.updateFork()
  if (
    abs(s.palletSide + s.loadBias + s.bias * 0.376) > s.forkSpacing * 0.5 + 0.047 ||
    s.palletSlide + s.insertionError > 0.537
  )
    loseLoad(s, 'Pallet lost')
}
import { impact, cue } from './impacts.js'
import { rocking, slideOut } from './overturn.js'
const tipStep = (s, dt) => rocking(s, dt, incident, loseLoad)
export function aftermath(s, dt) {
  s.incidentTime += dt
  slideOut(s, dt)
  s.clock += dt
  s.impact = max(0, s.impact - dt * 2.7)
  if (s.tipAngle > 0) tipStep(s, dt)
  if (s.hitCooldown > 0) s.hitCooldown = max(0, s.hitCooldown - dt)
  if (s.restHead && s.tipAngle > 0) {
    const [x, z] = s.tipDir,
      p = s.restHead,
      a = s.tipAngle
    const reach = x * p.x + z * p.z - s.pivotDistance
    const off = reach * (cos(a) - 1) + p.y * sin(a)
    s.head = { x: p.x + x * off, y: p.y * cos(a) - reach * sin(a), z: p.z + z * off }
    // Ground support makes the line slack. Only a taut line pulls on the load.
    const floor = s.loaded ? 1.9 : 0
    s.vy -= dt * 9.81
    s.hook.y = max(floor, s.hook.y + s.vy * dt)
    if (s.hook.y === floor) {
      if (s.vy < -0.55) cue(s, s.loaded ? 'cargo' : 'metal', -s.vy, s.loaded ? s.mass : 90, s.hook)
      s.vy = 0
    }
    const dx = s.hook.x - s.head.x,
      dz = s.hook.z - s.head.z,
      dy = s.hook.y - s.head.y
    const d = hypot(dx, dy, dz)
    if (d > s.rope) {
      s.hook.x = s.head.x + (dx * s.rope) / d
      s.hook.y = max(floor, s.head.y + (dy * s.rope) / d)
      s.hook.z = s.head.z + (dz * s.rope) / d
    }
  }
  const pour = ['loader', 'tipper'].includes(s.m.kind)
  if (pour && s.loaded && s.tipAngle > 0.52) {
    if (!s.spillSite) {
      const [dx, dz] = s.tipDir,
        c = cos(s.yaw),
        sn = sin(s.yaw),
        bed = s.m.kind === 'tipper'
      const h = bed ? s.balance.centre + 0.25 : s.tool.y + 0.25
      const shift = s.pivotDistance + 0.56 * h
      const start = bed ? { x: s.x + sn * 0.81, z: s.z + c * 0.81 } : s.tool
      s.spillSite = {
        x: start.x + (dx * c + dz * sn) * shift,
        y: max(0.55, h),
        z: start.z + (dz * c - dx * sn) * shift,
      }
      s.spilled = 0
    }
    const lost = min(s.fill, dt * max(0, sin(s.tipAngle - 0.52)) * 1.25)
    s.fill -= lost
    s.spilled += lost
    s.spill = lost / dt
    if (s.fill <= 0.001) {
      s.fill = 0
      s.spill = 0
      s.loaded = false
    }
  }
  looseStep(s, dt)
  // Start the viewing pause only after the last moving body has settled.
  const slide = s.rollout,
    loose = s.loose,
    drop = s.drop,
    rack = s.rackFailure
  const moving =
    (s.tipAngle > 0 &&
      (abs(s.tipVelocity) > 0.035 ||
        (s.rollCommitted && !s.fallStrike && s.tipAngle < s.restAngle - 0.012))) ||
    (slide && hypot(slide.v, slide.side, slide.yaw) > 0.07) ||
    (loose && hypot(loose.vx, loose.vy, loose.vz) > 0.14) ||
    (drop && hypot(drop.x, drop.y, drop.z) > 0.14) ||
    (rack && (rack.age < 1.95 || abs(rack.omega) > 0.065)) ||
    (s.clay?.flights.length || 0) > 0
  s.stillTime = moving ? 0 : s.stillTime + dt
  const pause = s.rollout || rack ? 2.1 : 1.65
  if (s.incidentTime >= 3.5 && s.stillTime >= pause && s.incidentTime - (s.lastImpact || 0) >= pause)
    s.done = true
  // Bound extremely slow numerical rocking and out-of-bounds debris.
  if (s.incidentTime >= 14) s.done = true
}
export function assess(s, dt) {
  const m = s.m,
    b = s.balance,
    base = s.profile.kg,
    crane = !!m.pivot
  const slopeX = 9.81 * sin(s.slope) * cos(s.yaw),
    slopeZ = 9.81 * sin(s.slope) * sin(s.yaw)
  const lat = s.turn * s.speed - s.sideAccel + slopeX + (s.list || 0) * 9.81
  let ax = base * 0,
    az = base * b.z,
    ay = base * b.h
  let load = s.mass * s.fill,
    lx = s.bias * m.width * 0.28,
    lz = 0,
    ly = b.centre
  let externalX = 0,
    externalZ = 0
  s.hitCooldown = max(0, s.hitCooldown - dt)
  s.impactZ *= exp(-dt * (s.impactRate || 12))
  s.impactX *= exp(-dt * (s.impactRate || 12))
  if (crane) {
    const rad = hypot(s.head.x, s.head.z)
    s.rating = craneRating(m, rad, s.extension)
    const airborne = s.loaded && s.hook.y > (s.floorHook ?? 1.9) + 0.002
    const dynamic = (s.tension * 1000 * s.profile.falls) / 9.81 - 0.004 * m.capacity - 32
    const hanging = s.loaded ? clamp(dynamic, 0, s.mass * 1.75) : 0
    load = airborne ? max(s.mass * 0.54, hanging) : s.lineV > 0 ? hanging : 0
    s.dynamicLoad = load
    if (m.kind === 'gantry' && m.rig !== 'air') ax += s.physical.trolley * s.slide
    const sinA = sin(s.slew),
      cosA = cos(s.slew)
    if (m.kind !== 'gantry') {
      const ballast = b.ballast * 1000 - (m.kind === 'boom' ? base * 0.037 * (rad - s.referenceRadius) : 0)
      ax += sinA * ballast
      az += cosA * ballast
    }
    lx = s.head.x
    lz = s.head.z
    ly = s.head.y
    const horizontal = load / max(0.2, s.head.y - s.hook.y)
    externalX = (s.hook.x - s.head.x) * horizontal * ly
    externalZ = (s.hook.z - s.head.z) * horizontal * ly
    if (m.kind === 'gantry') {
      lz += s.extension
      az += base * 0.085 * (s.slide / 8)
    }
    s.usage = s.loaded ? max(s.mass, load) / s.rating : 0
    s.loadRatio = s.usage
  } else if (m.heel) {
    const carriage = base * s.physical.moving
    const carriageLift = max(0, s.height - 0.09)
    ay += carriage * carriageLift * (m.id === 'flt-orion' ? 0.56 : 1)
    az -= carriage * s.reach * (m.id === 'flt-orion' ? 0.55 : 1)
    ax += carriage * s.sideShift
    if (dt > 0) {
      s.verticalAccel +=
        (clamp((s.liftV - s.previousVertical) / dt, -4.2, 4.2) - s.verticalAccel) * (1 - exp(-dt * 9))
      s.previousVertical = s.liftV
    }
    s.dynamicLoad = load * (1 + s.verticalAccel / 9.81)
    const transfer = s.loaded ? clamp((s.fork.y - 0.121) / 0.025, 0, 1) : 0
    if (s.loaded && s.fork.y < 0.146) load *= transfer
    lx = s.loadBias + s.sideShift + s.palletSide + s.bias * 0.376
    ly = max(b.centre, s.fork.y - 0.13 + b.centre)
    lz = -s.depth - 0.6 * cos(s.tilt) + b.centre * sin(s.tilt) - s.palletSlide - s.insertionError
    if (m.variant === 'artic') {
      const a = s.joint || 0
      const localX = lx
      lx = cos(a) * localX + sin(a) * lz
      lz = cos(a) * lz - sin(a) * localX
    }
    const arm = max(0.12, -lz - b.front)
    const nominal = max(0.12, m.heel + 0.6 - b.front)
    s.rating =
      (m.capacity * min(1, nominal / arm)) / (1 + 0.182 * (s.height / m.maxLift) ** 2 + abs(lx) * 0.43)
    externalX += (lx * load * s.verticalAccel) / 9.81
    externalZ += (lz * load * s.verticalAccel) / 9.81
    s.usage = load / s.rating
    if (s.loaded && dt > 0) grip(s, dt, lat)
  } else if (m.access) {
    const x = s.tool.x - s.x,
      z = s.tool.z - s.z
    lx += cos(s.yaw) * x - sin(s.yaw) * z
    lz = sin(s.yaw) * x + cos(s.yaw) * z
    ly = s.tool.y + 0.83
    const armMass = base * s.physical.moving,
      basket = base * s.physical.basket
    const armFraction = m.boom ? 0.39 : 0.09
    const moving = armMass * armFraction + basket
    ax += moving * lx
    az += moving * lz
    ay += (s.tool.y - m.low) * (armMass * 0.5 + basket)
    const radius = hypot(lx, lz)
    const movingMass = load + basket + armMass * 0.31
    externalX += (movingMass * (s.platformAy * lx - s.platformAx * ly)) / 9.81
    externalZ += (movingMass * (s.platformAy * lz - s.platformAz * ly)) / 9.81
    s.dynamicLoad = load * (1 + s.platformAy / 9.81) + (m.boom ? radius * 0.028 * load : 0)
    s.rating = m.capacity * (1 - (m.boom ? 0.14 * s.extension : 0))
    s.supportFactor = clamp((s.leg - 0.94) / 0.06, 0, 1)
    s.support = 1 + s.supportFactor * (m.style === 'spider' ? 2.25 : m.style === 'push' ? 1.1 : 0.91)
  } else if (m.kind === 'mixer') {
    lx += s.slump
    lz = 0.632
    ly = 2.53 - 0.68 * (1 - s.fill)
    ax += 160 * sin(s.chuteYaw) * s.lift
    az += 160 * s.lift
  } else if (m.kind === 'tipper') {
    const a = s.lift * 0.95,
      d = m.length * 0.315
    lz = m.length * 0.5 - 0.48 - d * cos(a) + 0.42 * sin(a) + 0.52 * (1 - s.fill)
    ly = b.centre + d * sin(a) + 0.25 * s.lift
    ay += base * s.physical.moving * d * sin(a)
    az += base * s.physical.moving * d * (1 - cos(a))
  } else if (m.kind === 'loader' || m.kind === 'excavator') {
    const x = s.tool.x - s.x,
      z = s.tool.z - s.z
    const a = m.kind === 'excavator' ? s.slew : s.steer * 0.76
    lx += cos(s.yaw) * x - sin(s.yaw) * z + b.centre * sin(a)
    lz = sin(s.yaw) * x + cos(s.yaw) * z + b.centre * cos(a)
    ly = max(0.12, s.tool.y + b.centre * 0.64)
    if (m.kind === 'excavator') {
      const swing = b.ballast * 1000 - base * s.physical.moving * hypot(lx, lz)
      ax += sin(a) * swing
      az += cos(a) * swing
      const out = ((s.slewV ** 2 * ly) / 9.81) * load
      externalX += lx * out
      externalZ += lz * out
      s.rating =
        m.capacity * min(1, (m.id === 'strata' ? 5 : 4.4) / max(1, hypot(lx, lz))) * (1 - 0.15 * sin(a) ** 2)
    } else {
      ay += base * s.physical.moving * ly
      az -= base * 0.055 * s.lift
      s.rating = m.capacity * (1 - 0.24 * abs(s.steer) - 0.119 * s.lift)
    }
  } else if (m.kind === 'dozer') {
    load = s.displaced * s.mass * 0.26
    lz = -m.length * 0.49
    externalZ += s.displaced * s.mass * 0.46 * (0.82 + s.curl * 0.42)
    s.usage = (s.displaced * s.mass) / m.capacity
  } else if (m.kind === 'roller') {
    load = max(0, s.mass - m.capacity)
    lz = -0.96
    s.usage = (s.mass / m.capacity) * (1 + 0.09 * s.vibration)
    externalZ -= s.vibration * base * 0.048 * sin(s.time * 91)
  }
  if (!m.heel && !crane && !earth(m)) s.usage = load / s.rating
  const total = base + load
  s.payload = load
  s.massCentres = ((ly - b.h) ** 2 * base) / total
  const cg = (s.cog = {
    x: (ax + lx * load) / total,
    y: (ay + ly * load) / total,
    z: (az + lz * load) / total,
  })
  const normal = 9.81 * cos(s.slope)
  const x = cg.x + (cg.y * (lat + s.impactX)) / normal + externalX / total
  const z = cg.z + (cg.y * (s.acceleration + slopeZ + s.impactZ)) / normal + externalZ / total
  const ground = s.jack == null ? 1 : clamp((s.jack - 0.962) / 0.038, 0, 1)
  const onTyres = m.id === 'mantis' ? 0.28 : m.id === 'summit' ? 0.48 : 0.385
  const oriented = m.id === 'atlas' || m.id === 'meridian'
  const footprint = onTyres + (1 - onTyres) * ground
  const side =
    b.side *
    s.support *
    (oriented ? 1 : footprint) *
    (m.drive === 'articulated' || m.variant === 'artic' ? 1 - 0.28 * abs(s.steer) : 1)
  const padLength = m.length * 0.327 + 0.85
  const front = m.access
      ? b.front + (padLength - b.front) * s.supportFactor
      : b.front * s.support * (oriented ? footprint : m.id === 'mantis' ? 0.62 + 0.38 * ground : 1),
    rear = m.access
      ? b.rear + (padLength - b.rear) * s.supportFactor
      : b.rear * s.support * (oriented ? footprint : m.id === 'mantis' ? 0.62 + 0.38 * ground : 1)
  const rearW = side * b.rearRatio
  const taper = (side - rearW) / (front + rear)
  const width = side - front * taper
  // Signed distances to each edge of the contact polygon, in local metres.
  const sideRisk = (abs(x) + z * taper) / width
  const risk = max(sideRisk, -z / front, z / rear, 0)
  s.edgeRisk = risk
  s.stability = 1 - risk
  s.maxRisk = max(s.maxRisk, risk)
  s.peakUsage = max(s.usage, s.peakUsage)
  const n = sqrt(1 + taper * taper)
  s.normalRear = clamp((front + z) / (front + rear), 0, 1)
  s.normalFront = 1 - s.normalRear
  s.normalLeft = clamp(0.5 - (0.5 * x) / max(0.05, side - (z + front) * taper), 0, 1)
  s.normalRight = 1 - s.normalLeft
  s.pressure = { x, z, side, front, rear, rearW }
  if (s.tipAngle <= 0) {
    s.tipDir = sideRisk === risk ? [Math.sign(x || 1) / n, taper / n] : [0, z > 0 ? 1 : -1]
    s.pivotDistance = sideRisk === risk ? width / n : z > 0 ? rear : front
    s.edge = sideRisk === risk ? (x > 0 ? 'right' : 'left') : z > 0 ? 'rear' : 'front'
  }
  s.edgeExcess = x * s.tipDir[0] + z * s.tipDir[1] - s.pivotDistance
  if (dt > 0 && s.started && !s.event && !fixed(m)) {
    s.trigger =
      s.hitCooldown > 0.04
        ? 'Impact shifted the weight.'
        : abs(s.slope) > 0.08
          ? 'The side slope reduced support.'
          : abs(s.turn * s.speed) > 0.85
            ? 'The turn transferred weight outward.'
            : s.usage > 1
              ? 'The working limit was exceeded.'
              : 'The load moved outside the support area.'
    if (s.edgeExcess > 0 || s.tipAngle > 0) tipStep(s, dt)
  }
  if (dt > 0 && s.started && s.clock >= s.sampleTime) {
    s.history.push([s.clock, s.stability, s.usage, s.speed])
    if (s.history.length > 85) s.history.shift()
    s.sampleTime = s.clock + 0.095
  }
}
