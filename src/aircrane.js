import { instruments } from './lift-panel.js'
import * as T from 'three'
import { kit, group, sides, chrome, steel, light, ink, black, gold } from './kit.js'
import { fuselage, formed, panel, label, torus, glazing, beam, tube, lantern } from './formed.js'
const { PI, sin, cos } = Math
const orange = 0xfb5719,
  vermilion = 0xc7350e,
  white = 0xfff8e3,
  alloy = 0xa5b1b3
function cabin(p, k) {
  const { box, cyl, bar, egg } = k
  const glass = glazing()
  // Forward flight deck, lower sight panels and aft-facing load observer's bay.
  fuselage(p, 'Nose and keel', orange, [
    [-6.46, 0.17, 0.34, 0.11],
    [-6.32, 0.09, 0.83, 0.25],
    [-5.87, -0.03, 1.24, 0.43],
    [-5.1, -0.22, 1.42, 0.62],
    [-3.55, -0.28, 1.43, 0.68],
    [-2.72, -0.14, 1.27, 0.57],
    [-2.12, 0.13, 0.85, 0.31],
  ])
  fuselage(p, 'Cabin brow', orange, [
    [-5.64, 1.69, 0.9, 0.05],
    [-5.39, 1.78, 1.27, 0.14],
    [-4.32, 1.81, 1.47, 0.22],
    [-3, 1.75, 1.38, 0.19],
    [-2.17, 1.6, 0.97, 0.12],
  ])
  fuselage(p, 'Pressure bulkhead', orange, [
    [-3.57, 0.91, 1.37, 0.88],
    [-2.81, 0.97, 1.24, 0.86],
    [-2.28, 1.01, 0.93, 0.68],
  ])
  const post = (a, b, r = 0.072, c = orange) => beam(k, p, c, a, b, r)
  const a = [0, 0.32, -6.42],
    b = [0, 1.7, -5.57]
  post(a, b, 0.105, ink)
  for (const i of sides) {
    const wind = [i * 0.98, 0.3, -6.23],
      top = [i * 1.14, 1.69, -5.44],
      flank = [i * 1.418, 0.32, -5.13],
      edge = [i * 1.364, 1.696, -5.04]
    const sill = [i * 1.4, 0.32, -3.46],
      aft = [i * 1.357, 1.65, -3.46]
    panel(p, 'Pilots / glass', glass, a, wind, top, b)
    panel(p, 'Corner / glass', glass, wind, flank, edge, top)
    panel(p, 'Door / glass', glass, flank, sill, aft, edge)
    const low = [i * 0.96, -0.35, -5.81],
      rear = [i * 1.37, -0.56, -5.02]
    panel(p, 'Chin / glass', glass, wind, low, rear, flank)
    tube(k, p, orange, 0.106, b, top, edge, aft, sill, flank, wind, a)
    post(wind, top, 0.095, ink)
    post(flank, edge, 0.102)
    tube(k, p, vermilion, 0.06, wind, low, rear, flank)
    post([i * 0.16, 0.38, -6.406], [i * 0.64, 1.07, -5.92], 0.026, black)
    post([i * 0.37, 0.72, -6.16], [i * 0.88, 1.35, -5.78], 0.025, black)
    const door = [i * 1.414, 0.34, -4.23]
    post(door, [i * 1.392, 1.68, -4.23], 0.046, ink)
    tube(k, p, ink, 0.03, [i * 1.41, 0.32, -5.085], [i * 1.414, -0.39, -5], [i * 1.417, -0.56, -3.55], sill)
    for (let j = 0; j < 9; j++) cyl(p, alloy, i * 1.424, 0.027, -4.99 + j * 0.168, 0.015, 0.032, 'x')
    box(p, black, i * 1.42, 0.165, -3.76, 0.058, 0.059, 0.24)
    box(p, ink, i * 0.65, 0.17, -4.49, 0.63, 0.17, 0.68)
    box(p, ink, i * 0.65, 0.645, -4.19, 0.622, 0.84, 0.15, -0.14)
    box(p, black, i * 0.65, 1.11, -4.11, 0.39, 0.255, 0.16)
    post([i * 0.65, 0.24, -4.98], [i * 0.65, 0.79, -4.83], 0.04, steel)
    cyl(p, black, i * 0.65, 0.815, -4.84, 0.038, 0.25, 'x')
    box(p, steel, i * 0.6, 0.43, -5.47, 0.91, 0.41, 0.41, -0.19)
    if (i > 0)
      for (let j = 0; j < 3; j++) {
        box(p, black, i * (0.34 + j * 0.26), 0.5, -5.23, 0.229, 0.171, 0.04)
        box(p, j === 0 ? 0x428db2 : 0x53967c, i * (0.34 + j * 0.26), 0.5, -5.2, 0.202, 0.129, 0.023)
      }
    tube(
      k,
      p,
      ink,
      0.055,
      [i * 1.18, -0.45, -4.84],
      [i * 1.58, -1.05, -4.84],
      [i * 1.58, -1.05, -3.63],
      [i * 1.18, -0.46, -3.63],
    )
    box(p, steel, i * 1.58, -1.044, -4.24, 0.215, 0.038, 1.21)
    label(p, 'KITE   09', '#fff6d5', i * 1.442, -0.218, -4.32, 1.12, 0.21, (i * PI) / 2)
    panel(
      p,
      'Aft / glass',
      glass,
      [i * 1.283, 0.16, -2.89],
      [i * 0.915, 0.36, -2.01],
      [i * 0.916, 1.51, -2.02],
      [i * 1.277, 1.59, -2.87],
    )
    for (let j = 0; j < 6; j++) box(p, ink, i * 1.335, 1.19, -3.43 + j * 0.073, 0.048, 0.41, 0.035, -0.22)
    tube(
      k,
      p,
      orange,
      0.084,
      [i * 1.24, 0.31, -2.88],
      [i * 0.927, 0.33, -2.014],
      [i * 0.943, 1.55, -2.014],
      [i * 1.32, 1.612, -2.88],
    )
  }
  panel(
    p,
    'Load observer / glass',
    glass,
    [-0.93, 0.33, -2.01],
    [0.93, 0.33, -2.01],
    [0.94, 1.55, -2.01],
    [-0.94, 1.55, -2.01],
  )
  cyl(p, ink, 0, -0.22, -6.06, 0.2, 0.37, 'z')
  cyl(p, white, 0, -0.22, -6.265, 0.175, 0.056, 'z')
}
function propulsion(p, k) {
  const { cyl, box, bar, egg } = k
  for (const i of sides) {
    const x = i * 0.89
    cyl(p, steel, x, 2.13, 0.12, 0.48, 2.74, 'z')
    for (const [z, r, d, c] of [
      [-1.42, 0.5, 0.44, ink],
      [-1.68, 0.49, 0.105, chrome],
      [-1.747, 0.431, 0.042, black],
      [1.35, 0.42, 0.42, ink],
      [1.66, 0.392, 0.45, alloy],
      [1.91, 0.395, 0.114, steel],
      [1.977, 0.337, 0.025, black],
    ]) {
      cyl(p, c, x, 2.13, z, r, d, 'z')
    }
    torus(p, alloy, x, 2.13, -1.77, 0.453, 0.042, 'z')
    for (let j = 0; j < 16; j++) {
      const a = (j * PI) / 8
      box(p, steel, x + 0.224 * sin(a), 2.13 + 0.224 * cos(a), -1.78, 0.035, 0.31, 0.022, 0, 0, -a + 0.14)
    }
    cyl(p, chrome, x, 2.13, -1.812, 0.122, 0.174, 'z')
    for (let j = 0; j < 7; j++) cyl(p, j % 3 ? chrome : ink, x, 2.13, -1.1 + j * 0.36, 0.499, 0.049, 'z')
    for (const d of [-0.31, -0.15, 0.17, 0.32])
      tube(
        k,
        p,
        d > 0.2 ? orange : alloy,
        0.032,
        [x + i * 0.4, 2.13 + d, -1],
        [x + i * 0.5, 2.13 + d, -0.77],
        [x + i * 0.51, 2.13 + d, 0.84],
        [x + i * 0.38, 2.13 + d, 1.34],
      )
    box(p, vermilion, x, 1.62, 0, 0.78, 0.18, 3.95)
    for (const z of [-1.1, 0.28, 1.44]) beam(k, p, steel, [i * 0.4, 1.1, z], [x + i * 0.32, 1.68, z], 0.118)
  }
  for (const [y, r, h, c] of [
    [2.05, 0.56, 0.71, steel],
    [2.46, 0.42, 0.22, ink],
    [2.6, 0.28, 0.22, alloy],
    [2.99, 0.17, 0.79, steel],
    [2.79, 0.56, 0.116, chrome],
    [3.04, 0.255, 0.08, ink],
  ])
    cyl(p, c, 0, y, 0, r, h)
}
function rotor(p, k) {
  const spin = group(p, 'Six blade articulated main rotor', 0, 3.38, 0)
  k.cyl(spin, chrome, 0, 0, 0, 0.64, 0.31)
  k.cyl(spin, ink, 0, 0.18, 0, 0.35, 0.15)
  for (let j = 0; j < 6; j++) {
    const blade = group(spin, 'Pitch link and blade')
    blade.rotation.y = (j * PI) / 3
    k.cyl(blade, steel, 0, 0, 0.81, 0.117, 0.84, 'z')
    k.cyl(blade, chrome, 0, 0, 0.96, 0.087, 0.377, 'y')
    beam(k, blade, alloy, [0.1, -0.59, 0.395], [0.18, -0.04, 1.12], 0.055)
    k.box(blade, ink, 0, 0.02, 1.22, 0.236, 0.12, 0.54)
    const section = (z, y, w, x) => [
      [x - w, y, z],
      [x, y + 0.045, z],
      [x + w, y - 0.008, z],
      [x, y - 0.037, z],
    ]
    formed(blade, 'Tapered spar', 0x303b40, [
      section(1.34, 0, 0.125, 0),
      section(1.91, 0.032, 0.272, 0),
      section(8.8, 0.26, 0.256, 0.03),
      section(10.45, 0.348, 0.227, 0.116),
    ])
    formed(blade, 'High visibility tip', gold, [
      section(10.45, 0.348, 0.227, 0.116),
      section(10.97, 0.379, 0.166, 0.23),
    ])
    k.box(blade, light, 0, 0.103, 3.89, 0.537, 0.056, 0.21, -0.028)
  }
  // A short exposure arc makes the swept area legible at low frame rates.
  const sweep = new T.Mesh(
    new T.RingGeometry(1.73, 10.85, 108, 1, 0, 0.58),
    new T.MeshBasicMaterial({
      color: 0x273037,
      transparent: true,
      opacity: 0.082,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  sweep.rotation.x = -PI / 2
  for (let j = 0; j < 6; j++) {
    const arc = sweep.clone()
    arc.rotateZ((j * PI) / 3 + 0.482)
    arc.position.y = 0.17
    spin.add(arc)
  }
  k.cyl(p, ink, 0.407, 3.45, 13.5, 0.115, 0.751, 'x')
  const tail = group(p, 'Anti torque rotor', 0.846, 3.45, 13.5)
  k.cyl(tail, chrome, 0, 0, 0, 0.18, 0.44, 'x')
  for (let j = 0; j < 4; j++) {
    const b = group(tail, 'Tail blade')
    b.rotation.x = (j * PI) / 2
    k.box(b, ink, 0, 0.965, 0, 0.049, 1.78, 0.221)
    for (let n = 0; n < 3; n++) k.box(b, n % 2 ? orange : white, 0, 1.635 + n * 0.13, 0, 0.061, 0.123, 0.235)
  }
  return [spin, tail]
}
function gear(p, k) {
  for (const a of [0, ...sides]) {
    const x = a * 2.61,
      z = a ? 1.04 : -4.906,
      r = a ? 0.433 : 0.328
    const tip = [x, -1.47, z]
    if (a) {
      tube(k, p, orange, 0.19, [a * 0.62, 1.23, 1.73], [x, 0.81, z], [x, -0.75, z])
      beam(k, p, orange, [a * 0.53, 0.69, 2.74], [x, 0.33, z], 0.194)
      beam(k, p, orange, [a * 0.631, 0.75, -0.29], [x, 0.5, z], 0.155)
      beam(k, p, steel, [a * 0.61, 0.71, 1.46], tip, 0.104)
      k.cyl(p, ink, x, -0.69, z, 0.144, 0.24)
      lantern(p, a < 0 ? 0xff4121 : 0x34eea5, x + a * 0.13, 0.79, z, 0.077)
    }
    beam(k, p, chrome, [x, -0.64, z], tip, 0.134)
    k.cyl(p, steel, x, -1.47, z, 0.126, 0.71, 'x')
    for (const i of sides) {
      const hub = x + i * 0.177
      torus(p, black, hub, -1.47, z, r * 0.71, r * 0.29)
      k.cyl(p, chrome, hub, -1.47, z, 0.49 * r, 0.217, 'x')
      k.cyl(p, ink, hub + i * 0.115, -1.47, z, 0.33 * r, 0.035, 'x')
      for (let q = 0; q < 7; q++)
        k.cyl(
          p,
          alloy,
          hub + i * 0.14,
          -1.47 + 0.091 * sin((q * 2 * PI) / 7),
          z + 0.091 * cos((q * 2 * PI) / 7),
          0.014,
          0.022,
          'x',
        )
    }
  }
}
export function airCrane(m) {
  const root = group(null, m.name),
    p = group(root, 'Flying crane · suspension trunnion'),
    k = kit()
  cabin(p, k)
  gear(p, k)
  propulsion(p, k)
  fuselage(
    p,
    'High-spine airframe',
    orange,
    [
      [-3.32, 1.21, 1.022, 0.56],
      [-1.89, 1.15, 0.875, 0.617],
      [0.28, 1.13, 0.875, 0.628],
      [2.86, 1.14, 0.84, 0.59],
      [4.42, 1.31, 0.645, 0.445],
      [9.45, 1.65, 0.385, 0.39],
      [12.78, 1.79, 0.221, 0.248],
      [13.38, 1.897, 0.19, 0.169],
    ],
    0.58,
  )
  for (const i of sides) {
    const y = (z) => 1.315 + 0.068 * (z - 4.5)
    const side = (z) => i * (0.661 - 0.054 * (z - 4.42))
    for (const q of [-0.21, 0.22])
      beam(
        k,
        p,
        q > 0 ? white : vermilion,
        [side(4.45), y(4.45) + q, 4.45],
        [side(10.28), y(10.28) + q, 10.28],
        0.053,
      )
    for (let j = 0; j < 18; j++) k.cyl(p, vermilion, i * 0.86, 1.37, -1.4 + j * 0.237, 0.021, 0.061, 'x')
    label(p, 'H9  -  07', '#182935', i * 0.895, 1.136, 0.56, 2.33, 0.44, (i * PI) / 2)
    for (let j = 0; j < 10; j++)
      k.box(p, ink, i * 0.759, 1.313, 3.616 + 0.068 * j, 0.064, 0.316, 0.032, -0.29)
    // Tail drive-shaft fairing and raised service panels.
    for (let j = 0; j < 8; j++) {
      const z = 4.54 + 0.824 * j
      const r = 0.634 - 0.052 * (z - 4.42)
      beam(k, p, vermilion, [i * r, y(z) - 0.176, z], [i * r, y(z) + 0.175, z], 0.029)
      k.cyl(p, alloy, i * (r + 0.017), y(z) + 0.076, z + 0.111, 0.017, 0.026, 'x')
    }
    tube(
      k,
      p,
      steel,
      0.047,
      [i * 0.213, 1.624, 2.7],
      [i * 0.26, 1.94, 4.1],
      [i * 0.14, 2.16, 10.82],
      [i * 0.11, 2.094, 12.83],
    )
    beam(k, p, steel, [i * 0.501, 0.716, -0.33], [i * 0.16, 0.2, 0], 0.092)
  }
  for (let j = 0; j < 8; j++) k.cyl(p, ink, 0, 1.796 + 0.059 * j, 3.74 + j * 1.01, 0.095, 0.157, 'z')
  fuselage(
    p,
    'Swept vertical fin',
    orange,
    [
      [12.21, 1.896, 0.22, 0.21],
      [12.8, 2.38, 0.21, 0.82],
      [13.22, 2.98, 0.204, 1.401],
      [13.73, 3.169, 0.14, 1.446],
      [14.06, 4.03, 0.076, 0.616],
    ],
    0.61,
  )
  k.cyl(p, steel, 0.19, 3.45, 13.5, 0.23, 0.65, 'x')
  for (const i of sides)
    formed(p, 'Stabiliser', i === 1 ? white : orange, [
      [
        [0, 1.856, 10.62],
        [0, 1.954, 10.62],
        [0, 1.921, 12.03],
        [0, 1.84, 12.03],
      ],
      [
        [i * 2.37, 2.13, 11.22],
        [i * 2.37, 2.231, 11.22],
        [i * 2.37, 2.18, 11.92],
        [i * 2.37, 2.09, 11.92],
      ],
    ])
  k.cyl(p, ink, 0, 0.424, 0, 0.31, 0.34, 'x')
  k.cyl(p, gold, 0, 0.147, 0, 0.13, 0.245)
  const sensor = group(p, 'Sling camera pod', 0, 0.252, -1.724)
  k.cyl(sensor, steel, 0, 0.061, 0, 0.168, 0.29, 'x')
  k.cyl(sensor, ink, 0, -0.051, 0, 0.123, 0.204)
  k.cyl(sensor, black, 0, -0.157, 0, 0.091, 0.038)
  const strobe = lantern(p, 0xff2522, 0, 4.627, 13.84, 0.09)
  const [spin, tail] = rotor(p, k)
  const gauge = instruments(p, k, true)
  k.finish()
  return {
    root,
    update(s) {
      gauge(s)
      p.position.set(s.head.x, s.head.y, s.head.z)
      p.rotation.set(s.airPitch || 0, s.heading || 0, s.bank || 0, 'YXZ')
      spin.rotation.y = s.rotorPhase ?? s.time * 18.2
      tail.rotation.x = -spin.rotation.y * 5.18
      strobe.visible = s.time % 1.3 < 0.185
    },
  }
}
