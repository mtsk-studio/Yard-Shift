import * as T from 'three'
import { Parts, pivot, dark, black, metal, bright, white, red, amber, rubber, pair } from './lift-parts.js'
import { lightBank } from './lift-detail-cab.js'

const { sin, cos, PI } = Math
const green = 0x4cd9a2

export function rearLights(frame, w, back, y, offset = 0.035) {
  const stop = new Parts(frame),
    reverse = new Parts(frame)
  for (const side of pair) {
    const x = side * w * 0.368
    for (let j = -2; j <= 2; j++)
      stop.box(red, x + j * 0.021, y + 0.014, back + offset, 0.017, 0.066, 0.011, 0.003)
    reverse.box(white, x, y - 0.052, back + offset - 0.007, 0.112, 0.019, 0.014, 0.004)
  }
  const brake = lightBank(stop, 'Stop lights', 0xff210e)
  const backing = lightBank(reverse, 'Reversing lamps', 0xf4f8ff)
  return (s) => {
    brake(s.braking ? 3 : s.lights ? 0.6 : 0.05)
    backing(s.speed < -0.025 ? 2.35 : 0.03)
  }
}

// A formed deck has an angled rear return. Outline runs in local Z and Y.
function hood(p, c, x, w, outline) {
  const shape = new T.Shape(outline.map(([z, y]) => new T.Vector2(-z, y)))
  const g = new T.ExtrudeGeometry(shape, {
    depth: w - 0.028,
    bevelSegments: 3,
    bevelSize: 0.014,
    bevelThickness: 0.014,
  })
  g.rotateY(PI / 2)
  p.shape(g, c, x - w / 2 + 0.014, 0, 0)
}

function handrail(p, x, y, z, w, h) {
  const k = Math.sign(x)
  p.hose(
    black,
    [
      [x, y, z],
      [x + k * 0.067, y + 0.064, z],
      [x + k * 0.081, y + h - 0.072, z - 0.023],
      [x + k * 0.08, y + h, z - 0.085],
      [x + k * 0.055, y + h, z - w + 0.079],
      [x, y + h - 0.043, z - w],
    ],
    0.019,
    10,
  )
  p.cylinder(metal, x, y, z, 0.031, 0.064, 'x')
  p.cylinder(metal, x, y + h - 0.043, z - w, 0.031, 0.064, 'x')
}

// Industrial battery plug, terminals, latch and looped leads.
export function chargePort(p, x, y, z, side = 1) {
  p.box(black, x, y, z, 0.053, 0.146, 0.159, 0.018)
  p.box(metal, x + 0.029 * side, y, z, 0.017, 0.096, 0.121, 0.008)
  p.box(0xc94826, x + 0.049 * side, y, z, 0.035, 0.082, 0.111, 0.009)
  for (const k of pair) {
    const dz = z + k * 0.025
    p.hose(
      k > 0 ? red : black,
      [
        [x + 0.052 * side, y, dz],
        [x + 0.086 * side, y - 0.018, dz],
        [x + 0.094 * side, y - 0.082, dz],
        [x + 0.083 * side, y - 0.137, dz + 0.026],
        [x, y - 0.145, dz + 0.036],
      ],
      0.009,
      8,
    )
  }
  p.cylinder(green, x + 0.038 * side, y + 0.061, z - 0.056, 0.009, 0.018, 'x', 10)
}

// Rear cast counterweight, access fasteners and recessed tow pocket.
function ballast(p, w, h, z, paint) {
  p.box(dark, 0, h * 0.387, z - 0.008, w * 0.984, h * 0.098, 0.117, 0.031)
  p.box(black, 0, h * 0.528, z, 0.297, h * 0.319, 0.051, 0.021)
  p.box(metal, 0, h * 0.54, z + 0.032, 0.151, 0.027, 0.031, 0.006)
  for (const side of pair) {
    p.cylinder(bright, side * 0.108, h * 0.538, z + 0.027, 0.019, 0.013, 'z', 6)
    p.box(black, side * w * 0.368, h * 0.531, z + 0.004, w * 0.174, h * 0.129, 0.012, 0.004)
    for (let j = -1; j <= 1; j++)
      p.box(
        amber,
        side * w * (0.369 + 0.047 * j),
        h * 0.531,
        z + 0.012,
        w * 0.023,
        h * 0.104,
        0.007,
        0,
        0,
        0,
        side * 0.346,
      )
    p.box(paint, side * w * 0.337, h * 0.688, z - 0.006, w * 0.259, h * 0.046, 0.048, 0.014)
  }
}

// A guarded cooling rotor on top of the engine bay, with a pressed outer bezel.
function cooler(frame, p, x, y, z, r) {
  p.cylinder(black, x, y, z, r, 0.032, 'y', 32)
  p.ring(dark, x, y + 0.029, z, r * 0.984, 0.015, 'y')
  const rotor = pivot(frame, 'Cooling fan', x, y + 0.02, z)
  const blades = new Parts(rotor)
  for (let i = 0; i < 7; i++) {
    const a = (i * 2 * PI) / 7
    blades.box(
      metal,
      r * 0.51 * sin(a),
      0,
      r * 0.51 * cos(a),
      r * 0.28,
      0.008,
      r * 0.786,
      0.004,
      0.014,
      a + 0.231,
    )
  }
  blades.cylinder(bright, 0, 0.009, 0, r * 0.242, 0.017)
  blades.finish('Fan blades and hub')
  for (let i = -5; i <= 5; i++) {
    const k = i * 0.163
    p.box(dark, x + k * r, y + 0.043, z, 0.014, 0.013, r * 2 * Math.sqrt(1 - k * k))
  }
  return (s) => {
    rotor.rotation.y = (s.time || 0) * 8 + (s.travel || 0)
  }
}

function diesel(p, frame, spec, bottom, top, atlas) {
  const { color: c, cab, width: w, length, heel } = spec
  const back = length - heel
  const z = cab[2] + 0.554,
    d = back - z - 0.174
  const hw = atlas ? 1.164 : 1.026
  const h = atlas ? 0.364 : 0.272
  hood(p, c, 0, hw, [
    [z, top],
    [z, top + h],
    [z + d * 0.658, top + h - 0.024],
    [z + d, top + 0.117],
    [z + d, top],
  ])
  for (const k of pair) {
    const x = k * hw * 0.5
    p.box(black, x, top + h * 0.454, z + d * 0.372, 0.022, h * 0.49, d * 0.598, 0.009)
    for (let i = 0; i < 8; i++)
      p.box(
        metal,
        x + k * 0.015,
        top + h * 0.459,
        z + d * (0.132 + i * 0.068),
        0.018,
        h * 0.364,
        0.017,
        0,
        0.292,
      )
    p.box(black, k * 0.349, top + 0.091, z + d + 0.012, 0.112, 0.097, 0.019, 0.008)
    p.cylinder(metal, k * 0.349, top + 0.108, z + d + 0.029, 0.022, 0.022, 'z', 6)
    p.box(dark, k * (w * 0.446), bottom * 0.751, back - 0.281, 0.11, 0.225, 0.212, 0.017)
    // Upper deck grab bars and sill kick plates.
    const xx = k * (w * 0.36)
    p.hose(
      black,
      [
        [xx, top + 0.054, back - 0.304],
        [xx, top + 0.141, back - 0.344],
        [xx, top + 0.148, back - 0.57],
        [xx, top + 0.064, back - 0.629],
      ],
      0.016,
    )
    p.box(dark, k * 0.556, top, 0, 0.031, 0.149, 0.67, 0.009)
    handrail(p, k * 0.586, cab[1] - 0.974, -0.056, 0.314, 0.517)
  }
  const x = 0.662
  p.cylinder(black, x, top + 0.059, cab[2] + 0.606, 0.113, 0.146)
  for (let j = 0; j < 14; j++) {
    const a = (j * PI) / 7
    p.cylinder(dark, x + 0.093 * cos(a), 1.788, cab[2] + 0.606 + 0.093 * sin(a), 0.008, 0.582, 'y', 7)
  }
  // Intake snorkel with a rain hood on the offside.
  const ax = -0.658,
    az = cab[2] + 0.627
  p.cylinder(black, ax, top + 0.289, az, 0.056, 0.649)
  p.cylinder(metal, ax, top + 0.419, az, 0.082, 0.27)
  p.cylinder(black, ax, top + 0.622, az, 0.106, 0.084)
  for (let j = -2; j < 3; j++) p.cylinder(dark, ax, top + 0.419 + j * 0.047, az, 0.086, 0.019)
  p.box(black, 0, top + 0.074, z + d + 0.012, 0.448, 0.061, 0.011, 0.004)
  for (let i = -4; i <= 4; i++) p.box(bright, 0.047 * i, top + 0.074, z + d + 0.021, 0.026, 0.03, 0.008)
  if (atlas) {
    // The twin-tyre heavy uses a large axial cooling fan and a double air cleaner.
    p.cylinder(black, -0.792, top + 0.19, az + 0.147, 0.093, 0.346)
    p.hose(
      black,
      [
        [-0.784, top + 0.344, az + 0.147],
        [-0.774, top + 0.423, az + 0.145],
        [ax, top + 0.434, az],
      ],
      0.036,
    )
    return cooler(frame, p, 0, top + h - 0.004, z + 0.302, 0.243)
  }
  // The off-road model has a slatted heat shield and raised rear guard.
  for (let j = -3; j <= 3; j++)
    p.box(black, j * 0.084, top + h + 0.005, z + 0.26, 0.048, 0.021, 0.337, 0.009, 0.041)
  p.hose(
    black,
    [
      [-0.472, top + 0.073, z + d],
      [-0.472, top + 0.202, z + d],
      [-0.389, top + 0.244, z + d],
      [0.389, top + 0.244, z + d],
      [0.472, top + 0.202, z + d],
      [0.472, top + 0.073, z + d],
    ],
    0.022,
  )
  return () => {}
}

export function counterEquipment(frame, p, spec, mode, geometry) {
  const { frontR, frontZ, rearZ, bodyW, bottom, top, edge, fw, heavy } = geometry
  const { color: c, cab, length, heel, width: w } = spec
  const back = length - heel,
    metro = mode === 'metro',
    atlas = mode === 'atlas',
    terra = mode === 'terra'
  const fender = fw * (atlas ? 2.2 : 1.18)
  const coverZ = cab[2] + 0.416
  for (const k of pair) {
    const x = k * (edge - fender * 0.5),
      xt = k * (edge - 0.121)
    const stepDepth = spec.wheelbase - frontR - (heavy ? 0.4 : metro ? 0.219 : 0.249) - 0.122
    const stepZ = frontZ + frontR + 0.061 + stepDepth / 2
    for (const a of pair) {
      const z = frontZ + a * frontR * 0.421
      p.cylinder(metal, x, 2 * frontR + 0.118, z, 0.019, 0.019, 'y', 6)
      p.box(
        rubber,
        x,
        frontR * 1.388,
        frontZ + a * frontR * 1.102,
        fender * 0.92,
        frontR * 0.39,
        0.026,
        0.009,
      )
      p.box(black, x, frontR * 1.558, frontZ + a * frontR * 1.108, fender * 0.965, 0.044, 0.039, 0.006)
      for (const sign of pair)
        p.cylinder(
          bright,
          x + sign * fender * 0.344,
          frontR * 1.558,
          frontZ + a * frontR * 1.132,
          0.009,
          0.037,
          'z',
          6,
        )
      p.box(metal, xt, frontR * 0.754, stepZ + a * stepDepth * 0.416, 0.217, 0.034, 0.061, 0.005)
      p.cylinder(bright, xt + k * 0.125, frontR * 0.75, stepZ + a * stepDepth * 0.424, 0.017, 0.014, 'x', 6)
      if (heavy) {
        p.box(dark, xt - k * 0.131, 0.561, stepZ + a * stepDepth * 0.318, 0.057, 0.38, 0.069, 0.011)
        p.box(black, xt - k * 0.161, 0.812, stepZ + a * stepDepth * 0.318, 0.076, 0.249, 0.089, 0.012)
      }
    }
    for (let j = -5; j <= 5; j++) {
      p.box(metal, xt, frontR * 0.75 + 0.099, stepZ + j * stepDepth * 0.073, 0.164, 0.008, 0.013)
      if (heavy)
        p.box(
          dark,
          xt - k * 0.061,
          frontR * 1.439 + 0.006,
          stepZ + j * stepDepth * 0.071,
          0.218,
          0.009,
          0.018,
        )
    }
    p.box(dark, x, frontR * 2 + 0.122, frontZ, 0.076, 0.013, frontR * 0.668, 0.005)
    p.box(amber, x, frontR * 2 + 0.131, frontZ, 0.041, 0.007, frontR * 0.495)
    p.box(black, k * bodyW * 0.428, bottom * 0.848, back - 0.187, 0.071, 0.141, 0.114, 0.015)
    // Underside drive housings and axle bearings.
    p.cylinder(metal, k * 0.245, frontR, frontZ, 0.112, 0.094, 'x')
    p.cylinder(black, k * 0.258, frontR, frontZ, 0.081, 0.144, 'x')
    p.hose(
      black,
      [
        [k * 0.246, frontR + 0.084, frontZ],
        [k * 0.25, frontR + 0.19, frontZ + 0.084],
        [k * 0.188, frontR + 0.19, frontZ + 0.23],
        [k * 0.144, frontR + 0.214, frontZ + 0.366],
      ],
      0.017,
    )
    if (heavy) {
      const a = k * 0.501
      p.box(c, a, 0.808, -0.631, 0.218, 0.202, 0.604, 0.037)
      p.rod(dark, [a, 0.772, -0.914], [a, 0.604, frontZ], 0.058)
      p.cylinder(metal, a, 0.772, -0.914, 0.073, 0.239, 'x')
      p.box(black, k * (edge - 0.14), frontR * 2 + 0.143, frontZ, 0.164, 0.126, 0.186, 0.021)
      for (const t of pair)
        p.cylinder(
          white,
          k * (edge - 0.14) + t * 0.034,
          frontR * 2 + 0.151,
          frontZ - 0.101,
          0.028,
          0.031,
          'z',
        )
      p.box(amber, k * (edge - 0.14), frontR * 2 + 0.209, frontZ, 0.118, 0.029, 0.079, 0.008)
      p.box(black, k * (edge - 0.082), 0.863, rearZ, 0.137, 0.124, 0.742, 0.021)
    }
  }
  ballast(p, bodyW * (metro ? 0.938 : 0.615), bottom, back, c)
  const tail = rearLights(frame, bodyW, back, top - 0.19)
  let engine = () => {}
  if (heavy) engine = diesel(p, frame, spec, bottom, top, atlas)
  if (metro) {
    // Compact twin castor model with a split pack and charge lead.
    const z = back - 0.275
    p.box(dark, 0, top + 0.049, z, 0.682, 0.094, 0.241, 0.033)
    p.box(c, 0, top + 0.101, z, 0.577, 0.061, 0.209, 0.023)
    for (const k of pair) {
      p.box(black, k * 0.144, top + 0.134, z, 0.189, 0.013, 0.124, 0.006)
      for (let j = -2; j <= 2; j++) p.box(metal, k * 0.144 + j * 0.034, top + 0.141, z, 0.016, 0.009, 0.095)
      p.hose(
        black,
        [
          [k * 0.316, top + 0.012, z - 0.109],
          [k * 0.316, top + 0.082, z - 0.089],
          [k * 0.316, top + 0.086, z + 0.074],
          [k * 0.316, top + 0.019, z + 0.093],
        ],
        0.012,
      )
    }
    chargePort(p, -0.381, bottom * 0.551, back - 0.383, -1)
    p.box(c, -0.321, bottom * 0.559, back - 0.311, 0.14, 0.292, 0.149, 0.024)
  } else if (mode === 'axis') {
    const z = coverZ + 0.194
    hood(p, c, 0, 0.908, [
      [coverZ, top],
      [coverZ, top + 0.163],
      [z + 0.159, top + 0.141],
      [z + 0.267, top + 0.057],
      [z + 0.267, top],
    ])
    p.box(black, 0, top + 0.152, z, 0.583, 0.043, 0.203, 0.015, 0.058)
    for (let j = -5; j <= 5; j++) p.box(dark, j * 0.047, top + 0.174, z, 0.018, 0.012, 0.162, 0.005, 0.058)
    for (const k of pair) {
      p.box(black, k * 0.368, top + 0.146, z, 0.056, 0.035, 0.252, 0.007)
      p.cylinder(bright, k * 0.368, top + 0.173, z, 0.019, 0.019, 'y', 6)
    }
    chargePort(p, -0.452, top + 0.081, z, -1)
  }
  return (s) => {
    tail(s)
    engine(s)
  }
}
