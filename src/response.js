// Individual fictional response data. SI units, coefficients excluding
// friction are dimensionless ratios relative to the base hydraulic curves.
const lift = (mu, meter, tilt, drag) => ({ mu, meter, tilt, drag })
const rope = (inertia, windArea, loss, brake) => ({ inertia, windArea, loss, brake })
const earth = (cut, spill, viscosity, roll) => ({ cut, spill, viscosity, roll })
export const behaviour = {
  // Dry blade friction, lift pressure loss, tilt valve flow, rolling resistance.
  titan: lift(0.39, 0.274, 0.931, 0.014),
  'flt-metro': lift(0.319, 0.288, 0.827, 0.016),
  'flt-vector': lift(0.348, 0.26, 0.758, 0.018),
  'flt-scout': lift(0.33, 0.315, 0.682, 0.023),
  'flt-atlas': lift(0.377, 0.239, 0.812, 0.02),
  'flt-terra': lift(0.36, 0.278, 0.863, 0.032),
  'flt-orion': lift(0.365, 0.247, 0.77, 0.027),
  'flt-nova': lift(0.333, 0.296, 0.832, 0.018),
  'flt-extend': lift(0.338, 0.281, 0.781, 0.021),
  'flt-axis': lift(0.349, 0.266, 0.894, 0.016),
  pallet: lift(0.397, 0.362, 0.481, 0.032),
  picker: lift(0.315, 0.284, 0.62, 0.022),
  compass: lift(0.365, 0.255, 0.795, 0.029),
  aisle: lift(0.347, 0.303, 0.733, 0.026),
  // Slew/rail drive inertia, effective projected area m², line losses, brake torque.
  atlas: rope(0.316, 2.83, 0.019, 1.71),
  summit: rope(0.369, 2.18, 0.023, 1.58),
  meridian: rope(0.282, 2.24, 0.021, 1.67),
  tundra: rope(0.421, 2.92, 0.028, 1.49),
  mantis: rope(0.228, 1.43, 0.026, 1.91),
  brutus: rope(0.496, 3.07, 0.034, 1.39),
  kestrel: rope(0.417, 2.74, 0.031, 1.47),
  spire: rope(0.307, 2.33, 0.028, 1.52),
  vertex: rope(0.27, 2.08, 0.024, 1.66),
  portal: rope(0.234, 2.49, 0.025, 1.81),
  bridge: rope(0.214, 2.01, 0.019, 1.92),
  tandem: rope(0.388, 5.17, 0.032, 1.54),
  // Tool resistance, discharge threshold, material damping, tyre/track resistance.
  granite: earth(0.181, 0.464, 0.88, 0.019),
  terra: earth(0.253, 0.492, 1.03, 0.031),
  quarry: earth(0.298, 0.531, 1.14, 0.038),
  forge: earth(0.247, 0.452, 1.13, 0.033),
  lynx: earth(0.326, 0.382, 0.891, 0.026),
  bobtail: earth(0.309, 0.413, 0.971, 0.046),
  strata: earth(0.212, 0.471, 1.04, 0.047),
  cobalt: earth(0.278, 0.446, 0.965, 0.028),
  ridge: earth(0.355, 0.313, 1.18, 0.059),
  stride: earth(0.223, 0.198, 0.913, 0.034),
  mixer: earth(0.172, 0.246, 1.077, 0.022),
}
const { max, min, hypot, abs, sin, cos, exp } = Math
export function slewingMass(s) {
  const b = behaviour[s.m.id]
  if (!b) return 1
  const m = s.m,
    weight = s.loaded ? s.mass / m.capacity : 0
  const ratio = m.kind === 'gantry' ? 0.65 : hypot(s.head.x, s.head.z) / m.maxExt
  return 1 + b.inertia * ratio ** 2 * (0.74 + weight * 1.18)
}
export function movingResistance(s, target, dt) {
  if (s.helper || !s.speed || s.braking || !target) return
  const b = behaviour[s.m.id]
  // Wet steel reduces traction but does not deform like granular ground.
  // Applying the gravel sinkage penalty to a weighbridge stalled loaded pallet trucks.
  // Tracks spread the machine weight over both shoes. Applying the full
  // wheel sinkage penalty again after the wet-grip limit stalls the crawler.
  const factor = s.surface === 'steel' ? 0.34 : s.m.drive === 'skid' ? 0.58 : 1.34
  const loss = (b?.roll || b?.drag || 0.014) * 9.81 * (1 + max(0, 1 - s.grip) * factor)
  const a = 1 - min(1, abs(s.speed) / max(0.01, abs(target)))
  s.speed -= Math.sign(s.speed) * min(abs(s.speed), dt * loss * a)
}
export function loadMotion(s, dt) {
  const m = s.m,
    b = behaviour[m.id]
  if (!b || s.helper || s.event || !s.loaded || !s.fill) return
  const lat = s.turn * s.speed - s.sideAccel + s.impactX
  const decel = s.acceleration + s.impactZ
  const g = 9.81
  const angle = Math.atan2(hypot(lat, decel), g)
  const rate = m.kind === 'excavator' ? abs(s.slewV) * hypot(s.tool.x - s.x, s.tool.z - s.z) : 0
  const open = m.kind === 'tipper' ? s.lift * 0.39 : s.curl * 0.326 + rate * 0.043
  const start = b.spill + 0.19 * (1 - s.fill) + 0.032 * s.wetness
  const surplus = max(0, angle + open - start)
  const demand = (surplus * (0.68 + min(1.6, hypot(lat, decel) / g))) / b.viscosity
  s.surge += (demand - s.surge) * (1 - exp(-dt * 7))
  if (s.surge < 0.009 || s.unloading) return
  const loss = min(s.fill, s.surge * dt)
  const side = lat / (hypot(decel, lat) || 1)
  const dir = m.kind === 'excavator' ? s.yaw + s.slew : s.yaw
  s.spillSite = {
    y: max(0.31, s.tool.y),
    x: s.tool.x + side * s.physical.tool * 0.53 * cos(dir),
    z: s.tool.z - side * s.physical.tool * 0.53 * sin(dir),
  }
  s.spilled += loss
  s.spill = s.surge
  s.fill -= loss
  s.dropLoss += loss
  if (s.spilled > 0.01) s.warn('Load shifting · Ease the controls', true)
}
export function platformForces(s, dt) {
  // Horizontal accelerations of basket relative to the rotating base.
  const dx = s.tool.x - s.x,
    dz = s.tool.z - s.z
  const x = dx * cos(s.yaw) - dz * sin(s.yaw),
    z = dz * cos(s.yaw) + dx * sin(s.yaw)
  const prev = s.platformPos
  s.platformPos = { x, z, y: s.tool.y }
  if (!prev || !dt) return
  const vx = (x - prev.x) / dt,
    vz = (z - prev.z) / dt,
    vy = (s.tool.y - prev.y) / dt
  const f = 1 - exp(-dt * 6)
  const limited = (v) => min(3.6, max(-3.6, v))
  s.platformAx += f * (limited((vx - s.platformVx) / dt) - s.platformAx)
  s.platformAz += f * (limited((vz - s.platformVz) / dt) - s.platformAz)
  s.platformAy += f * (limited((vy - s.platformVy) / dt) - s.platformAy)
  s.platformVx = vx
  s.platformVz = vz
  s.platformVy = vy
}
