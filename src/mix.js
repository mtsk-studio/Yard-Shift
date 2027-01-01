import { behaviour } from './response.js'
import { recordHit } from './contact.js'
// Coordinate origin at chassis centre. Concrete volume in m³, density in kg/m³.
const { sin, cos, min, max, abs, PI } = Math
const ramp = (v, target, amount) => v + min(amount, max(-amount, target - v))
export function chutePose(s) {
  const extension = s.lift || 0
  const angle = 0.98 - 0.44 * extension,
    yaw = s.chuteYaw || 0
  const span = 1.08 + 1.48 * extension
  const horizontal = cos(angle) * span
  return {
    span,
    angle,
    yaw,
    tip: [sin(yaw) * horizontal, 2.46 - sin(angle) * span, 4.02 + cos(yaw) * horizontal],
  }
}
export function initMix(s) {
  s.yaw = Math.PI
  s.fill = 1
  s.loaded = true
  s.chuteYaw = s.chuteRate = s.drumAngle = s.poured = s.mixLoss = s.slump = s.slumpV = s.mixLag = 0
  s.rpm = 2.4
  s.goal.z = -6
  s.goal.x = [0, 1.44, -1.25, 0, 0][s.level] ?? 0
  s.radius = 0.83
  s.steps = [
    'Align the rear with the form',
    'Extend and aim the chute',
    'Reverse drum to pour',
    'Stow the chute',
  ]
}
export function updateMix(s, dt, axis, k) {
  const stopped = abs(s.speed) < 0.085
  const dir = axis('KeyE', 'KeyQ'),
    swing = axis('KeyR', 'KeyF')
  const lock = s.helper && (!stopped || s.hold)
  const prev = [s.chuteYaw, s.lift]
  const f = s.flow
  const flow = !!k.KeyX && !k.KeyZ
  const permitted = !s.helper
    ? s.lift > 0.12
    : s.routeReady && stopped && s.lift > 0.88 && s.distance < s.radius && !s.hold
  if (lock && (dir || swing || flow)) s.warn('Stop before deploying the chute')
  const stowing = dir < 0
  const folding = stowing && abs(s.chuteYaw) < 0.025
  const targetYaw = stowing ? max(-1, min(1, -s.chuteYaw * 5)) : swing
  s.chuteRate = ramp(s.chuteRate, lock || s.lift < 0.18 || flow ? 0 : targetYaw * 0.64 * f, dt * 2.85)
  s.chuteYaw = min(1.25, max(-1.25, s.chuteYaw + s.chuteRate * dt))
  if (abs(s.chuteYaw) >= 1.25 && s.chuteRate * s.chuteYaw > 0) s.chuteRate = 0
  if (folding) {
    s.chuteYaw = s.chuteRate = 0
  }
  s.liftV = ramp(s.liftV, lock || (stowing && !folding) || flow ? 0 : dir * 0.52 * f, dt * 1.75)
  s.lift = min(1, max(0, s.lift + s.liftV * dt))
  if (s.lift === 1 || s.lift === 0) s.liftV = 0
  s.updateTool()
  const hit = s.blocked()
  if (hit) {
    recordHit(s, Math.hypot(s.chuteRate * 2.14, s.liftV * 1.68), 236, 'Chute')
    ;[s.chuteYaw, s.lift] = prev
    s.chuteRate = s.liftV = 0
    s.updateTool()
    if (dir || swing) s.warn(hit)
  }
  const reverse = flow && s.fill > 0 && permitted
  if (flow && !permitted && s.fill > 0) s.warn('Stop with the extended chute over the form')
  const target = reverse ? -11.6 * k.KeyX : k.KeyZ ? 7.1 : s.fill ? 2.4 : 0
  s.rpm = ramp(
    s.rpm,
    target,
    (dt * (target > s.rpm ? 6.95 : 5.45)) / (0.77 + (0.44 * s.fill * s.mass) / s.m.capacity),
  )
  s.drumAngle = (s.drumAngle + ((s.rpm * PI) / 30) * dt) % (2 * PI)
  // Reversal moves material up the internal flight before discharge begins.
  const rheology = s.helper ? 1 : behaviour[s.m.id].viscosity * (1 + 0.13 * s.wetness)
  const output =
    (s.helper ? stopped && s.lift > 0.8 : s.lift > 0.1) && s.rpm < -2 ? ((-s.rpm - 2) * 0.145) / rheology : 0
  s.mixLag += (output - s.mixLag) * (1 - Math.exp(-dt * 4.9))
  // Preserve concrete mass at the same simulated density in overload experiments.
  const volume = s.mass / 2400
  const amount = min(s.fill * volume, s.mixLag * dt)
  s.fill = max(0, s.fill - amount / volume)
  s.spill = amount / dt
  if (amount > 0) {
    if (s.distance < 1.25) s.poured += amount
    else s.mixLoss += amount
  }
  if (s.fill < 1e-6) {
    s.fill = 0
    s.loaded = false
    s.spill = 0
  }
  const targetSlump =
    s.fill *
    min(1, (1 - s.fill * 0.74) * 1.6) *
    (0.014 * s.rpm + s.turn * s.speed * 0.079 + sin(s.drumAngle) * 0.042)
  s.slumpV += ((targetSlump - s.slump) * 10.4 - 2.34 * rheology * s.slumpV) * dt
  s.slump += s.slumpV * dt
  s.phase = !s.loaded
    ? 3
    : permitted
      ? 2
      : s.lift > 0.03 ||
          (s.job?.alignment
            ? Math.hypot(s.x - s.job.alignment.x, s.z - s.job.alignment.z) < 0.74
            : Math.hypot(s.x - s.goal.x, s.z - 6.21 - s.goal.z) < 2.08)
        ? 1
        : 0
  if (!s.loaded && s.lift === 0 && abs(s.chuteYaw) < 0.025 && stopped) s.finish()
}
export function mixerHint(s, key) {
  if (!s.loaded) return 'Hold ' + key('Q', 'Stow') + ' to centre and retract.'
  if (s.phase === 0 && s.job?.alignment) return 'Reverse to the yellow stop line. Centre the truck.'
  if (s.phase === 0) return 'Reverse toward B with ' + key('S', 'Rev') + '. Stop at the form.'
  if (s.phase === 2) return 'Hold ' + key('X', 'Pour') + ' until the drum is empty.'
  if (s.lift < 0.93) return 'Stop, then hold ' + key('E', 'Out') + ' to extend.'
  const dx = s.goal.x - s.tool.x,
    dz = s.goal.z - s.tool.z
  const x = dx * cos(s.yaw) - dz * sin(s.yaw)
  if (abs(x) > 0.45 && abs(s.chuteYaw) < 1.18)
    return 'Swing the chute with ' + (x > 0 ? key('R', 'Right') : key('F', 'Left')) + '.'
  return 'Stow with ' + key('Q', 'Stow') + ' and reposition the truck.'
}
