// Fictional tuning data in SI units. These are exercise settings, never load charts.
// Rolling mass, low-speed tractive effort in kN, brake deceleration, coast, steering
// actuator rate (rad/s), spool rise time, reverse ratio, drive sound, idle pulse Hz.
const road = (kg, push, brake, coast, steering, lag, reverse, engine, pulse, extra = {}) => ({
  kg,
  push,
  brake,
  coast,
  steering,
  lag,
  reverse,
  engine,
  pulse,
  ...extra,
})
const forklift = (tiltRate, reachRate, shiftRate, lateral, back, forward) => ({
  tiltRate,
  reachRate,
  shiftRate,
  lateral,
  back,
  forward,
})
const plant = (raise, lower, curlRate, swing, lateral) => ({ raise, lower, curlRate, swing, lateral })
// Support mass, reeving, free line speed per part, luff, telescope/trolley,
// slew acceleration, hoist acceleration, damping, drive sound.
const winch = (kg, falls, line, luff, ram, slewAccel, hoistAccel, damp, engine, pulse) => ({
  kg,
  falls,
  line,
  luff,
  ram,
  slewAccel,
  hoistAccel,
  damp,
  engine,
  pulse,
  lag: 0.24,
})
export const profiles = {
  titan: road(4620, 8.55, 4.9, 2.55, 1.65, 0.09, 0.72, 'diesel', 43, forklift(0.14, 0, 0, 3.1, 8, 5)),
  'flt-metro': road(
    2960,
    6.6,
    4.62,
    2.53,
    2.1,
    0.095,
    0.79,
    'battery',
    78,
    forklift(0.158, 0, 0.114, 2.9, 7, 4),
  ),
  'flt-vector': road(
    3830,
    6.42,
    4.48,
    2.35,
    1.8,
    0.12,
    0.9,
    'battery',
    70,
    forklift(0.089, 0.38, 0.122, 2.61, 4, 3),
  ),
  'flt-scout': road(
    1180,
    1.46,
    3.8,
    1.92,
    2.22,
    0.13,
    0.85,
    'battery',
    94,
    forklift(0.071, 0, 0.078, 1.92, 3, 2),
  ),
  'flt-atlas': road(
    10300,
    15.5,
    4.08,
    1.78,
    1.21,
    0.19,
    0.63,
    'diesel',
    34,
    forklift(0.103, 0, 0.082, 2.88, 10, 6),
  ),
  'flt-terra': road(
    6880,
    11.3,
    4.22,
    1.86,
    1.49,
    0.164,
    0.66,
    'diesel',
    38,
    forklift(0.129, 0, 0.092, 2.49, 12, 6),
  ),
  'flt-orion': road(
    7720,
    12.8,
    4.17,
    1.71,
    1.16,
    0.18,
    0.69,
    'diesel',
    36,
    forklift(0.116, 0.486, 0.086, 2.45, 11, 7),
  ),
  'flt-nova': road(
    3360,
    6.72,
    4.8,
    2.46,
    1.92,
    0.101,
    0.86,
    'battery',
    80,
    forklift(0.122, 0, 0.107, 2.79, 6, 4),
  ),
  'flt-extend': road(
    4190,
    6.39,
    4.27,
    2.29,
    1.57,
    0.14,
    0.89,
    'battery',
    67,
    forklift(0.082, 0.356, 0.112, 2.48, 4, 3),
  ),
  'flt-axis': road(
    4270,
    8.04,
    4.74,
    2.65,
    1.74,
    0.105,
    0.78,
    'battery',
    74,
    forklift(0.143, 0, 0.127, 3.02, 8, 5),
  ),
  atlas: winch(48000, 6, 7.16, 0.085, 0.84, 0.21, 2.1, 0.47, 'diesel', 39),
  summit: winch(32700, 4, 4.36, 0.093, 0.755, 0.236, 1.94, 0.444, 'diesel', 42),
  meridian: winch(28500, 4, 5.08, 0.098, 0.925, 0.258, 2.28, 0.493, 'diesel', 41),
  tundra: winch(49600, 6, 6.28, 0.074, 0.68, 0.185, 1.68, 0.431, 'diesel', 36),
  mantis: winch(8900, 2, 2.63, 0.114, 0.724, 0.289, 2.35, 0.535, 'diesel', 49),
  brutus: winch(89300, 8, 7.4, 0.062, 0, 0.139, 1.43, 0.409, 'diesel', 32),
  kestrel: winch(115000, 4, 5.65, 0.055, 0, 0.092, 1.73, 0.365, 'electric', 63),
  spire: winch(98000, 4, 6.54, 0, 1.32, 0.083, 1.85, 0.39, 'electric', 69),
  vertex: winch(81600, 2, 3.54, 0, 1.55, 0.112, 2.04, 0.398, 'electric', 74),
  portal: winch(54500, 4, 4.2, 0, 1.13, 1.39, 1.59, 0.519, 'electric', 60),
  mixer: road(13840, 27.1, 4.43, 1.96, 0.97, 0.265, 0.47, 'diesel', 37, plant(0.37, 0.42, 0.5, 0.54, 2.27)),
  granite: road(12600, 25, 4.86, 1.88, 1.04, 0.23, 0.5, 'diesel', 39, plant(0.108, 0.148, 0, 0, 2.86)),
  terra: road(26100, 49, 4.24, 1.62, 0.71, 0.268, 0.52, 'diesel', 33, plant(0.1, 0.14, 0, 0, 2.44)),
  quarry: road(47600, 78.2, 3.86, 1.44, 0.65, 0.32, 0.44, 'diesel', 29, plant(0.092, 0.124, 0, 0, 2.26)),
  forge: road(16800, 35.6, 4.31, 1.86, 0.99, 0.184, 0.79, 'diesel', 36, plant(0.273, 0.326, 0.67, 0, 2.56)),
  lynx: road(3190, 7.36, 4.98, 2.8, 1.89, 0.114, 0.91, 'diesel', 48, plant(0.337, 0.379, 0.82, 0, 2.99)),
  bobtail: road(4750, 9.28, 4.54, 2.61, 1.48, 0.148, 0.88, 'diesel', 44, plant(0.302, 0.348, 0.74, 0, 2.74)),
  strata: road(
    22300,
    22.8,
    3.2,
    1.76,
    0.96,
    0.203,
    0.98,
    'diesel',
    37,
    plant(0.245, 0.296, 0.571, 0.399, 2.27),
  ),
  cobalt: road(
    15800,
    26.8,
    4.28,
    1.88,
    1.13,
    0.163,
    0.69,
    'diesel',
    40,
    plant(0.298, 0.321, 0.662, 0.484, 2.48),
  ),
  ridge: road(28700, 38.3, 3.46, 1.87, 1.14, 0.209, 0.89, 'diesel', 31, plant(0.479, 0.523, 0.438, 0, 2.62)),
  stride: road(11900, 17.4, 3.91, 1.64, 0.88, 0.21, 0.92, 'diesel', 35, plant(0, 0, 0, 0, 2.15)),
}

export function valve(s, key, demand, maxSpeed, dt, lag = s.profile.lag) {
  const delta = (maxSpeed * dt) / lag
  s[key] += Math.max(-delta, Math.min(delta, demand * maxSpeed - s[key]))
  return s[key]
}

// Integrate a moving spherical pendulum in Cartesian coordinates, projecting
// onto the paid-out line sphere. Remove only the outward radial velocity
// relative to the moving anchor (including pay-out), preserving tangent speed.
import { behaviour } from './response.js'
export function suspended(s, old, length, dt, bottom) {
  const h = s.head,
    p = s.hook,
    l = s.rope
  const damping = Math.exp(-(s.profile.damp + (s.loaded ? 0 : 0.08)) * dt)
  s.vx *= damping
  s.vz *= damping
  // Aerodynamic drag on the projected area of the block or suspended crate.
  // A change in wind acts on velocity, never as a position offset.
  const ux = s.wind.x - s.vx,
    uz = s.wind.z - s.vz
  const area = s.loaded ? behaviour[s.m.id]?.windArea || 3.1 : 0.29
  const movingMass = 0.004 * s.m.capacity + 32 + (s.loaded ? s.mass : 0)
  const relative = Math.hypot(ux, uz)
  const q = 0.5 * 1.225 * 1.19 * area * relative
  s.dragForce = q * relative
  if (p.y > bottom + 0.003) {
    s.vx += (q * ux * dt) / movingMass
    s.vz += (q * uz * dt) / movingMass
  }
  s.vy -= 9.81 * dt
  const x = p.x + s.vx * dt - h.x,
    y = p.y + s.vy * dt - h.y,
    z = p.z + s.vz * dt - h.z
  const norm = Math.max(0.001, Math.hypot(x, y, z)),
    nx = x / norm,
    ny = y / norm,
    nz = z / norm
  const radial =
    nx * s.vx +
    ny * s.vy +
    nz * s.vz -
    (nx * (h.x - old.x) + ny * (h.y - old.y) + nz * (h.z - old.z) + l - length) / dt
  // A flexible line can pull but cannot push the block down through a deck.
  if (norm < l) {
    p.x += s.vx * dt
    p.z += s.vz * dt
    p.y = Math.max(bottom, p.y + s.vy * dt)
    if (p.y <= bottom + 0.0001) {
      s.vy = Math.max(0, s.vy)
      s.vx *= Math.exp(-dt * 9)
      s.vz *= Math.exp(-dt * 9)
    }
    s.slack = Math.max(0, l - Math.hypot(p.x - h.x, p.y - h.y, p.z - h.z))
    s.tension *= Math.exp(-dt * 12)
    s.swing = (Math.atan2(Math.hypot(p.x - h.x, p.z - h.z), h.y - p.y) * 180) / Math.PI
    return
  }
  s.slack = 0
  const pull = Math.max(0, radial)
  s.vx -= pull * nx
  s.vy -= pull * ny
  s.vz -= pull * nz
  p.x = h.x + nx * l
  p.z = h.z + nz * l
  p.y = Math.max(bottom, h.y + ny * l)
  const block = 0.004 * s.m.capacity + 32
  const lifted = s.loaded && (p.y > bottom + 0.002 || s.lineV > 0.02)
  const force = Math.max(0, radial / dt) * (block + (lifted ? s.mass : 0))
  s.peakForce = Math.max(s.peakForce, force / 1000)
  s.tension += (force / 1000 / s.profile.falls - s.tension) * (1 - Math.exp(-dt * 7))
  s.swing = (Math.acos(Math.max(-1, Math.min(1, -ny))) * 180) / Math.PI
}
