// Pallet frame has +X to the right and -Z through the channels. The render
// datum is the centre of the bottom, not the centre of mass. Distances in m.
import { sat } from './contact.js'
import { cue } from './impacts.js'
import { beginCrash } from './impact-world.js'
const { abs, min, max, cos, sin, hypot, sqrt, sign } = Math
const g = 9.81,
  radius = 0.585,
  centre = 0.557,
  spinI = (1.2 ** 2 + 1.17 ** 2) / 12
const clamp = (x, a, b) => min(b, max(a, x))
function floorDrag(s, dt) {
  const v = hypot(s.freeVx, s.freeVz)
  const drag = g * dt * (s.surface === 'steel' ? 0.27 : 0.395) * (1 - 0.39 * s.wetness)
  const factor = v > drag ? 1 - drag / v : 0
  s.freeVx *= factor
  s.freeVz *= factor
  s.spin = sign(s.spin) * max(0, abs(s.spin) - (drag * 0.41) / spinI)
}
// A centred approach can enter the fork pockets. The rear weight, flanks,
// and the steel edges outside those pockets must still displace the load.
function separate(s, top, hit, blocked) {
  const p = s.source,
    f = s.fork
  if (abs(p.x - s.x) + abs(p.z - s.z) > s.depth * 1.5 + 4) return
  const face = { x: p.x, z: p.z, w: 1.2, d: 1.17, yaw: p.yaw }
  const a = s.yaw - s.crabAngle,
    ca = cos(a),
    sa = sin(a)
  function push(h, tool) {
    if (!h || h.depth < 0.0001) return
    const { nx, nz, depth } = h
    const gap = depth + 0.00004
    const target = { x: p.x - nx * gap, z: p.z - nz * gap }
    const old = s.contact
    const pinned = blocked(s, target, 1.2, 1.17, p.yaw, p.y, 1.044)
    s.contact = old
    const vx = -sa * s.speed + ca * s.lateralSpeed,
      vz = -ca * s.speed - sa * s.lateralSpeed
    const closing = max(0, (s.freeVx - vx) * nx + (s.freeVz - vz) * nz)
    const M = s.profile.kg,
      effective = pinned ? M : 1 / (1 / M + 1 / s.mass)
    if (closing > 0.28) hit(s, closing, effective, 'Pallet impact')
    if (closing > 2.6 && 0.5 * effective * closing ** 2 > 2750) {
      beginCrash(s, {
        speed: closing,
        broken: true,
        reason: 'A heavy impact displaced the pallet and the cartons came loose.',
      })
      return
    }
    const force = closing * effective
    s.speed -= (force * (sa * nx + ca * nz)) / M
    s.lateralSpeed += (force * (ca * nx - sa * nz)) / M
    if (pinned) {
      s.x += nx * gap
      s.z += nz * gap
      if (tool) s.reachV = s.shiftV = 0
      s.updateFork()
    } else {
      face.x = p.x = target.x
      face.z = p.z = target.z
      s.freeVx -= (nx * force) / s.mass
      s.freeVz -= (nz * force) / s.mass
    }
  }
  if (p.y < 1.04) push(sat(s, s.m.width, s.m.length, face, s.yaw), false)
  if (s.crash || top <= -0.01 || top >= 1.086) return
  const c = cos(f.yaw),
    q = sin(f.yaw)
  for (const side of [-1, 1]) {
    const off = side * s.forkSpacing * 0.5
    const tine = { x: f.x + c * off + 0.026 * q, z: f.z - q * off + 0.026 * c }
    if (top > 0.166) push(sat(tine, 0.108, 1.14, face, f.yaw), true)
    else {
      for (const x of [-0.516, 0, 0.516]) {
        const wood = { x: p.x + cos(p.yaw) * x, z: p.z - sin(p.yaw) * x, w: 0.132, d: 1.17, yaw: p.yaw }
        push(sat(tine, 0.108, 1.14, wood, f.yaw), true)
        if (s.crash) return
      }
    }
    if (s.crash) return
  }
}
export function palletContact(s, dt, patch, top, hit, blocked) {
  const a = s.fork.yaw,
    c = cos(a),
    q = sin(a),
    p = s.source
  const { x, z, count } = patch
  // Backrest contact is distributed across the load. A single contacting
  // blade has its own lateral moment arm. Match velocity at that blade.
  const seat = z <= 0.59 && z > -0.07
  const solid = count && top > -0.01 && top < 1.086 && (patch.wood || top > 0.166 || seat)
  const u = seat ? clamp(x, -0.5, 0.5) : count === 1 ? sign(x) * s.forkSpacing * 0.5 : 0
  const arm = clamp(u - x, -0.6, 0.6)
  const advance = cos(a - s.yaw + s.crabAngle)
  const v = s.speed * advance + s.reachV - s.turn * u
  const vn = -q * s.freeVx - c * s.freeVz + arm * s.spin
  const closing = v - vn
  const pushing = solid && z > 0.02 && v > 0 && closing >= -1e-5
  let trip = null
  if (pushing) {
    if (!s.pushing) {
      const correction = clamp((seat ? 0.585 : 1.13) - z, 0, Math.max(0, v) * dt)
      s.x += q * correction
      s.z += c * correction
      s.updateFork()
    }
    const M = s.profile.kg,
      m = s.mass
    const effective = 1 / (1 / m + advance ** 2 / M + arm ** 2 / (spinI * m))
    const J = effective * max(0, closing)
    if (!s.pushing) {
      hit(s, closing, effective, 'Pallet impact')
      // A tine hitting cardboard concentrates its force on a much smaller
      // patch than the backrest. Straps fail on sufficiently energetic hits.
      if (!seat && top > 0.18 && 0.5 * effective * closing ** 2 > (count === 1 ? 1360 : 2120)) {
        beginCrash(s, {
          speed: closing,
          broken: true,
          reason: 'The forks struck the cartons above the skid and broke the restraints.',
        })
        return null
      }
      // Angular momentum about the far skid. Transfer only the part
      // supported by floor friction. Compare against the potential-energy
      // barrier of the mass centre before allowing the load to overturn.
      const h = seat ? clamp(top + 0.39, 0.35, 0.79) : clamp(top - 0.025, 0, 1.044)
      const I = (1.17 ** 2 + 1.044 ** 2) / 12 + radius ** 2 + centre ** 2
      const w = (J * h * clamp(0.98 - 0.32 * s.wetness - (s.surface === 'steel' ? 0.18 : 0), 0, 1)) / (m * I)
      const barrier = g * (hypot(radius, centre) - centre)
      if (0.5 * I * w * w > barrier * 1.075) {
        const rel = a - p.yaw
        trip = { omega: w, rx: -sin(rel), rz: cos(rel), h }
      }
    }
    s.speed -= (J * advance) / M
    s.spin = clamp(s.spin + (arm * J) / (m * spinI), -3.8, 3.8)
    const dv = trip
      ? sqrt(max(0, (J / m) ** 2 - trip.omega ** 2 * ((1.17 ** 2 + 1.044 ** 2) / 12))) * 0.42
      : J / m
    s.freeVx -= q * dv
    s.freeVz -= c * dv
    s.impactZ -= (J * min(0.85, abs(advance))) / (M * 0.115)
    s.impactRate = 1 / 0.115
  }
  s.pushing = !!pushing
  if (trip) return trip
  const next = { x: p.x + dt * s.freeVx, z: p.z + dt * s.freeVz, yaw: p.yaw + dt * s.spin }
  if (hypot(s.freeVx, s.freeVz) + abs(s.spin) > 1e-6 || (s.traffic?.speed && abs(s.traffic.z - p.z) < 1.5)) {
    const old = s.contact
    if (blocked(s, next, 1.2, 1.18, next.yaw, p.y, 1.044)) {
      const { nx, nz, object } = s.contact
      const normal = min(0, nx * (s.freeVx - (object.vx || 0)) + nz * s.freeVz)
      hit(s, -normal, s.mass, 'Pallet · ' + (object.tag || 'obstruction'))
      if (object.crossing && normal < -0.36) {
        beginCrash(s, {
          crossing: true,
          broken: normal < -1.95,
          speed: -normal,
          reason: 'The crossing truck struck a pallet in its path.',
        })
        return null
      }
      if (normal < -2.55) {
        beginCrash(s, {
          speed: -normal,
          broken: true,
          reason: 'The moving pallet struck an obstruction and shed its load.',
        })
        return null
      }
      s.freeVx -= nx * normal
      s.freeVz -= nz * normal
      s.spin = 0
      if (pushing && nx * q + nz * c > 0.15) {
        s.x += q * max(0, v) * dt
        s.z += c * max(0, v) * dt
        s.speed = s.reachV = 0
        s.updateFork()
      }
    } else Object.assign(p, next)
    s.contact = old
  }
  separate(s, top, hit, blocked)
  floorDrag(s, dt)
  return null
}
// Constrained impact on the outside edge of the skid. In the world frame,
// +rotation about X moves a point above the origin towards +Z (the driver).
export function rotatePallet(s, b, p, dt, ground) {
  const oldPitch = s.boxPitch,
    oldRoll = s.boxRoll
  const slide = b.edge
  if (slide) {
    const w = abs(b.pitch || b.roll),
      angle = abs(oldPitch || oldRoll)
    const acceleration = (g * (centre * sin(angle) - radius * cos(angle))) / slide.I
    const next = max(0, w + dt * (acceleration - 0.04 * w))
    if (b.pitch) b.pitch = sign(b.pitch) * next
    else b.roll = sign(b.roll) * next
  }
  // After landing, gravity brings a loose crate onto the nearest
  // supporting face unless angular momentum carries it past balance.
  if (b === s.loose && b.y <= 0.6 * abs(sin(oldRoll) * cos(oldPitch)) + radius * abs(sin(oldPitch)) + 0.003) {
    for (const [key, angle, r] of [
      ['pitch', oldPitch, radius],
      ['roll', oldRoll, 0.6],
    ]) {
      if (!angle || abs(angle) >= Math.PI / 2) {
        b[key] = 0
        continue
      }
      const lever = centre * sin(abs(angle)) - r * cos(abs(angle))
      b[key] += dt * ((sign(angle) * g * lever) / (0.205 + r * r + centre * centre) - 1.31 * b[key])
      if ((angle + b[key] * dt) * angle <= 0) b[key] = -angle / dt
    }
  }
  const limit = Math.PI / 2
  s.boxPitch = clamp(oldPitch + b.pitch * dt, -limit, limit)
  s.boxRoll = clamp(oldRoll + b.roll * dt, -limit, limit)
  const onFloor =
    p.y <= ground + 0.6 * abs(sin(oldRoll) * cos(oldPitch)) + radius * abs(sin(oldPitch)) + 0.003
  // Keep the touching edge stationary relative to its sliding contact.
  const shift = (a, b, r) => (onFloor ? sign(b || a) * r * (cos(b) - cos(a)) : centre * (sin(b) - sin(a)))
  const dx = shift(oldRoll, s.boxRoll, 0.6),
    dz = -shift(oldPitch, s.boxPitch, radius)
  p.x += cos(p.yaw) * dx + sin(p.yaw) * dz
  p.z += cos(p.yaw) * dz - sin(p.yaw) * dx
  if (
    onFloor &&
    ((abs(oldPitch) < limit && abs(s.boxPitch) >= limit) || (abs(oldRoll) < limit && abs(s.boxRoll) >= limit))
  )
    cue(s, 'pallet', hypot(b.pitch, b.roll) * 0.98, s.mass, p)
  if (abs(s.boxPitch) >= limit) b.pitch = 0
  if (abs(s.boxRoll) >= limit) b.roll = 0
  if (b.edge && !b.pitch && !b.roll) b.edge = null
}
export function overEdge(s, t) {
  const b = s.drop
  const forward = abs(t.rz) >= abs(t.rx)
  b.pitch = forward ? -sign(t.rz) * t.omega : 0
  b.roll = forward ? 0 : -sign(t.rx) * t.omega
  b.x = s.freeVx
  b.z = s.freeVz
  b.y = 0
  b.edge = { I: (1.17 ** 2 + 1.044 ** 2) / 12 + radius ** 2 + centre ** 2 }
}
