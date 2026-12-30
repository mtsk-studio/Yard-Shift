import { crushedRock } from './aggregate.js'
import { sides, half, black, charcoal, tire, steel, bright, gold, white, red } from './heavy-parts.js'
import { at, arc, carbon, edge, bronze } from './plant-detail.js'

// Road-going cab-over, central passenger compartment on an articulated
// tractor, or offset mining cab on an elevated walk-around maintenance deck.
function roadCab(g, m, p) {
  const { cab, box, round, drum, grille, steps, pipe, service, hazard, stack, lamp, hex, decal } = g
  const c = m.paint
  cab(p, [0, m.cab[1], m.cab[2]], 2.35, 2, 1.94, c)
  round(p, c, 0, 1.076, -3.438, 2.338, 0.97, 0.796, 0.105)
  round(p, black, 0, 0.53, -3.646, 2.402, 0.564, 0.461, 0.097)
  round(p, c, 0, 0.458, -3.72, 2.45, 0.329, 0.398, 0.068)
  grille(p, 0, 1.16, -3.853, 1.608, 1.17, -1, 12)
  round(p, charcoal, 0, 0.469, -3.907, 1.64, 0.258, 0.064, 0.031)
  for (let j = 0; j < 4; j++) round(p, steel, 0, 0.843 + j * 0.217, -3.937, 1.54, 0.041, 0.05, 0.012)
  decal(p, 'GRANITE', 0, 1.491, -3.969, 1.07, 0.187, Math.PI)
  decal(p, 'YS 18', 0, 0.433, -3.944, 0.47, 0.127, Math.PI, '#172028', '#f0efdc')
  round(p, c, 0, 3.13, -2.884, 2.228, 0.203, 1.82, 0.095)
  round(p, tire, 0, 2.973, -3.878, 2.363, 0.158, 0.161, 0.033, [0.12, 0, 0])
  for (let k = -2; k <= 2; k++) round(p, 0xf19428, k * 0.394, 3.082, -3.898, 0.11, 0.052, 0.079, 0.019)
  round(p, carbon, 0, 3.244, -2.29, 1.13, 0.118, 0.412, 0.046)
  for (const i of sides) {
    const x = i * 1.025
    lamp(p, x, 0.746, -3.886, 0.429)
    round(p, white, x, 0.419, -3.914, 0.242, 0.081, 0.039, 0.026)
    for (let k = 0; k < 3; k++) box(p, charcoal, x, 1.084 + k * 0.078, -3.849, 0.254, 0.044, 0.043)
    steps(p, i, 1.161, 0.34, -3.341, 0.84, 0.474, 3)
    pipe(p, black, 0.021, 0.942 * i, [1.34, -3.25], [1.34, -3.046], [1.09, -3.027], [1.09, -2.839])
    const tank = i > 0 ? steel : charcoal
    round(p, tank, i * 0.847, 0.724, -0.635, 0.707, 0.727, 1.63, 0.153)
    for (const j of sides) {
      round(p, black, i * 0.847, 0.724, -0.635 + j * 0.501, 0.729, 0.753, 0.09, 0.044)
      hex(p, i * 1.22, 0.524, -0.635 + j * 0.501, 0.021)
      drum(p, steel, i * 0.82, 1.099, -0.635 + j * 0.508, 0.06, 0.071, [], 1)
    }
    if (i > 0) {
      drum(p, black, 0.929, 1.13, -0.639, 0.093, 0.131)
      hazard(p, i, 1.207, 0.822, -0.55, 0.214)
    } else service(p, i, 1.183, 0.76, -0.635, 0.51, 0.805, carbon, true)
    for (const y of [0.405, 0.603]) round(p, steel, i * 1.233, y, -0.644, 0.092, 0.082, 1.83, 0.022)
    for (let k = 0; k < 6; k++) box(p, 0xf69f21, i * 1.264, 0.608, -1.324 + k * 0.294, 0.042, 0.042, 0.119)
  }
  stack(p, 0.789, 1.058, -1.651, 1.774, 0.069)
  stack(p, -0.812, 1.028, -1.642, 1.575, 0.078, true)
}

function tractor(g, m, root, p) {
  const { box, round, cab, grille, steps, pipe, service, stack, lamp, decal, drum, hazard, coupling } = g,
    c = m.paint
  cab(p, m.cab, 1.77, 1.91, 1.86, c)
  coupling(p, root, 1.026, 0.532, 0.971)
  round(p, charcoal, 0, 1.21, -2.735, 1.448, 0.783, 3.85, 0.136)
  round(p, c, 0, 1.665, -2.682, 2.388, 0.315, 2.017, 0.073)
  round(p, c, 0, 1.794, -4.618, 1.974, 1.386, 0.643, 0.146, [0.082, 0, 0])
  round(p, carbon, 0, 2.498, -4.596, 1.687, 0.093, 0.533, 0.04, [0.082, 0, 0])
  grille(p, 0, 1.757, -4.942, 1.693, 1.174, -1, 14)
  round(p, charcoal, 0, 0.716, -4.759, 2.428, 0.369, 0.514, 0.091)
  decal(p, 'TERRA', 0, 2.023, -5.041, 0.986, 0.222, Math.PI)
  stack(p, 0.827, 1.724, -2.09, 1.931, 0.09)
  stack(p, -0.719, 1.772, -2.01, 1.318, 0.107, true)
  round(p, c, 0, 1.692, -1.681, 1.895, 0.646, 1.037, 0.089)
  for (const i of sides) {
    const x = 1.243 * i
    service(p, i, 0.977, 1.984, -4.226, 0.593, 1.079, c, true)
    service(p, i, 0.941, 1.737, -1.681, 0.445, 0.894)
    hazard(p, i, 0.998, 1.76, -1.521)
    round(p, c, i * 1.191, 1.293, -4.274, 0.501, 0.338, 0.992, 0.05)
    lamp(p, i * 1.186, 1.307, -4.771, 0.407)
    steps(p, i, 1.216, 0.41, -1.525, 1.412, 0.527, 5)
    pipe(
      p,
      black,
      0.026,
      x,
      [1.797, -3.684],
      [2.67, -3.684],
      [2.786, -3.574],
      [2.786, -2.222],
      [2.651, -2.093],
      [1.688, -2.093],
    )
    pipe(p, black, 0.026, x, [2.278, -3.684], [2.278, -2.093])
    pipe(
      p,
      black,
      0.026,
      x,
      [1.721, -1.091],
      [2.361, -1.091],
      [2.441, -1.185],
      [2.441, -1.641],
      [1.826, -1.641],
    )
    for (const z of [-3.68, -2.09, -1.09]) box(p, c, i * 1.178, 1.771, z, 0.192, 0.14, 0.14)
    drum(root, tire, 0.895 * i, 1.217, 0.426, 0.213, 0.529)
    for (let j = 0; j < 4; j++) drum(root, charcoal, 0.895 * i, 1.062 + j * 0.092, 0.426, 0.231, 0.039)
    round(root, black, 0.958 * i, 0.992, 4.14, 0.881, 1.215, 0.09, 0.034, [0.152, 0, 0])
    box(root, white, 0.958 * i, 0.622, 4.24, 0.782, 0.058, 0.019)
  }
}

function miningCab(g, m, p) {
  const { round, box, cab, grille, pipe, tube, service, lamp, stack, decal, hazard, ladder, drum, hex } = g,
    c = m.paint
  cab(p, m.cab, 1.67, 1.91, 1.86, c)
  round(p, charcoal, 0, 1.467, -3.113, 2.148, 1.213, 2.604, 0.141)
  round(p, c, 0, 2.19, -3.224, 4.096, 0.281, 2.561, 0.081)
  round(p, c, 0.889, 2.932, -2.988, 1.894, 1.287, 1.813, 0.178)
  round(p, black, 0.89, 3.563, -3.025, 1.519, 0.089, 1.505, 0.041)
  grille(p, 0, 1.516, -4.456, 2.213, 1.15, -1, 15)
  decal(p, 'QUARRY', 0, 1.734, -4.553, 1.257, 0.275, Math.PI)
  round(p, c, 0, 0.823, -4.233, 3.666, 0.44, 0.742, 0.105)
  for (let k = -3; k <= 3; k++) box(p, black, k * 0.364, 0.818, -4.604, 0.197, 0.141, 0.026)
  stack(p, 0.372, 3.432, -2.45, 0.808, 0.084)
  stack(p, 1.313, 3.446, -2.41, 0.513, 0.102, true)
  service(p, 1, 1.833, 2.963, -2.946, 0.869, 1.412, c, true)
  hazard(p, 1, 1.877, 3.423, -2.673, 0.182)
  grille(p, 0.899, 2.921, -3.88, 1.43, 0.844, -1)
  ladder(p, -1.527, 0.514, -4.701, 1.893, 0.518)
  for (const i of sides) {
    const x = i * 1.97
    lamp(p, 1.598 * i, 1.957, -4.441, 0.604)
    round(p, charcoal, 1.594 * i, 1.992, -4.036, 0.721, 0.303, 0.855, 0.04)
    pipe(
      p,
      gold,
      0.032,
      x,
      [2.283, -4.338],
      [3.179, -4.338],
      [3.257, -4.209],
      [3.257, -2.133],
      [2.192, -2.133],
    )
    for (const z of [-4.295, -3.562, -2.81, -2.133]) {
      drum(p, gold, x, 2.757, z, 0.028, 0.98)
      drum(p, black, x, 2.34, z, 0.052, 0.139)
    }
    pipe(p, gold, 0.027, x, [2.781, -4.338], [2.781, -2.133])
    for (const y of [2.756, 3.237])
      tube(p, gold, 0.031, [
        [-1.081, y, -4.37],
        [1.956, y, -4.37],
      ])
    for (const y of [0.86, 2.186]) box(p, black, -1.527 + i * 0.258, y, -4.466, 0.076, 0.055, 0.522)
    tube(p, gold, 0.032, [
      [-1.527 + i * 0.314, 2.164, -4.644],
      [-1.527 + i * 0.314, 3.23, -4.644],
      [-1.527 + i * 0.314, 3.291, -4.344],
      [-1.527 + i * 0.314, 2.232, -4.344],
    ])
    for (const y of [0.764, 1.143]) box(p, steel, i * 1.712, y, -4.55, 0.19, 0.15, 0.134)
    round(p, black, 0.942 * i, 0.886, -1.092, 0.797, 1.134, 1.029, 0.159)
    service(p, i, 1.333, 0.917, -1.082, 0.795, 0.856, charcoal)
    hazard(p, i, 1.381, 1.08, -1.188, 0.214)
  }
  for (const x of [-1.08, -0.036, 0.911, 1.966]) drum(p, gold, x, 2.783, -4.377, 0.028, 0.915)
}

function aggregate(g, p, b, h, start, length) {
  const { panel, round } = g
  const soil = [0x8c7053, 0x6a5746, 0x79634e, 0xa48867, 0x927353]
  // A banked mound and a deterministic scatter of angular broken rock.
  panel(p, soil[2], 0, b * 1.823, [
    [0, start],
    [0.67 * h, start],
    [0.82 * h, start + length * 0.18],
    [0.86 * h, start + length * 0.62],
    [0.65 * h, start + length],
    [0, start + length],
  ])
  crushedRock(p, 630, (random) => {
    const u = random(),
      x = (random() * 2 - 1) * 0.817,
      r = h * (0.04 + 0.112 * random() ** 1.7)
    const y = h * (0.94 - 0.131 * x * x - 0.536 * (u - 0.53) ** 2 + 0.028 * random())
    return [x * b, y, start + r + u * (length - r * 2), r]
  })
}

export function tipper(g, m, root, front, f) {
  const {
    box,
    round,
    axle,
    joint,
    anim,
    panel,
    line,
    pipe,
    pin,
    ram,
    hose,
    lamp,
    bars,
    hex,
    hitch,
    decal,
    hazard,
  } = g
  const c = m.paint,
    w = m.width,
    b = 0.461 * w,
    mine = m.id === 'quarry',
    road = m.id === 'granite'
  const { hinge, depth } = f,
    H = mine ? 2.048 : road ? 1.222 : 1.487,
    y = hinge[1],
    z = hinge[2]
  const bed = joint(root, 'Tipping body', ...hinge)
  const gate = joint(bed, 'Top-hung discharge gate', 0, H, 0.362),
    load = joint(bed, 'Crushed rock', 0, 0.089, 0)
  const start = (m.id === 'terra' ? 0.706 : 0.4) - depth,
    rake = road ? 0.084 : mine ? 0.69 : 0.82,
    nose = start + rake
  const railStart = m.id === 'terra' ? 0.249 : -m.length * 0.5 + 0.438
  for (let k = 0; k < 6; k++)
    box(root, black, 0, y - 0.321, railStart + ((z - railStart) * k) / 5, w * 0.526, 0.225, 0.153)
  for (const i of sides) {
    const x = i * w * 0.224
    round(root, black, x, y - 0.307, (railStart + z) / 2, 0.175, 0.409, z - railStart + 0.09, 0.035)
    line(root, steel, [x, y - 0.24, railStart], [x, y - 0.24, z], 0.024)
    for (let k = 0; k < 11; k++)
      hex(root, x + i * 0.088, y - 0.197, railStart + ((z - railStart) * k) / 10, 0.019)
  }
  if (road) roadCab(g, m, front)
  else if (mine) miningCab(g, m, front)
  else tractor(g, m, root, front)
  const length = 0.34 - nose
  round(bed, charcoal, 0, 0, nose + length / 2, 2 * b, 0.155, length, 0.036)
  panel(bed, c, 0, 2 * b, [
    [0, nose + 0.065],
    [H, start + 0.093],
    [H, start - 0.086],
    [0, nose - 0.132],
  ])
  // Mining rock canopy protects the cab roof when charging from above.
  const visor = mine ? 3.012 : road ? 0.468 : 0.304
  const sy = mine ? 2.594 : H + 0.158
  panel(bed, c, 0, b * 2 + 0.077, [
    [H - 0.169, start + 0.08],
    [sy - 0.121, start - 0.17],
    [sy - 0.121, start - visor],
    [sy + 0.04, start - visor],
    [sy + 0.04, start - 0.056],
    [H, start + 0.121],
  ])
  for (let k = 1; k <= 5; k++)
    round(bed, carbon, 0, -0.094, nose + (length * k) / 6, b * 1.86, 0.104, 0.157, 0.024)
  for (const i of sides) {
    const x = i * b
    const contour = [
      [0.007, 0.34],
      [0.016, nose - 0.126],
      [H - 0.023, start - 0.06],
      [H, 0.344],
    ]
    panel(bed, c, x, 0.125, contour)
    for (const [dy, sz, width] of [
      [H, start, 0.207],
      [0.044, nose, 0.163],
    ]) {
      round(bed, c, x, dy, (sz + 0.31) * 0.5, width, 0.136, 0.56 - sz, 0.027)
      box(bed, edge, x, dy + 0.07, (sz + 0.31) * 0.5, width * 0.82, 0.012, 0.444 - sz, [], 1)
    }
    const n = road ? 7 : mine ? 5 : 6
    for (let j = 0; j <= n; j++) {
      const a = j / n,
        bottom = nose + (0.251 - nose) * a,
        top = start + (0.251 - start) * a
      line(
        bed,
        road ? 0xa9aaa4 : 0xb27921,
        [x + i * 0.059, 0.051, bottom],
        [x + i * 0.059, H, top],
        road ? 0.028 : 0.04,
        road ? 0.162 : 0.227,
      )
      line(
        bed,
        c,
        [x + i * 0.071, 0.066, bottom],
        [x + i * 0.071, H, top],
        road ? 0.06 : 0.109,
        road ? 0.117 : 0.18,
      )
      for (const [yy, zz] of [
        [0.136, bottom],
        [H - 0.129, top],
      ])
        hex(bed, x + i * (road ? 0.106 : 0.129), yy, zz, 0.016)
      if (j < n)
        box(
          bed,
          road ? gold : white,
          x + i * 0.087,
          0.076,
          bottom + (length / n) * 0.49,
          0.012,
          0.04,
          (length / n) * 0.6,
        )
    }
    if (!road) {
      line(bed, c, [x, 0.143, nose], [x, H, start], 0.231, 0.204)
      panel(bed, c, x, 0.189, [
        [H - 0.129, start + 0.084],
        [sy - 0.015, start - visor * 0.7],
        [sy, start - 0.036],
        [H, start + 0.154],
      ])
    }
    const idz = length * -0.474
    round(bed, black, x + 0.128 * i, H * 0.673, idz, 0.045, H * 0.244, 1.47, 0.019)
    decal(bed, m.name, x + 0.155 * i, H * 0.673, idz, 1.414, H * 0.222, i * half)
    hazard(bed, i, b + 0.071, H * 0.305, -0.092, 0.231)
    pin(bed, x, 0.013, 0, 0.122, 0.23)
    for (let j = 0; j < 4; j++) {
      const z = nose + 0.197 + ((length - 0.487) * j) / 3
      round(bed, black, x + i * 0.109, 0.053, z, 0.062, 0.082, 0.142, 0.016)
      round(bed, 0xff9721, x + i * 0.133, 0.053, z, 0.036, 0.047, 0.109, 0.012)
    }
    round(gate, carbon, x * 0.851, -H + 0.207, 0.144, 0.153, 0.379, 0.098, 0.026)
    for (let j = 0; j < 3; j++)
      g.drum(gate, steel, x * 0.851, -H + 0.09 + 0.111 * j, 0.197, 0.027, 0.027, [half, 0, 0], 1, 6)
    round(bed, black, x, 0.259, 0.223, 0.162, 0.11, 0.223, 0.028)
    pin(bed, x, 0.244, 0.19, 0.062, 0.22)
    const latch = joint(bed, 'Discharge latch', x + i * 0.076, 0.243, 0.189)
    line(latch, charcoal, [0, 0, 0], [0, -0.139, 0.281], 0.067, 0.079)
    g.axle(latch, steel, -i * 0.052, -0.143, 0.293, 0.043, 0.123, 1)
    anim.push(() => {
      latch.rotation.x = -Math.min(1, f.a * 9) * 0.872
    })
    line(root, black, [x, y, z], [x * 0.47, y - 0.294, z], 0.15, 0.157)
    pin(bed, x, H, 0.362, 0.101, 0.28)
    round(gate, c, x * 0.942, -H * 0.5, 0, 0.129, H, 0.171, 0.027)
    round(gate, black, x * 0.962, 0.021, -0.051, 0.121, 0.127, 0.33, 0.033)
    const a = [i * (road ? 0.176 : mine ? 0.287 : 0.164) * w, y * 0.465, road ? -0.772 : mine ? -0.352 : 0.77]
    const b0 = [a[0], -0.113, -0.601 * depth]
    const actuator = ram(root, c, road ? 0.077 : 0.104, road ? 0.884 : 1.061, 5)
    const feed = hose(root, 0.016)
    pin(root, ...a, 0.126, 0.271)
    pin(bed, ...b0, 0.103, 0.324)
    line(root, carbon, [i * w * 0.22, y - 0.321, a[2] - 0.135], a, 0.213, 0.235)
    line(bed, carbon, b0, [b0[0], -0.051, b0[2] - 0.301], 0.154, 0.163)
    anim.push(() => {
      const dest = at(hinge, b0, f.a)
      actuator(a, dest)
      const q = a.map((v, j) => v + (dest[j] - v) * 0.127)
      feed(
        [a[0] * 0.728, y - 0.396, a[2] - 0.434],
        [a[0] * 1.123, y - 0.606, a[2] - 0.471],
        [a[0], q[1], q[2] - 0.312],
        q,
      )
    })
    round(root, black, 0.708 * x, y - 0.268, z + 0.223, 0.581, 0.264, 0.247, 0.043)
    lamp(root, 0.708 * x, y - 0.268, z + 0.338, 0.424, true)
    line(root, black, [i * w * 0.224, y - 0.299, z - 0.153], [x * 0.82, y - 0.264, z + 0.23], 0.142, 0.151)
  }
  round(gate, c, 0, -H * 0.5, 0, b * 1.821, H, 0.12, 0.034)
  for (let j = -2; j <= 2; j++) round(gate, c, j * b * 0.321, -H * 0.5, 0.074, 0.129, H, 0.09, 0.018)
  for (const y of [-0.011, -H + 0.051]) round(gate, c, 0, y, 0.061, b * 1.926, 0.121, 0.14, 0.032)
  bars(gate, 0, -H * 0.759, 0.144, b * 1.773, 0.191, 10)
  decal(gate, m.name, 0, -H * 0.329, 0.129, 1.369, 0.314, 0)
  axle(root, black, 0, y - 0.064, z, 0.112, b * 1.912)
  round(root, black, 0, y - 0.521, z + 0.219, w * 0.812, 0.184, 0.132, 0.03)
  bars(root, 0, y - 0.517, z + 0.291, w * 0.774, 0.147)
  hitch(root, y - 0.484, z + 0.295, 0.077)
  aggregate(g, load, b - 0.133, H, nose + 0.104, length - 0.212)
  anim.push((s) => {
    bed.rotation.x = f.a
    gate.rotation.x = -f.a - Math.max(0, f.a - 0.345) * 0.62
    const releasing = Math.max(0, (f.a - 0.449) / 0.501)
    load.visible = !!s.loaded || s.fill > 0
    load.scale.y = Math.max(0.01, s.fill ?? 1) * (1 - 0.58 * releasing)
    load.scale.z = 1 - 0.46 * releasing
    load.position.z = releasing * 0.155
  })
}
