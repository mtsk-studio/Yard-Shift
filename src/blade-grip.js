// Two opposing pad pairs. Distances are measured in the blade's own frame,
// so the root and tip stations see opposite errors on a skewed approach.
// These are exercise parameters, not certified yoke limits.
import { impact } from './impacts.js'
const { cos, sin, abs, min, max, hypot } = Math
export const padStation = 5.95
const unit = (x) => max(0, min(1, x))
// The visual mesh and the ground contact calculation use identical
// section coordinates, including pre-bend, camber and built-in twist.
export function bladeSection(t, u, v) {
  const round = unit((t - 0.038) * 6.8)
  const half = 1.59 * (1 - round) + round * (0.06 + 2.22 * (1 - t) ** 0.62)
  const twist = 0.25 * (1 - t) - 0.074
  const chord = half * (u - 0.27 * round)
  const thick = 1.59 * v * (1 - round) + round * half * (0.18 * (1 - 0.46 * u) * v + 0.071 * (1 - u * u))
  return [
    chord * cos(twist) - thick * sin(twist) + 0.74 * t * t,
    thick * cos(twist) + chord * sin(twist) + 1.52 * t ** 3,
  ]
}
let skin
export function bladeFloor(p) {
  if (!skin) {
    skin = []
    for (let i = 0; i <= 84; i++)
      for (let j = 0; j < 28; j++) {
        const angle = (Math.PI * j) / 14,
          t = i / 84
        skin.push(t, ...bladeSection(t, cos(angle), sin(angle)))
      }
  }
  const c = cos(p.roll),
    s = sin(p.roll),
    a = cos(p.list || 0),
    t = sin(p.list || 0)
  let floor = 1.712 * a + p.offset * t
  for (let i = 0; i < skin.length; i += 3) {
    const x = skin[i] * p.length - p.offset
    floor = max(floor, -x * t - a * (skin[i + 1] * c - skin[i + 2] * s))
  }
  return floor
}
export function rigAngle(s) {
  const p = s.project
  if (!p.wind) return p.yaw
  if (s.phase === 1 || p.failed?.drop || p.failed?.released) return p.rigYaw
  return p.yaw + (p.grip?.angle || 0) * (1 - p.seat)
}
export function padFit(s) {
  const p = s.project,
    q = s.hook
  const a = p.startYaw,
    dx = q.x - s.source.x,
    dz = q.z - s.source.z
  const along = dx * cos(a) - dz * sin(a),
    across = dx * sin(a) + dz * cos(a)
  const up = q.y - p.rigHeight - s.source.y
  const angle = p.rigYaw - a
  function fit(side) {
    const u = along + side * padStation * cos(angle)
    const v = across - side * padStation * sin(angle)
    // Movement normal to a pitched blade reduces available pad overlap.
    const level = up * cos(p.roll) + v * sin(p.roll)
    const offset = v * cos(p.roll) - up * sin(p.roll)
    if (u < -p.offset + 1 || u > p.length - p.offset - 1) return 0
    return unit((0.82 - abs(offset)) / 0.54) * unit((0.89 - abs(level)) / 0.67)
  }
  const left = fit(-1),
    right = fit(1)
  return { along, across, up, angle, left, right }
}

export function supportHeight(s) {
  const p = s.project,
    f = padFit(s)
  // With the jaws apart the blade fits between them. Closed jaws lowered
  // from above rest on the blade. Closing in place never jacks the hoist up.
  const over = f.along > -p.offset - padStation && f.along < p.length - p.offset + padStation
  const onBlade = over && abs(f.across) < 1.2
  const underJaw = over && abs(f.across) < 2.8 && p.clamp > 0.55 && f.up > 0.9
  return s.source.y + p.rigHeight + (underJaw ? 2.35 : onBlade ? 0 : -2.05)
}

export function gripStep(s, dt, press) {
  const p = s.project
  if (!s.helper) p.pendingGrip = 0
  if (press && (p.held || p.clamp > 0 || p.opening)) {
    p.opening = !p.opening
    p.held = !p.opening
    p.pendingGrip = 0
    p.guided = false
  } else if (press) {
    if (!s.helper || p.onPick) begin(s)
    else if (p.hookError < 0.35 && abs(p.yGap) < 0.35 && abs(p.rigYaw - p.startYaw) < 0.045) {
      // Finish settling on the saddle if Rig was tapped while lowering.
      p.pendingGrip = 1.8
      s.warn('Settling the yoke')
    } else if (abs(p.yGap) > 0.16) s.warn(p.yGap < 0 ? 'Lower to the blade' : 'Raise the pads to the blade')
    else if (abs(p.rigYaw - p.startYaw) > 0.04) s.warn('Rotate the yoke parallel to the blade')
    else s.warn('Centre both pad pairs over the blade')
  }
  if (p.pendingGrip > 0) {
    p.pendingGrip = max(0, p.pendingGrip - dt)
    if (p.onPick) begin(s)
  }
  if (p.opening) {
    p.clamp = max(0, p.clamp - dt / 0.88)
    if (!p.clamp) {
      p.opening = false
      s.alertEnd = 0
    }
    return
  }
  if (!p.held) return
  if (!s.helper) p.guided = false
  p.clamp = min(1, p.clamp + dt / 1.5)
  if (p.guided) {
    const t = p.clamp * p.clamp * (3 - 2 * p.clamp)
    for (const axis of ['x', 'y', 'z'])
      s.hook[axis] = p.anchor[axis] + t * (s.source[axis] + (axis === 'y' ? p.rigHeight : 0) - p.anchor[axis])
    p.rigYaw = p.startYaw + (p.anchor.angle - p.startYaw) * (1 - t)
    s.rope = hypot(s.head.x - s.hook.x, s.head.y - s.hook.y, s.head.z - s.hook.z)
    s.vx = s.vz = s.vy = s.lineV = s.slewV = s.boomV = p.turn = 0
  }
  if (p.clamp < 1) return
  const fit = padFit(s)
  p.held = p.guided = false
  const speed = hypot(s.vx, s.vz, s.vy, p.turn * padStation)
  // Force capacity is limited by the worse station and by the bending
  // moment from gripping away from the balance point.
  const strength =
    (1.75 * (0.77 * min(fit.left, fit.right) + 0.23 * max(fit.left, fit.right))) /
    (1 + abs(fit.along) / 2.9 + abs(fit.across) * 0.6 + speed * 0.48)
  impact(s, 'clamp', 0.48 + min(1, speed), 860, s.hook)
  if (!strength) {
    s.warn('Jaws closed empty · Open to try again')
    return
  }
  p.grip = { ...fit, strength, slip: 0 }
  s.phase = 2
  s.loaded = true
  s.fill = 1
  s.alertEnd = 0
  if (strength < 1) s.warn('Uneven pad contact · Load can slip', true)
}

function begin(s) {
  const p = s.project
  p.held = true
  p.guided = s.helper
  p.pendingGrip = 0
  p.anchor = { ...s.hook, angle: p.rigYaw }
  p.turn = 0
  s.alertEnd = 0
  impact(s, 'pin', 0.38, 1200, s.hook)
}

export function carriedBlade(s, dt) {
  const p = s.project,
    g = p.grip,
    b = s.hook
  const pos = { x: b.x, y: b.y - p.rigHeight, z: b.z }
  if (!g) return pos
  const c = cos(p.yaw),
    a = sin(p.yaw)
  pos.x -= c * g.along + a * g.across
  pos.z += a * g.along - c * g.across
  pos.y -= g.up
  const rise = pos.y - s.source.y
  const load = unit(rise / 0.11) * (1 + max(0, p.instant) / 9.81 + (s.swing / 12) ** 2)
  g.slip += dt * max(0, load - g.strength) * 2.8
  const sign = Math.sign(g.left - g.right || -g.along || 1)
  p.list = sign * min(0.035, g.slip * 0.085, max(0, rise) / p.length)
  pos.y -= min(max(0, rise), g.slip * 0.45)
  if (hypot(pos.x - s.source.x, pos.z - s.source.z) < 0.5) pos.y = max(s.source.y, pos.y)
  return pos
}
