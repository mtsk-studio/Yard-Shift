// Oriented footprint vs oriented obstacle. Calculate the separating axis with
// the least penetration and retain the outward normal for impulse response.
import { fltContact, accessContact, workContact, upperContact } from './envelopes.js'
export { fltContact }
import { profiles } from './dynamics.js'
import { beginCrash, strikeTraffic } from './impact-world.js'
import { hitRack } from './consequences.js'
const { min, max, abs, sin, cos, hypot } = Math
const clamp = (v, l, h) => min(h, max(l, v))
export function sat(p, w, d, o, yaw) {
  const x = p.x - o.x,
    z = p.z - o.z
  if (abs(x) > (w + d + o.w + o.d) * 0.5 || abs(z) > (w + d + o.w + o.d) * 0.5) return null
  const a = cos(yaw),
    b = sin(yaw),
    c = cos(o.yaw || 0),
    e = sin(o.yaw || 0)
  let best = Infinity,
    nx = 0,
    nz = 0
  for (const [u, v] of [
    [a, -b],
    [b, a],
    [c, -e],
    [e, c],
  ]) {
    const t = x * u + z * v
    const overlap =
      0.5 *
        (abs(a * u - b * v) * w +
          abs(b * u + a * v) * d +
          abs(c * u - e * v) * o.w +
          abs(e * u + c * v) * o.d) -
      abs(t)
    if (overlap <= 0) return null
    if (overlap < best) {
      best = overlap
      nx = u * Math.sign(t || 1)
      nz = v * Math.sign(t || 1)
    }
  }
  // Clip the two contacting edges in the tangent direction. A corner has
  // a point footprint. A parallel edge shares the overlapping interval.
  function edge(c, s, w, d, sign, offset) {
    let span = 0
    for (const [x, z, r] of [
      [c, -s, w * 0.5],
      [s, c, d * 0.5],
    ]) {
      const normal = x * nx + z * nz,
        t = (z * nx - x * nz) * r
      if (abs(normal) < 1e-6) span += abs(t)
      else offset += sign * Math.sign(normal) * t
    }
    return [offset - span, offset + span]
  }
  const u = edge(a, b, w, d, -1, 0),
    v = edge(c, e, o.w, o.d, 1, x * nz - z * nx)
  const arm = (max(u[0], v[0]) + min(u[1], v[1])) * 0.5
  return { nx, nz, depth: best, object: o, arm }
}
export function objects(s) {
  const out = s.solids
  if (s.traffic) {
    const a = s.traffic
    for (const box of s.crossingShapes) {
      box.x = a.x + box.dx
      box.z = a.z + box.dz
      box.vx = a.speed
    }
  }
  return out
}
export function prepareContact(s) {
  const m = s.m
  s.solids = [...(s.world.obstacles || [])]
  if (s.hopper) s.solids.push({ ...s.goal, w: 3.66, d: 3.66, h: 0.82, tag: 'Hopper' })
  if (m.kind === 'mixer') s.solids.push({ ...s.goal, w: 3.14, d: 3.14, h: 0.98, tag: 'Pour form' })
  if (s.traffic) {
    const a = s.traffic
    for (const i of [-1, 1])
      s.solids.push({
        x: i * (m.heel ? 3.78 : 5.08),
        z: a.z + 3.19,
        w: 0.61,
        d: 0.56,
        h: 2.68,
        tag: 'Signal post',
      })
    // A passing truck's blades are not a solid wall up to the cab roof.
    s.crossingShapes = []
    const shape = (dx, dz, w, d, bottom, h) => {
      const box = { dx, dz, x: a.x + dx, z: a.z + dz, w, d, bottom, h, tag: 'Cross traffic', crossing: true }
      s.crossingShapes.push(box)
      s.solids.push(box)
      return box
    }
    if (a.unit) {
      const truck = a.unit
      s.crossingBox = shape(0, 0, truck.length, truck.width, 0, 1)
      shape(0, 0, truck.length * 0.59, truck.width * 0.92, 1, truck.cab[1] + 0.47)
      shape(truck.length * 0.45, 0, 0.16, truck.width * 0.84, 1, truck.cab[1] + 0.47)
      for (const side of [-1, 1]) shape(truck.heel + 0.57, side * 0.281, 1.14, 0.109, 0.129, 0.175)
    } else s.crossingBox = shape(0, 0, 9.17, 2.51, 0, 3.76)
  }
  if (s.lab?.obstacle) {
    let x = 0,
      z = -3.4
    if (m.pivot) {
      const mid = Math.atan2(s.goal.x, -s.goal.z) * 0.5
      x = m.kind === 'gantry' ? 0 : sin(mid) * s.referenceRadius
      z = m.kind === 'gantry' ? s.source.z : -cos(mid) * s.referenceRadius
    } else if (m.kind === 'excavator') {
      const a = Math.atan2(s.goal.x, s.z - s.goal.z) * 0.5
      x = sin(a) * 5.16
      z = s.z - cos(a) * 5.16
    } else if (m.kind === 'mixer') {
      z = -2.9
      x = 0.37
    } else if (m.kind === 'loader') z = -5.5
    s.testBlock = { x, z, h: m.pivot ? 3.36 : 2.24, w: 1.68, d: 1.48, tag: 'Test stack' }
    s.solids.push(s.testBlock)
  }
  s.contact = null
  s.sideDrift = s.bounceYaw = 0
}
export function testShape(s, p, w, d, yaw = s.yaw, y = 0, thickness = null) {
  const b = s.world.bounds,
    c = abs(cos(yaw)),
    a = abs(sin(yaw))
  const dx = abs(p.x) + (c * w + a * d) * 0.5 - b.x,
    dz = abs(p.z) + (a * w + c * d) * 0.5 - b.z
  if (dx > 0 || dz > 0) {
    s.contact = {
      nx: dx > dz ? -Math.sign(p.x) : 0,
      nz: dx > dz ? 0 : -Math.sign(p.z),
      depth: max(dx, dz),
      object: { tag: 'Perimeter' },
      p,
    }
    return true
  }
  for (const o of objects(s)) {
    if (y > (o.h ?? 9)) continue
    if (o.members) {
      if (
        abs(p.x - o.x) > o.w * 0.5 + 1.08 + (c * w + a * d) * 0.5 ||
        abs(p.z - o.z) > o.d * 0.5 + 0.3 + (a * w + c * d) * 0.5
      )
        continue
      const top = y + (thickness ?? (p === s.source ? 1.06 : s.physical.roof || 2.37))
      for (const part of o.members) {
        if (y >= part.h - 0.00001 || top <= part.bottom + 0.00001) continue
        if (
          !part.yaw &&
          (abs(p.x - part.x) > (part.w + c * w + a * d) * 0.5 ||
            abs(p.z - part.z) > (part.d + a * w + c * d) * 0.5)
        )
          continue
        const hit = sat(p, w, d, part, yaw)
        if (!hit) continue
        s.contact = { ...hit, object: o, member: part, p, top, bottom: y }
        return true
      }
      continue
    }
    if (
      !o.yaw &&
      (abs(p.x - o.x) > (o.w + c * w + a * d) * 0.5 || abs(p.z - o.z) > (o.d + c * d + a * w) * 0.5)
    )
      continue
    if (o.bottom != null) {
      const height = thickness ?? (p === s.fork ? 0.074 : p === s.source ? 1.06 : s.physical.roof || 2.37)
      if (y + height < o.bottom) continue
    }
    const h = sat(p, w, d, o, yaw)
    if (h) {
      h.p = p
      s.contact = h
      return true
    }
  }
  return false
}
function toWorld(s, point) {
  const [x, y, z] = point
  return { x: s.x + cos(s.yaw) * x + sin(s.yaw) * z, y, z: s.z + cos(s.yaw) * z - sin(s.yaw) * x }
}
export function plantContact(s) {
  const m = s.m,
    tool = s.tool
  if (m.access) return accessContact(s)
  if (workContact(s)) return true
  if (m.kind === 'mixer') {
    // Project each nested U-channel into oriented slices. Its upper lips
    // overhang the discharge centreline most when the chute is folded.
    const pivot = toWorld(s, [0, 2.46, 4.02])
    const yaw = s.yaw + s.chuteYaw
    const angle = 0.98 - 0.44 * s.lift
    const c = cos(angle),
      a = sin(angle),
      dx = sin(yaw),
      dz = cos(yaw)
    const section = (along, offset, width, depth, thickness) => {
      const z = along * c + offset * a
      const y = pivot.y - along * a + offset * c
      const p = { x: pivot.x + dx * z, z: pivot.z + dz * z, y }
      const height = depth * a + thickness * c
      if (!testShape(s, p, width, depth * c + thickness * a, yaw, y - height / 2, height)) return false
      s.contact.part = 'Discharge chute'
      return true
    }
    const span = 1.08 + 1.48 * s.lift
    for (let i = 2; i >= 0; i--) {
      const start = i * (span - 1.04) * 0.5
      const width = 0.548 - 0.095 * i
      for (let j = 7; j >= 0; j--) {
        const along = start + (j + 0.5) * 0.13
        if (section(along, i * 0.026 + 0.0845, width * 1.128 + 0.028, 0.13, 0.26)) return true
      }
    }
    return section(span, -0.056, 0.46, 0.07, 0.054)
  }
  if (m.kind === 'excavator') {
    // workContact already follows both arm segments and the bucket profile.
    const weight = toWorld(s, [sin(s.slew) * 1.85, 1.15, cos(s.slew) * 1.85])
    return testShape(s, weight, m.width * 0.86, 1.32, s.yaw + s.slew, 0.89)
  }
  if (m.kind === 'loader') return false
  const width = m.kind === 'dozer' ? m.width : m.width * (m.kind === 'roller' ? 0.88 : 0.93)
  const yaw = s.yaw + (m.drive === 'articulated' ? s.steer * 0.76 : 0)
  return testShape(s, tool, width, m.kind === 'tipper' ? 0.3 : 0.54, yaw, max(0, tool.y - 0.04))
}
import { impact as soundImpact, contactMaterial, cue } from './impacts.js'
export function recordHit(s, velocity, mass, part) {
  if (velocity < 0.18 || s.hitCooldown > 0) return
  if (part !== 'Dropped load' && !s.fallStrike) {
    const material = part === 'Hard landing' ? 'cargo' : contactMaterial(part)
    if (velocity > 0.5) soundImpact(s, material, velocity, mass, s.contact?.p)
    else cue(s, material, velocity, mass, s.contact?.p)
  }
  const energy = (0.5 * mass * velocity * velocity) / 1000
  s.contacts++
  s.impactEnergy += energy
  s.impactPeak = max(s.impactPeak, energy)
  s.hitCooldown = 0.32
  s.impact = clamp(velocity * 0.37, 0.13, 1)
  s.strike = { name: part, energy, time: s.clock, velocity }
  s.warn(part + ' · ' + energy.toFixed(1) + ' kJ contact', true)
}
export function driveImpact(s, hit) {
  const m = s.m
  if (hit.startsWith('Pallet seated')) {
    s.speed = s.turn = s.lateralSpeed = 0
    return
  }
  const h = s.contact || {
    nx: sin(s.yaw) * Math.sign(s.speed),
    nz: cos(s.yaw) * Math.sign(s.speed),
    p: s,
    object: {},
  }
  const { nx, nz } = h,
    c = cos(s.yaw - s.crabAngle),
    a = sin(s.yaw - s.crabAngle)
  const rx = h.p.x - s.x,
    rz = h.p.z - s.z
  let lever = rz * nx - rx * nz + (h.arm || 0)
  // On a full-width square strike both tines share the thrust.
  if (
    m.heel &&
    h.part?.endsWith('tine') &&
    abs(nx * cos(s.fork.yaw) - nz * sin(s.fork.yaw)) < 0.001 &&
    abs((s.fork.x - h.object.x) * nz - (s.fork.z - h.object.z) * nx) + s.forkSpacing * 0.5 + 0.055 <=
      (abs(nz * cos(h.object.yaw || 0) + nx * sin(h.object.yaw || 0)) * h.object.w +
        abs(nz * sin(h.object.yaw || 0) - nx * cos(h.object.yaw || 0)) * h.object.d) *
        0.5
  )
    lever = (s.fork.z - s.z) * nx - (s.fork.x - s.x) * nz
  const arm = clamp(lever, -m.length * 0.55, m.length * 0.55)
  const vn =
    (-a * s.speed + c * s.lateralSpeed - (h.object.vx || 0)) * nx +
    (-c * s.speed - a * s.lateralSpeed - (h.object.vz || 0)) * nz +
    s.turn * arm
  const v = max(0, -vn),
    mass = s.profile.kg + s.payload
  const inertia = (s.physical.roll ** 2 + s.physical.pitch ** 2) * (1 + (0.29 * s.payload) / s.profile.kg)
  const eff = mass / (1 + (arm * arm) / inertia)
  if (!s.helper && m.heel) {
    if (h.object.crossing) {
      // A moving truck must respond even when our truck is stationary.
      if (v > 0.36) {
        recordHit(s, v, 1 / (1 / eff + 1 / profiles[s.traffic.unit.id].kg), h.object.tag)
        strikeTraffic(s, h, v, lever)
        return
      }
      if (v > 0) {
        s.traffic.speed = 0
        s.traffic.stopped = 1.2
      }
    }
    if (s.loaded && h.part === 'Carried pallet' && v > 2.45 && !h.object.rest) {
      recordHit(s, v, s.mass, 'Pallet impact')
      beginCrash(s, {
        speed: v,
        broken: true,
        reason: 'The leading face of the load hit an obstruction. The restraints failed.',
      })
      return
    }
  }
  const impulse = eff * v * (1 + s.balance.restitution)
  const dx = (impulse * nx) / mass,
    dz = (impulse * nz) / mass
  const x = -a * s.speed + c * s.lateralSpeed,
    z = -c * s.speed - a * s.lateralSpeed
  const tangent = -nz * (x - (h.object.vx || 0)) + nx * (z - (h.object.vz || 0))
  const limit = (s.balance.mu * impulse) / mass
  const friction = clamp(tangent, -limit, limit)
  const dvx = dx + nz * friction,
    dvz = dz - nx * friction
  const vx = x + dvx,
    vz = z + dvz
  const du = cos(s.yaw) * dvx - sin(s.yaw) * dvz,
    df = -sin(s.yaw) * dvx - cos(s.yaw) * dvz
  s.speed = -a * vx - c * vz
  s.lateralSpeed = c * vx - a * vz
  if (abs(s.speed) < 0.016) s.speed = 0
  if (abs(s.lateralSpeed) < 0.016) s.lateralSpeed = 0
  s.bounceYaw = clamp((arm * impulse) / (mass * inertia), -0.82, 0.82)
  s.turn = 0
  s.warn(hit)
  if (v > 0.18 && s.hitCooldown <= 0) {
    // Finite compression pulse with a signed moment about the mass centre.
    const body = h.p === s || h.p.y == null
    const height = body ? min(0.49, s.cog.y * 0.43) : h.p.y
    const leverage = clamp(1 - height / max(0.16, s.cog.y), -1.45, 1)
    const duration = clamp((2 * s.physical.crush) / max(v, 0.1), 0.064, 0.31)
    s.impactRate = 1 / duration
    s.impactX = -du * leverage * s.impactRate
    s.impactZ = df * leverage * s.impactRate
    s.pitchRate += df * 0.115
    s.rollRate -= du * 0.109
    if (m.heel && s.loaded) {
      s.slideFrontV -= df * 0.63
      s.slideSideV -= du * 0.63
    }
    if (m.kind === 'mixer') s.slumpV -= du * 0.39
    recordHit(s, v, eff, h.member?.tag || h.object.tag || hit.split(' ·')[0])
    if (s.strike) {
      s.strike.component = h.part || 'Chassis'
      s.strike.force = impulse / duration / 1000
    }
    hitRack(s, h, v, eff)
  }
}
// The hook and cargo have separate envelopes. Redirect the swing velocity at
// the solid face. Support the load on a roof or deck when approached from above.
export function liftingContact(s, previous, base) {
  const p = s.hook,
    loaded = s.loaded
  const floor = loaded ? 1.9 : 0.21
  const obstacles =
    s.m.rig === 'float'
      ? [
          ...s.solids,
          {
            x: 0,
            z: 6.18,
            w: 10.65,
            d: 19.76,
            h: 2.083 + s.heave - p.x * s.list - p.z * s.trimHull,
            tag: 'Ship rail',
          },
          { x: 0, z: 11.36, w: 7.6, d: 7.12, h: 7.22 + s.heave, tag: 'Ship bridge' },
          { x: 0, z: 0, w: 5.5, d: 5.45, h: 5.35 + s.heave, tag: 'Crane pedestal' },
        ]
      : s.solids
  for (const o of obstacles) {
    if (p.y - floor > (o.h ?? 9) || (o.bottom != null && p.y + 0.18 < o.bottom)) continue
    // Top contact is already resolved per runner and crossmember.
    if (s.platform && o.tag === 'Landing rail' && loaded && previous.y >= o.h + floor - 0.191) continue
    const h = sat(
      p,
      loaded ? (s.m.rig === 'tandem' ? 1.14 : 2.34) : 0.44,
      loaded ? (s.m.rig === 'tandem' ? 7.94 : 1.62) : 0.44,
      o,
      s.m.rig === 'tandem' ? 0 : s.cargoYaw,
    )
    if (!h) continue
    const roof = (o.h ?? 9) + floor
    if (o.bottom != null && previous.y + 0.18 <= o.bottom + 0.002 && p.y > previous.y) {
      recordHit(s, max(0, s.vy), loaded ? s.mass : 128, 'Overhead contact')
      p.y = o.bottom - 0.18
      s.vy = min(s.vy, 0)
      s.lineV = min(0, s.lineV)
      s.rope = max(s.rope, hypot(p.x - s.head.x, p.z - s.head.z, s.head.y - p.y))
    } else if (previous.y >= roof - 0.023) {
      recordHit(s, max(0, -s.vy), loaded ? s.mass : 128, 'Load landing')
      p.y = roof
      s.vy = max(0, s.vy)
      s.floorHook = max(base, roof)
      const length = hypot(p.x - s.head.x, p.z - s.head.z, s.head.y - roof)
      if (s.helper) {
        s.rope = min(s.rope, length)
        s.lineV = max(s.lineV, 0)
      } else {
        s.slack = max(0, s.rope - length)
        s.vx *= 0.93
        s.vz *= 0.93
      }
    } else {
      const v = min(0, s.vx * h.nx + s.vz * h.nz)
      recordHit(s, -v, loaded ? s.mass : 128, o.tag || 'Load strike')
      p.x += h.nx * h.depth
      p.z += h.nz * h.depth
      s.vx -= h.nx * v * 1.12
      s.vz -= h.nz * v * 1.12
      p.y = max(
        base,
        s.head.y - Math.sqrt(max(0, s.rope ** 2 - (p.x - s.head.x) ** 2 - (p.z - s.head.z) ** 2)),
      )
    }
    if (loaded) {
      s.slewV = s.extV = s.slideV = 0
      s.cargoRate *= 0.59
    }
    s.warn('Hoist obstruction · Check clearance')
  }
}
export function boomContact(s, head) {
  return upperContact(s, head)
}
