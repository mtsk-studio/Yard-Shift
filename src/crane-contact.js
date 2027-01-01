// Simplified rigid footprints and incident dynamics, in metres and seconds.
// Energy is a feedback metric, never a structural damage limit.
import { rigAngle, bladeFloor } from './blade-grip.js'
import { steelHit, bladeContact } from './project-clearance.js'
import { impact, cue, contactMaterial } from './impacts.js'
const { abs, min, max, sin, cos, hypot, sqrt, PI } = Math
const clamp = (n, a, b) => min(b, max(a, n))
export function roofContact(s, q) {
  if (q.y > 82.45) return ''
  if (q.y < 0.4499) return 'Girder ground contact'
  const hit = steelHit(s, q)
  return hit ? hit[6] + ' strike' : ''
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
  if (
    p.wind &&
    (blade ||
      arm ||
      (/strike/.test(title) && ['Hub', 'Rotor', 'Nacelle', 'Tower', 'Beacon'].includes(p.struck)))
  ) {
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
  // A slipped or released load is still in the air. The landing below
  // supplies the crash; the release itself is a short mechanical sound.
  if (tip) cue(s, 'buckle', 1.2, s.profile.kg)
  else if (title === 'Hoist overload') cue(s, 'cable', 2.3, s.mass, s.hook)
  else if (title === 'Blade slipped' || title === 'Load released')
    cue(s, title === 'Blade slipped' ? 'slip' : 'unrig', 1, p.rigMass, s.hook)
  else impact(s, contactMaterial(title), max(0.43, speed), arm ? 118000 : s.mass, s.hook)
  if (broken) cue(s, 'buckle', speed, 118000, s.head)
}
function damageMast(s, energy) {
  const d = s.project.failed
  d.towerHit = true
  cue(s, 'buckle', max(1, sqrt(energy / 48000)), 96000, s.head)
  d.energy = max(d.energy, energy)
  d.leanRate = min(0.28, 0.025 + sqrt(energy / 1e8))
  d.rotor = -1
  d.dent = 1
  d.at = s.incidentTime
  d.effect = 'Impact propagated into the turbine mast and rotor.'
  impact(s, 'chassis', Math.sqrt((2 * energy) / 163000), 163000, s.head, 'lattice')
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
    impact(s, 'chassis', d.rate * dist, 113000, s.head, 'lattice')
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
    const floor = p.wind ? 8.6 : 4.1
    const falling = s.hook.y > floor
    s.hook.y = max(floor, s.hook.y + d.hookV * dt)
    if (falling && s.hook.y === floor && !d.hookLanded) {
      d.hookLanded = true
      cue(s, 'metal', -d.hookV, p.rigMass, s.hook)
    }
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
      impact(s, 'chassis', d.leanRate * p.hub, 96000, s.goal, 'mast')
      d.at = s.incidentTime
    }
  }
  if (d.drop) {
    if (p.list) p.list *= Math.exp(-dt * 4)
    d.vy -= 9.81 * dt
    const last = { ...q },
      yaw = p.yaw
    q.x += d.vx * dt
    q.z += d.vz * dt
    q.y += d.vy * dt
    p.yaw += d.twist * dt
    let surface = !p.wind && steelHit(s, q)
    const against = p.wind && bladeContact(s, q)
    if ((surface && last.y < surface[4] + 0.449) || (against && against !== 'Blade ground contact')) {
      const sideSpeed = hypot(d.vx, d.vz, d.twist * (p.wind ? p.length * 0.54 : 4))
      if (sideSpeed > 0.32) cue(s, p.wind ? 'blade' : 'girder', sideSpeed, s.mass - p.rigMass, q)
      q.x = last.x
      q.z = last.z
      p.yaw = yaw
      d.vx = d.vz = d.twist = 0
      surface = !p.wind && steelHit(s, q)
    }
    // Sliding into a side wall must not arrest the fall. If a vertical
    // step still intersects the structure, locate first contact along Y.
    const support = against && against !== 'Blade ground contact' && bladeContact(s, q)
    if (support && d.vy < 0) {
      let low = q.y,
        high = last.y
      for (let i = 0; i < 9; i++) {
        q.y = (low + high) / 2
        if (bladeContact(s, q)) low = q.y
        else high = q.y
      }
      q.y = high
    }
    const deck = surface && surface[4] > 68
    const saddles =
      p.wind && hypot(q.x - s.source.x, q.z - s.source.z) < 0.5 && abs(p.yaw - p.startYaw) < 0.022
    const ground =
      support && d.vy < 0
        ? q.y
        : saddles
          ? s.source.y
          : p.wind
            ? q.y < 5
              ? bladeFloor(p)
              : 0
            : surface
              ? max(0.45, surface[4] + 0.45)
              : 0.45
    if (q.y <= ground) {
      q.y = ground
      if (!p.wind || saddles) p.list = 0
      const speed = abs(d.vy)
      const energy = 0.5 * (s.mass - p.rigMass) * speed ** 2
      if (energy > d.energy) d.energy = energy
      if (energy > 62000) {
        d.split = clamp(sqrt(energy / 1700000), 0.09, 1)
        d.frame = deck
        if (!d.towerHit)
          d.effect = p.wind
            ? support
              ? 'The falling blade struck the structure and buckled.'
              : 'The blade struck the ground and buckled.'
            : deck
              ? 'The girder deformed the receiving steel.'
              : 'Impact bent the girder.'
      }
      impact(s, p.wind ? 'blade' : 'girder', speed, s.mass - p.rigMass, q)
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
