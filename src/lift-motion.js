// SI units. The flight controller commands cyclic tilt and vertical acceleration.
// The winch and the external body are integrated separately in suspended().
const { min, max, cos, sin, exp, hypot, abs, sqrt } = Math
const bound = (x, a, b) => min(b, max(a, x))
const lag = (x, target, tau, dt) => x + (target - x) * (1 - exp(-dt / tau))
export function initSpecial(s) {
  s.heading = s.headingV = s.airPitch = s.bank = s.pitchRate = s.bankRate = s.hoverRef = 0
  s.trimHull = s.pitchHullV = s.heaveV = s.rotorPhase = s.powerLag = s.windSlip = 0
  s.thrust = s.profile.kg * 9.81
  s.rotorSpeed = 1
  s.airPower = 0.48
}
export function fly(s, dt, axis, slow) {
  const { mass, profile, m, head, hook, loaded } = s
  const lift = loaded ? bound(s.dynamicLoad, 0, mass * 1.6) : 0
  const u = lift / m.capacity,
    body = profile.kg,
    g = 9.81,
    fraction = lift / body
  const move = s.braking ? 0 : slow
  const strafe = -axis('KeyA', 'KeyD') * move,
    forward = axis('KeyR', 'KeyF') * move
  const climb = axis('KeyW', 'KeyS') * move
  const rate = axis('KeyU', 'KeyI') * move
  s.headingV = lag(s.headingV, (rate * 0.59) / (1 + 0.4 * u), 0.32 + 0.09 * u, dt)
  s.heading += dt * s.headingV
  const c = cos(s.heading),
    sn = sin(s.heading)
  // Precision near the pickup and landing, cruise between the ridges.
  const transit = s.platform ? bound((head.y - 15) / 9, 0, 1) : 0
  const baseClimb = s.helper ? 1.75 : 3.2
  // Shift selects fine cyclic response without cancelling existing momentum.
  const trim =
    s.platform && slow < 1 ? 0.09 + 0.09 * bound(hypot(head.x - s.goal.x, head.z - s.goal.z) - 1, 0, 1) : 1
  const lateral = s.helper ? 1.22 : 5.4 / (1 + 0.34 * u)
  const longitudinal = s.helper
    ? profile.ram * (1 - 0.12 * (loaded ? mass / m.capacity : 0))
    : 7.5 / (1 + 0.3 * u)
  const cruise = trim * (lateral + transit * ((s.helper ? 5.2 : 8.3) / (1 + 0.25 * u) - lateral))
  const ahead = trim * (longitudinal + transit * ((s.helper ? 7.4 : 12) / (1 + 0.31 * u) - longitudinal))
  const vx = strafe * cruise * c - forward * ahead * sn,
    vz = -strafe * cruise * sn - forward * ahead * c
  const length = max(1.5, hypot(head.x - hook.x, head.y - hook.y, head.z - hook.z))
  const slingX = ((hook.x - head.x) / length) * fraction * g,
    slingZ = ((hook.z - head.z) / length) * fraction * g
  const fx = s.wind.x + s.slideV,
    fz = s.wind.z + s.extV
  const drag = (0.5 * 1.225 * 14 * hypot(fx, fz)) / body
  // Body rotation uses a damped second-order response. The reaction from
  // a swinging mass reaches the airframe even after the pilot releases cyclic.
  const k = s.braking ? 2.36 : 1.59 / (1 + 0.24 * u)
  const dragTrim = profile.damp * fraction * 0.78
  const tx = (vx + s.slideV) * k - slingX * 0.22 + vx * dragTrim,
    tz = (vz + s.extV) * k - slingZ * 0.22 + vz * dragTrim
  const limit = s.helper ? 0.161 : 0.298
  const bx = bound(-(tx * c - tz * sn) / (g * (1 + fraction)), -limit, limit)
  const bz = bound((tx * sn + tz * c) / (g * (1 + fraction)), -limit, limit)
  const omega = 8.4 / (1 + 0.36 * u)
  s.bankRate += dt * (omega * omega * (bx - s.bank) - 1.75 * omega * s.bankRate)
  s.pitchRate += dt * (omega * omega * (bz - s.airPitch) - 1.75 * omega * s.pitchRate)
  s.bank += s.bankRate * dt
  s.airPitch += s.pitchRate * dt
  const vertical = cos(s.airPitch) * cos(s.bank)
  const speed = hypot(fx, fz)
  const ceiling = s.platform ? 79 : 16
  const targetSpeed = (climb * (baseClimb + transit * ((s.helper ? 2.8 : 3.7) - baseClimb))) / (1 + 0.46 * u)
  s.hoverRef = bound(s.hoverRef + dt * targetSpeed, -9.6, ceiling)
  const aim = bound((s.hoverRef - s.altitude) * 1.36 + targetSpeed, -3.4, 3.5)
  const acceleration = bound((aim - s.altitudeRate) * 2.45, -3.25, 3.25)
  const maxThrust =
    212000 * (1 + 0.074 * min(1, speed / 9) ** 2 + 0.04 * max(0, 1 - head.y / 10)) * s.rotorSpeed ** 2
  const collective = (body * (g + acceleration) + lift * g) / vertical
  s.thrust = lag(s.thrust, min(collective, maxThrust), 0.195 + 0.09 * u, dt)
  s.airPower = (s.thrust / maxThrust) ** 1.5 * max(0.64, 1 + s.altitudeRate * 0.067)
  // Limit droop to the positive governed regime even when cable tension
  // peaks during arrest. Zero rotor energy would make power non-finite.
  s.rotorSpeed = lag(
    s.rotorSpeed,
    bound(
      1 - 0.061 * max(0, collective / maxThrust - 0.92) - (0.017 * abs(s.thrust - collective)) / maxThrust,
      0.53,
      1,
    ),
    0.28,
    dt,
  )
  s.rotorPhase += dt * s.rotorSpeed * 18.95
  s.altitudeRate +=
    dt * ((s.thrust * vertical - lift * g) / body - g - 0.016 * s.altitudeRate * abs(s.altitudeRate))
  s.altitude = bound(s.altitude + dt * s.altitudeRate, -9.78, ceiling + 0.28)
  if ((s.altitude === -9.78 && s.altitudeRate < 0) || (s.altitude === ceiling + 0.28 && s.altitudeRate > 0))
    s.altitudeRate = 0
  const x = -sin(s.bank),
    z = sin(s.airPitch) * cos(s.bank)
  s.slideV -= dt * (((c * x + sn * z) * s.thrust) / body + fx * drag + slingX)
  s.extV -= dt * (((-sn * x + c * z) * s.thrust) / body + fz * drag + slingZ)
  const edge = (p, v, a, b) => {
    const clamped = bound(p + dt * v, a, b)
    if (clamped === a || clamped === b) s.warn('Flight area boundary')
    return [clamped, (clamped === a && v < 0) || (clamped === b && v > 0) ? 0 : v]
  }
  const reach = s.platform ? 148 : 24
  ;[s.slide, s.slideV] = edge(s.slide, -s.slideV, -reach, reach)
  s.slideV = -s.slideV
  ;[s.extension, s.extV] = edge(s.extension, s.extV, s.platform ? -148 : -12, s.platform ? 148 : 33)
}
export function seaMotion(s, dt) {
  const t = s.time,
    rough = s.weather === 'rain' ? 1.85 : s.weather === 'dusk' ? 1.25 : 1
  const payload = s.dynamicLoad || 0
  const displacement = s.profile.kg + payload
  const line = max(1, s.head.y - s.hook.y)
  const x = s.head.x + ((s.hook.x - s.head.x) * s.head.y) / line
  const z = s.head.z + ((s.hook.z - s.head.z) * s.head.y) / line
  // Waterplane area and metacentric heights are fictional. Roll, pitch and
  // sinkage are damped modes; no translation of the moored hull.
  const roll =
    rough * (0.0061 * sin(0.94 * t) + 0.0036 * sin(1.37 * t)) +
    (payload * x - 19000 * sin(s.slew)) / (displacement * 4.56)
  const trim =
    rough * (0.0028 * sin(0.73 * t) + 0.0017 * sin(1.32 * t)) +
    (payload * z + 19000 * cos(s.slew)) / (displacement * 24.7)
  const level = rough * (0.061 * sin(t * 0.96) + 0.038 * sin(t * 1.33)) - payload / (1025 * 194)
  s.listV += dt * (1.85 * (bound(roll, -0.34, 0.34) - s.list) - 1.31 * s.listV)
  s.pitchHullV += dt * (2.86 * (bound(trim, -0.092, 0.092) - s.trimHull) - 1.98 * s.pitchHullV)
  s.heaveV += dt * (5.4 * (level - s.heave) - 2.3 * s.heaveV)
  s.list += s.listV * dt
  s.trimHull += s.pitchHullV * dt
  s.heave += s.heaveV * dt
}
// Same order of rotations as the vessel root. Used by both the solver
// and the cab camera so the upper cable attachment follows the sheaves.
export function deckPoint(s, x, y, z) {
  const roll = s.list || 0,
    pitch = s.trimHull || 0
  const Y = cos(pitch) * y - sin(pitch) * z
  return [
    x * cos(roll) + Y * sin(roll),
    (s.heave || 0) + Y * cos(roll) - x * sin(roll),
    z * cos(pitch) + y * sin(pitch),
  ]
}
