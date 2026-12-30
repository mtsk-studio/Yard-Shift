export const pads = (m) => ['atlas', 'meridian', 'summit', 'mantis'].includes(m.id)
// The jack packs retract horizontally only after the feet lift clear.
// Each side has two visual groups sharing a single actuator fraction.
export function padStroke(m, t) {
  const span = m.width * 0.5 - 0.32
  const toe = { atlas: 1.76, meridian: 1.76, summit: 1.98, mantis: 1.29 }[m.id]
  return {
    span,
    outer: toe + (span - toe) * Math.min(1, t / 0.79),
    rise: 0.21 * (1 - Math.max(0, Math.min(1, (t - 0.79) / 0.172))),
  }
}
export function legAssembly(m, g, side, section = 'post') {
  const jack = g.joint(g.root, 'Telescopic outrigger')
  g.anim.push((s) => {
    const t = s.jack ?? 1
    const { span, outer, rise } = padStroke(m, t)
    jack.position.x = side * (outer - span)
    jack.position.y = section === 'shoe' ? rise : 0
  })
  return jack
}
// Individual synthetic engineering parameters, SI units. The same machine
// data drives the 120 Hz integrator, collision envelopes and instruments.
// Transverse/longitudinal radii of gyration, brake pressure rise time,
// effective compliance stroke and nominal lateral grip on dry pavement.
const chassis = (roll, pitch, brakeLag, crush, grip) => ({ roll, pitch, brakeLag, crush, grip })
// Percentage of tare in moving carriage, vertical relief ratio, lowering speed,
// mast face width, carriage/backrest height and swing to the rear body corner.
function truck(c, moving, relief, lower, mast, backrest, tail) {
  return { ...c, moving, relief, lower, mast, backrest, tail }
}
// Peak line multiple, overload accumulation time, travelling assembly mass,
// control lag, boom chord width and radius swept behind the pedestal.
function rig(c, lineLimit, endurance, trolley, delay, chord, counter) {
  return { ...c, lineLimit, endurance, trolley, delay, chord, counter }
}
// Hydraulic cut-off, tool mass fraction, tool width and frame height.
function plant(c, relief, moving, tool, roof) {
  return { ...c, relief, moving, tool, roof }
}
// Lift cycle (unloaded seconds), slew rate, extension rate, arm and basket
// tare fractions, ram relief and effective valve delay.
function lift(c, cycle, slew, reach, moving, basket, relief, delay) {
  return { ...c, cycle, slew, reach, moving, basket, relief, delay }
}
export const mechanical = {
  titan: truck(chassis(0.44, 0.92, 0.112, 0.084, 6.1), 0.038, 1.69, 0.51, 1.06, 1.24, 1.46),
  'flt-metro': truck(chassis(0.39, 0.74, 0.086, 0.066, 5.95), 0.043, 1.56, 0.46, 0.91, 1.17, 1.05),
  'flt-vector': truck(chassis(0.48, 0.71, 0.091, 0.061, 6.04), 0.064, 1.54, 0.49, 1.05, 1.16, 0.92),
  'flt-scout': truck(chassis(0.36, 0.51, 0.063, 0.042, 5.46), 0.094, 1.47, 0.28, 0.86, 0.98, 0.52),
  'flt-atlas': truck(chassis(0.74, 1.37, 0.182, 0.128, 6.27), 0.051, 1.66, 0.39, 1.83, 1.52, 2.04),
  'flt-terra': truck(chassis(0.69, 1.16, 0.158, 0.165, 6.48), 0.049, 1.57, 0.42, 1.52, 1.36, 1.87),
  'flt-orion': truck(chassis(0.84, 1.62, 0.173, 0.184, 6.36), 0.101, 1.49, 0.37, 1.37, 1.12, 2.37),
  'flt-nova': truck(chassis(0.41, 0.69, 0.088, 0.059, 5.98), 0.055, 1.51, 0.51, 0.92, 1.18, 1.06),
  'flt-extend': truck(chassis(0.52, 0.75, 0.093, 0.068, 5.91), 0.081, 1.46, 0.47, 1.08, 1.21, 1.01),
  'flt-axis': truck(chassis(0.43, 0.88, 0.106, 0.078, 6.02), 0.042, 1.61, 0.53, 1.01, 1.23, 1.31),
  pallet: truck(chassis(0.29, 0.39, 0.062, 0.041, 5.4), 0.057, 1.34, 0.14, 0.72, 0.74, 0.56),
  picker: truck(chassis(0.51, 0.83, 0.11, 0.054, 5.93), 0.151, 1.41, 0.36, 0.98, 1.28, 1.24),
  compass: truck(chassis(0.73, 1.14, 0.14, 0.112, 6.18), 0.061, 1.53, 0.44, 1.44, 1.27, 1.67),
  aisle: truck(chassis(0.47, 0.94, 0.105, 0.075, 5.97), 0.059, 1.44, 0.41, 1.04, 1.16, 1.53),
  atlas: rig(chassis(1.62, 3.14, 0.25, 0.14, 5.9), 1.13, 0.51, 5700, 0.19, 0.84, 3.08),
  summit: rig(chassis(1.51, 2.39, 0.21, 0.15, 6.1), 1.11, 0.47, 4460, 0.17, 0.79, 2.68),
  meridian: rig(chassis(1.48, 3.31, 0.27, 0.13, 5.8), 1.1, 0.42, 3520, 0.2, 0.72, 2.37),
  tundra: rig(chassis(1.67, 2.15, 0.24, 0.12, 5.3), 1.14, 0.62, 6210, 0.23, 0.91, 3.28),
  mantis: rig(chassis(0.92, 1.31, 0.15, 0.082, 5.45), 1.08, 0.39, 1170, 0.12, 0.47, 1.34),
  brutus: rig(chassis(2.15, 2.72, 0.31, 0.17, 5.7), 1.16, 0.69, 9820, 0.31, 1.34, 4.25),
  kestrel: rig(chassis(3.75, 5.08, 0.33, 0.11, 6.1), 1.11, 0.48, 3210, 0.27, 1.15, 5.44),
  spire: rig(chassis(4.14, 5.56, 0.34, 0.1, 6.1), 1.12, 0.43, 1120, 0.25, 0.99, 5.85),
  vertex: rig(chassis(3.94, 5.12, 0.3, 0.097, 6.1), 1.09, 0.4, 915, 0.21, 0.9, 4.93),
  portal: rig(chassis(5.5, 3.25, 0.24, 0.142, 5.9), 1.12, 0.57, 4520, 0.22, 1.06, 0),
  bridge: rig(chassis(5.82, 1.96, 0.19, 0.118, 5.92), 1.13, 0.49, 2630, 0.172, 0.93, 0),
  tandem: rig(chassis(5.94, 3.56, 0.23, 0.136, 5.97), 1.09, 0.38, 4880, 0.205, 1.05, 0),
  skyhook: rig(chassis(1.63, 2.84, 0.32, 0.18, 5.8), 1.085, 0.35, 1150, 0.42, 0.58, 0),
  harbour: rig(chassis(3.68, 4.84, 0.33, 0.25, 5.7), 1.14, 0.65, 10600, 0.314, 1.01, 3.39),
  granite: plant(chassis(0.94, 2.39, 0.28, 0.167, 6.16), 1.59, 0.152, 2.51, 3.12),
  terra: plant(chassis(1.14, 3.28, 0.316, 0.214, 6.27), 1.64, 0.166, 3.05, 3.42),
  quarry: plant(chassis(1.52, 3.21, 0.395, 0.29, 5.92), 1.71, 0.183, 4.19, 4.17),
  forge: plant(chassis(1.01, 2.01, 0.206, 0.19, 6.05), 1.58, 0.087, 2.92, 3.36),
  lynx: plant(chassis(0.61, 1.06, 0.086, 0.111, 6.39), 1.46, 0.108, 1.82, 2.07),
  bobtail: plant(chassis(0.68, 1.14, 0.121, 0.087, 5.71), 1.52, 0.117, 2.01, 2.18),
  strata: plant(chassis(1.08, 1.67, 0.228, 0.103, 5.52), 1.68, 0.096, 1.22, 3.24),
  cobalt: plant(chassis(0.99, 1.51, 0.191, 0.162, 6.12), 1.61, 0.091, 1.05, 3.08),
  ridge: plant(chassis(1.12, 1.87, 0.23, 0.092, 5.44), 1.87, 0.072, 3.62, 3.51),
  stride: plant(chassis(0.92, 1.72, 0.159, 0.092, 5.17), 1.5, 0.296, 2.24, 3.17),
  mixer: plant(chassis(1.19, 2.69, 0.294, 0.176, 6.04), 1.65, 0.136, 0.29, 3.81),
  deck: lift(chassis(0.51, 0.79, 0.09, 0.049, 5.84), 6.4, 0, 0.25, 0.162, 0.085, 1.26, 0.123),
  roughdeck: lift(chassis(0.93, 1.26, 0.165, 0.135, 6.38), 8.3, 0, 0.19, 0.211, 0.091, 1.31, 0.18),
  lance: lift(chassis(0.95, 1.51, 0.149, 0.152, 6.06), 8.7, 0.32, 0.163, 0.117, 0.023, 1.36, 0.178),
  joint: lift(chassis(0.82, 1.36, 0.141, 0.136, 5.89), 7.9, 0.38, 0.205, 0.138, 0.026, 1.34, 0.164),
  service: lift(chassis(0.99, 2.31, 0.239, 0.161, 6.08), 9.2, 0.28, 0.16, 0.106, 0.025, 1.38, 0.202),
  arachne: lift(chassis(0.65, 0.99, 0.102, 0.088, 5.72), 8.1, 0.31, 0.187, 0.109, 0.035, 1.29, 0.147),
  push: lift(chassis(0.31, 0.48, 0.07, 0.036, 5.18), 6.9, 0, 0, 0.118, 0.147, 1.21, 0.092),
  selfmast: lift(chassis(0.45, 0.61, 0.084, 0.057, 5.57), 7.4, 0, 0, 0.143, 0.085, 1.25, 0.113),
  tow: lift(chassis(0.73, 1.31, 0.118, 0.117, 5.68), 8.3, 0.33, 0.172, 0.105, 0.059, 1.32, 0.156),
}
export function hydraulic(s, key, demand, rate, dt, delay) {
  const old = s[key] || 0
  const target = demand * rate
  const slew = (rate * dt) / Math.max(0.03, delay)
  s[key] = old + Math.max(-slew, Math.min(slew, target - old))
  return s[key]
}
export function roadGrip(s) {
  return (s.helper ? 6.1 : s.physical.grip) * s.grip
}
