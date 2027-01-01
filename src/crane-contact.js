// Simplified rigid footprints and incident dynamics, in metres and seconds.
// Energy is a feedback metric, never a structural damage limit.
import { rigAngle } from './blade-grip.js'
import { impact } from './impacts.js'
const { abs, min, max, sin, cos, hypot, sqrt, PI } = Math
const clamp = (n, a, b) => min(b, max(a, n))
// Separating axes for a beam at any yaw against the plan of a fixed bay.
function span(x, z, c, t, h, r, cx, cz, w, d) {
  const dx = x - cx,
    dz = z - cz
  return (
    abs(dx) < w + h * abs(c) + r * abs(t) &&
    abs(dz) < d + h * abs(t) + r * abs(c) &&
    abs(dx * c - dz * t) < h + abs(c) * w + abs(t) * d &&
    abs(dx * t + dz * c) < r + abs(t) * w + abs(c) * d
  )
}
export function roofContact(s, q) {
  const p = s.project,
    c = cos(p.yaw),
    t = sin(p.yaw),
    x = q.x,
    z = q.z,
    y = q.y
  if (y > 74) return ''
  const hit = (u, v, w, d) => span(x, z, c, t, 3.86, 0.312, u, v, w, d)
  if (hit(0, 0, 1.78, 1.78)) return 'Mast strike'
  if (y < 0.448) return 'Girder ground contact'
  if (y < 69.01 && hit(19, -12, 12.46, 12.46)) return 'Frame strike'
  // Slab edges, intermediate catch decks and the roof guardrail occupy
  // different elevations. Keep their contact heights distinct.
  if ((abs(y - 53.63) < 0.54 || abs(y - 64.43) < 0.54) && hit(19, -12, 13.64, 13.64))
    return 'Catch deck strike'
  if (y >= 68 && y < 70 && hit(19, -12, 12.35, 12.35)) return 'Guardrail strike'
  if (y < 71.58)
    for (const u of [7, 15, 23, 31])
      for (const v of [-23.6, -0.5]) if (hit(u, v, 0.31, 0.32)) return 'Rebar strike'
  if (y < 72.439) {
    for (let i = 0; i < 4; i++) {
      const u = 7 + 8 * i
      for (const v of [-20, -14, -8]) if (hit(u, v, 0.45, 0.48)) return 'Bearing strike'
      if (y < 72.27 && hit(u, -14, 0.23, 6)) return 'Crossbeam strike'
    }
  }
  if (y < 73.5) {
    for (let i = 0; i < 9; i++) {
      const k = p.bays.indexOf(i)
      if (k >= p.index) continue
      if (k < 0 && y > 72.995) continue
      if (hit(11 + 8 * (i % 3), -20 + 6 * Math.floor(i / 3), 3.86, 0.321)) return 'Adjacent girder strike'
    }
  }
  for (const height of [18, 39.6, 61.2])
    if (abs(y - height) < 0.73 && hit(4.28, -3, 2.79, 3.98)) return 'Wall tie strike'
  if (y < 3.64 && hit(-38.37, -8, 4.31, 7.53)) return 'Steel stack strike'
  if (y < 3.44 && hit(-21, 23, 18.42, 1.69)) return 'Site cabin strike'
  if (y < 3.89 && (hit(-29, 7, 1.38, 4.41) || hit(24, 16, 1.38, 4.41))) return 'Vehicle strike'
  if (y < 1.67) {
    for (let i = p.index + 1; i < p.bays.length; i++) {
      const dx = x - (-15 - i * 6),
        dz = z - (-25 + (s.level % 3) * 2.5 + i * 5.3)
      const a = cos(p.startYaw),
        b = sin(p.startYaw)
      if (
        span(
          dx * a - dz * b,
          dz * a + dx * b,
          cos(p.yaw - p.startYaw),
          sin(p.yaw - p.startYaw),
          3.86,
          0.31,
          0,
          0,
          3.86,
          0.31,
        )
      )
        return 'Stacked girder strike'
    }
  }
  return ''
}
export function startDamage(s, title, drop) {
  const p = s.project
  const arm = title === 'Boom strike',
    blade = title === 'Rotor strike' || title === 'Hub strike' || title === 'Tower strike'
  const tip = p.wind && title === 'Support overload'
  const speed = hypot(
    s.vx,
    s.vz,
    s.vy,
    s.lineV,
    p.turn * (p.wind ? p.length - p.offset : 4),
    arm ? s.slewV * hypot(s.head.x, s.head.z) : 0,
  )
  const energy = 0.5 * (arm ? 118000 : s.loaded ? s.mass - p.rigMass : p.rigMass) * speed * speed
  const broken = arm && energy > 120000
  const release = drop || (s.loaded && (broken || energy > 84000))
  if (release) p.rigYaw = rigAngle(s)
  const d = (p.failed = {
    released: release,
    drop: release,
    vx: s.vx,
    vz: s.vz,
    vy: s.vy || 0,
    energy,
    topple: tip,
    angle: 0,
    rate: 0,
    broken,
    fold: 0,
    split: 0,
    twist: p.turn,
    tipAxis: { x: -cos(s.slew), z: sin(s.slew) },
    lean: 0,
    leanRate: 0,
    dent: 0,
    frame: false,
    rotor: 0,
    towerHit: false,
    at: 0,
    effect: tip
      ? 'Mat support lost under the loaded track.'
      : release
        ? 'The load lost support.'
        : arm
          ? 'The lattice contacted the rotor envelope.'
          : 'Contact stopped the lift. Inspect the connection before restarting.',
  })
  if (blade || arm || title === 'Rope strike' || title === 'Yoke strike') {
    d.rotor = Math.sign(p.load.y - p.hub) || 1
    d.dent = clamp(sqrt(energy / 390000), 0.04, 1)
    d.effect =
      d.dent > 0.55
        ? 'Rotor connection damaged by the strike.'
        : 'Rotor stopped for inspection after contact.'
    if (energy > 640000) damageMast(s, energy)
  }
  if (!p.wind && /strike|landing/.test(title)) {
    d.frame = p.load.y >= 68
    d.dent = clamp(sqrt(energy / 190000), 0.018, 0.8)
    d.effect = d.frame
      ? 'Connection stopped after steelwork contact. Check the approach and both bearings.'
      : 'The rig entered an occupied clearance envelope.'
  }
  if (release) {
    s.loaded = false
    s.fill = 0
    p.clamp = 0
  }
  if (tip || broken) {
    d.from = { ...s.head }
    d.hookV = s.vy
    d.hookPos = { ...s.hook }
    d.rate = tip ? 0.031 : 0.18
    if (!tip) d.broken = true
  }
  impact(s, 'metal', max(0.43, speed), arm ? 118000 : s.mass)
}
function damageMast(s, energy) {
  const d = s.project.failed
  d.towerHit = true
  d.energy = max(d.energy, energy)
  d.leanRate = min(0.28, 0.025 + sqrt(energy / 1e8))
  d.rotor = -1
  d.dent = 1
  d.at = s.incidentTime
  d.effect = 'Impact propagated into the turbine mast and rotor.'
  impact(s, 'chassis', Math.sqrt((2 * energy) / 163000), 163000)
}
// Integrate the overturn around the track edge, then sweep the actual boom
// against the turbine. Unrelated nearby turbines never receive damage.
function fall(s, dt) {
  const p = s.project,
    d = p.failed
  if (d.rest) return
  const pivot = d.topple ? 7.1 : 2.5,
    base = d.topple ? 0.12 : 5.5
  d.rate += dt * (d.topple ? 0.11 + 0.39 * sin(d.angle) : 0.14 + 0.34 * sin(d.angle))
  d.angle += d.rate * dt
  const r = hypot(d.from.x, d.from.z) - pivot,
    y = d.from.y - base
  const dist = pivot + r * cos(d.angle) + y * sin(d.angle)
  const height = base + y * cos(d.angle) - r * sin(d.angle)
  const fx = -sin(s.slew),
    fz = -cos(s.slew)
  s.head.x = dist * fx
  s.head.z = dist * fz
  s.head.y = max(1.6, height)
  if (!d.towerHit) {
    const x = -10,
      z = -p.setback - 7
    const u = clamp((x * fx + z * fz - pivot) / max(0.01, dist - pivot), 0, 1)
    const along = pivot + u * (dist - pivot)
    const clearance = hypot(fx * along - x, fz * along - z)
    if (clearance < 4.94 && base + u * (height - base) < p.hub + 4.22) {
      const energy = 0.5 * 135000 * (d.rate * along) ** 2
      damageMast(s, energy)
      d.rate *= 0.67
    }
  }
  if (height < 1.6) {
    d.rest = true
    d.at = s.incidentTime
    impact(s, 'chassis', d.rate * dist, 113000)
  }
}
export function damageStep(s, dt) {
  const p = s.project,
    d = p.failed,
    q = p.load
  s.incidentTime += dt
  if (d.topple || d.broken) {
    fall(s, dt)
    d.hookV -= 9.81 * dt
    s.hook.y = max(p.wind ? 8.6 : 4.1, s.hook.y + d.hookV * dt)
    const dx = s.head.x - s.hook.x,
      dz = s.head.z - s.hook.z,
      dy = s.head.y - s.hook.y
    const stretch = 1 - s.rope / max(0.01, hypot(dx, dy, dz))
    if (stretch > 0) {
      s.hook.x += dx * stretch
      s.hook.z += dz * stretch
      s.hook.y = max(8.6, s.hook.y + dy * stretch)
    }
  }
  if (d.towerHit && d.lean < 1.4) {
    d.leanRate += dt * (0.063 + 0.13 * sin(d.lean))
    d.lean = min(1.4, d.lean + d.leanRate * dt)
    if (d.lean === 1.4) {
      impact(s, 'chassis', d.leanRate * p.hub, 96000)
      d.at = s.incidentTime
    }
  }
  if (d.drop) {
    if (p.list) p.list *= Math.exp(-dt * 4)
    d.vy -= 9.81 * dt
    q.x += d.vx * dt
    q.z += d.vz * dt
    q.y += d.vy * dt
    p.yaw += d.twist * dt
    const deck = !p.wind && q.y - d.vy * dt >= 72.4 && q.x > 6.65 && q.x < 31.4 && q.z < 0.35 && q.z > -24.4
    const saddles =
      p.wind && hypot(q.x - s.source.x, q.z - s.source.z) < 0.5 && abs(p.yaw - p.startYaw) < 0.022
    const ground = saddles ? s.source.y : p.wind ? max(1.62, 2.5 * abs(cos(p.roll))) : deck ? 72.45 : 0.45
    if (q.y <= ground) {
      q.y = ground
      p.list = 0
      const speed = abs(d.vy)
      const energy = 0.5 * (s.mass - p.rigMass) * speed ** 2
      if (energy > d.energy) d.energy = energy
      if (energy > 62000) {
        d.split = clamp(sqrt(energy / 1700000), 0.09, 1)
        d.frame = deck
        if (!d.towerHit)
          d.effect = p.wind
            ? 'The blade struck the ground and buckled.'
            : deck
              ? 'The girder deformed the receiving steel.'
              : 'Impact bent the girder.'
      }
      impact(s, 'metal', speed, s.mass - p.rigMass)
      d.vy *= -0.067
      d.vx *= 0.21
      d.vz *= 0.21
      d.twist *= 0.16
      if (d.vy < 0.5) {
        d.drop = false
        d.at = s.incidentTime
        s.lastImpact = s.incidentTime
      }
    }
  }
  const moving = d.drop || ((d.topple || d.broken) && !d.rest) || (d.towerHit && d.lean < 1.4)
  if (!moving && s.incidentTime - max(s.lastImpact || 0, d.at) > 2.2) s.done = true
}
