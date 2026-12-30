import { sides, half, black, charcoal, tire, steel, bright, gold, white, red } from './heavy-parts.js'
import { at, add, arc, carbon, edge, bronze } from './plant-detail.js'

export function grader(g, m, p, front, f) {
  const {
    joint,
    anim,
    box,
    cab,
    bars,
    grille,
    panel,
    round,
    stack,
    pipe,
    line,
    axle,
    drum,
    hex,
    hitch,
    service,
    steps,
    lamp,
    decal,
    hazard,
    pin,
    hose,
    ram,
  } = g
  const c = m.paint
  round(p, black, 0, 0.922, 0.114, 1.37, 0.612, 3.796, 0.156)
  round(p, c, 0, 1.287, 0.091, 1.987, 0.365, 3.773, 0.081)
  cab(p, m.cab, 1.468, 1.954, 1.628, c, true)
  round(p, c, 0, 1.383, 0.912, 2.204, 0.392, 2.166, 0.095)
  round(p, c, 0, 1.876, 1.884, 2.193, 1.162, 1.047, 0.157)
  round(p, c, 0, 1.869, -1.245, 1.612, 1.349, 1.875, 0.113)
  round(p, c, 0, 2.498, -1.233, 1.557, 0.276, 1.641, 0.106)
  round(p, charcoal, 0, 1.941, -2.124, 1.711, 1.623, 0.294, 0.091)
  grille(p, 0, 1.995, -2.259, 1.453, 1.247, -1, 17)
  decal(p, 'RIDGE', 0, 2.373, -2.365, 1.023, 0.219, Math.PI)
  grille(p, 0, 1.974, 2.384, 1.439, 0.706, 1, 10)
  decal(p, m.name, 0, 2.009, 2.488, 1.153, 0.221, 0)
  bars(p, 0, 1.531, 2.412, 1.919, 0.136)
  stack(p, 0.462, 2.544, -0.883, 0.984, 0.088)
  stack(p, -0.46, 2.53, -1.251, 0.567, 0.099, true)
  hitch(p, 1.186, 2.386, 0.166)
  // Winch drum, cheeks, spiral rope wraps and lower fairlead.
  axle(p, charcoal, 0, 0.919, 2.198, 0.346, 1.071, 0, 24)
  for (let j = -8; j <= 8; j++) axle(p, steel, j * 0.044, 0.919, 2.198, 0.351, 0.026, 1, 24)
  axle(p, black, 0, 0.631, 2.519, 0.093, 1.117)
  for (const i of sides) {
    const x = 0.957 * i
    panel(p, c, 0.579 * i, 0.109, [
      [0.434, 1.476],
      [0.448, 2.534],
      [1.112, 2.501],
      [1.454, 2.084],
      [1.409, 1.345],
    ])
    pin(p, 0.61 * i, 0.919, 2.198, 0.226, 0.123)
    service(p, i, 0.809, 1.892, -1.532, 0.861, 0.891, c, true)
    service(p, i, 0.805, 1.889, -0.686, 0.873, 0.664, c)
    service(p, i, 1.083, 1.996, 1.866, 0.61, 0.762, c)
    hazard(p, i, 0.859, 2.039, -0.73)
    steps(p, i, 1.16, 1.044, 0.693, 0.58, 0.691, 2)
    pipe(
      p,
      black,
      0.033,
      x,
      [1.312, 0.079],
      [2.437, 0.079],
      [2.576, 0.164],
      [2.576, 1.983],
      [2.461, 2.11],
      [1.821, 2.11],
    )
    pipe(p, black, 0.029, x, [2.011, 0.083], [2.011, 0.317])
    round(p, c, i * 0.993, 1.231, -1.038, 0.447, 0.239, 1.883, 0.042)
    lamp(p, i * 0.636, 2.738, -2.169, 0.272)
    lamp(p, i * 0.881, 2.196, 2.361, 0.288, true)
    for (let k = 0; k < 6; k++) hex(p, 1.219 * i, 1.226, -1.808 + k * 0.302)
    round(p, black, i * 0.77, 1.37, 0.839, 0.308, 0.639, 1.165, 0.072)
    for (const z of [0.027, 1.394]) {
      box(p, black, i * 0.774, 2.454, z, 0.123, 2.072, 0.118)
      box(p, white, i * 0.774, 1.817, z, 0.14, 0.163, 0.144)
    }
  }
  round(p, c, 0, 3.611, 0.641, 1.793, 0.117, 1.764, 0.036)
  for (let k = -4; k <= 4; k++) box(p, carbon, k * 0.178, 3.681, 0.608, 0.075, 0.043, 1.449)
  const blade = joint(p, 'Grading blade')
  const profile = Array.from({ length: 24 }, (_, index) => {
    const t = index / 23
    return [0.018 + t * 1.313, 0.015 + 0.928 * t * (1 - t) - 0.045 * t]
  })
  panel(blade, 0x969899, 0, 3.613, [...profile, ...profile.map(([y, z]) => [y, z + 0.111]).reverse()])
  for (const j of [-2, -1, 0, 1, 2]) {
    const x = j * 0.718
    panel(
      blade,
      edge,
      x,
      0.714,
      [
        [0, 0],
        [0.019, 0.128],
        [0.145, 0.21],
        [0.159, 0.119],
      ],
      1,
    )
    for (let k = -2; k <= 2; k++)
      drum(blade, steel, x + k * 0.126, 0.087, 0.069, 0.024, 0.039, [half - 0.558, 0, 0], 1, 6)
    panel(blade, c, x, 0.104, [
      [0.067, 0.151],
      [0.317, 0.467],
      [1.151, 0.442],
      [1.347, 0.082],
      ...profile
        .slice(1, -1)
        .map(([y, z]) => [y, z + 0.073])
        .reverse(),
    ])
  }
  for (const y of [0.306, 0.942]) round(blade, c, 0, y, 0.394, 3.609, 0.183, 0.198, 0.029)
  round(blade, c, 0, 1.332, 0.035, 3.718, 0.108, 0.167, 0.023)
  for (const i of sides) {
    const x = i * 1.656
    panel(blade, c, i * 1.811, 0.098, [
      [0, -0.019],
      [0.194, -0.137],
      [1.214, -0.061],
      [1.362, 0.032],
      [1.167, 0.291],
      [0.276, 0.344],
    ])
    for (let j = 0; j < 4; j++) hex(blade, i * 1.871, 0.251 + j * 0.31, 0.063, 0.029)
    const a = joint(p, 'Push arm', x, ...f.start.slice(1)),
      delta = add(f.delta, [0, 0.296, 0.392])
    const origin = [x, ...f.start.slice(1)]
    axle(p, black, i * 1.521, 0.792, 0, 0.153, 0.314)
    pin(a, 0, 0, 0, 0.182, 0.247)
    pin(blade, x, 0.296, 0.392, 0.133, 0.274)
    // The push arm rotates about the undercarriage pivot. Tilt links
    // follow the actual cutting edge instead of penetrating the moldboard.
    const len = Math.hypot(delta[1], delta[2])
    const beam = joint(a, 'Blade strut')
    round(beam, c, 0, 0, -len * 0.5, 0.214, 0.294, len, 0.048)
    panel(beam, carbon, i * 0.112, 0.028, [
      [0.103, -0.212],
      [0.096, -len + 0.301],
      [-0.081, -len + 0.204],
      [-0.077, -0.241],
    ])
    const tail = [0, 0.181, -len * 0.449],
      top = [x, 0.976, 0.435],
      liftTop = [i * 1.068, 2.09, -1.712],
      toe = [i * 1.125, 0.589, 0.486]
    pin(beam, ...tail, 0.109, 0.262)
    pin(blade, ...top, 0.121, 0.275)
    pin(blade, ...toe, 0.107, 0.289)
    pin(p, ...liftTop, 0.154, 0.372)
    for (const j of sides) box(blade, c, toe[0] + j * 0.105, 0.546, 0.445, 0.071, 0.514, 0.215)
    const lift = ram(p, c, 0.062, 0.642),
      tilt = ram(p, c, 0.052, 0.783),
      bundle = hose(p, 0.021),
      lines = hose(p, 0.015)
    for (let n = 0; n < 5; n++) hex(beam, i * 0.139, 0.011, -0.367 - 0.41 * n, 0.022)
    anim.push(() => {
      a.rotation.x = Math.atan2(delta[1], -delta[2]) + f.a
      const end = at(f.end, toe, f.b),
        joint = at(f.end, top, f.b),
        link = at(origin, [0, tail[1], tail[2]], a.rotation.x)
      lift(liftTop, end)
      tilt(link, joint)
      bundle(
        [i * 0.831, 1.684, -1.311],
        [i * 1.269, 1.481, -1.602],
        [i * 1.204, 2.001, -2.081],
        liftTop.map((v, j) => v * 0.796 + end[j] * 0.204),
      )
      lines([i * 1.106, 1.248, -0.404], [x, 1.461, -0.81], add(link, [0, 0.458, -0.353]), link)
    })
  }
  anim.push(() => {
    blade.position.fromArray(f.end)
    blade.rotation.x = f.b
  })
}

export function compactor(g, m, p, front) {
  const {
    joint,
    coupling,
    box,
    panel,
    round,
    cab,
    axle,
    drum,
    line,
    pipe,
    pin,
    anim,
    grille,
    bars,
    service,
    steps,
    stack,
    hex,
    hitch,
    hazard,
    lamp,
    decal,
  } = g
  const c = m.paint
  coupling(front, p, 0.793, 0.401, 0.575)
  sprayCircuit(g, p, front)
  round(p, black, 0, 0.845, 1.383, 1.158, 0.887, 2.089, 0.114)
  round(p, c, 0, 1.298, 0.831, 1.426, 0.252, 2.723, 0.068)
  cab(p, m.cab, 1.362, 1.81, 1.486, c)
  round(p, c, 0, 1.149, 2.511, 1.931, 0.716, 0.717, 0.109)
  round(p, c, 0, 1.805, 1.855, 1.723, 1.106, 1.841, 0.163, [0.104, 0, 0])
  round(p, carbon, 0, 2.289, 1.836, 1.596, 0.189, 1.505, 0.076, [0.111, 0, 0])
  grille(p, 0, 1.676, 2.788, 1.389, 0.737, 1, 12)
  decal(p, 'STRIDE', 0, 1.761, 2.892, 1.079, 0.218, 0)
  bars(p, 0, 1.116, 2.865, 1.673, 0.132)
  hitch(p, 0.904, 2.81)
  stack(p, 0.541, 2.286, 1.462, 0.735, 0.065)
  const lampStatus = joint(p, 'Vibration indicator', -0.34, 3.362, 0.39)
  drum(lampStatus, red, 0, 0, 0, 0.073, 0.146, [], 4)
  drum(p, black, -0.34, 3.292, 0.39, 0.084, 0.145)
  for (const i of sides) {
    service(p, i, 0.849, 1.827, 1.591, 0.611, 0.954, c, true)
    service(p, i, 0.851, 1.77, 2.309, 0.539, 0.392, c)
    hazard(p, i, 0.894, 1.884, 2.32, 0.137)
    lamp(p, i * 0.786, 1.351, 2.808, 0.231, true)
    steps(p, i, 0.936, 0.427, 0.784, 0.984, 0.567, 4)
    line(p, c, [i * 0.644, 1.312, 0.32], [i * 1.033, 1.312, 0.32], 0.119, 0.593)
    pipe(
      p,
      black,
      0.033,
      i * 0.911,
      [1.292, -0.076],
      [2.211, -0.076],
      [2.334, 0.041],
      [2.334, 0.691],
      [2.183, 0.781],
      [1.268, 0.781],
    )
    pipe(p, black, 0.029, i * 0.912, [1.608, 0.787], [1.608, 1.069], [1.854, 1.069])
    for (let j = 0; j < 5; j++) hex(p, i * 0.984, 1.101, 2.311 + j * 0.112, 0.017)
  }
  const roll = joint(front, 'Steel drum', 0, 0.79, -1.54)
  axle(roll, steel, 0, 0, 0, 0.788, 2.027, 1, 80)
  // Burnished circumferential bands on the outer drum shell.
  for (let k = -4; k <= 4; k++) axle(roll, 0x918f88, k * 0.222, 0, 0, 0.79, 0.017, 1, 72)
  for (const i of sides) {
    axle(roll, carbon, i * 1.016, 0, 0, 0.739, 0.04, 1, 56)
    axle(roll, edge, i * 1.037, 0, 0, 0.633, 0.023, 1, 52)
    axle(roll, tire, i * 1.045, 0, 0, 0.539, 0.048, 0, 48)
    for (let j = 0; j < 12; j++) {
      const [dy, dz] = arc(0.619, j, 12)
      hex(roll, i * 1.058, dy, dz, 0.027)
      const [y, z] = arc(0.485, j, 12)
      axle(roll, carbon, i * 1.078, y, z, 0.048, 0.052, 1, 12)
    }
    const x = i * 1.144
    panel(front, c, x, 0.114, [
      [0.576, -2.672],
      [0.637, -2.793],
      [0.971, -2.71],
      [1.223, -2.035],
      [1.286, -1.371],
      [1.103, -0.645],
      [1.125, -0.305],
      [0.675, -0.189],
      [0.38, -1.289],
      [0.364, -1.853],
    ])
    axle(front, black, x, 0.79, -1.54, 0.451, 0.164, 0, 44)
    axle(front, c, i * 1.226, 0.79, -1.54, 0.388, 0.088, 0, 40)
    axle(front, charcoal, i * 1.265, 0.79, -1.54, 0.271, 0.111, 0, 32)
    axle(front, steel, i * 1.32, 0.79, -1.54, 0.176, 0.036, 1, 24)
    for (let j = 0; j < 14; j++) {
      const [y, z] = arc(0.329, j, 14)
      hex(front, i * 1.279, 0.79 + y, -1.54 + z, 0.023)
    }
    for (let j = 0; j < 8; j++) {
      const [y, z] = arc(0.127, j, 8)
      hex(front, i * 1.349, 0.79 + y, -1.54 + z, 0.018, black)
    }
    // Stationary eccentric drive housing, hydraulic feed and spray bar.
    for (const j of sides) {
      const v = j * 0.064
      pipe(
        front,
        black,
        0.021,
        i * 1.229,
        [0.834 + v, -0.357],
        [0.659 + v, -0.828],
        [0.621 + v, -1.131],
        [0.823 + v, -1.277],
      )
      pipe(front, black, 0.019, i * 1.279, [0.823 + v, -1.277], [0.867 + v, -1.338], [0.898 + v, -1.407])
      axle(front, steel, i * 1.225, 0.829 + v, -1.274, 0.048, 0.146, 1, 12)
    }
    for (let j = 0; j < 5; j++) hex(front, i * 1.207, 0.756, -2.516 + j * 0.058)
    lamp(front, i * 0.92, 0.911, -2.686, 0.336)
    hazard(front, i, 1.207, 0.986, -2.12, 0.148)
    line(front, black, [i * 0.193, 0.996, -0.208], [x, 0.98, -0.506], 0.114, 0.155)
  }
  round(front, c, 0, 0.791, -2.587, 2.361, 0.391, 0.241, 0.055)
  round(front, c, 0, 0.841, -0.469, 2.342, 0.452, 0.32, 0.058)
  decal(front, m.name, 0, 0.854, -2.711, 1.027, 0.181, Math.PI)
  for (const z of [-2.364, -0.713]) {
    box(front, edge, 0, 0.801, z, 2.069, 0.244, 0.046, [], 1)
    axle(front, carbon, 0, 1.064, z, 0.037, 2.231)
    for (let j = -6; j <= 6; j++) {
      box(front, black, 0.15 * j, 0.904, z, 0.06, 0.109, 0.094)
      drum(front, bronze, j * 0.15, 1.014, z, 0.019, 0.076, [], 1, 6)
    }
    for (const i of sides) line(front, steel, [i * 1.103, 1.064, z], [i * 1.103, 0.876, z], 0.034)
  }
  anim.push((s) => {
    roll.rotation.x = -(s.travel || 0) / 0.79
    lampStatus.visible = !!s.vibrate
    roll.position.y =
      0.79 + (s.vibration || 0) * 0.0045 * (1 + Math.sin((s.time || 0) * (s.highAmplitude ? 72 : 88)))
  })
}

// Separate water reservoir, shutoff handle, flexible supply coupling,
// anti-vibration mounts and flush plugs on the roller's articulated half.
function sprayCircuit(g, p, front) {
  const { box, round, drum, axle, hex, pin, line, hose, pipe, anim, service, hazard } = g
  round(front, carbon, 0, 1.173, -0.462, 1.374, 0.342, 0.398, 0.085)
  round(front, black, 0, 1.312, -0.462, 1.407, 0.113, 0.406, 0.04)
  drum(front, steel, 0.365, 1.385, -0.456, 0.086, 0.091, [], 1)
  drum(front, black, 0.365, 1.451, -0.456, 0.117, 0.064)
  for (let j = 0; j < 12; j++) {
    const [x, z] = arc(0.112, j, 12)
    drum(front, charcoal, 0.365 + x, 1.452, -0.456 + z, 0.011, 0.051, [], 0, 8)
  }
  // Return the supply hose through a swivel at the back of the tank.
  line(front, steel, [-0.426, 1.215, -0.285], [-0.426, 1.215, -0.144], 0.084, 0.084)
  const supply = hose(p, 0.024)
  anim.push(() => {
    const end = [-0.426, 1.215, -0.143],
      c = Math.cos(front.rotation.y),
      s = Math.sin(front.rotation.y)
    supply(
      [-0.534, 1.114, 0.381],
      [-0.811, 1.421, 0.35],
      [-0.547, 1.362, 0.208],
      [c * end[0] + s * end[2], end[1], -s * end[0] + c * end[2]],
    )
  })
  for (const i of sides) {
    const x = i * 0.524
    round(front, steel, x, 1.158, -0.469, 0.075, 0.389, 0.423, 0.031)
    axle(front, bronze, i * 0.76, 1.206, -0.466, 0.048, 0.217, 1, 12)
    drum(front, red, i * 0.822, 1.267, -0.465, 0.027, 0.091)
    box(front, red, i * 0.824, 1.315, -0.425, 0.052, 0.027, 0.144)
    line(front, tire, [i * 0.841, 1.206, -0.466], [i * 1.061, 1.067, -0.71], 0.021)
    for (const z of [-2.418, -0.643]) {
      round(front, charcoal, i * 1.2, 0.766, z, 0.057, 0.229, 0.322, 0.019)
      axle(front, tire, i * 1.236, 0.767, z, 0.097, 0.071)
      axle(front, steel, i * 1.275, 0.767, z, 0.074, 0.036, 1)
      hex(front, i * 1.309, 0.767, z, 0.039, black)
      for (const j of sides)
        for (const k of sides) hex(front, i * 1.233, 0.767 + j * 0.084, z + k * 0.12, 0.016)
    }
    // Removable engine-bay steps, support brackets and vent panel.
    round(p, black, i * 0.931, 1.642, 1.701, 0.332, 0.088, 0.867, 0.019)
    for (let j = 0; j < 7; j++) box(p, steel, i * 0.946, 1.694, 1.361 + j * 0.112, 0.291, 0.021, 0.04, [], 1)
    for (const j of sides) {
      line(
        p,
        carbon,
        [i * 0.662, 1.738, 1.794 + j * 0.331],
        [i * 1.029, 1.603, 1.794 + j * 0.331],
        0.048,
        0.072,
      )
      drum(p, steel, i * 1.064, 1.701, 1.813 + j * 0.329, 0.017, 0.026, [], 1, 6)
    }
    round(p, black, i * 1.067, 1.584, 0.992, 0.129, 0.382, 0.203, 0.037)
    pin(p, i * 1.08, 1.619, 0.951, 0.075, 0.149)
    pipe(p, black, 0.023, i * 1.077, [1.646, 0.941], [1.814, 1.039], [1.829, 1.272], [1.673, 1.366])
    round(p, black, i * 0.84, 1.085, 0.966, 0.322, 0.501, 0.311, 0.051)
    service(p, i, 0.983, 1.104, 0.947, 0.321, 0.241, carbon, true)
    for (let j = 0; j < 4; j++)
      drum(front, steel, i * 1.114, 0.985, -2.594 + j * 0.041, 0.019, 0.035, [], 1, 6)
  }
}
