import { fittings, slate, zinc, brass } from './crane-detail.js'
import { black, charcoal, tire, steel, bright, red, gold, white, sides, half } from './heavy-parts.js'

import { legAssembly } from './mechanics.js'
export function detailCarrier(m, g, w, d, deck) {
  const p = g.root,
    c = m.paint,
    { drum, axle, box, line, panel, round, decal, beacon, vents } = g
  const { ring, bolts, light, tread, hose, cooler, locker, rail } = fittings(g)
  const spider = m.id === 'mantis',
    rt = m.id === 'summit',
    truck = m.id === 'meridian',
    crawler = ['brutus', 'tundra'].includes(m.id)
  const tailHeight = deck - (rt ? 0.34 : 0)
  const rear = d / 2,
    front = -rear
  // Turntable bearing, perimeter teeth, retainer plates and grease points
  const radius = spider ? 0.658 : 1.148
  ring(p, deck + 0.155, radius * 0.941, spider ? 16 : 28, zinc, 0.029)
  for (let i = 0; i < 54; i++) {
    const a = (i * Math.PI) / 27
    box(
      p,
      slate,
      Math.cos(a) * radius * 1.029,
      deck + 0.039,
      -Math.sin(a) * radius * 1.029,
      0.069,
      0.098,
      radius * 0.06,
      [0, a, 0],
      1,
    )
  }
  for (const k of sides) {
    if (crawler || spider) {
      const h = spider ? 0.55 : 1.25,
        a = spider ? 0.881 : m.width * 0.5 + 0.017,
        run = spider ? 2.47 : m.length - h
      box(p, black, k * a, h * 0.635, 0, 0.064, h * 0.107, run * 0.82)
      // Roller retainers and the exposed return roller mounts.
      const count = Math.ceil(run / (0.67 * h))
      for (let t = 1; t < count; t++) {
        const z = run * (t / count - 0.5)
        bolts(p, k * (a + (spider ? 0.049 : 0.017)), 0.36 * h, z, 0.122 * h, 6, h * 0.014)
        axle(p, c, k * (a + (spider ? 0.088 : 0.059)), 0.36 * h, z, 0.074 * h, 0.029)
        axle(p, bright, k * (a + (spider ? 0.101 : 0.073)), 0.36 * h, z, 0.031 * h, 0.029, 1, 6)
      }
      for (let t = 0; t < 4; t++) {
        const z = run * (t / 4 - 0.373)
        axle(p, slate, k * (a - 0.059), 0.792 * h, z, 0.133 * h, 0.097, 1)
        axle(p, steel, k * (a + 0.004), 0.792 * h, z, 0.083 * h, 0.033, 1)
        axle(p, black, k * (a + 0.023), 0.792 * h, z, 0.044 * h, 0.024, 1, 6)
      }
      for (let i = 0; i <= 6; i++) {
        const z = run * (i / 6 - 0.5) * 0.81
        box(p, c, a * k, h * 0.638, z, 0.075, h * 0.088, run * 0.116)
        for (const side of sides)
          axle(p, zinc, (a + 0.047) * k, h * 0.639, z + side * 0.046 * run, 0.019 * h, 0.03, 1, 6)
      }
      for (const j of sides) {
        const z = run * 0.5 * j
        axle(p, c, k * (a + 0.055), h * 0.5, z, 0.134 * h, 0.075)
        bolts(p, k * (a + 0.1), h * 0.5, z, 0.091 * h, 6, 0.012 * h)
        axle(p, steel, k * (a + 0.105), h * 0.5, z, 0.049 * h, 0.032, 1, 8)
        if (!spider) {
          // Rotary couplings and guards on hydraulic track drives
          drum(p, black, k * 1.387, 1.341, z * 0.69, 0.217, 0.346)
          drum(p, c, k * 1.387, 1.511, z * 0.69, 0.18, 0.063)
          for (let t = 0; t < 2; t++)
            hose(
              p,
              [
                [k * 0.702, deck - 0.173 + t * 0.073, j * 0.554],
                [k * 0.946, deck - 0.214 + t * 0.073, j * 1.45],
                [k * 1.282, 1.551 + t * 0.073, z * 0.69],
                [k * 1.387, 1.503, z * 0.69 + t * 0.073],
              ],
              0.031,
            )
        }
      }
      if (!spider) {
        tread(p, k * 1.642, 1.469, 0, 0.444, 2.729)
        for (let j = 0; j < 3; j++) tread(p, k * 1.681, 1.369 - 0.263 * j, -rear - 0.163, 0.56, 0.274)
        for (const j of sides)
          line(
            p,
            slate,
            [k * 1.681 + 0.204 * j, 0.747, -rear - 0.163],
            [k * 1.681 + 0.204 * j, 1.398, -rear - 0.163],
            0.046,
            0.047,
          )
      }
    } else {
      const r = rt ? 0.775 : 0.588
      const wheelPos = rt ? [-1.88, 1.88] : truck ? [-3.62, 1.67, 3.18] : [-3.22, -1.57, 1.64, 3.25]
      for (const z of wheelPos) {
        // Rolled steel mudguard lips, tread blocks and inspection plugs.
        for (let t = 0; t < 6; t++) {
          const arc = (i) => [
            k * (w * 0.5 + 0.009),
            r + Math.sin(0.584 + 0.33 * i) * (r + 0.068),
            z + Math.cos(0.584 + 0.33 * i) * (r + 0.068),
          ]
          line(p, slate, arc(t), arc(t + 1), 0.083, 0.061)
          const v = arc(t + 0.5)
          axle(p, zinc, v[0] + k * 0.049, v[1], v[2], 0.016, 0.023, 1, 6)
        }
        for (let i = 0; i < 11; i++) {
          const a = (i * 2 * Math.PI) / 11
          axle(
            p,
            black,
            k * (w * 0.5 + 0.026),
            r + r * 0.47 * Math.cos(a),
            z + r * 0.47 * Math.sin(a),
            0.031,
            0.019,
            1,
            8,
          )
          box(
            p,
            0x35383a,
            k * (w * 0.5 - 0.007),
            r + r * 0.866 * Math.cos(a),
            z + r * 0.866 * Math.sin(a),
            0.026,
            r * 0.16,
            0.109,
            [a, 0, 0.19],
            2,
          )
        }
        for (const j of sides)
          line(
            p,
            charcoal,
            [k * (w * 0.5 - 0.389), r * 2.153, z + r * 0.732 * j],
            [k * (w * 0.5 - 0.132), deck - 0.292, z + r * 0.676 * j],
            0.029,
            0.052,
          )

        // Spring stacks, mudguards, steering rams and axle caps
        for (let i = 0; i < 4; i++)
          box(
            p,
            steel,
            k * (w * 0.5 - 0.546),
            r + 0.204 + 0.031 * i,
            z,
            0.13,
            0.024,
            0.895 + i * 0.123,
            [],
            1,
          )
        for (const j of sides) {
          line(
            p,
            slate,
            [k * (w * 0.5 - 0.374), r * 1.32, z + j * 0.183],
            [k * (w * 0.5 - 0.384), deck - 0.29, z + j * 0.43],
            0.062,
          )
          box(p, gold, k * (w * 0.5 + 0.043), r * 2 + 0.086, z + j * 0.466, 0.028, 0.061, 0.118)
        }
        box(
          p,
          tire,
          k * (w * 0.5 - 0.244),
          r * 1.442,
          z + r * 1.096,
          0.471,
          r * 1.07,
          0.052,
          [0.051, 0, 0],
          2,
        )
        box(p, steel, k * (w * 0.5 - 0.244), r * 0.942, z + r * 1.126, 0.451, 0.043, 0.042, [], 1)
        axle(p, steel, k * (w * 0.5 + 0.122), r, z, r * 0.16, 0.052, 1, 8)
        bolts(p, k * (w * 0.5 + 0.151), r, z, r * 0.105, 5, 0.013)
      }
      for (let j = 0; j < 3; j++) {
        const y = deck - 0.46 - 0.25 * j
        for (let n = 0; n < 6; n++)
          box(p, black, k * (w * 0.5 - 0.032), y + 0.035, 0.042 + 0.102 * n, 0.176, 0.017, 0.047)
      }
      for (const j of sides)
        line(
          p,
          charcoal,
          [k * (w * 0.5 - 0.047), deck - 0.974, 0.3 + j * 0.325],
          [k * (w * 0.5 - 0.047), deck - 0.23, 0.3 + j * 0.325],
          0.023,
        )
      tread(p, k * (w * 0.5 - 0.171), deck + 0.012, -0.32, 0.312, 2.585)
      const end = rear - 0.84
      for (const j of sides)
        box(p, steel, k * (w * 0.5 - 0.023), tailHeight + 0.071, end + 0.659 * j, 0.061, 0.488, 0.032, [], 1)
      for (let i = 0; i < 4; i++)
        box(
          p,
          i === 0 ? white : i === 3 ? gold : red,
          k * (w * 0.5 - 0.427 + i * 0.079),
          deck - 0.39,
          rear + 0.036,
          0.065,
          0.112,
          0.027,
        )
      line(
        p,
        black,
        [k * (w * 0.5 - 0.148), tailHeight + 0.268, end - 0.48],
        [k * (w * 0.5 - 0.148), tailHeight + 0.371, end + 0.48],
        0.038,
      )
      drum(p, black, k * (w * 0.5 - 0.227), tailHeight + 0.39, end + 0.518, 0.087, 0.054)
      if (!rt) {
        // Road carrier towing pins and marker lamps
        box(p, black, k * 1.067, 0.553, front - 0.035, 0.249, 0.172, 0.074)
        drum(p, steel, k * 1.067, 0.559, front - 0.086, 0.044, 0.171, [], 1)
        for (let i = 0; i < 3; i++)
          drum(
            p,
            i === 2 ? gold : bright,
            k * (0.91 + i * 0.091),
            1.152,
            front - 0.059,
            0.048,
            0.039,
            [half, 0, 0],
            1,
          )
        for (let j = 0; j < 3; j++) tread(p, k * 1.278, 0.558 + j * 0.223, front + 0.546, 0.227, 0.581)
        hose(
          p,
          [
            [1.22 * k, 1.51, front + 0.175],
            [k * 1.336, 1.599, front + 0.17],
            [1.337 * k, 1.991, front + 0.176],
            [1.214 * k, 2.04, front + 0.176],
          ],
          0.021,
          steel,
        )
        box(p, truck ? white : c, k * 0.832, 1.555, front - 0.043, 0.57, 0.092, 0.071)
      }
    }
    if (!crawler)
      for (const j of sides) {
        let p = legAssembly(m, g, k)
        const shoe = legAssembly(m, g, k, 'shoe')
        const x = k * (m.width * 0.5 - 0.32),
          z = j * (spider ? 2.25 : rt ? 2.89 : 3.43),
          h = spider ? 0.694 : rt ? 1.06 : 1.425

        // Jack pressure lines, swivelling pads and laminated timber mats
        for (const b of sides) {
          box(shoe, 0x937757, x, 0.137, z + b * 0.216, 0.684, 0.019, 0.198)
          box(shoe, black, x + b * 0.217, 0.075, z, 0.047, 0.14, 0.704)
          drum(shoe, zinc, x + b * 0.161, 0.247, z, 0.032, 0.029, [], 1, 6)
          axle(p, brass, x, h + 0.109 * b, z, 0.031, 0.339, 1, 6)
          hose(
            p,
            [
              [x + k * 0.155, h - 0.111, z],
              [x + k * 0.202, h - 0.075, z + 0.034 * b],
              [x + k * 0.202, h + 0.08, z + 0.034 * b],
              [x + k * 0.155, h + 0.111, z],
            ],
            0.012,
          )
        }
        drum(p, steel, x, h + 0.369, z, 0.101, 0.037, [], 1, 8)
        drum(p, gold, x, h + 0.406, z, 0.064, 0.041)
      }
  }
  // Individual undercarriage equipment
  if (m.id === 'atlas') {
    cooler(p, 0, deck + 0.372, rear - 0.816, 0.594)
    for (const k of sides) {
      locker(p, k, w / 2 - 0.052, 1.044, -0.491, 0.751, 0.877, c)
      box(p, charcoal, k * 1.117, 0.648, -0.491, 0.302, 0.142, 0.879)
      for (let i = 0; i < 3; i++) box(p, white, k * 1.319, 1.281, -0.874 + 0.187 * i, 0.016, 0.062, 0.112)
    }
    decal(p, 'AT 60', 0, 1.252, front - 0.074, 0.615, 0.15, Math.PI)
  } else if (rt) {
    for (const k of sides) {
      cooler(p, k * 0.555, tailHeight + 0.136, rear - 0.807, 0.37)
      locker(p, k, w * 0.5 - 0.049, 1.216, -0.535, 0.774, 0.844, c)
      light(p, k * 1.114, 1.941, front - 0.054)
      box(p, charcoal, k * 1.181, 0.597, front + 0.115, 0.242, 0.34, 0.396)
      drum(p, steel, k * 1.181, 0.638, front - 0.078, 0.089, 0.286, [], 1)
    }
    box(p, tire, 0, 1.746, front - 0.039, 1.528, 0.604, 0.096)
    for (let i = 0; i < 16; i++)
      box(p, steel, (i - 7.5) * 0.088, 1.746, front - 0.092, 0.021, 0.555, 0.033, [0, 0.212, 0], 1)
    decal(p, 'RT 38', 0, 1.74, front - 0.132, 0.712, 0.171, Math.PI)
  } else if (truck) {
    for (const k of sides) {
      // Long-range strapped aluminium diesel tanks and upright air stacks
      const x = k * 1.126,
        z = -1.337
      drum(p, zinc, x, 0.866, z, 0.292, 1.537, [half, 0, 0], 1, 24)
      for (const j of sides) drum(p, black, x, 0.866, z + j * 0.521, 0.304, 0.059, [half, 0, 0], 2)
      drum(p, black, x + k * 0.161, 1.122, z - 0.109, 0.075, 0.064)
      drum(p, steel, k * 1.277, 2.142, -3.289, 0.093, 1.882, [], 1)
      drum(p, black, k * 1.277, 3.087, -3.289, 0.073, 0.029)
      drum(p, slate, k * 1.277, 2.081, -3.289, 0.136, 0.877, [], 1)
      for (let j = 0; j < 6; j++) drum(p, zinc, k * 1.277, 1.798 + 0.104 * j, -3.289, 0.14, 0.032, [], 1)
    }
    decal(p, 'TC 30', 0, 1.265, front - 0.073, 0.823, 0.16, Math.PI)
  } else if (spider) {
    for (const k of sides) {
      box(p, charcoal, k * 0.409, 0.626, 1.551, 0.538, 0.467, 0.303)
      locker(p, k, 0.78, 0.596, 0.139, 0.316, 0.83, c)
      for (let i = 0; i < 4; i++) {
        drum(p, steel, k * (0.201 + 0.116 * i), 0.814, 1.552, 0.032, 0.149, [], 1)
        drum(p, i === 0 ? red : gold, k * (0.201 + 0.116 * i), 0.878, 1.552, 0.048, 0.062)
      }
    }
    decal(p, 'STABILIZERS', 0, 0.688, 1.72, 0.604, 0.141, 0)
  } else if (m.id === 'brutus') {
    for (const k of sides) {
      for (let j = 0; j < 3; j++)
        round(p, j === 0 ? black : slate, 0, 0.796 + j * 0.221, k * 2.54, 2.577, 0.203, 0.682, 0.038)
      for (const b of sides) {
        box(p, c, b * 1.112, 1.073, k * 2.547, 0.131, 0.832, 0.74)
        axle(p, steel, b * 1.107, 1.491, k * 2.533, 0.117, 0.167, 1)
      }
      light(p, k * 0.754, 1.468, -2.68)
    }
  } else {
    for (const k of sides) {
      box(p, charcoal, 0, 1.022, k * 2.393, 2.42, 0.881, 0.335)
      for (let j = 0; j < 8; j++) box(p, c, (j - 3.5) * 0.301, 1.036, k * 2.562, 0.217, 0.738, 0.073)
      tread(p, 0, 1.507, k * 2.361, 2.63, 0.352)
      for (const side of sides) drum(p, zinc, side * 1.098, 1.552, k * 2.351, 0.092, 0.146, [], 1, 8)
    }
  }
}

export function machineryHouse(m, g, p, w, d, wt) {
  const { box, round, drum, axle, line, panel, decal, vents, ladder, beacon } = g
  const { bolts, hose, locker, tread, rail, cooler, light } = fittings(g)
  const c = m.paint,
    spider = m.id === 'mantis',
    luff = m.id === 'kestrel',
    brutus = m.id === 'brutus'
  const edge = spider ? 1.125 : 1.492,
    inner = spider ? 0.745 : 0.961,
    right = (edge + inner) / 2,
    length = spider ? 1.712 : luff ? 3.888 : 3.08,
    center = spider ? 0.023 : luff ? 0.723 : 0.234
  const housing = luff ? white : m.id === 'tundra' ? slate : c
  round(p, housing, right, -0.25, center, edge - inner, 0.995, length, 0.099)
  const grille = spider ? 0.397 : luff ? 1.211 : 0.615,
    open = spider ? 0.546 : luff ? 1.881 : 1.52
  vents(p, 1, edge, -0.221, grille, 0.635, open, 12)
  for (const k of sides) {
    box(p, housing, edge + 0.054, -0.221, grille + (open * 0.5 + 0.024) * k, 0.047, 0.712, 0.061)
    box(p, housing, edge + 0.054, -0.221 + 0.338 * k, grille, 0.047, 0.043, open)
    for (const j of sides)
      axle(p, zinc, edge + 0.084, -0.22 + j * 0.298, grille + (open * 0.5 + 0.024) * k, 0.017, 0.018, 1, 6)
  }
  for (let i = -2; i <= 2; i++)
    box(p, black, edge + 0.062, -0.221, grille + open * 0.156 * i, 0.027, 0.635, 0.021)
  const door = spider ? -0.416 : -0.714
  locker(p, 1, edge, -0.22, door, 0.703, spider ? 0.695 : 1.021, housing)
  decal(
    p,
    luff ? 'ISOLATE' : spider ? '8 • SP' : 'KEEP CLEAR',
    edge + 0.056,
    -0.317,
    door,
    0.466,
    0.119,
    half,
    '#131618',
    '#f7b631',
  )
  const left = spider ? 1.041 : 1.288
  const auxZ = spider ? 0.542 : luff ? 1.378 : 1.139,
    auxD = spider ? 0.57 : luff ? 2.038 : 1.527
  round(p, charcoal, -(left + 0.5) / 2, -0.18, auxZ, left - 0.5, 0.993, auxD, 0.071)
  vents(p, -1, left, -0.157, auxZ, 0.579, auxD * 0.795)
  for (const k of sides) {
    box(p, slate, -left - 0.055, -0.157, auxZ + 0.372 * auxD * k, 0.027, 0.586, 0.036)
    box(p, steel, -left - 0.052, -0.157 + 0.306 * k, auxZ, 0.033, 0.031, 0.826 * auxD, [], 1)
  }
  box(p, slate, -(left + 0.5) / 2, 0.327, auxZ, left - 0.6, 0.047, auxD * 0.87)
  drum(p, black, -left + 0.221, 0.389, auxZ - 0.23 * auxD, 0.083, 0.082)
  for (let i = 0; i < 5; i++) box(p, black, -left + 0.341, 0.357, auxZ + 0.067 * i, 0.337, 0.024, 0.029)
  if (!luff) {
    cooler(p, right, 0.241, spider ? -0.356 : -0.632, spider ? 0.258 : 0.245)
    const x = right + 0.087,
      z = spider ? 0.632 : 1.291
    drum(p, black, x, 0.539, z, 0.088, 0.592, [], 1)
    drum(p, zinc, x, 0.493, z, 0.131, 0.377, [], 1)
    for (const dy of [0.339, 0.649]) drum(p, black, x, dy, z, 0.138, 0.032)
    hose(
      p,
      [
        [x, 0.744, z],
        [x, 0.874, z],
        [x, 0.935, z + 0.089],
        [x, 0.954, z + 0.213],
      ],
      0.067,
      steel,
      6,
    )
    drum(p, black, x, 0.955, z + 0.216, 0.059, 0.019, [half, 0, 0])
    for (const k of sides) {
      line(p, slate, [x + k * 0.178, 0.247, z - 0.155], [x + k * 0.178, 0.709, z - 0.155], 0.018)
      line(p, slate, [x + k * 0.178, 0.709, z - 0.155], [x + k * 0.178, 0.709, z + 0.131], 0.018)
    }
    if (!spider) {
      drum(p, black, right, 0.405, 0.358, 0.147, 0.28)
      drum(p, steel, right, 0.579, 0.358, 0.176, 0.079, [], 1)
      drum(p, black, right, 0.628, 0.358, 0.146, 0.034)
      hose(
        p,
        [
          [right, 0.511, 0.358],
          [right + 0.201, 0.456, 0.358],
          [right + 0.199, 0.214, 0.048],
        ],
        0.051,
      )
    }
  } else {
    cooler(p, right, 0.248, -0.337, 0.351)
    cooler(p, right, 0.248, 0.517, 0.351)
    locker(p, 1, edge, -0.219, 2.393, 0.699, 0.405, c)
    box(p, red, edge + 0.072, -0.219, 2.393, 0.087, 0.206, 0.149)
  }
  // Operator access landing, cab mount, gated service walk and ballast shoes

  // Valve banks tucked behind the cab. Hydraulic lines meet a central manifold.
  if (!luff) {
    const x = -left + 0.122,
      z = auxZ + auxD * 0.297
    box(p, black, x + 0.103, 0.479, z, 0.366, 0.271, 0.193)
    for (let j = 0; j < 4; j++) {
      const u = x - 0.029 + j * 0.086
      box(p, steel, u, 0.494, z, 0.071, 0.288, 0.195, [], 1)
      drum(p, brass, u, 0.659, z, 0.03, 0.076, [], 1, 6)
      drum(p, black, u, 0.707, z, 0.023, 0.039)
      hose(
        p,
        [
          [u, 0.573, z - 0.081],
          [u, 0.599, z - 0.131],
          [u, 0.586, z - 0.19],
          [u, 0.359, z - 0.212],
        ],
        0.017,
        tire,
        6,
      )
    }
    if (!spider) {
      const z0 = auxZ - 0.309
      drum(p, slate, -left + 0.172, 0.514, z0, 0.101, 0.349)
      for (const y of [0.411, 0.623]) drum(p, steel, -left + 0.172, y, z0, 0.111, 0.036, [], 1)
      hose(
        p,
        [
          [-left + 0.172, 0.642, z0],
          [-left + 0.172, 0.714, z0 + 0.093],
          [-left + 0.172, 0.506, z - 0.327],
          [-left + 0.172, 0.382, z - 0.341],
        ],
        0.024,
      )
    }
  }
  const [cx, cy, cz] = m.cab
  const outside = cx - (spider ? 0.414 : 0.531)
  const floor = cy - m.pivot - 0.75 * 1.694
  box(p, black, cx, floor - 0.045, cz + 0.366, spider ? 0.868 : 1.084, 0.119, 0.832)
  for (const k of sides)
    line(p, slate, [cx + 0.36 * k, floor, cz + 0.476], [cx + 0.36 * k, -0.854, 0.632], 0.105, 0.116)
  const route = spider ? 0.606 : luff ? 2.895 : 1.645
  const out = luff ? -2.031 : spider ? -1.356 : -1.683
  tread(p, out + 0.133, -0.671, route * 0.5 + 0.223, luff ? 0.901 : 0.473, route, c)
  rail(
    p,
    [out - 0.068, -0.65, 0.354],
    [out - 0.068, -0.65, route + 0.213],
    spider ? 0.61 : 0.924,
    luff ? gold : steel,
  )
  for (let i = 0; i < 3; i++)
    line(
      p,
      slate,
      [out + 0.012, -0.735, 0.413 + i * route * 0.354],
      [-0.936, -0.862, 0.413 + i * route * 0.354],
      0.084,
      0.098,
    )
  if (luff) {
    tread(p, 0.064, -0.686, 3.126, 3.956, 0.472)
    for (const k of [1]) {
      tread(p, k * 1.711, -0.68, 1.364, 0.498, 3.357)
      rail(p, [k * 1.945, -0.655, -0.263], [k * 1.945, -0.655, 3.292])
      line(p, slate, [k * 1.879, -0.722, 3.088], [0.856 * k, -0.986, 2.409], 0.091, 0.095)
    }
    line(p, slate, [-1.879, -0.722, 3.088], [-0.856, -0.986, 2.409], 0.091, 0.095)
    line(p, c, [cx - 0.411, floor - 0.085, cz + 0.468], [-1.337, -0.935, -0.407], 0.179, 0.158)
  } else {
    tread(p, outside - 0.062, floor - 0.108, cz, 0.231, 1.326)
    for (const k of sides)
      line(
        p,
        slate,
        [outside - 0.053, floor - 0.153, cz + k * 0.516],
        [cx + 0.28, floor - 0.106, cz + k * 0.484],
        0.061,
        0.058,
      )
    hose(
      p,
      [
        [outside + 0.016, floor + 0.236, cz + 0.681],
        [outside - 0.105, floor + 0.321, cz + 0.681],
        [outside - 0.105, floor + 0.924, cz + 0.681],
        [outside + 0.013, floor + 1.02, cz + 0.681],
      ],
      0.017,
      steel,
    )
  }
  light(p, right, 0.13, center - length * 0.5 - 0.059, -1, spider ? 0.253 : 0.371)
  for (const k of sides) {
    const bx = k * (w * 0.5 + 0.077)
    for (let j = 0; j < 3; j++) {
      const y = -0.79 + (wt * (j + 0.5)) / 3
      box(p, black, bx, y, d - 0.442, 0.049, wt * 0.178, 0.486)
      box(p, slate, bx + k * 0.02, y, d - 0.442, 0.019, wt * 0.13, 0.427)
      for (const side of sides) axle(p, zinc, bx + k * 0.037, y, d - 0.442 + side * 0.168, 0.024, 0.032, 1, 6)
    }
    const z = d - 0.762
    box(p, charcoal, k * w * 0.329, wt - 0.812, z, 0.213, 0.125, 0.39)
    axle(p, steel, k * w * 0.329, wt - 0.728, z, 0.091, 0.176, 1)
    axle(p, black, k * w * 0.329, wt - 0.728, z, 0.048, 0.181)
    box(p, black, k * w * 0.364, -0.804 + wt * 0.448, d + 0.127, 0.167, wt * 0.702, 0.047)
    for (let j = 0; j < 4; j++)
      box(
        p,
        j % 2 ? white : red,
        k * w * 0.364,
        -0.801 + wt * (0.2 + 0.165 * j),
        d + 0.155,
        0.156,
        wt * 0.14,
        0.018,
      )
    bolts(p, k * 0.571, 0, 0, 0.114, 8, 0.019)
  }
  if (m.id === 'summit') {
    // Forward grille guard, heavy mirror arms and roof receiver
    for (const x of [0.981, 1.399]) line(p, black, [x, -0.668, -1.386], [x, 0.271, -1.386], 0.042)
    for (let i = 0; i < 4; i++)
      line(p, slate, [0.981, -0.526 + i * 0.146, -1.377], [1.393, -0.526 + i * 0.146, -1.377], 0.023)
    beacon(p, 1.362, 0.267, -1.114)
  } else if (brutus) {
    tread(p, 1.652, -0.671, 0.302, 0.489, 3.268)
    rail(p, [1.873, -0.649, -1.263], [1.873, -0.649, 1.781], 0.979)
    for (const k of sides)
      line(p, slate, [1.896, -0.731, 0.234 + k * 1.301], [1.082, -0.994, 0.234 + k * 1.301], 0.09, 0.071)
  } else if (m.id === 'tundra') {
    for (let i = 0; i < 5; i++)
      box(p, c, right - 0.274 + i * 0.137, -0.176, center - length * 0.5, 0.066, 0.612, 0.089, [0, 0, 0.106])
    decal(p, 'CT 50', right, -0.198, center - length * 0.5 - 0.063, 0.523, 0.158, Math.PI)
  } else if (spider) {
    box(p, charcoal, 1.149, -0.239, 0.009, 0.161, 0.564, 0.181)
    for (let i = 0; i < 3; i++) axle(p, [red, steel, gold][i], 1.244, -0.411 + i * 0.164, 0.009, 0.052, 0.121)
  }
}
