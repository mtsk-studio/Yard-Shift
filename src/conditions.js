import { cue } from './impacts.js'
import { lifts } from './lifts.js'
import { behaviour } from './response.js'
// Contact and weather state shared by simulation, instruments and visual effects.
// The coefficients describe fictional training conditions on a level plane.
const { sin, cos, abs, min, max, hypot, exp } = Math
const clip = (v, min, max) => Math.max(min, Math.min(max, v))
export function prepareConditions(s) {
  const m = s.m
  s.special = !s.extended && s.level === (m.heel ? 4 : 3)
  s.weather = 'day'
  s.wind = { x: 0, z: 0 }
  s.wetness = s.slip = s.density = s.displaced = s.impact = s.hornTime = 0
  s.pitch = s.roll = s.pitchRate = s.rollRate = s.suspension = s.bounceV = s.lateralSpeed = 0
  s.peakSlip = s.peakSwing = s.peakSpeed = s.peakLoad = s.hardStops = s.coneCount = s.dragForce = 0
  s.cargoYaw = s.cargoRate = s.cargoLean = s.loadLean = s.loadFlex = 0
  s.surface = m.heel ? 'concrete' : 'gravel'
  s.grip = 1
  s.brakeDistance = 0
  s.deck = s.special && m.pivot ? 0.86 : 0
  s.hopper = s.special && m.kind === 'excavator'
  s.traffic = null
  if (s.special && !s.hopper && !m.pivot) {
    const before = !m.heel && m.kind !== 'loader'
    s.traffic = {
      x: m.heel ? -10.5 : -13,
      z: m.heel ? 0 : before ? 4 : -4,
      unit: m.heel ? lifts[1] : null,
      lane: m.heel ? 0 : before ? 4 : -4,
      elapsed: 0,
      before,
      active: false,
      clear: false,
      signal: false,
      ok: false,
      speed: 0,
      travel: 0,
    }
  }
  // Match the strips to the meshes built by the interactive yard.
  s.strips = m.heel
    ? [{ z: 0.1, depth: 0.73, width: 11 }]
    : m.pivot
      ? []
      : [
          { z: 6.8, depth: 1.15, width: 19 },
          { z: -7.5, depth: 0.82, width: 19 },
        ]
  s.cones = []
  if (!m.pivot) {
    const gap = m.heel ? 4.53 : 6.85
    for (const sign of [-1, 1])
      for (const z of m.heel ? [-12, -7, -3.6, 3.6, 10] : [-15, -10, -6.8, 0, 7, 11.8]) {
        if (s.traffic && abs(s.traffic.z - z) < 2.2) continue
        s.cones.push({ x: sign * gap, z, vx: 0, vz: 0, tilt: 0, spin: 0, yaw: 0, struck: false })
      }
  }
}
export function outside(s, dt) {
  const m = s.m,
    t = s.time
  const rain = s.weather === 'rain' || s.weather === 'squall'
  s.wetness = s.clay?.sand
    ? rain
      ? 0.73
      : 0.11
    : s.clay
      ? 0.85
      : m.heel && s.place === 'warehouse'
        ? 0
        : rain
          ? 1
          : 0
  const blow = m.heel ? 0 : s.special && m.pivot ? 6.3 : s.wetness ? 4.85 : s.weather === 'dusk' ? 1.82 : 0
  const gust =
    (s.weather === 'wind' ? 7.2 : s.weather === 'squall' ? 9.1 : blow) *
    (1 + 0.27 * sin(0.91 * t) + 0.112 * sin(t * 2.24))
  s.wind.x = gust * cos(0.47 * sin(t * 0.29) + 0.12)
  s.wind.z = gust * sin(0.47 * sin(t * 0.29) + 0.12)
  s.impact = max(0, s.impact - 2.2 * dt)
  s.hornTime = max(0, s.hornTime - dt)
  if (m.pivot) return
  const old = s.surface
  // Average the friction available to each axle. A lane strip can affect
  // steering even while the rear tyres are still on high-friction concrete.
  let steel = 0
  for (const side of [-1, 1]) {
    const x = s.x + side * sin(s.yaw) * m.wheelbase * 0.5,
      z = s.z + side * cos(s.yaw) * m.wheelbase * 0.5
    let onSteel = s.strips.some((a) => abs(x) < a.width * 0.5 && abs(z - a.z) < a.depth * 0.5)
    // The scale has a steel surface aligned with the gate, not the world axes.
    if (s.job?.plates)
      for (const plate of s.job.plates) {
        const dx = x - plate.x,
          dz = z - plate.z
        onSteel ||=
          abs(dx * cos(plate.yaw) - dz * sin(plate.yaw)) < 2.64 &&
          abs(dx * sin(plate.yaw) + dz * cos(plate.yaw)) < 3.15
      }
    if (onSteel) steel += 0.5
  }
  const soil =
    (m.kind === 'roller' || m.kind === 'dozer') && abs(s.x - s.goal.x) < 1.65 && s.z < 1 && s.z > -13
  s.surface = steel ? 'steel' : soil ? 'soil' : m.heel ? 'concrete' : 'gravel'
  const tracks = ['strata', 'bobtail', 'ridge'].includes(m.id)
  const base = s.clay?.sand ? 0.71 : s.clay ? 0.56 : m.heel ? 1 : soil ? 0.81 + 0.13 * s.density : 0.95
  s.grip = clip(
    (base * (1 - steel) + 0.76 * steel) * (1 - s.wetness * (0.35 + 0.21 * steel)) + (tracks ? 0.048 : 0),
    0.31,
    1,
  )
  if (s.clay) s.surface = s.clay.sand ? 'Loose sand' : 'Wet clay'
  if (old !== s.surface && abs(s.speed) > 0.1) {
    s.bounceV += Math.min(0.117, 0.046 * abs(s.speed)) * (steel ? 1 : -0.55)
    if (steel || old === 'steel') cue(s, 'sheet', abs(s.speed) * 0.13, s.profile.kg * 0.21, s)
  }
}
export function junction(s, dt, k) {
  if (!s.m.pivot && k.KeyB) s.hornTime = 0.19
  const a = s.traffic
  if (!a) return
  if (a.stopped) {
    // Resume the crossing only after the operator has backed clear.
    if (hypot(s.x - a.x, s.z - a.z) > s.m.length * 0.5 + 2.5) a.stopped = max(0, a.stopped - dt)
    return
  }
  const ready = a.before || s.loaded
  if ((!ready && !a.active) || !s.started) return
  const first = !a.active
  a.active = true
  if (s.started) a.elapsed += dt
  const maxSpeed = s.m.heel ? 2.32 : 3.15
  a.speed = clip(a.speed + (a.x > (s.m.heel ? 12 : 13) ? -1.62 : 1.68) * dt, 0, maxSpeed)
  if (a.x > (s.m.heel ? 15 : 16)) a.speed = 0
  a.x += dt * a.speed
  a.travel += dt * a.speed
  if (!a.clear && a.x > (s.m.heel ? 6.5 : 8.15)) a.clear = true
  if (!s.helper) {
    s.hold = false
    a.signal = true
    a.ok = a.clear
    return
  }
  if (a.ok) {
    s.hold = false
    return
  }
  const nose = min(s.origin.z, s.z - (abs(cos(s.yaw)) * s.m.length) / 2)
  const gap = nose - a.z
  if (first) s.warn('Cross traffic · Stop at the signal')
  if (gap < 5.6 && abs(s.speed) < 0.09 && (k.KeyB || s.hornTime > 0) && !a.signal) {
    a.signal = true
    s.warn('Horn sounded · Check the crossing')
  }
  if (a.clear && a.signal && abs(s.speed) < 0.1) {
    a.ok = true
    s.warn('Crossing clear · Proceed slowly')
  }
  if (!a.ok && (gap < 2.94 + s.brakeDistance || (gap < 4.01 && s.loaded))) {
    if ((k.KeyW || k.KeyS) && abs(s.speed) > 0.32) s.warn('Traffic stop · Wait behind the line', true)
    s.hold = true
  } else s.hold = false
}
export function trafficHint(s, touch) {
  const a = s.traffic
  if (!a || !(a.active || a.before) || a.ok) return ''
  if (!s.hold && min(s.origin.z, s.z - s.m.length / 2) > a.z + 5.58)
    return 'Approach the stop line at a crawl.'
  if (abs(s.speed) > 0.095) return 'Brake and stop behind the white line.'
  if (!a.signal) return touch ? 'Tap Horn while stopped.' : 'Press B to sound the horn.'
  return 'Wait for the other vehicle to clear.'
}

// A smoothed tyre-force budget limits lateral grip while braking. Ground speed
// never substitutes for wheel travel when the machine is sliding sideways.
export function driveForces(s, dt, accel, target, curvature, brake) {
  const v = s.speed,
    oldSlip = s.slip
  const tire = (s.helper ? 6.1 : s.physical.grip) * s.grip
  const ay = v * v * curvature
  const want = Math.min(accel, abs(target - v) / dt)
  const budget = hypot(want, ay)
  const scale = budget > tire ? tire / budget : 1
  s.slip += (1 - scale - s.slip) * (1 - exp(-dt * 9))
  if (s.slip > 0.08 && oldSlip <= 0.08 && abs(v) > 1.1) s.warn('Low grip · Ease the controls', true)
  if (brake && s.slip > 0.1 && oldSlip <= 0.1) s.hardStops++
  const lat = clip(ay * (1 - scale) * 0.17, -0.84, 0.84)
  s.lateralSpeed += (lat - s.lateralSpeed) * (1 - exp(-dt * 8 * s.grip))
  // Retain rolling and braking resistance on granular/wet patches.
  const rate = accel * scale * (0.56 + 0.44 * s.grip)
  return rate
}
function spring(s, key, rate, target, omega, damp, dt) {
  s[rate] += (omega * omega * (target - s[key]) - 2 * damp * omega * s[rate]) * dt
  s[key] += s[rate] * dt
}

export function response(s, dt) {
  s.peakSpeed = max(s.peakSpeed, abs(s.speed))
  s.peakSlip = max(s.peakSlip, s.slip)
  s.peakLoad = max(s.peakLoad, s.loadRatio)
  if (s.m.pivot) {
    s.peakSwing = max(s.peakSwing, s.swing)
    if (s.loaded) {
      const d = Math.atan2(
        sin((s.m.rig === 'air' ? 0.62 * s.heading : 0.24 * s.slew) - s.cargoYaw),
        cos((s.m.rig === 'air' ? 0.62 * s.heading : 0.24 * s.slew) - s.cargoYaw),
      )
      const gust = s.wind.x * 0.002 - s.wind.z * 0.0014
      s.cargoRate += (d * 0.47 + gust - s.cargoRate * 0.89) * dt
      s.cargoYaw += s.cargoRate * dt
      const elevation = Math.max(0, s.hook.y - (s.floorHook || 1.9))
      const lean = ((s.head.x - s.hook.x) / s.rope) * 0.21
      s.cargoLean += (lean - s.cargoLean) * (1 - exp(-dt * 3))
      if (s.m.rig === 'air' || s.m.rig === 'float')
        s.cargoLean = clip(s.cargoLean, -elevation / 1.44, elevation / 1.44)
    }
    return
  }
  const m = s.m,
    speed = abs(s.speed)
  const mass = s.loaded ? (s.fill * s.mass) / m.capacity : 0
  const soft = m.drive === 'skid' ? 0.39 : m.heel ? 0.56 : 1
  const r = s.travel * 6.38
  const chatter =
    s.surface === 'gravel' || s.surface === 'soil'
      ? (sin(r) + 0.54 * sin(1.37 * r)) * min(speed, 3) * 0.00137
      : 0
  spring(s, 'pitch', 'pitchRate', clip(s.acceleration * 0.0054, -0.023, 0.023) * soft + chatter, 10, 0.69, dt)
  spring(
    s,
    'roll',
    'rollRate',
    clip(-s.turn * s.speed * 0.0102 * (1 + mass * 0.31), -0.036, 0.036) * soft,
    9,
    0.66,
    dt,
  )
  spring(s, 'suspension', 'bounceV', chatter, 21, 0.51, dt)
  spring(s, 'loadLean', 'loadFlex', clip(s.turn * s.speed * 0.012 * mass, -0.031, 0.031), 13, 0.44, dt)
  if (m.kind === 'dozer')
    s.displaced = clip(
      s.displaced +
        dt * (s.lift < 0.16 && s.speed > 0.1 && s.distance < 2 ? s.speed * (0.12 + 0.15 * s.curl) : -0.67),
      0,
      1,
    )
  if (m.kind === 'roller') {
    const target = s.vibrate
      ? Math.min(1, (1 + 0.22 * s.highAmplitude) / (1 + behaviour.stride.cut * speed ** 2 + 0.24 * s.wetness))
      : 0
    s.compaction = (s.compaction || 0) + (target - (s.compaction || 0)) * (1 - exp(-dt * 4))
    s.peakCompaction = max(s.peakCompaction || 0, s.compaction)
    s.density = clip((s.passes / 12) * (s.helper ? 1 : 0.68 + 0.32 * s.peakCompaction), 0, 1)
  }
  stepCones(s, dt)
}
function stepCones(s, dt) {
  const c = cos(s.yaw),
    sn = sin(s.yaw),
    m = s.m
  for (const a of s.cones) {
    const dx = a.x - s.x,
      dz = a.z - s.z,
      lx = c * dx - sn * dz,
      lz = sn * dx + c * dz
    const x = lx - clip(lx, -m.width / 2, m.width / 2),
      z = lz - clip(lz, -m.length / 2, m.length / 2)
    const len = hypot(x, z)
    const tip = s.origin
    const work = hypot(a.x - tip.x, a.z - tip.z)
    if (
      (len < 0.234 || (work < 0.62 && tip.y < 0.55)) &&
      (abs(s.speed) > 0.04 || abs(s.turn) > 0.04 || abs(s.slewV) > 0.03)
    ) {
      const speed = max(0.43, hypot(s.speed, (s.turn * m.length) / 2, s.slewV * 3))
      const angle = len < 0.234 ? Math.atan2(x, z) + s.yaw : Math.atan2(a.x - tip.x, a.z - tip.z)
      a.vx = sin(angle) * (speed + 0.33)
      a.vz = cos(angle) * (speed + 0.33)
      if (!a.struck) {
        a.struck = true
        s.coneCount++
        cue(s, 'cone', speed, 5, a)
        s.impact = 0.55
        s.warn('Cone contact · Check your clearance', true)
        a.spin = 1.6 + speed
        a.yaw = angle
      }
    }
    if (a.struck) {
      a.x += a.vx * dt
      a.z += a.vz * dt
      a.vx *= exp(-dt * 3 * s.grip)
      a.vz *= exp(-dt * 3 * s.grip)
      a.spin += sin(a.tilt) * dt * 26
      a.tilt += a.spin * dt
      if (a.tilt > 1.46) {
        if (a.spin > 2.2) cue(s, 'cone', a.spin * 0.4, 3, a)
        a.tilt = 1.46
        a.spin = -a.spin * 0.16
      }
    }
  }
}
