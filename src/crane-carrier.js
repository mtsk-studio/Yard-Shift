import { chrome, steel, light, ink, black, orange, sides } from './kit.js'
import { panels } from './crane-steel.js'

const { PI, sin, cos } = Math
const gun = 0x384750,
  slate = 0x26333c,
  pale = 0xc6d0d2,
  oxide = 0xc25525

export function trackGear(k, track, paint) {
  const { shaft, box, nut, flange } = k
  for (const a of sides) {
    const x = a * 5.2
    box(track, ink, x, 1.615, 0, 2.046, 2.04, 13.48)
    for (let i = -6; i <= 6; i++) {
      const z = i * 0.958
      shaft(track, black, x, 0.746, z, 0.921, 2.445)
      shaft(track, steel, x + a * 1.255, 0.746, z, 0.802, 0.111)
      shaft(track, slate, x + a * 1.34, 0.746, z, 0.493, 0.073)
      shaft(track, chrome, x + a * 1.41, 0.746, z, 0.296, 0.106, 'x', true)
      if (i % 2 === 0) {
        shaft(track, black, x, 2.598, z, 0.71, 2.31)
        shaft(track, chrome, x + a * 1.202, 2.598, z, 0.358, 0.119)
      }
      box(track, steel, x + a * 1.062, 1.697, z, 0.093, 1.176, 0.873)
      box(track, gun, x + a * 1.147, 1.692, z, 0.096, 0.798, 0.683)
      for (const sign of sides)
        shaft(track, chrome, x + a * 1.213, 1.752, z + sign * 0.244, 0.107, 0.079, 'x', true)
    }
    for (const y of [1.175, 2.22]) box(track, slate, x + a * 1.011, y, 0, 0.431, 0.124, 11.83)
    for (const sign of sides) {
      const z = 7 * sign
      k.cyl(track, black, x, 1.615, z, 1.312, 2.465, 'x')
      k.cyl(track, steel, x + a * 1.234, 1.615, z, 1.177, 0.135, 'x')
      k.cyl(track, gun, x + a * 1.32, 1.615, z, 1.014, 0.067, 'x')
      for (let j = 0; j < 12; j++) {
        const angle = (j * PI) / 6
        box(
          track,
          ink,
          x + a * 1.367,
          1.615 + 0.801 * cos(angle),
          z + 0.801 * sin(angle),
          0.049,
          0.268,
          0.171,
          angle,
        )
        if (sign > 0)
          box(
            track,
            chrome,
            x + a * 1.233,
            1.615 + 1.31 * cos(angle),
            z + 1.31 * sin(angle),
            0.167,
            0.116,
            0.165,
            angle,
          )
      }
      flange(track, x + a * 1.386, 1.615, z, 0.574, a, 10)
      shaft(track, slate, x - a * 1.243, 1.615, z, 2.222, 0.108)
      flange(track, x - a * 1.318, 1.615, z, 0.456, -a, 8)
    }
    // Shoe centres follow a stadium of 14 m straights and two idler arcs.
    // Divide the loop by pitch so the hinge pins meet at both tangencies.
    const r = 1.462,
      straight = 14,
      loop = 2 * (straight + PI * r),
      pitch = loop / 88
    for (let i = 0; i < 88; i++) {
      const t = i * pitch
      let y, z, angle
      if (t < 14) {
        y = 1.615 - r
        z = t - 7
        angle = 0
      } else if (t < 14 + PI * r) {
        angle = (t - 14) / r
        y = 1.615 - r * cos(angle)
        z = 7 + r * sin(angle)
      } else if (t < 28 + PI * r) {
        angle = PI
        y = 1.615 + r
        z = 21 + PI * r - t
      } else {
        angle = PI + (t - 28 - PI * r) / r
        y = 1.615 - r * cos(angle)
        z = -7 + r * sin(angle)
      }
      box(track, steel, x, y, z, 2.976, 0.204, pitch - 0.022, -angle)
      box(track, slate, x, y - 0.124 * cos(angle), z + 0.124 * sin(angle), 2.988, 0.054, 0.094, -angle)
      shaft(track, chrome, x + a * 1.491, y, z, 0.112, 0.044, 'x', true)
    }
    box(track, paint, 0, 1.916, a * 3.79, 8.44, 1.321, 2.064)
    for (const dy of [-0.609, 0.609]) box(track, gun, 0, 1.916 + dy, a * 4.838, 6.873, 0.094, 0.079)
    for (let j = -2; j <= 2; j++) {
      box(track, slate, j * 0.951, 1.916, a * 4.826, 0.084, 0.948, 0.098)
      for (const h of [-0.331, 0.331])
        shaft(track, chrome, j * 0.951, 1.916 + h, a * 4.907, 0.129, 0.081, 'z', true)
    }
    for (const j of sides) {
      box(track, slate, j * 2.76, 1.956, a * 4.843, 0.341, 0.979, 0.084)
      for (const y of [1.647, 2.245]) nut(track, j * 2.76, y, a * 4.889, 'z', a, 0.144)
    }
  }
}

export function machineryDeck(k, g, paint) {
  const { box, shaft, flange, tube, nut, walk } = k
  const metal = panels(g, 'Bevelled power units, boom trunnions and stacked ballast')
  const { stamp } = metal
  stamp(
    gun,
    0,
    9.665,
    [
      [-5.562, 4.079],
      [-6.057, 4.795],
      [-6.057, 5.018],
      [7.823, 5.018],
      [7.823, 4.079],
    ],
    0.037,
  )
  box(g, paint, 0, 5.046, 0.939, 10.158, 0.162, 14.099)
  box(g, slate, 0, 4.756, 9.831, 12.993, 0.955, 5.507)
  for (const a of sides) {
    const x = a * 4.16
    // Keyed slab packs with stepped shoulders, retaining straps and end stops.
    for (let j = 0; j < 10; j++) {
      const y = 5.235 + j * 0.592,
        c = j === 9 ? paint : j % 2 ? 0x495964 : 0x46555e
      stamp(
        c,
        x,
        4.267,
        [
          [7.284, y + 0.064],
          [7.47, y + 0.007],
          [12.077, y + 0.007],
          [12.254, y + 0.154],
          [12.254, y + 0.402],
          [11.998, y + 0.539],
          [7.513, y + 0.539],
          [7.284, y + 0.398],
        ],
        0.014,
      )
      for (const sign of sides) {
        box(g, slate, x + sign * 1.259, y + 0.293, 12.267, 0.438, 0.166, 0.056)
        box(g, black, x + sign * 1.259, y + 0.313, 12.301, 0.275, 0.081, 0.026)
        box(g, ink, x + a * 2.144, y + 0.266, 9.663 + sign * 1.182, 0.046, 0.181, 0.57)
        box(g, chrome, x + a * 2.176, y + 0.308, 9.663 + sign * 1.182, 0.034, 0.056, 0.253)
      }
      box(g, pale, x, y + 0.26, 12.266, 1.239, 0.092, 0.027)
    }
    for (const s of sides) {
      box(g, slate, x + s * 1.801, 8.216, 12.373, 0.232, 6.258, 0.196)
      box(g, ink, x + a * 2.255, 8.173, 9.747 + s * 1.964, 0.219, 6.16, 0.242)
      box(g, paint, x + s * 1.801, 11.222, 11.887, 0.348, 0.206, 1.28)
      for (let j = 0; j < 4; j++) nut(g, x + s * 1.801, 5.83 + j * 1.59, 12.482, 'z', 1, 0.124)
    }
    box(g, paint, x, 4.791, 12.608, 4.657, 0.77, 0.106)
    for (let j = 0; j < 10; j++)
      box(g, black, x + (j - 4.5) * 0.422, 4.787, 12.672, 0.209, 0.749, 0.037, 0, 0, -0.391)
    for (let j = 0; j < 2; j++)
      box(g, j ? oxide : light, x + a * 1.971, 4.529 + j * 0.376, 12.739, 0.425, 0.193, 0.13)
    // Clipped corner engine fairings, grilles, maintenance doors and exhaust.
    const u = a * 3.685
    stamp(
      paint,
      u,
      1.975,
      [
        [-1.379, 5.146],
        [-1.379, 6.214],
        [-0.827, 6.857],
        [0.212, 7.111],
        [5.41, 7.111],
        [6.103, 6.679],
        [6.103, 5.146],
      ],
      0.062,
    )
    box(g, slate, u, 7.18, 2.724, 1.706, 0.115, 4.775)
    for (let j = 0; j < 23; j++) box(g, steel, u, 7.269, 0.593 + j * 0.193, 1.498, 0.071, 0.078, 0.21)
    for (let j = 0; j < 3; j++) {
      const z = 0.46 + j * 1.96
      box(g, gun, a * 4.749, 6.078, z, 0.077, 1.324, 1.827)
      for (let l = 0; l < 8; l++)
        box(g, slate, a * 4.806, 5.57 + l * 0.144, z, 0.109, 0.074, 1.642, 0, 0, a * 0.3)
      for (const s of sides) nut(g, a * 4.788, 6.65, z + s * 0.75, 'x', a, 0.059)
    }
    shaft(g, black, u, 7.57, 5.578, 0.354, 1.207, 'y')
    shaft(g, chrome, u, 8.157, 5.578, 0.429, 0.109, 'y')
    for (const yy of [7.32, 7.86]) shaft(g, steel, u, yy, 5.578, 0.413, 0.086, 'y')
    walk(g, 5.577 * a, 5.177, -3.366, 6.844, 1.179, a, paint)
    // Recessed bolt strip along the turntable underframe.
    box(g, paint, 4.836 * a, 4.589, 0.77, 0.086, 0.629, 12.335)
    for (let j = 0; j < 14; j++) {
      box(g, slate, 4.904 * a, 4.574, -4.942 + j * 0.875, 0.099, 0.516, 0.116)
      shaft(g, chrome, 4.978 * a, 4.693, -4.942 + j * 0.875, 0.079, 0.059, 'x', true)
    }
    // A-frame hinge, mast pendants and boom root cheeks.
    for (const s of sides) {
      tube(g, paint, [a * 2.02, 5.13, s * 2.49], [a * 1.61, 21, 7.7], 0.505)
      shaft(g, steel, a * 2.085, 5.54, s * 2.49, 0.769, 0.274)
    }
    tube(g, steel, [a * 1.61, 21, 7.7], [a * 4.5, 10, 11.43], 0.176)
    stamp(
      paint,
      2.072 * a,
      0.248,
      [
        [-3.638, 5.1],
        [-2.992, 5.99],
        [-2.603, 6.217],
        [-2.164, 6.151],
        [-1.186, 5.107],
      ],
      0.04,
    )
    flange(g, 2.244 * a, 5.5, -2.5, 0.504, a)
    flange(g, 1.883 * a, 21, 7.7, 0.599, a)
    // The rotating deck clears the fixed tracks at every slew angle.
    walk(g, a * 5.851, 5.189, -6.429, -3.389, 0.793, a, paint)
    for (let i = 0; i < 4; i++) {
      const z = -6.496 - i * 0.208
      box(g, steel, a * 5.848, 5.029 - i * 0.357, z, 0.782, 0.114, 0.263)
      for (let j = -1; j <= 1; j++)
        box(g, chrome, a * 5.848, 5.094 - i * 0.357, z + j * 0.068, 0.74, 0.021, 0.025)
    }
    for (const sign of sides) {
      const fx = a * 5.848 + sign * 0.365
      tube(g, ink, [fx, 5.068, -6.349], [fx, 3.925, -7.111], 0.093)
      tube(g, paint, [fx, 6.269, -6.401], [fx, 5.088, -7.109], 0.053)
      tube(g, paint, [fx, 5.088, -7.109], [fx, 3.949, -7.109], 0.053)
      tube(g, steel, [fx, 3.937, -7.101], [a * 4.795, 4.386, -5.71], 0.091)
    }
    // Twin bearing plinths flank the hoist drum.
    box(g, slate, a * 1.924, 5.986, 4.1, 0.228, 1.736, 1.167)
    shaft(g, steel, a * 1.931, 6.82, 4.1, 0.639, 0.286)
    nut(g, a * 2.111, 6.82, 4.1, 'x', a, 0.273)
    // Headlamps and recovery eyes on the front crossmember.
    box(g, black, a * 3.624, 4.813, -6.11, 1.502, 0.385, 0.119)
    for (let i = 0; i < 5; i++)
      box(g, i < 4 ? ivoryLens : orange, a * (3.113 + 0.26 * i), 4.813, -6.179, 0.173, 0.206, 0.054)
    for (const h of [4.331, 4.689]) nut(g, 2.67 * a, h, -5.997, 'z', -1, 0.123)
  }
  box(g, ink, 0, 4.817, -6.124, 3.062, 0.353, 0.11)
  for (let i = 0; i < 12; i++)
    box(g, chrome, (i - 5.5) * 0.236, 4.817, -6.189, 0.055, 0.277, 0.047, 0, 0, -0.31)
  // Flush service hatches, latch recesses, grating and lifting eyes.
  for (let j = 0; j < 2; j++) {
    const x = 2.58 + 1.641 * j
    box(g, gun, x, 5.131, -4.553, 1.557, 0.046, 2.623)
    box(g, paint, x, 5.159, -4.553, 1.494, 0.032, 2.561)
    for (const a of sides) {
      box(g, steel, x - 0.651, 5.196, -4.553 + 0.793 * a, 0.171, 0.064, 0.286)
      box(g, ink, x + 0.493, 5.179, -4.553 + 0.793 * a, 0.227, 0.026, 0.142)
      box(g, chrome, x + 0.493, 5.201, -4.553 + 0.793 * a, 0.119, 0.021, 0.035)
    }
    if (j === 1)
      for (let i = 0; i < 12; i++) box(g, slate, x, 5.183, -5.072 + 0.094 * i, 0.645, 0.03, 0.056, 0.236)
  }
  for (const a of sides) {
    box(g, paint, a * 2.22, 5.248, -5.798, 0.118, 0.245, 0.513)
    shaft(g, paint, a * 2.22, 5.36, -5.798, 0.411, 0.117)
    shaft(g, gun, a * 2.22, 5.36, -5.798, 0.21, 0.122)
  }
  // Cab and service platform support brackets.
  box(g, steel, -4.456, 5.101, -4.932, 2.153, 0.159, 2.978)
  for (let i = 0; i < 7; i++) {
    const t = i / 7
    tube(
      g,
      paint,
      [-2.02 + 0.41 * t, 5.13 + 15.87 * t, 2.49 + 5.21 * t],
      [2.02 - 0.41 * t, 5.13 + 15.87 * t, 2.49 + 5.21 * t],
      0.185,
    )
  }
  metal.finish()
}
const ivoryLens = 0xf3f3e5
