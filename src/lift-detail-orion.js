import { pair, metal, bright, dark, black, white, amber } from './lift-parts.js'
import { rearLights } from './lift-detail-body.js'
const { PI, sin, cos } = Math

export function orionEquipment(frame, p, spec) {
  const c = spec.color
  const back = spec.length - spec.heel
  for (const k of pair) {
    // Main pivot trunnions, retainers, grease points and bronze bushes.
    const x = 0.086 + k * 0.306
    p.cylinder(black, x, 1.716, 1.63, 0.159, 0.111, 'x', 28)
    p.cylinder(c, x + k * 0.031, 1.716, 1.63, 0.146, 0.097, 'x', 28)
    p.cylinder(metal, x + k * 0.083, 1.716, 1.63, 0.081, 0.023, 'x', 20)
    p.cylinder(black, x + k * 0.097, 1.716, 1.63, 0.037, 0.021, 'x', 12)
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4
      p.cylinder(bright, x + k * 0.089, 1.716 + 0.117 * sin(a), 1.63 + 0.117 * cos(a), 0.012, 0.021, 'x', 6)
    }
    for (let j = 0; j < 3; j++) {
      const u = 0.086 + k * (0.298 + 0.026 * j)
      p.hose(
        black,
        [
          [u, 1.71, 1.612],
          [u, 1.744, 1.471],
          [u, 1.607, 1.32],
          [u, 1.354, 1.203],
          [u, 0.955, 1.142],
        ],
        0.011,
        8,
      )
      p.cylinder(metal, u, 1.712, 1.544, 0.018, 0.057, 'z', 8)
    }
    p.box(dark, k * 0.47, 1.381, 1.831, 0.241, 0.06, 0.337, 0.013)
    p.box(c, k * 0.47, 1.419, 1.831, 0.211, 0.031, 0.293, 0.012)
    for (const a of pair) {
      p.cylinder(metal, k * 0.47, 1.441, 1.831 + a * 0.094, 0.016, 0.017, 'y', 6)
      const xx = k * 0.884,
        z = a * 1.38
      p.box(black, xx, 1.131, z, 0.136, 0.029, 0.488, 0.011)
      for (const s of pair) {
        p.cylinder(metal, xx, 1.152, z + s * 0.196, 0.021, 0.024, 'y', 6)
        p.rod(metal, [k * 0.612, 0.766, z + s * 0.199], [k * 0.693, 1.098, z + s * 0.213], 0.023)
        p.cylinder(black, k * 0.593, 0.526, z + s * 0.143, 0.056, 0.233, 'x')
      }
      p.box(black, xx, 0.721, z + a * 0.691, 0.421, 0.223, 0.038, 0.012)
      p.box(dark, xx, 0.815, z + a * 0.717, 0.438, 0.061, 0.034, 0.007)
      for (let j = -2; j <= 2; j++)
        p.cylinder(bright, xx + j * 0.085, 0.815, z + a * 0.737, 0.012, 0.016, 'z', 6)
      p.cylinder(metal, k * 0.295, 0.528, z, 0.188, 0.121, 'x')
      p.cylinder(black, k * 0.295, 0.528, z, 0.196, 0.043, 'x')
    }
    // Fixed lamps and towing eyes are mounted to the front crossmember.
    p.box(dark, k * 0.473, 0.869, -1.958, 0.289, 0.184, 0.132, 0.017)
    for (const s of pair) {
      p.cylinder(metal, k * 0.473 + s * 0.062, 0.87, -2.031, 0.054, 0.039, 'z')
      p.cylinder(white, k * 0.473 + s * 0.062, 0.87, -2.054, 0.04, 0.026, 'z')
    }
    p.box(c, k * 0.477, 0.554, -1.994, 0.143, 0.206, 0.17, 0.024)
    p.ring(black, k * 0.477, 0.523, -2.088, 0.067, 0.024)
    p.box(black, k * 0.414, 0.685, back - 0.012, 0.294, 0.158, 0.052, 0.011)
    for (let i = -2; i < 3; i++)
      p.box(amber, k * 0.414 + i * 0.049, 0.685, back + 0.017, 0.023, 0.12, 0.009, 0, 0, 0, 0.349 * k)
    p.box(dark, k * 0.558, 0.695, back - 0.098, 0.152, 0.087, 0.244, 0.014)
    p.cylinder(metal, k * 0.558, 0.695, back + 0.036, 0.024, 0.037, 'z', 6)
    p.box(black, k * 0.527, 1.207, back - 0.035, 0.169, 0.076, 0.085, 0.007)
    p.cylinder(amber, k * 0.527, 1.207, back + 0.013, 0.025, 0.013, 'z')
  }
  // Engine cover, coolant expansion tank, filtered intake and silencer.
  p.box(black, 0.718, 1.361, -0.116, 0.518, 0.042, 0.693, 0.021)
  for (let i = -5; i <= 5; i++) p.box(metal, 0.719, 1.387, -0.116 + i * 0.055, 0.423, 0.019, 0.022, 0.006)
  p.cylinder(black, 0.922, 1.347, 0.416, 0.071, 0.075)
  p.cylinder(metal, 0.922, 1.389, 0.416, 0.055, 0.018, 'y', 10)
  for (const d of pair) p.box(black, 0.922 + d * 0.034, 1.398, 0.416, 0.02, 0.022, 0.073, 0.006)
  p.cylinder(dark, 0.447, 1.505, 0.548, 0.089, 0.417)
  p.cylinder(black, 0.447, 1.709, 0.548, 0.106, 0.073)
  p.rod(black, [0.644, 1.968, 0.558], [0.644, 2.046, 0.708], 0.065)
  for (let j = 0; j < 6; j++) p.cylinder(dark, 0.644, 1.41 + 0.055 * j, 0.558, 0.084, 0.021)
  p.hose(
    black,
    [
      [0.836, 1.299, 0.633],
      [0.871, 1.424, 0.629],
      [0.956, 1.43, 0.601],
      [0.99, 1.293, 0.588],
    ],
    0.016,
    8,
  )
  // Cab access steps, rails and hydraulic service lines beneath the boom.
  for (let i = -6; i <= 6; i++) p.box(dark, -0.89, 0.529, i * 0.073, 0.27, 0.011, 0.024)
  p.box(black, -0.893, 0.696, -0.034, 0.24, 0.071, 0.764, 0.014)
  for (let i = -5; i <= 5; i++) p.box(metal, -0.89, 0.732, i * 0.06, 0.191, 0.011, 0.024)
  for (const k of pair) {
    p.box(dark, -0.795, 0.577, k * 0.31, 0.049, 0.287, 0.061, 0.009)
    p.hose(
      black,
      [
        [-1, 0.981, k * 0.437],
        [-1.09, 1.026, k * 0.437],
        [-1.09, 1.433, k * 0.467],
        [-1.016, 1.488, k * 0.467],
      ],
      0.017,
      10,
    )
    p.cylinder(metal, -1.037, 1.49, k * 0.465, 0.028, 0.048, 'x')
    p.cylinder(metal, -1.037, 0.981, k * 0.437, 0.028, 0.048, 'x')
    for (let i = 0; i < 3; i++) {
      const x = 0.076 + k * (0.192 + 0.028 * i)
      p.hose(
        black,
        [
          [x, 0.803, 0.731],
          [x, 0.94, 0.516],
          [x, 0.928, -0.079],
          [x, 0.93, -0.773],
          [x, 0.838, -1.196],
        ],
        0.011,
      )
      p.cylinder(bright, x, 0.941, 0.324, 0.016, 0.046, 'z', 8)
    }
  }
  p.box(dark, 0, 0.576, back, 0.271, 0.161, 0.049, 0.014)
  p.ring(metal, 0, 0.543, back + 0.037, 0.069, 0.017, 'z')
  return rearLights(frame, 1.344, back, 1.046)
}
