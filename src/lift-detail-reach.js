import {
  Parts,
  pivot,
  dark,
  metal,
  bright,
  black,
  white,
  rubber,
  red,
  amber,
  pair,
  wheel,
} from './lift-parts.js'
import { display } from './lift-titan.js'
import { lightBank } from './lift-detail-cab.js'
import { chargePort, rearLights } from './lift-detail-body.js'
const { PI, sin, cos } = Math

function powerModule(p, x, z, y, side) {
  p.box(dark, x, y, z, 0.043, 0.222, 0.426, 0.018)
  p.box(black, x + side * 0.021, y, z, 0.011, 0.166, 0.384, 0.005)
  for (let j = -4; j <= 4; j++)
    p.box(metal, x + side * 0.029, y, z + 0.038 * j, 0.011, 0.125, 0.016, 0, 0.198)
  for (const k of pair) {
    p.cylinder(bright, x + side * 0.031, y + 0.094, z + k * 0.161, 0.01, 0.011, 'x', 6)
    p.cylinder(bright, x + side * 0.031, y - 0.094, z + k * 0.161, 0.01, 0.011, 'x', 6)
  }
}

function reflectors(p, x, z, y, w) {
  p.box(black, x, y, z, w, 0.091, 0.023, 0.005)
  for (let i = -3; i <= 3; i++)
    p.box(amber, x + i * w * 0.124, y, z + 0.014, w * 0.065, 0.077, 0.008, 0, 0, 0, -0.443)
}

export function reachAccessories(frame, p, spec, wheels, geo) {
  const { rearZ, frontZ, x, frontR, batteryZ, walk, back } = geo
  const deep = spec.id === 'flt-extend'
  for (const side of pair) {
    const xx = x * side
    const guide = deep || walk
    const anchor = frontZ + 0.221
    const top = frontR + 0.164
    // Load wheel casings, fastened wear pads and leading-edge side guide rollers.
    if (guide) {
      const roller = wheel(frame, side, xx, frontR * 0.932, anchor, 0.147, metal)
      wheels.push({ ...roller, rear: false })
    }
    for (const a of pair) {
      const z = a > 0 && guide ? anchor : frontZ
      p.cylinder(black, xx, frontR, z, 0.049, 0.19, 'x')
      p.cylinder(bright, xx, frontR, z, 0.024, 0.202, 'x', 6)
      p.box(dark, xx + a * 0.082, frontR + 0.022, frontZ + 0.088, 0.018, 0.084, 0.291, 0.008)
      p.cylinder(bright, xx + a * 0.053, top + 0.005, anchor, 0.012, 0.014, 'y', 6)
    }
    p.box(dark, xx, top + 0.005, (frontZ + 0.554) / 2, 0.107, 0.016, 0.278 - frontZ - 0.455, 0.006)
    for (let i = 0; i < 5; i++)
      p.cylinder(metal, xx, top + 0.015, 0.087 + (i * (frontZ + 0.277)) / 5, 0.016, 0.012, 'y', 6)
    p.box(black, xx + side * 0.054, top - 0.036, frontZ + 0.411, 0.127, 0.079, 0.145, 0.008)
    p.cylinder(metal, xx + side * 0.087, top + 0.013, frontZ + 0.411, 0.053, 0.067)
    p.cylinder(rubber, xx + side * 0.087, top + 0.022, frontZ + 0.411, 0.064, 0.053)
    p.cylinder(bright, xx + side * 0.087, top + 0.059, frontZ + 0.411, 0.016, 0.022, 'y', 6)
    p.box(dark, side * 0.52, 0.33, 0.127, 0.087, 0.168, 0.294, 0.014)
    p.cylinder(metal, side * 0.562, 0.333, 0.12, 0.058, 0.029, 'x')
    p.cylinder(bright, side * 0.59, 0.333, 0.12, 0.032, 0.037, 'x', 6)
    p.hose(
      black,
      [
        [side * 0.542, 0.32, 0.1],
        [side * 0.617, 0.362, 0.05],
        [side * 0.628, 0.347, -0.17],
        [side * 0.629, 0.233, -0.244],
      ],
      0.015,
    )
    p.box(black, side * 0.541, 0.619, batteryZ, 0.015, 0.024, 0.397)
    p.box(dark, side * 0.539, 0.939, batteryZ, 0.013, 0.037, 0.416, 0.005)
    for (const a of pair) {
      const z = batteryZ + a * 0.174
      p.box(black, side * 0.544, 0.99, z, 0.023, 0.094, 0.039, 0.004)
      p.box(metal, side * 0.561, 0.997, z, 0.016, 0.05, 0.027, 0.003)
      p.cylinder(bright, side * 0.56, 0.963, z, 0.008, 0.016, 'x', 6)
    }
  }
  if (walk) return () => {}
  const rear = new Parts(frame)
  for (const k of pair) {
    p.box(black, k * 0.618, 0.633, 0.311, 0.02, 0.427, 0.491, 0.009)
    p.box(spec.color, k * 0.631, 0.633, 0.311, 0.018, 0.351, 0.431, 0.009)
    powerModule(p, k * 0.644, 0.31, 0.59, k)
    p.hose(
      black,
      [
        [k * 0.616, 0.864, 0.072],
        [k * 0.675, 0.87, 0.123],
        [k * 0.677, 0.861, 0.493],
        [k * 0.61, 0.864, 0.539],
      ],
      0.017,
    )
    p.box(black, k * 0.536, 0.614, back - 0.187, 0.137, 0.528, 0.302, 0.027)
    p.box(spec.color, k * 0.554, 0.615, back - 0.192, 0.119, 0.449, 0.227, 0.021)
    p.box(black, k * 0.458, 0.932, back - 0.008, 0.129, 0.121, 0.066, 0.012)
    rear.box(red, k * 0.458, 0.932, back + 0.031, 0.108, 0.084, 0.021, 0.009)
    reflectors(p, k * 0.374, back + 0.011, 0.39, 0.29)
    p.hose(
      black,
      [
        [k * 0.396, 1.194, back - 0.236],
        [k * 0.44, 1.269, back - 0.238],
        [k * 0.507, 1.341, back - 0.221],
        [k * 0.551, 1.34, back - 0.177],
      ],
      0.021,
      8,
    )
  }
  chargePort(p, -0.607, 0.777, back - 0.186, -1)
  p.box(black, 0, 0.492, back, 0.327, 0.155, 0.024, 0.012)
  for (let j = -2; j <= 2; j++) p.box(metal, 0, 0.49 + j * 0.025, back + 0.016, 0.295, 0.011, 0.014)
  p.box(dark, 0, 0.938, back, 0.512, 0.114, 0.025, 0.013)
  if (deep) {
    // Double-deep truck with rear impact rail and auxiliary pump cabinet.
    p.hose(
      dark,
      [
        [-0.554, 0.331, back - 0.076],
        [-0.577, 0.299, back + 0.027],
        [-0.474, 0.294, back + 0.068],
        [0.474, 0.294, back + 0.068],
        [0.577, 0.299, back + 0.027],
        [0.554, 0.331, back - 0.076],
      ],
      0.032,
      10,
    )
    for (let j = -3; j <= 3; j++) p.box(black, j * 0.06, 0.935, back + 0.017, 0.027, 0.061, 0.014, 0.004)
    p.box(spec.color, 0.412, 1.325, back - 0.217, 0.178, 0.302, 0.218, 0.023)
    p.box(black, 0.412, 1.476, back - 0.217, 0.156, 0.025, 0.179, 0.009)
    for (const k of pair) p.cylinder(metal, 0.412 + k * 0.037, 1.479, back - 0.217, 0.019, 0.016, 'y', 8)
  } else {
    // Single reach model with raised lift-off access hatch.
    for (const k of pair) {
      p.cylinder(bright, k * 0.211, 0.943, back + 0.019, 0.013, 0.019, 'z', 6)
      p.box(metal, k * 0.13, 0.934, back + 0.021, 0.029, 0.063, 0.017, 0.005)
    }
    p.box(black, 0, 0.934, back + 0.031, 0.261, 0.029, 0.039, 0.008)
  }
  const lamp = lightBank(rear, 'Rear combination lights', 0xff1605)
  return (s) => lamp(s.braking ? 2.95 : s.lights ? 0.55 : 0.03)
}

export function novaAccessories(frame, p, spec) {
  const w = spec.width,
    back = spec.length - spec.heel
  for (const k of pair) {
    const x = k * (w * 0.442)
    p.box(dark, x, 0.724, 0.41, 0.067, 0.638, 0.724, 0.028)
    p.box(spec.color, x + k * 0.033, 0.706, 0.388, 0.031, 0.54, 0.625, 0.014)
    powerModule(p, x + k * 0.056, 0.36, 0.561, k)
    p.hose(
      black,
      [
        [x + k * 0.051, 0.819, 0.183],
        [x + k * 0.091, 0.853, 0.216],
        [x + k * 0.096, 0.853, 0.545],
        [x + k * 0.051, 0.819, 0.578],
      ],
      0.015,
    )
    p.box(black, k * 0.532, 0.51, -0.327, 0.029, 0.098, 0.508, 0.009)
    for (let j = -4; j <= 4; j++)
      p.box(metal, k * 0.551, 0.51, -0.337 + j * 0.048, 0.013, 0.073, 0.017, 0, -0.246)
    p.box(dark, x, 0.982, 0.428, 0.119, 0.109, 0.611, 0.024)
    reflectors(p, k * 0.344, back - 0.043, 0.364, 0.268)
    p.box(black, x, 0.692, back - 0.178, 0.135, 0.461, 0.265, 0.027)
    p.box(spec.color, x + 0.053 * k, 0.692, back - 0.178, 0.053, 0.389, 0.21, 0.019)
  }
  chargePort(p, -0.531, 0.761, back - 0.166, -1)
  p.box(black, 0, 0.372, back - 0.055, 0.219, 0.111, 0.031, 0.012)
  p.cylinder(metal, 0, 0.373, back - 0.029, 0.029, 0.041, 'z', 6)
  return rearLights(frame, w, back, 0.75)
}

export function scoutControls(frame, p, handle, lever, spec, wheels, rearZ, batteryZ) {
  const unit = new Parts(frame),
    lamps = new Parts(frame)
  const end = batteryZ + 0.257
  // Side stabilising rollers and guarded centre drive.
  for (const k of pair) {
    const x = 0.437 * k
    wheels.push({ ...wheel(frame, k, x, 0.073, rearZ + 0.048, 0.097, dark), rear: true })
    p.box(dark, x, 0.151, rearZ + 0.037, 0.145, 0.139, 0.172, 0.022)
    p.cylinder(metal, x, 0.082, rearZ + 0.048, 0.023, 0.163, 'x')
    p.box(black, x, 0.176, rearZ + 0.112, 0.145, 0.092, 0.039, 0.009)
    p.cylinder(bright, x, 0.178, rearZ + 0.139, 0.017, 0.017, 'z', 6)
    p.cylinder(black, k * 0.259, 0.329, end + 0.078, 0.033, 0.164)
    p.box(metal, k * 0.238, 0.347, end + 0.081, 0.139, 0.052, 0.107, 0.014)
    p.cylinder(black, k * 0.238, 0.39, end + 0.081, 0.027, 0.047)
    p.box(black, k * 0.486, 0.758, end - 0.033, 0.067, 0.429, 0.075, 0.021)
    p.box(black, k * 0.438, 0.95, end, 0.067, 0.101, 0.041, 0.009)
    lamps.box(red, k * 0.438, 0.958, end + 0.024, 0.053, 0.067, 0.011, 0.004)
    reflectors(p, k * 0.317, end + 0.012, 0.479, 0.239)
    p.hose(
      black,
      [
        [k * 0.439, 1.079, batteryZ - 0.16],
        [k * 0.439, 1.156, batteryZ - 0.096],
        [k * 0.439, 1.156, batteryZ + 0.094],
        [k * 0.439, 1.073, batteryZ + 0.157],
      ],
      0.019,
      8,
    )
    p.box(dark, k * 0.518, 0.711, batteryZ, 0.082, 0.324, 0.511, 0.023)
    p.box(spec.color, k * 0.553, 0.712, batteryZ, 0.036, 0.28, 0.457, 0.017)
    p.box(black, k * 0.563, 0.597, batteryZ, 0.017, 0.033, 0.377)
    p.box(black, k * 0.541, 0.49, batteryZ, 0.019, 0.111, 0.394, 0.009)
    for (let j = -4; j <= 4; j++)
      p.box(metal, k * 0.556, 0.49, batteryZ + 0.04 * j, 0.018, 0.079, 0.014, 0, 0.215)
    // Palm guards, textured grips and horn paddles move with the tiller.
    lever.hose(
      dark,
      [
        [k * 0.042, 0.738, 0.539],
        [k * 0.119, 0.7, 0.517],
        [k * 0.243, 0.706, 0.537],
        [k * 0.306, 0.778, 0.581],
        [k * 0.301, 0.834, 0.609],
        [k * 0.251, 0.839, 0.609],
      ],
      0.019,
      10,
    )
    lever.cylinder(metal, k * 0.277, 0.839, 0.612, 0.037, 0.015, 'x', 20)
    for (let j = 0; j < 9; j++)
      lever.cylinder(rubber, k * (0.169 + j * 0.011), 0.839, 0.612, 0.034, 0.006, 'x', 16)
    lever.cylinder(black, k * 0.126, 0.839, 0.61, 0.058, 0.038, 'x', 20)
    lever.box(amber, k * 0.097, 0.909, 0.611, 0.036, 0.041, 0.059, 0.009)
    lever.box(bright, k * 0.097, 0.932, 0.611, 0.018, 0.005, 0.027)
    lever.cylinder(black, k * 0.197, 0.774, 0.544, 0.025, 0.031, 'z', 12)
    lever.cylinder(k > 0 ? amber : red, k * 0.197, 0.774, 0.563, 0.019, 0.016, 'z', 12)
    lever.hose(
      black,
      [
        [k * 0.065, 0.743, 0.528],
        [k * 0.066, 0.654, 0.484],
        [k * 0.079, 0.256, 0.187],
        [k * 0.073, 0.09, 0.144],
        [k * 0.054, 0.035, 0.098],
      ],
      0.009,
      8,
    )
    lever.cylinder(metal, k * 0.077, 0.05, 0.029, 0.052, 0.031, 'x', 16)
    lever.cylinder(bright, k * 0.096, 0.05, 0.029, 0.032, 0.012, 'x', 6)
    // Feed hoses terminate at the steel bulkhead adjoining the mast.
    p.hose(
      black,
      [
        [k * 0.319, 1.088, batteryZ - 0.138],
        [k * 0.311, 1.191, batteryZ - 0.214],
        [k * 0.254, 1.171, batteryZ - 0.277],
        [k * 0.243, 1.044, batteryZ - 0.311],
        [k * 0.261, 0.695, batteryZ - 0.361],
      ],
      0.011,
      8,
    )
    p.cylinder(metal, k * 0.319, 1.106, batteryZ - 0.138, 0.021, 0.044, 'y', 8)
  }
  p.cylinder(dark, 0, 0.31, rearZ, 0.164, 0.152, 'y', 28)
  p.cylinder(metal, 0, 0.373, rearZ, 0.141, 0.083, 'y', 28)
  p.cylinder(black, 0, 0.406, rearZ, 0.122, 0.046, 'y', 28)
  for (let j = 0; j < 8; j++) {
    const a = (j * PI) / 4
    p.cylinder(bright, 0.133 * cos(a), 0.409, rearZ + 0.133 * sin(a), 0.012, 0.021, 'y', 6)
  }
  p.box(black, 0, 1.113, batteryZ, 0.495, 0.071, 0.304, 0.018)
  for (const k of pair) {
    p.box(dark, k * 0.132, 1.13, batteryZ, 0.245, 0.074, 0.192, 0.019, -0.301)
    p.rod(black, [k * 0.214, 1.121, batteryZ - 0.037], [k * 0.302, 1.223, batteryZ - 0.089], 0.017)
    p.cylinder(metal, k * 0.302, 1.21, batteryZ - 0.089, 0.028, 0.075, 'x')
    p.cylinder(black, k * 0.338, 1.096, batteryZ + 0.066, 0.051, 0.031)
    p.cylinder(k > 0 ? red : amber, k * 0.338, 1.126, batteryZ + 0.066, 0.042, 0.047, 'y', 24)
    p.cylinder(black, k * 0.338, 1.161, batteryZ + 0.066, 0.016, 0.018, 'y', 8)
    for (let i = -2; i <= 2; i++)
      p.box(dark, k * 0.31 + i * 0.037, 0.621, end + 0.011, 0.019, 0.084, 0.018, 0.005)
  }
  const travel = display(frame, -0.302, 1.239, batteryZ - 0.041, 0.222, -0.48, 'TRAVEL', 'speed')
  const lift = display(frame, 0.302, 1.239, batteryZ - 0.041, -0.222, -0.48, 'LIFT / TILT', 'height')
  p.box(black, 0, 0.727, end, 0.768, 0.036, 0.021, 0.006)
  p.box(metal, 0, 0.621, end, 0.244, 0.058, 0.011, 0.005)
  chargePort(p, -0.54, 0.855, batteryZ - 0.082, -1)
  p.box(black, 0, 0.655, batteryZ - 0.221, 0.832, 0.526, 0.151, 0.021)
  for (const k of pair) {
    p.box(dark, k * 0.462, 0.959, batteryZ - 0.226, 0.123, 0.109, 0.126, 0.014)
    unit.box(black, k * 0.233, 0.958, batteryZ - 0.282, 0.104, 0.088, 0.021, 0.007)
    for (const a of pair)
      unit.cylinder(white, k * 0.233 + a * 0.021, 0.958, batteryZ - 0.306, 0.017, 0.017, 'z', 12)
  }
  for (let i = 0; i < 8; i++) {
    const t = 0.124 + i * 0.031
    lever.rod(rubber, [0, t, t * 0.736], [0, t + 0.017, (t + 0.017) * 0.736], 0.066, 18)
  }
  lever.box(black, 0, 0.918, 0.602, 0.136, 0.046, 0.094, 0.012)
  for (let i = -2; i <= 2; i++)
    lever.box(i === 2 ? amber : 0x64ce83, i * 0.021, 0.944, 0.611, 0.014, 0.009, 0.024, 0.003)
  const throttle = pivot(handle, 'Butterfly throttle', 0, 0.839, 0.61),
    butterfly = new Parts(throttle)
  for (const k of pair) {
    butterfly.box(amber, k * 0.144, 0.023, 0.079, 0.038, 0.115, 0.038, 0.007, -0.39)
    butterfly.box(black, k * 0.144, 0.064, 0.065, 0.037, 0.028, 0.043, 0.006)
  }
  butterfly.finish('Two-way drive paddles')
  const taillight = lightBank(lamps, 'Stacker stop lamps', 0xff170b),
    worklight = lightBank(unit, 'Stacker mast lamps', 0xf7ffff)
  return (s) => {
    travel(s)
    lift(s)
    throttle.rotation.x = (-0.55 * (s.speed || 0)) / spec.speed
    handle.rotation.y = -s.steer
    handle.rotation.x = s.braking ? -0.14 : 0.13
    taillight(s.braking ? 2.6 : 0.07)
    worklight(s.lights ? 1.5 : 0.02)
  }
}
