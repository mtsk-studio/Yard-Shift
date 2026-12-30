import { fittings, slate, zinc, brass, cord } from './crane-detail.js'
import { black, charcoal, tire, steel, bright, red, gold, white, sides, half } from './heavy-parts.js'
import { profiles } from './dynamics.js'
import { detailTruss } from './crane-detail-booms.js'

export function detailMast(m, g, h) {
  const { root: p, box, drum, axle, line, panel, decal, ladder } = g
  const { tread, rail, ring, locker, hose } = fittings(g),
    c = m.paint
  const vertex = m.id === 'vertex',
    luff = m.id === 'kestrel'
  const accent = vertex ? 0x326985 : luff ? charcoal : gold
  const n = Math.round(h / 1.45)
  // Column shoes, base plates, anchors and paired joining flanges
  for (const k of sides) {
    for (const j of sides) {
      const x = 0.81 * k,
        z = 0.81 * j
      box(p, c, x, 0.459, z, 0.541, 0.102, 0.542)
      box(p, slate, x, 0.568, z, 0.304, 0.138, 0.304)
      box(p, c, k * 1.507, 0.475, j * 1.507, 0.632, 0.088, 0.639)
      box(p, slate, k * 1.51, 0.834, j * 1.51, 0.169, 0.849, 0.689, [0.31 * j, 0, -0.31 * k])
      for (const a of sides)
        for (const b of sides) {
          for (const [r, dx] of [
            [0.81, 0.198],
            [1.507, 0.226],
          ]) {
            const X = k * r + dx * a,
              Z = j * r + dx * b
            drum(p, zinc, X, 0.563, Z, 0.052, 0.101, [], 1, 6)
            drum(p, black, X, 0.633, Z, 0.031, 0.074, [], 1, 8)
          }
        }
      for (let i = 0; i < n; i++) {
        const y = 0.42 + ((h - 0.42) * i) / n
        box(p, c, x, y + 0.112, z, 0.247, 0.036, 0.247)
        if (i % 2 === 0) {
          // Connector splice and possible tension retainer
          for (const u of sides) {
            box(p, accent, x, y + 0.111 * u, z, 0.323, 0.044, 0.323)
            for (const v of sides) drum(p, zinc, x + u * 0.128, y, z + v * 0.128, 0.026, 0.317, [], 1, 6)
          }
          box(p, c, x, y + 0.276, z, 0.202, 0.241, 0.209)
        }
        axle(p, steel, x + 0.129 * k, y + 0.024, z, 0.049, 0.049, 1, 6)
      }
      box(p, accent, x, h - 0.381, z, 0.289, 0.71, 0.285)
      line(p, slate, [x, h - 1.326, z], [k * 1.311, h - 0.166, j * 1.305], 0.093, 0.093)
    }
    // Incoming power riser clipped to the tower
    line(p, tire, [0.667 + 0.029 * k, 0.426, 0.66], [0.667 + 0.029 * k, h, 0.66], 0.024, 0, 2)
    for (let i = 0; i < n; i++) box(p, slate, 0.663, 0.451 + (i * (h - 0.44)) / n, 0.661, 0.146, 0.053, 0.098)
  }
  // Ladder safety cage and rest landings with a through opening
  for (let i = 1; i < h - 1; i++) {
    let a = [-0.337, i, 0.436]
    for (let t = 1; t <= 8; t++) {
      const v = (Math.PI * t) / 8,
        b = [-0.337 * Math.cos(v), i, 0.436 - 0.652 * Math.sin(v)]
      line(p, steel, a, b, 0.018, 0, 1)
      a = b
    }
  }
  for (let j = 1; j < 4; j++) {
    const x = -0.337 * Math.cos((j * Math.PI) / 4),
      z = 0.436 - 0.652 * Math.sin((j * Math.PI) / 4)
    line(p, steel, [x, 1, z], [x, Math.floor(h - 1), z], 0.015, 0, 1)
  }
  for (let i = 2; i < n; i += 3) {
    const y = 0.42 + ((h - 0.42) * i) / n
    tread(p, 0, y, -0.55, 1.57, 0.493)
    for (const k of sides) tread(p, k * 0.581, y, 0.239, 0.437, 1.065)
    rail(p, [-0.746, y, -0.741], [0.746, y, -0.741], 0.794, accent)
  }
  // Climbing ties and bolted knee plates on the cross bars.
  for (const k of sides)
    for (let i = 1; i < n; i++) {
      const y = 0.42 + ((h - 0.42) * i) / n
      for (const j of sides) {
        const x = k * 0.802,
          z = j * 0.802
        box(p, c, x, y, z, 0.289, 0.349, 0.21)
        for (const r of sides) {
          axle(p, zinc, k * 0.96, y + 0.109 * r, z, 0.029, 0.054, 1, 6)
          drum(p, zinc, x, y + 0.119 * r, j * 0.948, 0.031, 0.057, [half, 0, 0], 1, 6)
        }
      }
      line(p, steel, [0.787 * k, y, 0.792], [0.177 * k, y, 0.422], 0.036, 0.041, 1)
    }
  // Distribution panel with conduit and ground isolator
  box(p, charcoal, 1.024, 1.141, 0.462, 0.297, 1.183, 0.779)
  locker(p, 1, 1.173, 1.138, 0.46, 1.116, 0.701, white)
  axle(p, red, 1.24, 1.069, 0.425, 0.078, 0.069)
  decal(p, 'DANGER', 1.226, 1.217, 0.457, 0.36, 0.084, half, '#ffffff', '#bf3526')
  hose(
    p,
    [
      [1.057, 0.697, 0.66],
      [1.006, 0.473, 0.717],
      [0.914, 0.504, 0.899],
      [0.657, 1.193, 0.663],
    ],
    0.041,
  )
  // Slew foot guard, gear teeth, access motor housings
  ring(p, h + 0.422, 1.083, 28, zinc, 0.033)
  for (let i = 0; i < 56; i++) {
    const a = (i * Math.PI) / 28
    box(p, slate, 1.161 * Math.cos(a), h + 0.269, -1.161 * Math.sin(a), 0.107, 0.143, 0.06, [0, a, 0], 1)
  }
  for (const k of sides) {
    tread(p, k * 1.308, h - 0.135, 0, 0.639, 3.142, accent)
    // Railings below the rotating slab to clear the suspended cab.
    line(p, c, [k * 1.571, h - 0.213, -1.463], [k * 0.849, h - 0.83, -0.843], 0.092, 0.079)
    line(p, c, [k * 1.571, h - 0.213, 1.463], [k * 0.849, h - 0.83, 0.843], 0.092, 0.079)
    box(p, accent, k * 1.617, h - 0.003, 0, 0.041, 0.166, 3.116)
    for (let i = 0; i < 3; i++)
      line(
        p,
        accent,
        [k * 0.799, h - 1.702, -0.758 + i * 0.757],
        [k * 1.504, h - 0.178, -0.758 + i * 0.757],
        0.068,
        0.071,
      )
  }
  if (vertex) {
    // Modular climbing collar with external jacking rams and catch pawls
    const y = h - 3.417
    for (const k of sides) {
      for (const j of sides) {
        box(p, accent, k * 1.099, y, j * 1.099, 0.162, 2.917, 0.161)
        for (const d of sides) {
          box(p, accent, 0, y + d * 1.376, j * 1.094, 2.36, 0.208, 0.162)
          box(p, accent, k * 1.094, y + d * 1.376, 0, 0.162, 0.208, 2.36)
        }
        line(p, c, [k * 1.09, y - 1.36, j * 1.096], [-k * 1.09, y + 1.36, j * 1.096], 0.064, 0.067)
      }
      for (const j of sides) {
        line(p, accent, [k * 1.099, y - 1.36, 1.077 * j], [k * 1.099, y, 0.055 * j], 0.07, 0.081)
        line(p, accent, [k * 1.099, y + 1.36, 1.077 * j], [k * 1.099, y, 0.055 * j], 0.07, 0.081)
      }
      drum(p, slate, k * 1.167, y - 0.474, 0, 0.122, 1.723)
      drum(p, bright, k * 1.167, y + 0.85, 0, 0.073, 0.957, [], 1)
      for (const dy of [-1.241, 0.34, 1.302]) drum(p, black, k * 1.167, y + dy, 0, 0.159, 0.096)
      tread(p, k * 1.371, y - 1.321, 0, 0.471, 2.545)
      rail(p, [k * 1.578, y - 1.321, -1.204], [k * 1.578, y - 1.321, 1.204], 0.877)
    }
  } else {
    const y = luff ? 1.434 : 1.86
    for (const k of sides) {
      line(p, accent, [k * 0.814, 0.559, -0.834], [k * 1.642, y, -1.622], 0.069, 0.072)
      box(p, charcoal, k * 1.641, y, -1.618, 0.189, 0.167, 0.198)
    }
    box(p, c, 0, y, -1.616, 3.433, 0.153, 0.165)
    decal(p, 'KEEP CLEAR', 0, y, -1.704, 1.021, 0.154, Math.PI)
  }
}

export function detailJib(m, g, p, end, trolley) {
  const { box, line, panel, axle, drum, decal, beacon, vents, anim } = g
  const { winch, wire, rail, hose, tread, locker, light, sheave, bolts, cooler } = fittings(g)
  const c = m.paint,
    spire = m.id === 'spire',
    accent = spire ? charcoal : 0x326985
  const top = spire ? 1.298 : 1.658
  detailTruss(g, p, c, 6, -end, 0.583, 0.281, top - 0.281, 1.094, 4)
  const [x, y, z] = m.cab,
    rel = y - m.pivot,
    floor = rel - 1.929 * 0.75
  // Suspended cab bracket and guarded access behind the operator.
  box(p, accent, x, rel + 0.625, z + 0.184, 1.213, 0.132, 1.628)
  for (const k of sides) {
    line(p, c, [x + k * 0.469, rel + 0.631, z + 0.317], [-0.584, 1.162, z + 0.271 + k * 0.523], 0.114, 0.146)
    line(
      p,
      accent,
      [x + k * 0.481, floor - 0.049, z + 0.673],
      [x + k * 0.481, rel + 0.644, z + 0.673],
      0.08,
      0.082,
    )
  }
  box(p, accent, x, floor - 0.033, z + 0.516, 1.182, 0.098, 0.695)
  tread(p, x, floor, -0.351, 1.09, 0.598)
  line(p, slate, [x - 0.443, floor, -0.19], [x - 0.443, 0.216, -0.19], 0.067, 0.061)
  rail(p, [x - 0.504, floor, -0.531], [x - 0.504, floor, -0.067])
  g.ladder(p, x, floor, -0.167, 2.226, 0.459)
  tread(p, x, 0.142, 0.698, 1.091, 1.234)
  rail(p, [x - 0.531, 0.152, 0.1], [x - 0.531, 0.152, 1.261], 0.978)
  // Machinery deck, reducers, ballast retainers and inspection walkways
  for (const k of sides) {
    tread(p, k * 0.989, 0.228, 3.39, 0.568, 5.204, accent)
    rail(p, [k * 1.241, 0.233, 0.789], [k * 1.241, 0.233, 5.96], 1.042, spire ? gold : accent)
    for (const j of [1.111, 2.186, 3.421, 4.705, 5.867]) {
      line(p, c, [k * 0.549, 0.311, j], [k * 1.241, 0.194, j], 0.093, 0.076)
      line(p, accent, [k * 0.611, 0.84, j], [k * 1.241, 0.185, j], 0.046, 0.057)
    }
    for (let i = 0; i < 5; i++) {
      const depth = 4.25 + i * 0.366
      box(p, slate, k * 0.723, 1.376, depth, 0.151, 0.16, 0.131)
      axle(p, black, k * 0.779, 1.393, depth, 0.054, 0.121, 1)
      box(p, slate, k * 0.812, -0.844, depth, 0.037, 0.285, 0.217)
    }
    for (const y of [1.378, -1.208]) box(p, accent, k * 0.799, y, 4.99, 0.127, 0.164, 2.052)
    for (const j of [4.073, 5.905]) box(p, accent, k * 0.831, 0.083, j, 0.109, 2.718, 0.115)
    // Slew reducers and wind brakes
    drum(p, black, k * 0.999, -0.639, 0.703, 0.194, 0.723)
    drum(p, slate, k * 0.999, -0.35, 0.703, 0.214, 0.246)
    drum(p, accent, k * 0.999, -0.097, 0.703, 0.151, 0.312)
    for (let n = 0; n < 8; n++) {
      const a = (n * Math.PI) / 4
      box(
        p,
        steel,
        k * 0.999 + 0.15 * Math.cos(a),
        -0.081,
        0.703 + 0.15 * Math.sin(a),
        0.024,
        0.246,
        0.022,
        [],
        1,
      )
    }
    box(p, c, k * 0.573, 0.082, -end + 0.041, 0.241, 0.307, 0.217)
    box(p, red, k * 0.573, 0.092, -end + 0.157, 0.213, 0.244, 0.061)
    line(p, black, [k * 0.581, 0.337, -end], [k * 0.581, top, -end], 0.042)
    for (let i = 2; i < end - 1; i += 2) {
      box(p, accent, k * 0.649, 0.447, -i, 0.049, 0.272, 0.397)
      box(p, white, k * 0.681, 0.44, -i, 0.023, 0.178, 0.236)
    }
  }
  for (const z of [4.057, 5.907]) box(p, accent, 0, -1.218, z, 1.811, 0.15, 0.118)
  decal(p, 'SWING AREA', 0, -0.675, 5.902, 1.148, 0.266, 0)
  tread(p, 0, top + 0.032, 2.984, 1.561, 2.011)
  // Cable path runs above the truss and down the outside of the chord,
  // with return anchored at the head so trolley travel compensates itself.
  const drive = (s) => -(s.rope || 0) * profiles[m.id].falls
  winch(p, 0, top + 0.584, 3.165, 0.298, 0.631, accent, drive)
  const guide = top + 0.706
  sheave(p, 0, guide, 0.924, 0.173, 0.146, drive)
  for (const k of sides) {
    line(p, slate, [k * 0.138, top, 0.71], [k * 0.138, guide, 0.918], 0.071, 0.072)
    line(p, slate, [k * 0.138, top, 1.19], [k * 0.138, guide, 0.918], 0.071, 0.072)
  }
  axle(p, steel, 0, guide, 0.924, 0.05, 0.372, 1)
  line(p, cord, [0, top + 0.881, 3.165], [0, guide + 0.174, 0.923], 0.019, 0, 1)
  line(p, cord, [0, guide, 0.751], [0, 0.328, 0.751], 0.019, 0, 1)
  sheave(p, 0, 0.325, 0.573, 0.178, 0.099, drive)
  const frontRun = wire(p, 0.016, cord, 'Trolley feed'),
    returnRun = wire(p, 0.016, cord, 'Trolley return')
  // Travel capstan and return wire
  sheave(p, 0.321, 0.107, -end + 0.171, 0.126, 0.088, (s) => s.extension, accent)
  sheave(p, 0.321, 0.107, -1.604, 0.126, 0.093, (s) => s.extension, accent)
  for (const z of [-end + 0.171, -1.604]) axle(p, slate, 0.427, 0.107, z, 0.047, 0.355, 1)
  line(p, cord, [0.321, 0.223, -end + 0.171], [0.321, 0.223, -1.604], 0.012, 0, 1)
  line(p, cord, [0.321, -0.013, -end + 0.171], [0.321, -0.013, -1.604], 0.012, 0, 1)
  for (const k of sides) {
    sheave(trolley, k * 0.112, 0.031, k * 0.181, 0.153, 0.099, drive, c)
    for (const j of sides) {
      axle(trolley, accent, k * 0.812, 0.148, 0.303 * j, 0.118, 0.091)
      bolts(trolley, k * 0.861, 0.148, 0.303 * j, 0.079, 5, 0.015)
    }
    panel(trolley, c, k * 0.237, 0.05, [
      [0.103, 0.38],
      [0.109, -0.39],
      [-0.145, -0.199],
      [-0.164, 0.182],
    ])
    axle(trolley, zinc, k * 0.264, 0.011, k * 0.18, 0.047, 0.041, 1, 6)
  }
  tread(trolley, 0.993, -0.243, 0, 0.485, 0.956)
  rail(trolley, [1.215, -0.224, -0.444], [1.215, -0.224, 0.444], 0.841)
  for (const k of sides) {
    line(trolley, slate, [0.653, 0.097, 0.401 * k], [0.973, -0.296, 0.401 * k], 0.067, 0.083)
    rail(trolley, [0.844, -0.223, k * 0.459], [1.218, -0.223, k * 0.459], 0.839)
  }
  light(trolley, -0.542, 0.024, -0.498)
  box(p, slate, 0.103, 0.168, -end + 0.113, 0.131, 0.252, 0.13)
  anim.push((s) => {
    frontRun([0, 0.147, 0.573], [-0.112, 0.167, -s.extension - 0.181])
    returnRun([0.112, 0.149, -s.extension + 0.181], [0.103, 0.153, -end + 0.119])
  })
  if (spire) {
    // King post bracing, access ladder and pendant anchorage plates
    for (let i = 0; i < 5; i++) {
      const y = 0.37 + (4.311 * i) / 5,
        w = 0.612 - (0.235 * i) / 5,
        d = 0.81 - (0.793 * i) / 5
      for (const k of sides) {
        line(p, c, [-w, y, 0.03 + d * k], [w, y, 0.03 + d * k], 0.059, 0.051)
        line(p, c, [-w, y, 0.03 + d * k], [w - 0.047, y + 0.862, 0.03 + (d - 0.159) * k], 0.034, 0.041)
        line(p, c, [w * k, y, 0.03 + d], [(w - 0.047) * k, y + 0.862, 0.189 - d], 0.033, 0.042)
      }
    }
    for (const k of sides) {
      panel(p, accent, 0.413 * k, 0.089, [
        [4.123, -0.139],
        [4.124, 0.183],
        [4.831, 0.251],
        [4.846, -0.235],
      ])
      bolts(p, 0.501 * k, 4.683, 0.03, 0.116, 6, 0.018)
      for (const z of [5.93, -end * 0.44, -end + 0.291]) {
        panel(p, c, k * 0.579, 0.099, [
          [1.169, z - 0.223],
          [1.46, z],
          [1.157, z + 0.221],
        ])
        axle(p, slate, k * 0.641, 1.334, z, 0.081, 0.085, 1)
        axle(p, zinc, k * 0.698, 1.334, z, 0.04, 0.035, 1, 6)
      }
    }
    g.ladder(p, 0, 1.301, 0.602, 3.177)
    box(p, c, 0, 4.909, 0.033, 0.589, 0.098, 0.556)
    beacon(p, 0, 4.994, 0.033)
  } else {
    // Reinforced upper chord and detachable pin joints on flat-top sections
    for (const k of sides) {
      box(p, accent, k * 0.58, top + 0.049, (6 - end) * 0.5, 0.186, 0.134, end + 6)
      for (let i = 0; i < 5; i++) {
        const z = 5.866 - i * 5.214
        box(p, accent, k * 0.635, top - 0.129, z, 0.129, 0.389, 0.457)
        axle(p, zinc, k * 0.705, top - 0.11, z, 0.098, 0.078, 1)
        bolts(p, k * 0.75, top - 0.111, z, 0.067, 5, 0.013, black)
      }
    }
    box(p, accent, 0.749, 0.676, 1.376, 0.311, 0.718, 0.772)
    locker(p, 1, 0.914, 0.692, 1.396, 0.633, 0.677, white)
    beacon(p, 0.571, top + 0.156, -end + 0.178)
  }
  light(p, 0, 0.879, -end - 0.056)
  for (const k of sides) line(p, c, [k * 0.581, 0.824, -end], [0, 0.747, -end], 0.038, 0.047)
}

export function detailPortal(m, g, bridge, trolley) {
  const { root: p, box, drum, axle, line, ladder, beacon, decal, anim, joint } = g,
    c = m.paint
  const { hose, wire, sheave, bolts, winch, locker, tread, rail, light } = fittings(g)
  // Wheelsets carry their own rotation but stay captive to the two rails.
  for (const k of sides) {
    const x = k * 9.407
    for (let i = 0; i < 27; i++) {
      const z = -0.343 - i * 0.703
      box(p, charcoal, x, 0.085, z, 0.639, 0.139, 0.176)
      for (const j of sides) drum(p, zinc, x + j * 0.259, 0.168, z, 0.034, 0.051, [], 1, 6)
    }
    for (const z of [-19.26, 0.26]) {
      box(p, red, x, 0.283, z, 0.48, 0.387, 0.302)
      box(p, black, x, 0.451, z, 0.542, 0.114, 0.369)
    }
    for (const z of [-2.12, -1.44, 1.44, 2.12]) {
      const bogie = joint(bridge, 'Gantry travel wheel', x, 0.485, z)
      axle(bogie, steel, 0, 0, 0, 0.271, 0.277, 1, 24)
      for (const j of sides) {
        axle(bogie, slate, 0.161 * j, 0, 0, 0.306, 0.038, 1, 24)
        axle(bridge, black, x + j * 0.344, 0.485, z, 0.204, 0.087)
        axle(bridge, c, x + j * 0.391, 0.485, z, 0.151, 0.044)
        bolts(bridge, x + j * 0.422, 0.485, z, 0.109, 7, 0.017)
        axle(bogie, zinc, j * 0.424, 0, 0, 0.069, 0.082, 1, 8)
        box(bogie, black, j * 0.467, 0.027, 0, 0.009, 0.045, 0.016)
      }
      anim.push((s) => {
        bogie.rotation.x = -s.extension / 0.271
      })
    }
    for (const j of sides) {
      const z = j * 1.811
      box(bridge, black, x, 0.834, z, 0.723, 0.147, 1.49)
      for (const i of sides) {
        box(bridge, slate, x + k * 0.337, 0.947, z + i * 0.432, 0.054, 0.202, 0.242)
        axle(bridge, steel, x + k * 0.367, 0.955, z + i * 0.432, 0.044, 0.043, 1, 6)
      }
      drum(bridge, black, x, 0.598, j * 2.789, 0.142, 0.133, [half, 0, 0], 2)
      axle(bridge, slate, x - k * 0.498, 0.681, z, 0.197, 0.507, 1)
      for (let i = 0; i < 11; i++) {
        const a = (i * 2 * Math.PI) / 11
        box(
          bridge,
          steel,
          x - k * 0.501,
          0.681 + 0.202 * Math.cos(a),
          z + 0.202 * Math.sin(a),
          0.379,
          0.031,
          0.033,
          [a, 0, 0],
          1,
        )
      }
      axle(bridge, black, x - k * 0.708, 0.681, z, 0.204, 0.111)
      bolts(bridge, x - k * 0.772, 0.681, z, 0.135)
      hose(
        bridge,
        [
          [x - k * 0.473, 0.799, z],
          [x - k * 0.568, 1.117, z - 0.163],
          [x - k * 0.298, 1.241, z - 0.037],
          [x, 1.174, z],
        ],
        0.036,
      )
      // Plate stiffeners and flange fasteners follow the 8.8-degree rake.
      for (const i of sides)
        line(
          bridge,
          c,
          [x + k * 0.015, 0.846, j * (2.092 + i * 0.345)],
          [x + k * 0.015, 10.414, j * (0.614 + i * 0.345)],
          0.715,
          0.066,
        )
      for (const y of [2.792, 5.971, 9.771]) {
        const pz = (2.129 - (y - 0.643) * 0.155) * j
        for (const t of sides) {
          box(bridge, c, x, y + 0.065 * t, pz, 0.785, 0.086, 0.917, [-j * 0.154, 0, 0])
          for (const side of sides)
            drum(bridge, zinc, x + 0.337 * t, y, pz + side * 0.379, 0.033, 0.303, [], 1, 6)
        }
      }
      box(bridge, slate, x, 10.197, j * 0.633, 0.991, 0.196, 1.044)
      line(bridge, c, [x, 8.396, j * 0.91], [x - k * 1.843, 10.204, j * 0.635], 0.225, 0.186)
      box(bridge, black, x - k * 1.844, 10.211, j * 0.635, 0.438, 0.138, 0.511)
      box(bridge, red, x - k * 0.224, 11.908, j * 0.641, 0.212, 0.314, 0.491)
      box(bridge, tire, x - k * 0.372, 11.94, j * 0.641, 0.121, 0.184, 0.24, [], 2)
    }
    // Hinged drive junction cabinets and connecting conduit.
    box(bridge, slate, x, 2.741, 0, 0.521, 1.683, 1.151)
    for (const j of sides) {
      const v = x + k * 0.294
      for (const z of [-0.933, 0.933]) {
        const a = v + 0.044 * j
        line(bridge, slate, [a, 3.721, z * 1.71], [a, 9.998, z * 0.727], 0.028)
        for (let i = 0; i < 4; i++) {
          const y = 4.287 + i * 1.489
          box(bridge, black, a, y, (2.129 - (y - 0.643) * 0.155) * Math.sign(z), 0.118, 0.047, 0.142)
          axle(
            bridge,
            zinc,
            a + k * 0.071,
            y,
            (2.129 - (y - 0.643) * 0.155) * Math.sign(z),
            0.028,
            0.051,
            1,
            6,
          )
        }
      }
    }
    locker(bridge, -k, Math.abs(x - k * 0.266), 2.758, 0, 1.599, 1.074, white)
    axle(bridge, red, x - k * 0.349, 2.745, 0, 0.108, 0.089)
    decal(bridge, 'ISOLATOR', x - k * 0.324, 2.389, 0, 0.641, 0.147, -k * half)
    for (const j of sides) {
      hose(
        bridge,
        [
          [x, 2.234, 0.341 * j],
          [x, 1.286, 0.378 * j],
          [x, 1.031, 1.18 * j],
          [x, 0.719, 1.367 * j],
        ],
        0.045,
      )
      line(bridge, slate, [x + k * 0.401, 3.446, 0.171 * j], [x, 3.642, 1.588 * j], 0.066, 0.073)
    }
    // Through ladder, fall cage and intermediate rest landing.
    for (let i = 2; i < 12; i++) {
      let a = [x + k * 0.173, i, 0.011]
      for (let j = 1; j <= 7; j++) {
        const q = (j * Math.PI) / 7,
          b = [x + k * (0.364 - 0.277 * Math.cos(q)), i, 0.586 * Math.sin(q)]
        line(bridge, steel, a, b, 0.018, 0, 1)
        a = b
      }
      line(bridge, slate, [x, i, -(2.129 - (i - 0.643) * 0.155)], [x + k * 0.377, i, 0.015], 0.043, 0.047)
    }
    for (let i = 1; i <= 3; i++)
      line(
        bridge,
        steel,
        [x + k * (0.364 - 0.277 * Math.cos((i * Math.PI) / 4)), 2, 0.586 * Math.sin((i * Math.PI) / 4)],
        [x + k * (0.364 - 0.277 * Math.cos((i * Math.PI) / 4)), 11, 0.586 * Math.sin((i * Math.PI) / 4)],
        0.019,
        0,
        1,
      )
    tread(bridge, x, 3.853, -0.149, 1.07, 1.451)
    rail(bridge, [x - k * 0.502, 3.851, -0.827], [x - k * 0.502, 3.851, 0.51])
    light(bridge, x, 3.617, -1.752)
    beacon(bridge, x, 3.946, 1.182)
    // Girder flange bolts and stiffeners; walkway is outside trolley gauge.
    for (let i = -9; i <= 9; i++) {
      if (Math.abs(i) > 2) box(bridge, c, i, 10.966, k * 0.903, 0.064, 1.281, 0.13)
      for (const t of sides) box(bridge, slate, i, 10.971 + t * 0.597, k * 0.893, 0.19, 0.091, 0.081)
      box(bridge, charcoal, i, 11.659, k * 1.139, 0.094, 0.094, 0.611)
    }
    tread(bridge, 0, 11.756, k * 1.182, 19.833, 0.567, slate)
    rail(bridge, [-9.843, 11.77, k * 1.447], [9.843, 11.77, k * 1.447], 0.987)
    for (const t of sides) {
      const x = 6.642 * t
      box(bridge, slate, x, 10.969, k * 0.912, 1.497, 0.627, 0.084)
      decal(
        bridge,
        t < 0 ? 'NO RIDING' : 'SWL 24 t',
        x,
        10.978,
        k * 0.965,
        1.38,
        0.45,
        k < 0 ? Math.PI : 0,
        '#20262c',
        '#ffc23c',
      )
    }
  }
  // Cab suspension frame, side service deck and access to the bridge.
  const [x, y, z] = m.cab
  for (const k of sides) {
    box(bridge, c, x + k * 0.833, 9.706, z + 0.406, 0.101, 1.214, 0.149)
    line(bridge, slate, [x + k * 0.833, 9.391, z + 0.411], [x + k * 0.833, 10.179, 0.674], 0.116, 0.101)
  }
  box(bridge, black, x, 9.414, z, 2.094, 0.094, 1.395)
  tread(bridge, x, 7.39, z + 1.028, 2.132, 0.721)
  rail(bridge, [x - 1, 7.409, z + 1.341], [x + 1, 7.409, z + 1.341], 0.946)
  for (const k of sides)
    line(bridge, black, [x + k * 0.977, 7.312, z + 1.247], [x + k * 0.977, 10.111, 0.777], 0.089, 0.081)
  ladder(bridge, x - 0.941, 7.401, z + 0.941, 4.392)
  // Gantry trolley wheels roll along X, shafts are parallel to Z.
  for (const k of sides)
    for (const j of sides) {
      const rim = joint(trolley, 'Cross travel wheel', k * 0.587, 11.933, j * 0.635)
      drum(rim, steel, 0, 0, 0, 0.178, 0.206, [half, 0, 0], 1, 20)
      drum(rim, black, 0, 0, j * 0.156, 0.176, 0.034, [half, 0, 0], 1)
      drum(rim, c, 0, 0, j * 0.201, 0.103, 0.076, [half, 0, 0])
      box(rim, bright, 0, 0.036, j * 0.243, 0.029, 0.098, 0.018)
      anim.push((s) => {
        rim.rotation.z = -(s.slide || 0) / 0.178
      })
    }
  const drive = (s) => -(s.rope || 0) * profiles[m.id].falls
  winch(trolley, 0, 12.844, 0.126, 0.308, 0.783, c, drive)
  for (const k of sides) {
    box(trolley, slate, k * 0.502, 11.134, 0, 0.148, 1.984, 0.449)
    box(trolley, c, k * 0.502, 10.303, 0, 0.214, 0.478, 0.619)
    line(trolley, cord, [k * 0.113, 12.848, -0.179], [k * 0.113, 10.154, -0.179], 0.022, 0, 1)
    sheave(trolley, k * 0.113, 10.111, 0, 0.234, 0.164, k === 1 ? drive : null, red)
    axle(trolley, steel, k * 0.574, 10.116, 0, 0.144, 0.097, 1)
    bolts(trolley, k * 0.637, 10.117, 0, 0.097)
    box(trolley, black, k * 0.852, 12.469, -0.616, 0.187, 0.531, 0.614)
    beacon(trolley, k * 0.852, 12.779, -0.613)
  }
  axle(trolley, black, 0, 10.113, 0, 0.091, 1.182, 1)
  box(trolley, slate, 0, 12.461, 0.756, 1.627, 0.528, 0.143)
  g.bars(trolley, 0, 12.463, 0.842, 1.479, 0.316)
  // Festoon power feed. The same suspended length bunches up on the feed end.
  const loops = 11,
    carriers = []
  line(bridge, black, [-9.759, 12.961, -1.139], [9.224, 12.961, -1.139], 0.028)
  for (const k of sides) line(bridge, c, [k * 9.85, 11.714, -1.139], [k * 9.85, 12.979, -1.139], 0.061, 0.062)
  box(trolley, slate, -0.311, 12.884, -0.844, 0.132, 0.124, 0.652)
  for (let i = 0; i < loops; i++) {
    const slider = joint(bridge, 'Festoon cable trolley')
    box(slider, gold, 0, 0, 0, 0.065, 0.154, 0.119)
    const curve = joint(slider, 'Suspended power cable')
    hose(
      curve,
      [
        [0, 0, 0],
        [0.113, -0.481, 0],
        [0.31, -0.87, 0],
        [0.5, -1, 0],
        [0.69, -0.87, 0],
        [0.887, -0.481, 0],
        [1, 0, 0],
      ],
      0.026,
      tire,
      12,
    )
    carriers.push({ slider, curve })
  }
  anim.push((s) => {
    const span = (9.448 + (s.slide || 0)) / loops
    for (let i = 0; i < loops; i++) {
      const { slider, curve } = carriers[i]
      slider.position.set(-9.759 + i * span, 12.961, -1.139)
      curve.scale.set(span, Math.sqrt(Math.max(0.051, 0.926 - 0.25 * span * span)), 1)
    }
  })
}
