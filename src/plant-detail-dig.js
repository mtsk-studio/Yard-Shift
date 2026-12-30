import { sides, half, black, charcoal, tire, steel, bright, gold, white, red } from './heavy-parts.js'
import { at, add, arc, carbon, edge, bronze, scale } from './plant-detail.js'
import { bucket, wrist } from './plant-detail-bucket.js'

function compactFrame(g, m, p, f) {
  const {
    cab,
    round,
    box,
    panel,
    axle,
    drum,
    line,
    pipe,
    grille,
    stack,
    service,
    steps,
    hex,
    hitch,
    lamp,
    bars,
    hazard,
    vents,
    decal,
  } = g
  const ct = m.id === 'bobtail',
    c = m.paint,
    s = ct ? 1.1 : 1,
    accent = ct ? c : 0xcd4824
  const b = 0.568 * s,
    y = 1.161 * s,
    end = 1.525 * s
  round(
    p,
    charcoal,
    0,
    0.49 * s,
    0.032,
    (m.id === 'bobtail' ? 0.992 : 1.113) * s,
    0.568 * s,
    2.232 * s,
    0.083,
  )
  cab(p, m.cab, 0.892 * s, 1.337 * s, 1.242 * s, c, true)
  round(p, ct ? black : c, 0, 0.848 * s, 0.004, 1.067 * s, 0.34 * s, 1.623 * s, 0.075)
  panel(p, black, 0, 1.09 * s, [
    [0.252 * s, 0.383 * s],
    [0.449 * s, 1.386 * s],
    [0.61 * s, end],
    [1.23 * s, end],
    [1.48 * s, 1.044 * s],
    [1.49 * s, 0.588 * s],
  ])
  round(p, c, 0, y, end - 0.457 * s, b * 2, 0.708 * s, 0.895 * s, 0.138)
  round(p, ct ? c : accent, 0, 0.65 * s, end - 0.134 * s, b * 2.33, 0.282 * s, 0.354 * s, 0.068)
  grille(p, 0, y, end, b * 1.694, 0.573 * s, 1, 9)
  const sign = ct ? 'CT  14' : 'S  90'
  decal(p, m.name, 0, y + 0.061, end + 0.094, 0.79 * s, 0.161, 0)
  bars(p, 0, 0.713 * s, end + 0.058, b * 1.48, 0.093, 6)
  hitch(p, 0.476 * s, end - 0.06, 0.07)
  round(p, charcoal, 0, 1.504 * s, 0.991 * s, b * 1.736, 0.109, 0.735, 0.031)
  for (let j = 0; j < 11; j++)
    box(p, tire, 0, 1.562 * s, (0.738 + j * 0.046) * s, 0.793, 0.028, 0.033, [0.15, 0, 0])
  drum(p, black, 0.33 * s, 1.576 * s, 1.258 * s, 0.083, 0.086)
  drum(p, steel, 0.33 * s, 1.621 * s, 1.258 * s, 0.065, 0.018, [], 1, 12)
  for (const i of sides) {
    const x = i * 0.59 * s
    // A pivot tower for each arm, tied into the chaincase or track motor.
    panel(p, ct ? c : accent, x, 0.202, [
      [0.79 * s, 0.436 * s],
      [0.844 * s, 1.446 * s],
      [1.293 * s, 1.422 * s],
      [1.67 * s, 0.935 * s],
      [1.697 * s, 0.638 * s],
      [1.45 * s, 0.494 * s],
    ])
    panel(p, black, x + i * 0.106, 0.028, [
      [0.971 * s, 0.657 * s],
      [1.009 * s, 1.338 * s],
      [1.214 * s, 1.317 * s],
      [1.537 * s, 0.94 * s],
      [1.491 * s, 0.731 * s],
    ])
    if (ct) {
      round(p, c, i * 0.733, 0.765, 0.014, 0.396, 0.148, 2.211, 0.062)
      panel(p, charcoal, i * 0.73, 0.32, [
        [0.682, -0.872],
        [0.677, 0.847],
        [0.746, 0.956],
        [0.796, -0.993],
      ])
      for (let k = 0; k < 5; k++) hex(p, i * 0.919, 0.748, -0.805 + 0.4 * k, 0.024)
      pipe(p, black, 0.023, i * 0.891, [0.737, 0.866], [0.811, 0.691], [0.879, 0.563], [0.961, 0.546])
      round(p, black, x, 0.867, -0.867, 0.33, 0.082, 0.489, 0.034)
    } else {
      round(p, accent, i * 0.521, 0.437, -0.06, 0.171, 0.438, 1.686, 0.069)
      round(p, black, i * 0.708, 0.843, -0.095, 0.394, 0.091, 1.87, 0.029)
      for (let k = 0; k < 7; k++) hex(p, i * 0.616, 0.465, -0.587 + 0.179 * k, 0.021)
      steps(p, i, 0.727, 0.344, -0.091, 0.392, 0.352, 2)
    }
    round(p, black, i * 0.573 * s, 1.212 * s, 1.451 * s, 0.207, 0.638 * s, 0.194, 0.039)
    lamp(p, i * 0.569 * s, 1.389 * s, 1.537 * s, 0.198, true)
    lamp(p, i * 0.409 * s, 1.952 * s, -0.741 * s, 0.183)
    service(p, i, 0.694 * s, 1.192 * s, 1.027 * s, 0.297 * s, 0.481 * s, black, true)
    decal(p, sign, i * (0.694 * s + 0.058), 0.98 * s, 1.004 * s, 0.386, 0.117, i * half)
    hazard(p, i, 0.588 * s, 1.677 * s, 0.511 * s, 0.126)
    pipe(
      p,
      black,
      0.022,
      0.481 * s * i,
      [1.041 * s, -0.661 * s],
      [1.163 * s, -0.786 * s],
      [1.778 * s, -0.789 * s],
      [1.831 * s, -0.682 * s],
    )
    // Side-screen cross wires supplement the overhead roll cage.
    for (let k = 0; k < 7; k++)
      box(p, black, 0.466 * i * s, (1.098 + 0.119 * k) * s, -0.088 * s, 0.013, 0.014, 1.156 * s)
    for (const y of [0.879, 0.997])
      line(p, black, [x, y * s, -0.689 * s], [0.288 * i, y * s, -0.826 * s], 0.024)
  }
  for (let j = 0; j < 7; j++)
    box(p, black, (j - 3) * 0.117 * s, 1.994 * s, -0.119 * s, 0.036, 0.026, 0.914 * s)
  round(p, charcoal, 0, 0.717 * s, -0.928 * s, 0.898 * s, 0.154, 0.284 * s, 0.04)
  for (let j = -5; j <= 5; j++) box(p, steel, 0.074 * j, 0.798 * s, -0.961 * s, 0.023, 0.021, 0.217, [], 1)
}

function wheelLoader(g, m, p, front) {
  const {
      cab,
      round,
      panel,
      box,
      grille,
      stack,
      service,
      steps,
      pipe,
      drum,
      hitch,
      lamp,
      decal,
      hazard,
      bars,
      line,
      hex,
      coupling,
    } = g,
    c = m.paint
  coupling(front, p, 0.904, 0.547, 0.747)
  round(front, charcoal, 0, 0.854, -1.409, 1.557, 0.707, 1.401, 0.116)
  round(p, black, 0, 1.083, 1.682, 1.416, 0.937, 2.768, 0.132)
  round(p, c, 0, 1.399, 0.509, 1.791, 0.286, 1.626, 0.087)
  cab(p, m.cab, 1.044, 1.929, 1.193, c)
  // Hinged sloping hood and slab ballast separated by a dark shut line.
  round(p, carbon, 0, 1.802, 2.359, 1.927, 0.47, 2.109, 0.081)
  round(p, c, 0, 2.071, 2.34, 1.994, 1.181, 2.036, 0.176)
  round(p, c, 0, 2.559, 1.963, 1.859, 0.363, 1.256, 0.098, [0.064, 0, 0])
  round(p, black, 0, 1.536, 2.757, 1.955, 0.099, 1.207, 0.039)
  round(p, c, 0, 1.189, 2.934, 2.39, 0.663, 1.252, 0.18)
  grille(p, 0, 2.125, 3.337, 1.628, 0.832)
  decal(p, 'FORGE', 0, 2.203, 3.432, 1.196, 0.251, 0)
  bars(p, 0, 1.377, 3.551, 1.927, 0.129)
  hitch(p, 1.029, 3.56)
  stack(p, 0.612, 2.666, 1.358, 0.938, 0.074)
  stack(p, -0.592, 2.664, 1.393, 0.629, 0.101, true)
  for (const i of sides) {
    const xx = i * 0.677
    panel(front, c, xx, 0.192, [
      [0.639, -1.226],
      [1.005, -1.419],
      [1.692, -0.488],
      [1.686, -0.211],
      [1.21, -0.177],
      [0.792, -0.314],
    ])
    for (let k = 0; k < 4; k++) hex(front, xx + 0.107 * i, 1.024 + 0.11 * k, -0.861 + k * 0.101, 0.019)
    const x = i * 1.008
    steps(p, i, 1.015, 0.403, 0.283, 1.167, 0.565, 4)
    pipe(
      p,
      black,
      0.031,
      x,
      [1.447, -0.084],
      [2.345, -0.084],
      [2.459, 0.011],
      [2.46, 0.69],
      [2.337, 0.78],
      [1.407, 0.78],
    )
    line(p, c, [i * 0.671, 1.448, 0.277], [i * 1.077, 1.448, 0.277], 0.096, 0.459)
    service(p, i, 0.987, 2.112, 1.651, 0.811, 0.899, c, true)
    service(p, i, 0.987, 2.119, 2.731, 0.804, 0.999, c)
    round(p, black, 1.03 * i, 2.311, 2.637, 0.049, 0.258, 1.058, 0.019)
    decal(p, m.name, i * 1.059, 2.309, 2.63, 1.045, 0.199, i * half)
    hazard(p, i, 1.039, 1.953, 2.733)
    lamp(p, i * 0.997, 1.381, 3.481, 0.343, true)
    pipe(p, black, 0.03, x, [1.704, 1.118], [2.359, 1.118], [2.421, 1.256], [2.421, 1.468])
    line(front, c, [xx, 1.274, -0.586], [i * 1.184, 1.68, -1.278], 0.11, 0.131)
    round(front, c, i * 1.186, 1.727, -1.466, 0.595, 0.174, 1.12, 0.045)
    lamp(front, i * 1.241, 1.736, -2.041, 0.291)
    for (const j of sides) {
      line(p, black, [i * 0.784, 1.498, 1.451], [i * 1.11, 1.673, 1.51 + j * 0.572], 0.037)
      box(p, black, i * 0.8 + j * 0.065, 2.74, 1.943, 0.04, 0.049, 0.34)
    }
  }
}

export function loader(g, m, root, front, f) {
  const { joint, box, panel, axle, anim, line, round, pipe, pin, ram, hose, hex, decal, hazard } = g
  const c = m.paint,
    forge = m.id === 'forge',
    ct = m.id === 'bobtail',
    s = ct ? 1.1 : 1
  if (forge) wheelLoader(g, m, root, front)
  else compactFrame(g, m, root, f)
  const arm = joint(front, 'Boom', ...f.start),
    tool = bucket(g, m, front, f)
  const [, dy, dz] = f.delta
  const bx = forge ? 0.611 : ct ? 0.499 : 0.582
  if (!forge) auxiliaryBlock(g, arm, tool, bx, f)
  const outline = forge
    ? [
        [0.157, 0.079],
        [0.191, -0.191],
        [-0.096, -1.474],
        [dy + 0.081, dz - 0.12],
        [dy - 0.095, dz - 0.051],
        [dy - 0.081, dz + 0.201],
        [-0.414, -1.201],
        [-0.16, 0.034],
      ]
    : [
        [0.119, 0.051],
        [0.126, -0.334],
        [-0.324, -1.812],
        [-1.326, -2.113],
        [-1.49, -2.021],
        [-1.455, -1.867],
        [-0.618, -1.606],
        [-0.169, -0.169],
        [-0.104, 0.104],
      ].map((pt) => scale(pt, s))
  for (const i of sides) {
    const x = i * bx,
      th = forge ? 0.212 : ct ? 0.124 : 0.138,
      out = bx + th * 0.5
    panel(arm, c, x, th, outline)
    const web = forge
      ? [
          [-0.049, -0.452],
          [-0.121, -1.363],
          [-0.809, -1.94],
          [-0.339, -1.244],
          [-0.148, -0.512],
        ]
      : [
          [0.026, -0.303],
          [-0.351, -1.709],
          [-1.196, -1.971],
          [-0.52, -1.659],
          [-0.133, -0.36],
        ].map((pt) => scale(pt, s))
    panel(arm, forge ? 0xd2891d : ct ? 0xc44b1a : 0xcecdc1, (out + 0.006) * i, 0.016, web)
    pin(arm, x, 0, 0, forge ? 0.164 : 0.113, forge ? 0.354 : 0.302)
    const a = [x, forge ? 0.681 : 0.818 * s, forge ? -0.712 : 0.573 * s]
    const b = [x, forge ? -0.301 : -0.441 * s, forge ? -1.332 : -1.414 * s]
    pin(front, ...a, forge ? 0.134 : 0.086, forge ? 0.303 : 0.228)
    pin(arm, ...b, forge ? 0.141 : 0.083, forge ? 0.352 : 0.233)
    const lift = ram(front, c, forge ? 0.068 : 0.043, forge ? 1.07 : 0.921),
      feed = hose(front, 0.014)
    const rig = [x + i * 0.062, forge ? 0.917 : 1.03 * s, forge ? -0.582 : 0.561 * s]
    anim.push(() => {
      const end = at(f.start, b, f.a)
      lift(a, end)
      feed(
        rig,
        add(rig, [i * 0.071, 0.162, -0.165]),
        add(a, [i * 0.19, 0.168, -0.363]),
        a.map((v, j) => v * 0.797 + end[j] * 0.203),
      )
    })
    // Rigid tubing is clipped to the moving box sections. Service loops
    // run from stationary hydraulic manifolds to their inlet fittings.
    const rear = forge ? [0.192, -0.207] : [0.129, -0.182]
    const mid = forge ? [-0.086, -1.421] : [-0.348 * s, -1.779 * s]
    for (const j of sides) {
      const xx = x + j * 0.034
      pipe(arm, black, 0.014, xx, rear, mid, [dy + 0.201, dz - 0.079], [dy + 0.083, dz + 0.019])
    }
    for (let j = 0; j < 5; j++) {
      const u = 0.073 + j * 0.207
      box(
        arm,
        steel,
        x,
        rear[0] + (mid[0] - rear[0]) * u,
        rear[1] + (mid[1] - rear[1]) * u,
        th + 0.012,
        0.048,
        0.048,
        [-0.251, 0, 0],
      )
    }
    const lines = hose(front, 0.014, 2, 0.069)
    anim.push(() => {
      const a = [x, ...rear]
      lines(
        add(f.start, [x + i * (forge ? 0.221 : 0.064), -0.323, 0.152]),
        add(f.start, [x + i * 0.242, 0.262, 0.379]),
        at(f.start, add(a, [i * (forge ? 0.249 : 0.062), 0.187, 0.401]), f.a),
        at(f.start, add(a, [forge ? i * 0.122 : 0, 0, 0]), f.a),
      )
    })
    const id = joint(
      arm,
      'Boom identification',
      i * (out + 0.017),
      forge ? -0.111 : -0.193 * s,
      forge ? -0.736 : -0.916 * s,
    )
    id.rotation.x = forge ? -0.212 : -0.279
    decal(
      id,
      forge ? 'FORGE' : m.name,
      0,
      0,
      0,
      forge ? 0.726 : 0.705 * s,
      forge ? 0.174 : 0.116 * s,
      i * half,
    )
    hazard(arm, i, out + 0.023, dy + 0.271, dz + 0.025, 0.116)
    if (!forge) {
      const tail = [x, -0.427 * s, -1.31 * s],
        head = [x, 0.233 * s, 0.083]
      const tilt = ram(front, carbon, 0.035, 0.559),
        tiltFeed = hose(front, 0.011, 2, 0.032)
      pin(arm, ...tail, 0.063, 0.209)
      pin(tool, ...head, 0.061, 0.212)
      anim.push(() => {
        const a = at(f.start, tail, f.a),
          b = at(f.end, head, f.b)
        tilt(a, b)
        tiltFeed(
          at(f.start, [x, -0.206 * s, -1.218 * s], f.a),
          at(f.start, [x + i * 0.13, -0.259 * s, -1.306 * s], f.a),
          add(a, [i * 0.193, -0.097, 0.09]),
          a.map((v, k) => v * 0.811 + b[k] * 0.189),
        )
      })
    }
  }
  if (forge) {
    axle(arm, c, 0, -0.842, -1.85, 0.083, 1.296)
    axle(arm, c, 0, -0.248, -0.885, 0.089, 1.313)
    wrist(g, front, m, f, arm, tool)
  } else {
    axle(arm, c, 0, -0.074, 0.057, 0.094, 1.224)
    axle(arm, black, 0, dy + 0.161, dz + 0.052, 0.069, 1.208)
  }
  anim.push(() => {
    arm.rotation.x = f.a
  })
}

function carrier(g, m, root, p, f) {
  const {
    box,
    joint,
    round,
    drum,
    axle,
    panel,
    anim,
    line,
    cab,
    service,
    steps,
    pipe,
    grille,
    stack,
    hitch,
    lamp,
    bars,
    hex,
    decal,
    hazard,
  } = g
  const road = m.id === 'cobalt',
    c = m.paint,
    w = m.width,
    b = 0.472 * w,
    base = road ? 1.328 : 1.213
  if (road) {
    round(root, charcoal, 0, 0.701, 0, 1.476, 0.649, 4.196, 0.123)
    for (const i of sides) {
      round(root, black, i * 0.931, 0.744, 0, 0.664, 0.624, 1.357, 0.105)
      service(root, i, 1.241, 0.74, 0, 0.484, 1.137, charcoal)
      steps(root, i, 1.298, 0.316, -0.286, 0.731, 0.434, 3)
      hazard(root, i, 1.305, 0.834, 0.253, 0.171)
      for (const j of sides) {
        round(root, c, 0.938 * i, 0.908, 2.047 * j, 0.586, 0.308, 0.173, 0.042)
        lamp(root, 0.943 * i, 0.91, 2.153 * j, 0.317, j > 0)
      }
      box(root, black, 0.642 * i, 0.84, 1.012, 0.118, 0.301, 2.074)
    }
    round(root, black, 0, 0.647, 2.079, 2.465, 0.271, 0.225, 0.062)
    bars(root, 0, 0.646, 2.2, 2.308, 0.161)
    hitch(root, 0.576, 2.187)
    round(root, charcoal, 0, 0.606, -2.124, 2.394, 0.184, 0.175, 0.043)
    grille(root, 0, 0.802, -2.084, 1.199, 0.272, -1, 4)
  } else {
    round(root, black, 0, 0.737, 0, 1.513, 0.556, 2.587, 0.111)
    for (const i of sides)
      for (const j of sides) {
        line(root, charcoal, [0, 0.81, 0.561 * j], [1.139 * i, 0.449, 1.463 * j], 0.346, 0.433)
        axle(root, steel, 0.747 * i, 0.582, 1.143 * j, 0.162, 0.278, 1)
        pipe(
          root,
          black,
          0.038,
          i * 0.716,
          [0.922, 0.335 * j],
          [0.798, 0.842 * j],
          [0.621, 1.45 * j],
          [0.414, 1.486 * j],
        )
      }
  }
  drum(root, tire, 0, base - 0.187, 0, road ? 1.024 : 0.773, 0.329, [], 0, 48)
  drum(root, steel, 0, base - 0.101, 0, 1.112, 0.102, [], 1, 48)
  drum(p, black, 0, base - 0.021, 0, 1.135, 0.112, [], 0, 56)
  for (let j = 0; j < 50; j++) {
    const [x, z] = arc(1.124, j, 50)
    drum(p, steel, x, base - 0.009, z, 0.026, 0.113, [], 1, 6)
  }
  round(p, charcoal, 0, base + 0.129, 0.261, b * 2, 0.316, 3.672, 0.089)
  round(p, c, 0, base + 0.296, 0.231, b * 2 + 0.023, 0.113, 3.676, 0.044)
  cab(p, m.cab, road ? 0.937 : 1.042, 1.891, 1.699, c)
  // Cast, radiused tails with a real plan profile, smaller on the road carrier.
  const end = road ? 2.174 : 2.376
  const contour = [
    [-b, 1.212],
    [-b, end - 0.5],
    [-b + 0.087, end - 0.266],
    [-b + 0.33, end - 0.086],
    [-b * 0.576, end],
    [b * 0.576, end],
    [b - 0.33, end - 0.086],
    [b - 0.087, end - 0.266],
    [b, end - 0.5],
    [b, 1.212],
  ]
  const ballast = joint(p, 'Cast swing ballast')
  ballast.rotation.z = half
  panel(ballast, black, base + 0.412, 0.308, contour)
  panel(
    ballast,
    c,
    base + 0.818,
    0.603,
    contour.map(([x, z]) => [x * 0.997, z - 0.016]),
  )
  panel(
    ballast,
    charcoal,
    base + 1.115,
    0.053,
    contour.map(([x, z]) => [x * 0.964, z - 0.051]),
  )
  round(p, c, 0, base + 0.827, 1.051, 2 * b - 0.095, 0.856, 1.509, 0.134)
  round(p, c, 0, base + 1.251, 1.041, 1.483, 0.282, 1.478, 0.071)
  round(p, black, 0, base + 1.387, 0.94, 1.371, 0.054, 0.94, 0.025)
  for (let j = 0; j < 12; j++) box(p, carbon, 0, base + 1.419, 0.596 + j * 0.067, 1.303, 0.035, 0.026, [], 1)
  const ex = road ? 1.045 : 1.052
  round(p, c, ex, base + 0.754, -0.58, 0.481, 0.927, 1.939, 0.122)
  round(p, charcoal, ex, base + 1.176, -0.57, 0.452, 0.146, 1.841, 0.053)
  for (const i of sides) {
    const x = i * b
    service(p, i, b - 0.057, base + 0.786, 0.845, 0.754, 0.965, c, true)
    service(p, i, b - 0.053, base + 0.786, 1.549, 0.754, 0.38, c)
    hazard(p, i, b + 0.008, base + 0.921, 1.584, 0.182)
    pipe(
      p,
      black,
      0.024,
      x,
      [base + 1.166, 0.583],
      [base + 1.701, 0.583],
      [base + 1.813, 0.694],
      [base + 1.813, 1.456],
      [base + 1.694, 1.536],
      [base + 1.067, 1.536],
    )
    for (const z of [0.623, 1.487]) {
      line(p, black, [x, base + 1.138, z], [x * 0.811, base + 1.112, z], 0.036)
      drum(p, steel, x, base + 1.159, z, 0.044, 0.089, [], 1)
    }
    lamp(p, i * 0.57, base + 0.694, end - 0.019, 0.251, true)
    round(p, black, x, base + 0.152, 0.144, 0.123, 0.231, 1.095, 0.036)
    for (let k = 0; k < 6; k++) hex(p, x + i * 0.068, base + 0.148, -0.307 + k * 0.174, 0.016)
  }
  hazard(p, 1, b + 0.015, base + 0.857, -1.246)
  for (const z of [-0.968, -0.063]) service(p, 1, b - 0.018, base + 0.767, z, 0.698, 0.753, c, z < -0.5)
  grille(p, ex, base + 0.763, -1.525, 0.483, 0.598, -1)
  stack(p, road ? 0.56 : 0.863, base + 1.144, 1.411, road ? 0.655 : 0.822, 0.074)
  stack(p, -0.753, base + 1.064, 1.313, 0.462, 0.083, true)
  round(p, black, 0, base + 0.921, end - 0.001, b * 1.129, 0.315, 0.048, 0.022)
  decal(p, m.name, 0, base + 0.922, end + 0.027, 1.409, 0.259, 0)
  bars(p, 0, base + 0.427, end + 0.01, b * 1.011, 0.123)
  // Step, grab rail, inspection hatch, fuel filler and emergency stop.
  const stepX = road ? -1.318 : -1.461
  round(p, black, stepX, base + 0.272, -0.579, 0.249, 0.091, 1.708, 0.032)
  for (let j = 0; j < 11; j++)
    box(p, steel, stepX, base + 0.321, -1.282 + j * 0.126, 0.181, 0.014, 0.023, [], 1)
  pipe(
    p,
    black,
    0.028,
    stepX,
    [base + 0.31, 0.247],
    [base + 1.239, 0.247],
    [base + 1.379, 0.171],
    [base + 1.379, -0.024],
    [base + 1.212, -0.093],
    [base + 0.293, -0.093],
  )
  drum(p, black, ex, base + 1.241, -0.15, 0.107, 0.147)
  drum(p, steel, ex, base + 1.326, -0.15, 0.091, 0.041, [], 1, 12)
  axle(p, gold, b + 0.034, base + 1.076, 0.19, 0.085, 0.057)
  axle(p, red, b + 0.074, base + 1.076, 0.19, 0.052, 0.073)
  for (const i of sides) {
    const x = 0.32 + i * 0.275
    panel(p, c, x, 0.104, [
      [base + 0.122, 0.019],
      [base + 0.122, -1.392],
      [base + 0.467, -1.392],
      [base + 0.531, -0.523],
      [base + 0.289, -0.042],
    ])
    for (let k = 0; k < 6; k++) hex(p, x + i * 0.062, base + 0.314, -1.283 + 0.138 * k, 0.021)
  }
}

export function excavator(g, m, root, front, f) {
  const { joint, box, panel, axle, round, line, pipe, anim, ram, hose, hex, pin, lamp, decal, hazard } = g
  const c = m.paint,
    road = m.id === 'cobalt',
    a = f.arm,
    d = f.stick,
    S = a / 4.55
  const p = joint(root, 'Superstructure'),
    boom = joint(p, 'Boom', ...f.start),
    stick = joint(p, 'Dipper')
  carrier(g, m, root, p, f)
  const tool = bucket(g, m, p, f)
  const top = [
    [0.102, 0.123],
    [0.314, -0.268],
    [0.753, -a * 0.412],
    [0.783, -a * 0.503],
    [0.211, -a * 0.971],
    [0.137, -a - 0.097],
  ]
  const floor = [
    [-0.115, -a - 0.09],
    [-0.202, -a * 0.935],
    [0.062, -a * 0.515],
    [0.018, -a * 0.405],
    [-0.321, -0.447],
    [-0.24, 0.053],
  ]
  panel(boom, c, 0, 0.413, [...top, ...floor])
  panel(stick, c, 0, 0.352, [
    [0.192, 0.542],
    [0.343, 0.201],
    [0.282, -0.562],
    [0.141, -d],
    [0.026, -d - 0.086],
    [-0.14, -d],
    [-0.228, -0.277],
    [-0.294, 0.278],
    [-0.153, 0.549],
  ])
  pin(boom, 0, 0, 0, 0.196, 0.761)
  pin(boom, 0, 0, -a, 0.172, 0.644)
  pin(stick, 0, 0.139, 0.412, 0.131, 0.521)
  const liftHead = [0, 0.189, -0.524 * a]
  pin(boom, ...liftHead, 0.177, 0.856)
  pin(boom, 0, 0.751, -0.441 * a, 0.121, 0.391)
  for (const i of sides) {
    const b = [i * 0.364, liftHead[1], liftHead[2]],
      tail = [0.32 + i * 0.383, f.start[1] + 0.14, -1.294]
    pin(p, ...tail, 0.121, 0.187)
    const cylinder = ram(p, c, 0.052, 1.018 * S),
      feed = hose(p, 0.018, 2, 0.052)
    anim.push(() => {
      const end = at(f.start, b, f.a)
      cylinder(tail, end)
      feed(
        [tail[0], tail[1] + 0.117, -1.092],
        [tail[0] + i * 0.221, tail[1] + 0.142, -1.698],
        [tail[0] + i * 0.164, tail[1] + 0.464, -1.852],
        tail.map((v, j) => v * 0.804 + end[j] * 0.196),
      )
    })
    // Weld beads at the doubler plates, service marks and toe welds.
    const x = i * 0.213
    panel(boom, c, x, 0.023, [
      [0.18, -0.262],
      [0.284, -0.34],
      [0.579, -1.604],
      [0.113, -1.375],
      [-0.11, -0.638],
      [-0.176, -0.249],
    ])
    panel(boom, c, x, 0.024, [
      [0.064, -a * 0.763],
      [0.311, -a * 0.787],
      [0.117, -a * 0.979],
      [-0.12, -a * 0.934],
    ])
    pipe(boom, edge, 0.012, x, ...top.slice(1, -1))
    pipe(boom, edge, 0.011, x, ...floor.slice(1, -1))
    pipe(stick, edge, 0.012, x * 0.838, [0.254, -0.594], [0.146, -d + 0.059])
    round(boom, black, 0.219 * i, 0.41, -0.504 * a, 0.037, 0.297, 1.184 * S, 0.015)
    decal(boom, m.name, i * 0.24, 0.413, -0.504 * a, 1.136 * S, 0.248, i * half)
    hazard(boom, i, 0.231, 0.212, -0.914 * a, 0.127)
    hazard(stick, i, 0.184, 0.011, -0.48 * d, 0.235)
    for (let k = 0; k < 3; k++) hex(stick, i * 0.181, -0.023, -0.199 * d - 0.127 * k, 0.014)
    // Chrome rigid lines are clipped to the boom. Service loops at the
    // stick knuckle pivot with the boom and the independently driven dipper.
    for (const j of sides) {
      const xx = 0.431 * i + 0.023 * j
      pipe(
        boom,
        black,
        0.017,
        xx,
        [0.367, -0.284],
        [0.821, -0.418 * a],
        [0.844, -0.499 * a],
        [0.254, -0.965 * a],
      )
      // A rigid return elbow keeps the crimp and the flex loop on separate sides of the ferrule.
      line(stick, steel, [xx, 0.409, 0.169], [xx, 0.504, 0.2564], 0.032, 0, 1)
      line(stick, bronze, [xx, 0.453, 0.2095], [xx, 0.49, 0.2435], 0.048, 0, 1)
      pipe(stick, black, 0.016, xx, [0.409, 0.169], [0.359, -0.543], [0.211, -d + 0.246], [0.16, -d + 0.131])
    }
    // A pair of standoffs holds the two return lines outside the stick cheek.
    for (const z of [-0.51, -d + 0.254]) {
      const y = z === -0.51 ? 0.359 : 0.211
      line(stick, steel, [i * 0.176, y - 0.042, z], [i * 0.46, y - 0.042, z], 0.042, 0.051)
    }
    const pivotHoses = sides.map(() => hose(p, 0.014, 1))
    const rootHose = hose(p, 0.017, 2, 0.045)
    anim.push(() => {
      const x = 0.431 * i
      sides.forEach((j, index) => {
        const lane = x + j * 0.023
        // Keep each return on its own side of the ferrule during crowd.
        pivotHoses[index](
          at(f.start, [lane, 0.254, -0.965 * a], f.a),
          at(f.start, [lane + i * 0.23, 0.31, -a - 0.25], f.a),
          at(f.elbow, [lane, 0.962, 0.68], f.b),
          at(f.elbow, [lane, 0.506, 0.25824], f.b),
        )
      })
      rootHose(
        [0.32 + x, 1.781, 0.313],
        [0.32 + x, 2.527, 0.306],
        at(f.start, [x, 0.657, 0.143], f.a),
        at(f.start, [x, 0.367, -0.284], f.a),
      )
    })
  }
  for (const [y, z] of [
    [0.458, -0.533],
    [0.779, -a * 0.387],
    [0.841, -a * 0.49],
    [0.632, -a * 0.668],
    [0.37, -a * 0.876],
  ])
    box(boom, steel, 0, y, z, 0.421, 0.087, 0.049)
  for (let j = 0; j < 5; j++) box(stick, steel, 0, 0.38 - j * 0.038, -0.259 - 0.473 * j, 0.413, 0.104, 0.048)
  lamp(boom, 0.236, 0.593, -1.389, 0.191)
  const push = ram(p, c, 0.059, 1.296 * S)
  anim.push((s) => {
    p.rotation.y = f.yaw ?? s.slew ?? 0
    boom.rotation.x = f.a
    stick.position.fromArray(f.elbow)
    stick.rotation.x = f.b
    push(at(f.start, [0, 0.751, -0.441 * a], f.a), at(f.elbow, [0, 0.139, 0.412], f.b))
  })
  wrist(g, p, m, f, stick, tool)
}

// Protected auxiliary quick couplers mounted on the moving loader arm.
// The connection block and hose bends stay clear of the bucket pivot.
function auxiliaryBlock(g, arm, tool, bx, f) {
  const { box, round, drum, axle, pipe, line, hex, pin, hose, anim } = g
  const x = -bx - 0.074,
    y = f.delta[1] + 0.396,
    z = f.delta[2] + 0.091
  round(arm, carbon, x, y, z, 0.084, 0.323, 0.214, 0.032)
  for (const i of sides) {
    const a = y + i * 0.081
    axle(arm, steel, x - 0.061, a, z, 0.059, 0.107, 1, 14)
    axle(arm, bronze, x - 0.114, a, z, 0.048, 0.069, 1, 6)
    axle(arm, tire, x - 0.149, a, z, 0.043, 0.045, 0, 14)
    axle(arm, i > 0 ? 0xbc3024 : 0x156d8e, x - 0.158, a, z, 0.046, 0.027, 0, 14)
    pipe(
      arm,
      black,
      0.015,
      x - 0.063,
      [a, z],
      [a + 0.084, z - 0.062],
      [a + 0.298, z - 0.034],
      [a + 0.427, z + 0.132],
    )
    for (const j of sides) hex(arm, x - 0.047, a + j * 0.059, z - 0.089, 0.011)
    // spring-loaded lock and replaceable wear pads on the back plate
    const xx = i * bx * 0.718
    box(tool, black, xx, 0.063, 0.161, 0.139, 0.324, 0.081)
    drum(tool, steel, xx, 0.083, 0.217, 0.021, 0.349, [], 1)
    for (let j = 0; j < 9; j++) drum(tool, carbon, xx, -0.02 + j * 0.021, 0.217, 0.041, 0.01, [], 1, 12)
    pin(tool, xx, 0.201, 0.211, 0.041, 0.117)
    box(tool, bronze, xx, 0.229, 0.155, 0.099, 0.034, 0.176)
    axle(arm, steel, i * (bx + 0.084), -0.091, 0.047, 0.039, 0.031, 1, 8)
    for (const j of sides) {
      const a = i * bx * 0.477 + 0.064 * j
      line(tool, edge, [a, -0.133, 0.098], [a, 0.116, 0.131], 0.036, 0.091)
    }
  }
}
