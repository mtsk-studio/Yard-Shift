import { incident } from './balance.js'
import { recordHit } from './contact.js'
import { accessContact } from './envelopes.js'
import { hydraulic } from './mechanics.js'
const { min, max, cos, sin, abs, hypot } = Math
const clamp = (x, l, h) => min(h, max(l, x))
export const articulated = (m) => ['spider', 'knuckle'].includes(m.style)
export function accessPose(m, s) {
  const { lift = 0, extension = 0, slew = 0, elbow = 0 } = s
  if (!m.boom) {
    return { tip: [0, m.low + lift * (m.maxHeight - m.low), m.scissor ? -extension * m.reach : -0.21] }
  }
  const folded = articulated(m)
  const base = [0, m.low + 0.385, m.length * (folded ? -0.264 : m.style === 'truck' ? 0.02 : 0.22)]
  const a = lift * 1.33 + 0.025
  const knuckle = articulated(m)
  const first = knuckle ? m.reach * 0.3 : 0
  const ext = (m.reach - first) * (knuckle ? 0.53 + 0.47 * extension : 0.368 + 0.632 * extension)
  // Parallel lower arms hold the elbow upright. The upper cylinder opens independently.
  const pitch = knuckle ? Math.PI - (0.174 + lift * 1.219) : 0
  const endAngle = knuckle ? 0.007 + elbow * 1.326 : a
  const move = (p, d, ang) => [
    p[0] - d * cos(ang) * sin(slew),
    p[1] + d * sin(ang),
    p[2] - d * cos(ang) * cos(slew),
  ]
  const riser = move(base, first, pitch)
  // The folded upper beam sits above the riser on a vertical yoke.
  // This spacing also houses the lift cylinder when fully stowed.
  const joint = [...riser]
  if (folded) joint[1] += 0.438
  const end = move(joint, ext, endAngle)
  const tip = move(end, 0.872, 0)
  tip[1] -= 0.385
  return { base, riser, joint, end, tip, angle: endAngle, pitch, ext, first }
}
export function roofContact(m, s) {
  const { base, end, tip } = accessPose(m, s)
  for (let i = 0; i <= 36; i++) {
    const t = i / 36
    if (
      base[2] + t * (end[2] - base[2]) > 0.93 &&
      abs(end[0] * t) < 1.55 &&
      base[1] + t * (end[1] - base[1]) < 3.47
    )
      return true
  }
  return tip[2] > 0.32 && abs(tip[0]) < 2.25 && tip[1] < 3.22
}
export const decks = {
  deck: 0.366,
  roughdeck: 0.682,
  lance: 0.917,
  joint: 0.835,
  service: 1.177,
  arachne: 0.641,
  push: 0.205,
  selfmast: 0.348,
  tow: 0.552,
}
export function padMount(m, a, b) {
  const truck = m.style === 'truck' && b === 1
  // Keep the forward support beam under the cab apron and clear of its bumper.
  return [
    m.width * a * (truck ? 0.396 : m.style === 'push' ? 0.465 : 0.253),
    truck ? 0.525 : decks[m.id] * 0.89,
    b * m.length * (truck ? 0.434 : m.style === 'push' ? 0.527 : 0.456),
  ]
}
export function padPosition(m, a, b, leg) {
  const wide = m.width * 0.44 * (m.style === 'spider' ? 3.25 : m.style === 'push' ? 2.1 : 1.91)
  const t = min(1, leg / 0.78),
    down = clamp((leg - 0.78) / 0.16, 0, 1)
  const end = m.length * 0.327 + 0.85
  return [
    a * (wide * t + (m.width * 0.48 + 0.12) * (1 - t)),
    (1 - down) * (m.style === 'push' ? 0.093 : 0.208),
    b * ((m.length * 0.5 + 0.11) * (1 - t) + end * t),
  ]
}
export function initAccess(s) {
  const m = s.m,
    offset = s.level === 1
  s.elbowRate = s.elbow = s.extendRate = s.leg = s.legTarget = s.inspected = s.dwell = 0
  s.deck = 0
  s.loaded = true
  s.fill = 1
  s.special = false
  s.traffic = null
  s.lift = s.extension = s.slew = 0
  s.z = 9
  s.targetLift = offset ? 0.78 : 0.58
  s.targetReach = m.boom ? (offset ? 0.58 : 0.3) : m.scissor && offset ? 0.78 : 0
  s.targetSlew = offset && m.boom ? -0.46 : 0
  s.targetBend = articulated(m) ? (offset ? 0.545 : 0.48) : 0
  const [x, y, z] = accessPose(m, {
    lift: s.targetLift,
    extension: s.targetReach,
    slew: s.targetSlew,
    elbow: s.targetBend,
  }).tip
  s.goal = { x, y, z: z + 1.8 }
  s.source = { x: 0, y: 0, z: 1.8 }
  s.radius = 0.59
  s.steps = [
    'Move to the outlined base',
    m.legs ? 'Set the stabilisers' : 'Raise the platform',
    'Reach the inspection point',
    'Lower and stow',
  ]
  s.title = offset ? 'Offset inspection' : 'Facade inspection'
  s.updateTool()
}
export function accessHint(s, touch) {
  const m = s.m,
    k = (a, b) => (touch ? b : a)
  if (s.phase === 0) return 'Centre the chassis on A and stop.'
  if (m.legs && s.leg < 0.99 && !s.inspected)
    return 'Stop, then ' + k('G', 'Aux → Legs') + ' to set the supports.'
  if (s.inspected) {
    if (s.elbow > 0.02 && s.extension <= 0.02) return 'Fold the elbow with ' + k('I', 'Aux → Fold') + '.'
    if (s.extension > 0.02) return 'Retract with ' + k('F', 'In') + '.'
    if (s.lift > 0.02) return 'Lower with ' + k('Q', 'Down') + '.'
    if (abs(s.slew) > 0.07) return 'Centre the boom with ' + k('X / Z', 'Slew') + '.'
    return m.legs ? 'Stow supports with ' + k('G', 'Aux → Legs') + '.' : 'Hold stationary.'
  }
  if (abs(s.lift - s.targetLift) > 0.025)
    return (
      (s.lift < s.targetLift ? 'Raise' : 'Lower') +
      ' to ' +
      Math.round(s.targetLift * 100) +
      '% with ' +
      k('E / Q', 'Up / Down') +
      '.'
    )
  if (abs(s.elbow - s.targetBend) > 0.032)
    return 'Joint to ' + Math.round(s.targetBend * 100) + '% · ' + k('U / I', 'Aux → Joint') + '.'
  if (abs(s.slew - s.targetSlew) > 0.04)
    return 'Slew to ' + Math.round(s.targetSlew * 57.296) + '° · ' + k('X / Z', 'Slew') + '.'
  if (abs(s.extension - s.targetReach) > 0.035)
    return 'Reach ' + Math.round(s.targetReach * 100) + '% · ' + k('R / F', 'Out / In') + '.'
  return 'Hold inside target · ' + Math.max(0, (s.job?.task?.dwell ?? 1) - s.dwell).toFixed(1) + ' s'
}
export function operateAccess(s, dt, axis, k) {
  const m = s.m,
    stop = abs(s.speed) < 0.08
  const stowed = s.lift < 0.02 && s.extension < 0.02 && abs(s.slew) < 0.08 && s.elbow < 0.02
  if (k.KeyG && !s.wasG && m.legs) {
    if (!stop || (!stowed && s.helper)) s.warn('Stop and stow before moving supports')
    else s.legTarget = 1 - s.legTarget
  }
  s.wasG = !!k.KeyG
  const lastSupport = s.leg
  const supportRate = { service: 0.464, arachne: 0.45, push: 0.61, tow: 0.49, roughdeck: 0.46 }[m.id] || 0.54
  s.leg += clamp(s.legTarget - s.leg, -dt * supportRate, dt * supportRate)
  if (s.leg > lastSupport && accessContact(s, true)) {
    s.leg = lastSupport
    s.legTarget = 0
    recordHit(s, 0.55, s.profile.kg * 0.08, 'Jack pad blocked')
  }
  const cmd = axis('KeyE', 'KeyQ')
  const blocked = s.helper && ((m.legs && s.leg < 0.99) || !stop || s.mass > m.capacity)
  const old = { lift: s.lift, extension: s.extension, elbow: s.elbow, slew: s.slew }
  const gain = s.flow / (0.84 + (0.23 * s.mass) / m.capacity)
  const loading = m.boom ? 1 + s.extension ** 2 * (0.21 + (s.mass / m.capacity) * 0.22) : 1
  const lastTool = s.tool
  const demand = cmd < 0 ? 1.28 : m.scissor ? 0.72 + 0.32 * Math.sin(0.41 + s.lift * 1.81) : 1 / loading
  const q = s.physical
  const relief = s.mass > m.capacity * q.relief
  const ease = 1 - Math.exp(-dt / q.delay)
  s.liftV += ((((blocked || relief) && cmd > 0 ? 0 : cmd) * gain * demand) / q.cycle - s.liftV) * ease
  s.lift = clamp(s.lift + s.liftV * dt, 0, 1)
  if (relief && cmd > 0) s.warn('Platform hydraulic relief', true)
  if ((m.boom || m.scissor) && !blocked)
    s.extension = clamp(
      s.extension +
        hydraulic(
          s,
          'extendRate',
          relief ? min(0, axis('KeyR', 'KeyF')) : axis('KeyR', 'KeyF'),
          q.reach * gain,
          dt,
          q.delay,
        ) *
          dt,
      0,
      1,
    )
  if (m.boom && !blocked)
    s.slew = clamp(
      s.slew +
        hydraulic(
          s,
          'slewV',
          axis('KeyX', 'KeyZ'),
          (q.slew * gain) / Math.sqrt(loading),
          dt,
          q.delay * loading,
        ) *
          dt,
      -Math.PI,
      Math.PI,
    )
  if (articulated(m) && !blocked)
    s.elbow = clamp(
      s.elbow +
        hydraulic(
          s,
          'elbowRate',
          axis('KeyU', 'KeyI'),
          ((m.style === 'spider' ? 0.27 : 0.31) * gain) / loading,
          dt,
          q.delay,
        ) *
          dt,
      0,
      1,
    )
  // Cancel actuator velocity at physical stops. It must not continue to
  // generate centrifugal torque when slewing into a stop or applying the brake.
  for (const [prop, key, lo, hi] of [
    ['lift', 'liftV', 0, 1],
    ['extension', 'extendRate', 0, 1],
    ['elbow', 'elbowRate', 0, 1],
    ['slew', 'slewV', -Math.PI, Math.PI],
  ]) {
    if ((s[prop] <= lo && s[key] < 0) || (s[prop] >= hi && s[key] > 0) || (blocked && prop !== 'lift'))
      s[key] = 0
  }
  if (blocked && cmd > 0) s.warn(s.mass > m.capacity ? 'Platform overload' : 'Stop and set supports')
  s.updateTool()
  const overHeight = s.tool.y > m.maxHeight
  // Truck cab extends behind the turntable. Sample the arm centre line
  // against the inflated roof and mirrors at every valve integration step.
  const roof = m.style === 'truck' && roofContact(m, s)
  if (overHeight || roof || s.tool.y < 0.136 || accessContact(s)) {
    const speed = hypot(s.tool.x - lastTool.x, s.tool.y - lastTool.y, s.tool.z - lastTool.z) / dt
    Object.assign(s, old)
    s.updateTool()
    s.liftV = s.extendRate = s.slewV = s.elbowRate = 0
    if (overHeight || roof) {
      s.warn(roof ? 'Cab clearance · Raise the boom first' : 'Upper travel limit')
    } else {
      if (speed > 0.2) recordHit(s, speed, s.mass + 165, 'Platform strike')
      if (!s.helper && speed > 1.4) incident(s, 'Basket impact', 'The moving platform struck an obstacle.')
    }
  }
  const atBase = hypot(s.x - s.source.x, s.z - s.source.z) < 0.6
  if (!s.helper && s.mass > m.capacity * 1.45 && s.lift > 0.17) {
    s.breakage += dt * (s.mass / m.capacity - 1.45)
    if (s.breakage > 0.57)
      incident(s, 'Platform overload', 'The platform exceeded its simulated structural load limit.')
  }
  if (!s.inspected) {
    s.phase = !atBase ? 0 : (m.legs && s.leg < 0.99) || s.lift < 0.09 ? 1 : 2
    const d = hypot(s.goal.x - s.tool.x, s.goal.z - s.tool.z, s.tool.y - s.goal.y)
    s.dwell =
      (!s.job || atBase) &&
      d < (s.job?.task?.tolerance ?? (s.job ? 0.52 : 0.73)) &&
      stop &&
      (!m.legs || s.leg > 0.99)
        ? s.dwell + dt
        : 0
    if (s.dwell >= (s.job?.task?.dwell ?? 1)) {
      s.inspected = 1
      s.phase = 3
      // A second fitting at the same base can be reached on the same set of supports.
      const next = s.job?.stations?.[s.job.round + 1]
      if (next && next.base.x === s.source.x && next.base.z === s.source.z) s.finish()
    }
  } else if (stowed && stop && s.leg < 0.012) s.finish()
}
export function accessControls(m) {
  const list = [
    ['W S', m.style === 'push' ? 'Push' : 'Drive', 'Move forward / back'],
    ['A D', 'Steer', 'Turn left / right'],
    ['E Q', 'Lift', 'Raise / lower', 'Up', 'Down'],
  ]
  if (m.boom || m.scissor) list.push(['R F', 'Reach', 'Extend / retract', 'Out', 'In'])
  if (m.boom) list.push(['X Z', 'Slew', 'Rotate left / right', 'Left', 'Right'])
  list.push(['Space', 'Brake', 'Brake'], ['Shift', 'Creep', 'Precision'])
  if (m.legs) list.push(['G', 'Legs', 'Deploy / stow supports', 'Legs'])
  if (articulated(m)) list.push(['U I', 'Joint', 'Open / fold joint', 'Open', 'Fold'])
  return [...list, ['K', 'Park', 'Parking brake', 'Park'], ['N', 'Lights', 'Work lights', 'Lights']]
}
