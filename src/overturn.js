// Single support-edge rigid body. Distances from the local centre of the
// chassis are signed along the outward normal. Handle small recoverable
// weight transfers before committing an incident. Radians, kg, metres.
import { impact } from './impacts.js'
import sideSupport from './side-support.json' with { type: 'json' }
import { testShape, recordHit } from './contact.js'
const { hypot, abs, sin, cos, min, max, atan2, exp } = Math
const clamp = (x, l, h) => min(h, max(l, x))
function restAngle(s) {
  const [x, z] = s.tipDir,
    m = s.m,
    d = s.pivotDistance
  const terrain = (p, r = 0) => atan2(max(0.003, p.y - r), max(0.001, p.x * x + p.z * z + r - d))
  if (m.pivot) {
    const r = s.restHead || s.head
    return clamp(terrain(r, s.physical.chord * 0.38), 0.035, 1.49)
  }
  const point = s.origin
  const a = point.x - s.x,
    b = point.z - s.z
  const tip = { x: cos(s.yaw) * a - sin(s.yaw) * b, y: point.y, z: sin(s.yaw) * a + cos(s.yaw) * b }
  if (m.heel && z < -0.68) {
    tip.z -= 0.56 * cos(s.tilt)
    return clamp(terrain(tip, 0.04), 0.012, 1.4)
  }
  // Side support planes measured on the stowed model. As the mast
  // projects farther, its top meets the floor closer to the vertical.
  let sideStop = sideSupport[m.id][x > 0 ? 1 : 0]
  if (sideStop > Math.PI / 2) {
    const raised = m.heel ? s.height : m.access ? max(0, s.tool.y - 1) : 0
    sideStop = Math.PI / 2 + ((sideStop - Math.PI / 2) * s.balance.h) / (s.balance.h + raised)
  }
  // The narrow push-around mast comes to rest on its raised safety rail.
  // The stowed support envelope includes the folded-down stabilisers.
  if (m.style === 'push' && Math.abs(x) > 0.7)
    sideStop = Math.PI * 0.5 + atan2(d - 0.391, max(1, s.tool.y + 1.19))
  const end = terrain(tip, m.access ? 0.31 : m.kind === 'excavator' ? 0.24 : 0)
  if (m.access || m.kind === 'excavator' || m.kind === 'loader') {
    if (tip.x * x + tip.z * z > d + 0.28) return min(sideStop, max(0.015, end))
  }
  if (z < -0.68 || z > 0.7)
    return clamp(atan2(s.balance.h * 0.95, max(0.03, m.length * 0.49 - d)), 0.24, 1.42)
  return sideStop
}
// The upright footprint is insufficient once a wheel lifts. Sweep the outer
// side from the support line to the rotating roof, including the mast head.
function sideContact(s, t) {
  const m = s.m,
    [x, z] = s.tipDir
  if (m.pivot || abs(x) < 0.82 || abs(z) > 0.57 || t <= 0) return null
  const a = sin(s.yaw),
    c = cos(s.yaw),
    d = s.pivotDistance
  const old = s.contact
  function face(height, width, station, length, label) {
    const arm = abs(x) * width * 0.5 + z * station - d
    const advance = (cos(t) - 1) * arm + height * sin(t)
    const reach = width * 0.5 + abs(x) * advance
    const edge = m.width * 0.5 - 0.001
    if (reach <= edge) return null
    const span = reach - edge,
      off = Math.sign(x) * (reach + edge) * 0.5
    const high = max(0, height * cos(t) - arm * sin(t))
    const low = max(0, high - (span * Math.max(0, cos(t))) / max(0.01, sin(t)))
    station += z * advance * 0.5
    length += abs(z * advance)
    const p = { x: s.x + c * off + a * station, y: high, z: s.z - a * off + c * station }
    const found = testShape(s, p, span, length, s.yaw, low, max(0.09, high - low))
    const hit = found ? { ...s.contact, part: label } : null
    s.contact = old
    return hit
  }
  const station = clamp(m.cab[2] || 0, -m.length * 0.44, m.length * 0.44)
  const h = m.heel ? m.cab[1] + 0.44 : m.access ? m.low + 1.22 : s.physical.roof || m.cab[1] + 0.42
  const half = min(m.length * 0.39, max(0.37, m.length * 0.5 - abs(station)))
  const body = face(h, m.width * (m.heel ? 0.84 : 0.67), station, 2 * half, 'Cab side')
  if (body) return body
  if (m.heel && m.variant !== 'jack')
    return face(
      max(2.13, s.height + s.physical.backrest),
      s.physical.mast,
      -m.heel - s.reach + 0.26,
      0.4,
      'Mast head',
    )
  return null
}
export function rocking(s, dt, incident, loseLoad) {
  const b = s.balance,
    m = s.m,
    q = s.physical,
    t = s.tipAngle
  const [x, z] = s.tipDir,
    along = x * s.cog.x + z * s.cog.z - s.pivotDistance,
    h = s.cog.y
  const g = 9.81 * cos(s.slope)
  // Hill component remains after loss of steering input. Centripetal and
  // collision accelerations must decay instead of acting throughout a fall.
  const permanent = along + h * Math.tan(s.slope) * (x * cos(s.yaw) + z * sin(s.yaw))
  if (!s.event || s.transient === undefined) s.transient = s.edgeExcess - permanent
  else s.transient *= exp(-dt * (s.event.title === 'Side rollover' ? 3.9 : 6.8))
  const lever = (permanent + s.transient) * cos(t) + h * sin(t)
  const k2 = (q.roll * x) ** 2 + (q.pitch * z) ** 2
  const spread = (s.massCentres || 0) * min(1, s.payload / (s.profile.kg + s.payload))
  const inertia = max(0.1, h * h + along * along + k2 + spread)
  s.tipVelocity += dt * ((g * lever) / inertia - (0.41 + 0.28 * b.mu) * s.tipVelocity)
  s.tipAngle += s.tipVelocity * dt
  if (s.tipAngle <= 0) {
    s.tipVelocity = s.tipAngle = s.liftGap = 0
    return
  }
  const side = abs(x) > 0.55
  const stop = restAngle(s)
  const escape = max(0, atan2(-permanent, h))
  const remaining = max(0, escape - s.tipAngle)
  const energy = 0.5 * inertia * max(0, s.tipVelocity) ** 2
  const barrier = g * hypot(h, permanent) * (1 - cos(remaining))
  const committed = energy > barrier * 1.04 || remaining === 0
  const footContact = s.tipAngle >= stop
  if (!s.event && (footContact || (s.tipAngle > 0.057 && committed))) {
    const reason = s.trigger + ' The machine rotated about the ' + s.edge + ' support edge.'
    const title = side ? 'Side rollover' : 'Overbalance'
    // Take release velocity before any incident controls are neutralised.
    const speed = s.speed,
      turn = s.turn,
      lift = s.liftV
    incident(s, title, reason)
    s.rollout = { v: speed, yaw: turn, side: s.lateralSpeed || 0 }
    if (m.heel && s.loaded) {
      // Remain on the blades until the downhill force exceeds the available
      // friction, or the loaded centre passes the edge of fork support.
      const width = side
        ? s.forkSpacing * 0.5 + 0.047 - abs(s.palletSide + s.loadBias)
        : 0.537 - s.insertionError - s.palletSlide
      const grip = atan2(b.mu * (1 - 0.29 * s.wetness), 1)
      s.releaseAt = clamp(min(grip, atan2(max(0.01, width), 0.522)), 0.035, 0.58)
      s.releaseLift = lift
    }
    s.restAngle = stop
    s.rollCommitted = true
  }
  if (s.event) {
    if (s.tipAngle > t && !s.fallStrike && side) {
      const hit = sideContact(s, s.tipAngle)
      if (hit) {
        let lo = 0,
          hi = s.tipAngle
        for (let i = 0; i < 11; i++) {
          const mid = (lo + hi) * 0.5
          if (sideContact(s, mid)) hi = mid
          else lo = mid
        }
        s.fallStrike = { part: hit.part, against: hit.object.tag || 'Wall', angle: lo }
        s.restAngle = max(0.00001, lo)
        recordHit(s, abs(s.tipVelocity) * max(0.4, hit.p.y), s.profile.kg * 0.4, s.fallStrike.against)
        if (s.rollout) s.rollout.v = s.rollout.side = s.rollout.yaw = 0
      }
    }
    const limit = s.restAngle || stop
    if (m.heel && s.loaded && s.releaseAt != null && min(s.tipAngle, limit) >= s.releaseAt) {
      s.speed = s.rollout?.v || 0
      s.liftV = s.releaseLift * exp(-s.incidentTime * 7)
      loseLoad(s, 'Pallet lost')
      s.speed = s.liftV = 0
    }
    if (!s.restAngle && s.tipAngle >= limit) s.restAngle = limit
    if (s.tipAngle >= limit) {
      // Tangential speed at contact follows the radius of gyration. Keep
      // secondary bounces, but do not repeatedly hit the floor while at rest.
      const speed = max(0, s.tipVelocity) * Math.sqrt(inertia)
      if (speed > 0.27) {
        impact(s, 'chassis', speed, s.profile.kg, s, s.fallStrike ? 'chassis' : 'rollover')
        s.landTime ??= s.incidentTime
      }
      s.tipAngle = limit
      s.tipVelocity = speed < 0.38 ? 0 : -abs(s.tipVelocity) * clamp(b.restitution, 0.035, 0.14)
      if (abs(s.tipVelocity) < 0.045) s.tipVelocity = 0
    }
  }
  s.liftGap = (side ? b.side * 2 : b.front + b.rear) * sin(s.tipAngle)
}
export function slideOut(s, dt) {
  const r = s.rollout
  if (!r || s.m.pivot || abs(r.v) + abs(r.side) + abs(r.yaw) < 0.008) return
  const friction = (s.tipAngle > 0.46 ? 0.58 : 0.34) * 9.81 * max(0.52, s.grip)
  const k = max(0, 1 - (dt * friction) / max(0.001, hypot(r.v, r.side)))
  r.v *= k
  r.side *= k
  r.yaw *= exp(-dt * 5.2)
  const yaw = s.yaw + r.yaw * dt,
    dx = dt * (-sin(yaw) * r.v + cos(yaw) * r.side),
    dz = dt * (-cos(yaw) * r.v - sin(yaw) * r.side)
  const old = [s.x, s.z, s.yaw]
  s.x += dx
  s.z += dz
  s.yaw = yaw
  if (s.m.heel) s.updateFork()
  else s.updateTool()
  if (s.blocked() || sideContact(s, s.tipAngle)) {
    ;[s.x, s.z, s.yaw] = old
    r.v = r.side = r.yaw = 0
    if (s.m.heel) s.updateFork()
    else s.updateTool()
  } else s.travel += dt * r.v
}
