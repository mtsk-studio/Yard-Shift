import { ridgeDrop, ridgeStep, padLanded } from './ridge-pad.js'
import { impact as soundImpact, cue } from './impacts.js'
import { palletContact, rotatePallet, overEdge } from './pallet.js'
// Local forward is -Z. Forces in N, mass in kg, distances in metres.
import { incident } from './balance.js'
import { deckPoint, forkBearing } from './racking.js'
import { recordHit, testShape, sat } from './contact.js'
const { sin, cos, abs, min, max, hypot, sqrt, exp } = Math
const clamp = (x, l, h) => min(h, max(l, x))

export function prepareIncidents(s) {
  s.racks = []
  s.solids = s.solids.map((o) => {
    if (o.tag !== 'Racking') return o
    const rack = {
      ...o,
      rest: o,
      angle: 0,
      omega: 0,
      energy: 0,
      damage: 0,
      sign: 1,
      age: 0,
      mass: o.stand ? 470 + o.count * 570 : 1110 + (o.count || 45) * 245,
      pry: 0,
      crush: 0,
    }
    s.racks.push(rack)
    if (o.stand) s.shelfRack = rack
    return rack
  })
  s.boxRoll = s.boxPitch = s.breakage = s.freeVx = s.freeVz = s.spin = s.riskTime = 0
  s.drop = null
}
// Approximate force balance at the anchor line. The loaded row is braced
// in four spans. An underside strike loads the nearest span, not all four
// uniformly. Prying depends on available hydraulic force, bearing length,
// prior damage and time under pressure. A light tap never launches a rack.
export function pressRack(s, h, dt) {
  const r = h.object,
    beam = h.member
  if (!r?.rest || !beam?.pry || r.failed || !h.part?.endsWith('tine')) return false
  if (h.top - beam.bottom > 0.018 || h.top < beam.bottom - 1e-4) return false
  if (s.helper) {
    s.warn('Beam above forks · Lower and reverse clear')
    return true
  }
  const bearing = forkBearing(s, beam, sat)
  const lever = (s.m.heel + 0.6) / (s.depth + 0.6)
  const force = max(0, s.m.capacity * s.physical.relief * min(1, lever) - s.payload) * bearing * 9.81
  const supported = r.stand ? r.mass : r.mass * 0.25
  const resistance = 9.81 * (supported * 0.5 + (r.stand ? 425 : 600) * (1 - r.damage))
  if (s.time - (r.lastPry ?? -1) > 0.12) cue(s, 'sheet', max(0.38, abs(s.liftV)), s.m.capacity * 0.4, h.p)
  r.lastPry = s.time
  r.sign = r.stand ? Math.sign(deckPoint(s, s).z || 1) : Math.sign(r.x - s.x || 1)
  r.pry += dt * clamp(force / resistance - 0.96, 0, 1.85) * 1.5
  r.damage = max(r.damage, min(0.99, r.pry * 0.48))
  if (r.pry > 0.32 && !r.straining) {
    r.straining = true
    cue(s, 'strain', 1.8, s.m.capacity, h.p)
  }
  if (r.pry >= 1) {
    r.failed = true
    r.omega = r.sign * (0.25 + min(0.51, (force / (supported * 9.81)) * 0.21))
    s.rackFailure = r
    cue(s, 'buckle', 1.25, r.mass, h.p)
    incident(
      s,
      'Rack uplift',
      'The forks lifted against the rack from below. The rising force overcame the frame’s support. Keep forks clear of beams and report rack damage.',
    )
  } else
    s.warn(force > resistance ? 'Rack under lift pressure · Lower now' : 'Lift blocked by rack · Lower forks')
  return true
}
export function hitRack(s, h, v, eff) {
  const rack = h.object
  if (!rack?.rest || rack.failed || s.helper || v < 0.22) return
  const energy = 0.5 * eff * v * v
  const point = h.p?.y ?? 0.53
  const height = clamp(point + 0.24, 0.45, 5)
  const side = abs(h.nx) > 0.5
  // Local column damage, then loss of bracing and gravitational collapse.
  // Upright strength grows more slowly than the whole loaded bay's inertia.
  const fraction = (side ? 0.78 : 0.46) * (0.72 + 0.39 * height)
  const threshold = 3200 + 0.34 * rack.mass
  rack.energy += energy * fraction
  rack.damage = max(rack.damage, clamp(rack.energy / threshold, 0, 1))
  rack.sign = rack.stand
    ? Math.sign(deckPoint(s, s).z || 1)
    : side
      ? -Math.sign(h.nx)
      : Math.sign(rack.x - h.p.x) || 1
  rack.omega += (rack.sign * eff * v * height) / (rack.mass * 18)
  if (rack.damage >= 1) {
    rack.failed = true
    rack.omega += rack.sign * (0.24 + min(1.1, sqrt(energy / (rack.mass * 8))))
    s.rackFailure = rack
    cue(s, 'buckle', v, eff, rack)
    incident(
      s,
      'Rack collapse',
      'A damaged upright lost support. Stored loads fell into the aisle. Impact ' +
        (energy / 1000).toFixed(1) +
        ' kJ · Rack and stock ' +
        (rack.mass / 1000).toFixed(1) +
        ' t.',
    )
  } else s.warn('Rack strike · ' + Math.round(100 * rack.damage) + '% simulated damage', true)
}
export function racksStep(s, dt) {
  for (const r of s.racks) {
    if (!r.damage) continue
    if (r.failed) {
      r.age += dt
      r.omega += dt * (2.18 * sin(r.angle) + r.sign * (1.08 + 0.24 * r.damage) - 0.46 * r.omega)
      r.angle += dt * r.omega
      const limit = 1.365
      if (abs(r.angle) > limit) {
        if (abs(r.omega) > 0.12) {
          soundImpact(s, 'rack', abs(r.omega) * 2.8, r.mass, r, r.landed ? 'rebound' : 'rack')
          r.landed = true
        }
        r.angle = limit * r.sign
        r.omega *= -0.115
      }
      r.crush = min(r.stand ? 0.29 : 0.92, r.age * 0.48)
      if (r.stand) continue
      const width = abs(sin(r.angle)) * 4.7
      r.x = r.rest.x + width * r.sign * 0.5
      r.w = r.rest.w + width
      r.h = 7.75 * (1 - r.crush * 0.68) * cos(r.angle) + 0.45
    } else {
      if (s.time - (r.lastPry ?? -1) > 0.08) r.pry = max(0, r.pry - dt * 0.74)
      const elastic = r.pry ? min(0.012, 0.012 * r.pry) : 0
      r.omega += dt * (28 * ((r.damage * 0.005 + elastic) * r.sign - r.angle) - 4.1 * r.omega)
      r.angle += dt * r.omega
    }
  }
}
// Find the area covered by each blade under the pallet, including shallow,
// skewed and single-tine pickups. Record the extremal support positions.
export function contactPatch(s) {
  const p = s.source,
    c = cos(s.fork.yaw),
    a = sin(s.fork.yaw)
  const dx = p.x - s.x,
    dz = p.z - s.z
  const x = dx * c - dz * a - s.sideShift,
    z = -dx * a - dz * c - s.depth
  const relative = s.fork.yaw - p.yaw,
    co = cos(relative),
    si = sin(relative)
  let left = Infinity,
    right = -Infinity,
    near = Infinity,
    far = -Infinity,
    count = 0,
    wood = false
  for (const k of [-1, 1]) {
    let touches = 0
    for (let j = 0; j <= 24; j++) {
      const t = (j * 1.145) / 24,
        u = k * s.forkSpacing * 0.5 - x,
        w = t - z
      const across = co * u - si * w,
        along = si * u + co * w
      if (abs(across) > 0.638 || abs(along) > 0.585) continue
      if (abs(across) < 0.115 || abs(across) > 0.41) wood = true
      left = min(left, u - 0.053)
      right = max(right, u + 0.053)
      near = min(near, w)
      far = max(far, w)
      touches++
    }
    if (touches) count++
  }
  const bias = s.bias * 0.376
  const rx = bias < left ? bias - left : bias > right ? bias - right : 0
  const rz = near > 0 ? -near : far < 0 ? -far : 0
  return { x, z, wood, count, rx, rz, left, right, near, far }
}
function startDrop(s, rx, rz, title, reason) {
  const v = s.speed,
    a = s.yaw
  s.drop = {
    x: -sin(a) * v,
    y: max(0, s.liftV),
    z: -cos(a) * v,
    roll: -Math.sign(rx) * min(4.6, 1.4 + abs(rx) * 7),
    pitch: -Math.sign(rz) * min(4.6, 1.4 + abs(rz) * 7),
    floor: s.source.y >= s.shelf - 0.04 && s.near ? s.shelf : 0,
  }
  if (s.m.pivot && title !== 'Hoist failure') cue(s, 'unrig', 0.86, 900, s.hook)
  else if (s.m.heel) cue(s, 'slip', max(0.77, abs(v)), s.mass, s.source)
  s.loaded = false
  s.fill = 0
  incident(s, title, reason)
}
export function fallStep(s, dt) {
  const b = s.drop,
    p = s.source
  if (!b) return
  if (s.platform && ridgeStep(s, dt)) return
  const inWater = s.m.rig === 'float' && !s.berths.some((q) => abs(q.x - p.x) < 3.1 && abs(q.z - p.z) < 2.84)
  const ground = inWater ? -3.4 : b.floor || 0
  if (inWater && p.y < -0.41) {
    if (!b.splashed) {
      cue(s, 'splash', max(0.5, -b.y), s.mass, p)
      b.splashed = true
    }
    b.y *= exp(-dt * 5.2)
    b.x *= exp(-dt * 2)
    b.z *= exp(-dt * 2)
  }
  b.y -= 9.81 * dt
  p.x += dt * b.x
  p.y += dt * b.y
  p.z += dt * b.z
  if (s.m.heel) rotatePallet(s, b, p, dt, ground)
  else {
    s.boxRoll += b.roll * dt
    s.boxPitch += b.pitch * dt
  }
  const tilt = max(abs(s.boxRoll), abs(s.boxPitch))
  const corner = 0.6 * abs(sin(s.boxRoll) * cos(s.boxPitch)) + 0.585 * abs(sin(s.boxPitch))
  if (p.y <= ground + corner) {
    const impact = abs(b.y)
    p.y = ground + corner
    if (impact > 0.65 && !inWater) soundImpact(s, s.m.pivot ? 'cargo' : 'pallet', impact, s.mass, p)
    if (impact > 1.1) recordHit(s, impact, s.mass, 'Dropped load')
    b.y = max(0, -b.y * 0.105)
    b.x *= exp(-dt * 4.3)
    b.z *= exp(-dt * 4.3)
    if (tilt > 1.5) {
      b.roll *= exp(-dt * 16)
      b.pitch *= exp(-dt * 16)
    }
  }
  s.boxRoll = clamp(s.boxRoll, -1.571, 1.571)
  s.boxPitch = clamp(s.boxPitch, -1.571, 1.571)
}
export function freePallet(s, dt, dir, landing, prev) {
  const p = s.source,
    a = s.fork.yaw,
    c = cos(a),
    q = sin(a)
  // Compare the actual footprint with the deck. An overhanging corner
  // makes contact before the centre of mass has crossed the edge.
  const truck = s.flatbed
  const mid = truck ? -14.42 : s.goal.z,
    halfX = truck ? 1.265 : 1.445,
    halfZ = truck ? 3.95 : 0.57
  const over = (pos, margin) => {
    const a = deckPoint(s, pos)
    return s.shelf && abs(a.x) < halfX + margin && abs(truck ? pos.z - mid : a.z) < halfZ + margin
  }
  landing = over(p, 0.566) ? s.shelf : 0
  if (!s.loaded && over(s.fork, 0.53) && s.fork.y < s.shelf + 0.065 && s.fork.y > s.shelf) {
    s.height += s.shelf + 0.065 - s.fork.y
    s.liftV = 0
    s.updateFork()
  }
  if (!s.loaded) {
    if (s.phase === 3 && hypot(s.fork.x - p.x, s.fork.z - p.z) > 1.4 && s.height < 0.3) {
      s.finish()
      return
    }
    const patch = contactPatch(s)
    s.phase = s.phase === 3 ? 3 : patch.count ? 1 : 0
    const top = s.fork.y - p.y
    if (patch.count && top < 1.086 && top + prev.height - s.height >= 1.086 && s.liftV < 0) {
      const closing = -s.liftV
      s.height = prev.height
      s.liftV = 0
      s.updateFork()
      if (closing > 0.16) recordHit(s, closing, s.mass, 'Pallet top')
      return
    }
    const trip = palletContact(s, dt, patch, top, recordHit, testShape)
    if (s.crash) return
    if (trip) {
      startDrop(
        s,
        0,
        0,
        'Pallet overturned',
        'The impact transferred enough energy to carry the load over its far edge. Contact height ' +
          trip.h.toFixed(2) +
          ' m.',
      )
      overEdge(s, trip)
      return
    }
    if (!patch.count || dir <= 0 || top < 0.122 || top > 0.19) {
      if (s.riskTime > 0) {
        if (s.riskTime > 0.05 && p.y > landing + 0.02) {
          startDrop(
            s,
            -s.boxRoll,
            -s.boxPitch,
            'Pallet tipped',
            'The load rotated off the edge of the support.',
          )
          return
        }
        p.y = max(landing, p.y - dt * 0.65)
        s.riskTime = max(0, s.riskTime - dt)
        s.boxRoll *= exp(-dt * 20)
        s.boxPitch *= exp(-dt * 20)
      }
      return
    }
    const { rx, rz } = patch
    s.freeVx = s.freeVz = s.spin = 0
    if (rx || rz || patch.count < 2) {
      const side = rx || (!rz && patch.count === 1 ? Math.sign(patch.x || 1) * 0.18 : 0)
      const rate = (9.81 * hypot(side, rz)) / 0.52
      s.riskTime += dt
      const t = s.riskTime
      s.boxRoll = -Math.sign(side) * min(0.6, rate * t * t * 0.5)
      s.boxPitch = -Math.sign(rz) * min(0.6, rate * t * t * 0.5)
      p.y = max(landing, s.fork.y - 0.13)
      if (max(abs(s.boxRoll), abs(s.boxPitch)) > 0.13 || top > 0.168 || t > 0.51)
        startDrop(
          s,
          side,
          rz,
          'Pallet tipped',
          patch.count === 1
            ? 'Only one tine supported the pallet. Its centre of mass lay outside the contact area.'
            : 'The load extended beyond the supporting length or width of the forks.',
        )
      return
    }
    s.riskTime = s.boxRoll = s.boxPitch = 0
    s.insertionError = patch.z - 0.6
    s.loadBias = patch.x
    s.palletSlide = s.palletSide = s.slideFrontV = s.slideSideV = 0
    s.loadAngle = p.yaw - a
    s.loaded = true
    s.fill = 1
    s.phase = 2
    s.alertEnd = 0
    s.updateFork()
  } else {
    if ((s.reach > prev.reach || s.sideShift !== prev.sideShift) && s.blocked()) {
      Object.assign(s, prev)
      s.updateFork()
    }
    if (s.fork.y <= landing + 0.127 && dir < 0) {
      const cx = p.x + cos(p.yaw) * s.bias * 0.376 - s.goal.x,
        cz = p.z - sin(p.yaw) * s.bias * 0.376 - mid
      if (s.bay && landing && !s.near) s.warn('Off centre · Re-lift and square the pallet to B')
      if (landing && (abs(s.bay ? cz : cx) > halfX || abs(s.bay ? cx : cz) > halfZ)) {
        const side = cx - clamp(cx, -(s.bay ? halfZ : halfX), s.bay ? halfZ : halfX),
          front = cz - clamp(cz, -(s.bay ? halfX : halfZ), s.bay ? halfX : halfZ)
        startDrop(
          s,
          side,
          front,
          'Unsupported landing',
          'The load centre passed beyond the edge of the supporting deck.',
        )
        s.drop.floor = 0
        s.drop.x += side * 2
        s.drop.z += front * 2
        return
      }
      if (abs(s.speed) > 1.2 || abs(s.tilt) > 0.104) {
        startDrop(s, 0, 1, 'Unstable landing', 'The moving or tilted pallet struck the supporting surface.')
        return
      }
      s.loaded = false
      s.fill = s.loadRatio = 0
      s.source.y = landing
      s.phase = s.near && (!s.shelf || landing) ? 3 : 1
      s.freeVx = -q * s.speed
      s.freeVz = -c * s.speed
    }
  }
}
export function freeCrane(s, dt, k, bottom) {
  const p = s.hook
  if (s.loaded) {
    const factor = max(s.mass / s.rating, s.usage)
    const q = s.physical,
      taut = s.slack < 0.003 && (s.hook.y > bottom + 0.002 || s.lineV > 0.02)
    const overload = taut ? max(0, factor - q.lineLimit) : 0
    s.breakage = max(0, s.breakage + dt * (overload ** 2 / q.endurance - (factor < 1 || !taut ? 0.21 : 0)))
    if (s.breakage >= 1) {
      s.source = { ...p, y: p.y - 1.9, yaw: s.cargoYaw }
      startDrop(
        s,
        0,
        0,
        'Hoist failure',
        'Sustained overload exceeded the simulated lifting system strength. The suspended load separated.',
      )
      s.drop.floor = bottom - 1.9
      s.drop.y = s.vy
      s.drop.x = s.vx
      s.drop.z = s.vz
      if (s.platform) ridgeDrop(s)
      s.lineBroken = true
      cue(s, 'cable', 2.3, s.mass, p)
      return
    }
  }
  if (k.KeyG && !s.wasG) {
    if (s.loaded) {
      s.source = { ...p, y: p.y - 1.9, yaw: s.cargoYaw }
      if (s.platform && s.near && padLanded(s)) {
        s.loaded = false
        s.fill = 0
        s.source.y = s.goal.y
        s.finish()
      } else if (s.platform && !s.near && padLanded(s)) {
        s.loaded = false
        s.fill = 0
        s.phase = 0
        s.warn('Delivery incomplete · Clear the marked gates first')
      } else if (s.platform && (s.distance < 3 || p.y > bottom + 0.04 || hypot(s.vx, s.vz) > 0.35)) {
        startDrop(
          s,
          0,
          0,
          'Unstable release',
          'Check the skid runners, height and residual swing before detaching.',
        )
        Object.assign(s.drop, { x: s.vx, y: s.vy, z: s.vz })
        ridgeDrop(s)
      } else if (p.y > bottom + 0.12 || hypot(s.vx, s.vz) > 0.68) {
        startDrop(s, 0, 0, 'Load released', 'The load was released before resting on a supporting surface.')
        s.drop.floor = bottom - 1.9
        s.drop.y = s.vy
        s.drop.x = s.vx
        s.drop.z = s.vz
      } else {
        s.loaded = false
        s.fill = 0
        s.source.y = bottom - 1.9
        if (s.near) s.finish()
        else s.phase = 0
      }
    } else if (s.distance < 0.61 && abs(p.y - 1.9 - s.source.y) < 0.28) {
      s.loaded = true
      s.fill = 1
      s.phase = 1
    }
  }
  s.wasG = !!k.KeyG
}
