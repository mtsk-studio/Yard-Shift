import { instruments } from './lift-panel.js'
import * as T from 'three'
import { kit, group, sides, steel, light, chrome, gold, ink, black } from './kit.js'
import { formed, panel, beam, tube, glazing, torus, label, lantern } from './formed.js'
const { PI, sin, cos } = Math
const paint = 0xffaf11,
  navy = 0x123452,
  red = 0xb33229,
  ivory = 0xedece3,
  deck = 0x426664,
  guard = 0xffc645
const edge = [
  [0, -4.9],
  [2, -4.76],
  [3.37, -4.29],
  [4.52, -3.48],
  [5.14, -2.6],
  [5.36, -1.1],
  [5.36, 14.8],
  [5.12, 15.54],
  [4.48, 16.04],
  [-4.48, 16.04],
  [-5.12, 15.54],
  [-5.36, 14.8],
  [-5.36, -1.1],
  [-5.14, -2.6],
  [-4.52, -3.48],
  [-3.37, -4.29],
  [-2, -4.76],
]
function guardRail(k, p, path, y, h = 1, c = ivory) {
  for (const [x, z] of path) k.cyl(p, c, x, y + h / 2, z, 0.025, h)
  for (const n of [0.38, 0.68, 1]) tube(k, p, c, 0.043, ...path.map(([x, z]) => [x, y + n * h, z]))
}
function helm(k, p, x, y, z) {
  k.box(p, ink, x, y + 0.54, z, 0.51, 0.135, 0.51)
  k.box(p, ink, x, y + 0.825, z + 0.235, 0.51, 0.63, 0.131)
  k.cyl(p, chrome, x, y + 0.25, z, 0.085, 0.5)
  k.box(p, steel, x, y + 0.493, z - 0.614, 0.8, 0.494, 0.299)
  if (z > 0)
    for (let i = -1; i <= 1; i++) {
      k.box(p, black, x + i * 0.241, y + 0.994, z - 0.48, 0.218, 0.173, 0.118, -0.45)
      k.box(p, i === 0 ? 0x2684b5 : 0x44a692, x + i * 0.241, y + 1.011, z - 0.418, 0.19, 0.116, 0.026, -0.45)
    }
}
function windscreen(k, p, x, y, z, w, d, h, flare) {
  const glass = glazing(),
    seg = w < 2 ? 3 : Math.ceil(w / 1.02),
    front = z - d / 2
  for (const i of sides) {
    for (let j = 0; j <= seg; j++) {
      const t = j / seg - 0.5
      const a = [x + w * t, y, z + i * d * 0.5],
        b = [x + (w + 0.17) * t, y + h, z + i * (d * 0.5 + flare)]
      beam(k, p, ivory, a, b, 0.081)
      if (j < seg) {
        panel(
          p,
          'Bridge / glass',
          glass,
          a,
          [a[0] + w / seg, a[1], a[2]],
          [b[0] + (w + 0.17) / seg, b[1], b[2]],
          b,
        )
        if (i < 0)
          beam(
            k,
            p,
            ink,
            [a[0] + 0.09, y + 0.045, front - 0.045],
            [b[0] + (w / seg) * 0.61, y + h * 0.72, front - flare * 0.72 - 0.043],
            0.024,
          )
      }
    }
    for (let j = 0; j < 3; j++) {
      const v = j / 3 - 0.5
      const a = [x + (i * w) / 2, y, z + d * v],
        b = [x + i * (w + 0.17) * 0.5, y + h, z + (d + 2 * flare) * v]
      beam(k, p, ivory, a, b, 0.069)
      panel(
        p,
        'Side / glass',
        glass,
        a,
        [a[0], y, a[2] + d / 3],
        [b[0], y + h, b[2] + (d + 2 * flare) / 3],
        b,
      )
    }
  }
  k.box(p, ivory, x, y + h + 0.077, z, w + 0.53, 0.168, d + 2 * flare + 0.43)
  k.box(p, navy, x, y + h + 0.167, z, w + 0.544, 0.072, d + 2 * flare + 0.444)
}
function drum(k, p, x, y, z, r, l) {
  k.cyl(p, navy, x, y, z, r, l, 'x')
  for (let n = 0; n <= 15; n++)
    k.cyl(p, n % 3 ? steel : chrome, x + l * (n / 15 - 0.5), y, z, r * 1.075, l * 0.053, 'x')
  for (const i of sides) {
    k.cyl(p, paint, x + i * l * 0.514, y, z, r * 1.26, 0.062, 'x')
    k.cyl(p, ink, x + i * l * 0.579, y, z, r * 0.45, 0.166, 'x')
    k.box(p, steel, x + i * l * 0.59, y - r * 0.613, z, 0.123, 1.36 * r, 1.18 * r)
  }
}
function buildHull(k, p) {
  const { box, cyl } = k
  const section = (y, w = 1, l = 1) => edge.map(([x, z]) => [x * w, y, 5 + (z - 5) * l])
  formed(p, 'Anti-fouling and bilge', red, [
    section(-1.99, 0.74, 0.88),
    section(-1.52, 0.896, 0.94),
    section(-0.298, 0.983, 0.995),
  ])
  formed(p, 'Flared bow and main hull', navy, [section(-0.297, 0.983, 0.995), section(0.96)])
  formed(p, 'Boot stripe', ivory, [section(-0.086, 0.989, 0.997), section(0.01, 0.991, 0.998)])
  formed(p, 'Working deck', deck, [section(0.96), section(1.08)])
  const outline = [...edge, edge[0]]
  for (const h of [0.11, 0.83, 1.08])
    tube(k, p, h === 1.08 ? paint : ink, 0.104, ...outline.map(([x, z]) => [x * 1.002, h, z]))
  const rail = []
  for (let i = 0; i < edge.length; i++) {
    const a = edge[i],
      b = edge[(i + 1) % edge.length],
      n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 1.39)
    for (let j = 0; j < n; j++)
      rail.push([0.97 * (a[0] + (j * (b[0] - a[0])) / n), 5 + 0.983 * (a[1] - 5 + (j * (b[1] - a[1])) / n)])
  }
  guardRail(k, p, [...rail, rail[0]], 1.09, 0.975, guard)
  for (const i of sides) {
    label(p, 'T I D E    /    75', '#e7ebdf', i * 5.385, 0.465, 4.1, 3.68, 0.563, (i * PI) / 2)
    for (const z of [-0.57, 1.5, 6.7, 9.5, 12.4, 14.38]) {
      torus(p, black, 5.485 * i, 0.181, z, 0.404, 0.146)
      for (const j of sides)
        beam(k, p, steel, [5.42 * i, 0.51, z + 0.18 * j], [5.201 * i, 1.108, z + 0.45 * j], 0.048)
    }
    for (const z of [1.99, 7.7, 14.1]) {
      box(p, steel, i * 4.47, 1.16, z, 0.55, 0.159, 0.985)
      for (const j of sides) {
        cyl(p, ink, i * 4.47, 1.393, z + 0.25 * j, 0.119, 0.39)
        cyl(p, ink, i * 4.47, 1.604, z + 0.25 * j, 0.161, 0.066)
      }
      for (let j = 0; j < 3; j++) torus(p, 0xc5ad7d, i * 3.721, 1.125 + j * 0.058, z, 0.289, 0.031, 'y')
    }
    for (const z of [-1.79, 5.54]) drum(k, p, 3.81 * i, 1.672, z, 0.414, 1.05)
    for (let n = 0; n < 6; n++)
      box(p, ivory, i * 5.368, 0.29 + n * 0.074, -0.019, 0.047, 0.023, n % 2 ? 0.131 : 0.232)
    for (let j = 0; j < 13; j++) box(p, guard, i * 3.17, 1.09, j * 0.93 + 2.39, 0.046, 0.018, 0.73)
  }
  for (const a of sides) {
    // Openings on the storage hatches, deck winch hydraulic lines and manifold.
    for (let j = 0; j < 3; j++) {
      tube(
        k,
        p,
        j === 2 ? 0xcc5920 : chrome,
        0.069,
        [a * (2.54 + j * 0.116), 1.139, 2.03],
        [a * (2.54 + j * 0.116), 1.139, 6.8],
        [a * (2.54 + j * 0.116), 1.64, 7.1],
        [a * (2.54 + j * 0.116), 1.64, 8.42],
      )
    }
    for (let i = 0; i < 12; i++) box(p, steel, a * 2.657, 1.174, 2.14 + i * 0.405, 0.451, 0.041, 0.067)
    if (a > 0)
      for (let j = 0; j < 4; j++) {
        const z = 6.61 + j * 0.32
        box(p, ink, 0, 1.176, z, 3.106, 0.112, 0.296)
        box(p, chrome, 0, 1.235, z, 3.088, 0.016, 0.269)
      }
    cyl(p, navy, 4.526 * a, 1.42, -0.05, 0.114, 0.657)
    cyl(p, ivory, 4.526 * a, 2.03, -0.05, 0.044, 0.858)
    box(p, ivory, 4.526 * a, 2.48, -0.05, 0.342, 0.181, 0.214)
    for (let j = 0; j < 9; j++) box(p, paint, 4.67 * a, 1.101, 8.81 + j * 0.459, 0.76, 0.018, 0.126, 0, 0.541)
  }
  for (let j = 0; j < 8; j++) box(p, chrome, 0, 1.11, 4.53 + j * 0.375, 5.58, 0.072, 0.046)
  label(p, 'EAST QUAY     •     TIDE', '#fff7df', 0, 0.44, 16.081, 5.165, 0.56)
}
function bridge(k, p) {
  const { box, cyl, egg } = k
  // Two deck accommodation block aft, stepped wing platforms, bridge and radar mast.
  const step = (y, w, d) => [
    [-w + 0.34, y, 10.83 - d],
    [w - 0.34, y, 10.83 - d],
    [w, y, 11.17 - d],
    [w, y, 10.49 + d],
    [w - 0.34, y, 10.83 + d],
    [-w + 0.34, y, 10.83 + d],
    [-w, y, 10.49 + d],
    [-w, y, 11.17 - d],
  ]
  formed(p, 'Deckhouse', ivory, [step(1.08, 2.95, 2.62), step(3.31, 2.89, 2.56)])
  box(p, navy, 0, 3.357, 10.83, 7.546, 0.192, 6.32)
  box(p, ivory, 0, 3.815, 10.66, 5.914, 0.776, 4.16)
  windscreen(k, p, 0, 4.199, 10.66, 5.92, 4.16, 1.162, 0.241)
  label(p, 'T I D E   F C   7 5', '#172c44', 0, 3.813, 8.567, 3.28, 0.457, PI)
  for (const i of sides) {
    helm(k, p, i * 1.243, 3.692, 9.38)
    for (let j = 0; j < 4; j++) {
      const z = 9.28 + j * 1.027
      for (const [x, r, c] of [
        [2.947, 0.253, steel],
        [2.977, 0.197, ink],
      ])
        cyl(p, c, i * x, 2.626, z, r, 0.062, 'x')
    }
    for (let j = 0; j < 3; j++) {
      box(p, steel, i * (0.55 + 0.719 * j), 2.55, 8.189, 0.5, 0.497, 0.069)
      box(p, 0x234052, i * (0.55 + 0.719 * j), 2.55, 8.152, 0.428, 0.4, 0.023)
    }
    guardRail(
      k,
      p,
      Array.from({ length: 6 }, (_, j) => [3.67 * i, 7.79 + j * 1.19]),
      3.45,
      0.95,
    )
    for (let j = 0; j < 10; j++)
      box(p, steel, i * 3.31, 1.17 + 0.245 * j, 5.96 + 0.305 * j, 0.673, 0.086, 0.337)
    for (const d of [-0.32, 0.32]) {
      for (let j = 0; j < 4; j++) cyl(p, ivory, i * 3.31 + d, 1.68 + 0.734 * j, 5.96 + 0.915 * j, 0.024, 1.05)
      beam(k, p, ivory, [i * 3.31 + d, 2.22, 5.96], [i * 3.31 + d, 4.43, 8.705], 0.056)
    }
    box(p, paint, i * 2.281, 3.859, 13.971, 1.078, 5.511, 1.04)
    box(p, ink, i * 2.281, 6.44, 13.971, 1.107, 0.711, 1.075)
    for (let j = 0; j < 2; j++) {
      cyl(p, steel, i * 2.28, 6.97, 13.741 + j * 0.451, 0.195, 0.49)
      cyl(p, black, i * 2.28, 7.22, 13.741 + j * 0.451, 0.156, 0.035)
    }
    for (let j = 0; j < 8; j++) box(p, ink, i * 2.837, 4.674 + j * 0.124, 13.975, 0.035, 0.064, 0.835)
    torus(p, 0xff4821, i * 3.704, 4.01, 10.06, 0.314, 0.077)
    cyl(p, ivory, i * 2.161, 5.757, 11.31, 0.154, 0.495)
    egg(p, ivory, i * 2.161, 6.198, 11.31, 0.819, 0.83, 0.819)
    lantern(p, i < 0 ? 0xff3a11 : 0x18ff93, i * 3.089, 5.668, 9.076, 0.074)
    beam(k, p, ivory, [i * 1.61, 5.561, 10.8], [0, 7.924, 11.02], 0.073)
  }
  guardRail(
    k,
    p,
    Array.from({ length: 7 }, (_, j) => [-3.633 + j * 1.21, 13.912]),
    3.45,
    0.97,
  )
  cyl(p, light, 0, 7.13, 11, 0.116, 3.209)
  for (let j = 0; j < 3; j++) box(p, ivory, 0, 6.287 + j * 0.673, 11, 3.6 - j * 0.72, 0.094, 0.135)
  const radar = group(p, 'Navigation radar', 0, 8.76, 11)
  box(radar, ivory, 0, 0, 0, 2.372, 0.14, 0.215)
  return radar
}
function derrick(k, m, p) {
  const { box, bar, cyl } = k
  for (const [y, r, h, c] of [
    [1.267, 2.64, 0.363, navy],
    [1.654, 2.456, 0.465, paint],
    [2.357, 1.812, 1.451, ivory],
    [2.877, 2.129, 0.161, steel],
    [3.061, 2.033, 0.223, ink],
  ])
    cyl(p, c, 0, y, 0, r, h)
  for (let j = 0; j < 44; j++)
    cyl(p, steel, 2.508 * sin((j * PI) / 22), 1.5, 2.508 * cos((j * PI) / 22), 0.055, 0.178)
  const swivel = group(p, 'Slewing platform'),
    boom = group(swivel, 'Marine lattice boom', 0, m.pivot, 0)
  const insert = group(boom, 'Telescoping lattice and crown')
  const head = group(insert, 'Crown sheave centre', 0, 0, -11.8)
  cyl(swivel, paint, 0, 3.294, 0, 2.33, 0.344)
  box(swivel, navy, 0, 3.478, 1.32, 4.98, 0.272, 5.95)
  for (const a of sides) {
    for (const z of [-0.64, 1.65])
      bar(swivel, paint, [a * 1.064, 3.451, z], [a * 1.064, m.pivot, 0], 0.289, 0.388)
    cyl(swivel, steel, a * 0.95, m.pivot, 0, 0.296, 0.52, 'x')
    cyl(swivel, chrome, a * 1.23, m.pivot, 0, 0.18, 0.067, 'x')
    // A-frame rising above the rotating winches
    for (const z of [0.875, 3.817])
      bar(swivel, paint, [a * 1.263, 3.614, z], [a * 0.694, 10.736, 2.32], 0.257, 0.307)
    for (let j = 0; j < 5; j++) {
      const u = j / 5,
        v = (j + 1) / 5
      const f = (u, d) => [a * (1.263 - 0.569 * u), 3.615 + 7.12 * u, 2.32 + d * 1.422 * (1 - u)]
      beam(k, swivel, paint, f(u, j % 2 ? 1 : -1), f(v, j % 2 ? -1 : 1), 0.135)
    }
    guardRail(
      k,
      swivel,
      [
        [2.39 * a, 0.64],
        [2.39 * a, 1.7],
        [2.39 * a, 2.86],
        [2.39 * a, 4.15],
      ],
      3.617,
      1,
      paint,
    )
    beam(k, swivel, steel, [a * 0.584, 4.72, 1.871], [a * 0.61, 10.798, 2.315], 0.06)
    if (a > 0) for (let j = 0; j < 3; j++) box(swivel, navy, 0, 3.87 + j * 0.49, 3.708, 3.993, 0.466, 1.125)
    cyl(swivel, steel, 0.59 * a, 10.734, 2.32, 0.357, 0.337, 'x')
  }
  cyl(swivel, ink, 0, 10.736, 2.32, 0.127, 1.655, 'x')
  const winch = group(swivel, 'Hoist brake and drum', 0, 4.389, 1.75)
  cyl(winch, steel, 0, 0, 0, 0.59, 1.603, 'x')
  for (let i = -12; i <= 12; i++) cyl(winch, i % 3 ? ink : steel, i * 0.061, 0, 0, 0.646, 0.054, 'x')
  for (const d of sides) {
    cyl(winch, paint, d * 0.797, 0, 0, 0.728, 0.081, 'x')
    cyl(winch, steel, d * 0.849, 0, 0, 0.324, 0.051, 'x')
    for (let i = 0; i < 6; i++) {
      const a = (PI * i) / 3
      cyl(winch, ink, d * 0.839, 0.51 * cos(a), 0.51 * sin(a), 0.095, 0.018, 'x')
    }
    box(swivel, navy, d * 0.978, 3.96, 1.75, 0.161, 0.761, 0.617)
    cyl(swivel, navy, d * 0.974, 4.389, 1.75, 0.195, 0.178, 'x')
  }
  const crown = group(head, 'Sheave bearings')
  label(swivel, 'TIDE   /   75', '#fdf6dc', 0, 4.532, 4.278, 2.681, 0.521)
  // Integrated operator's cab and lower viewing sill.
  box(swivel, paint, 1.973, 3.997, -0.696, 1.459, 0.81, 1.78)
  helm(k, swivel, 1.95, 3.874, -0.611)
  windscreen(k, swivel, 1.973, 4.395, -0.696, 1.46, 1.78, 1.193, 0.244)
  box(swivel, paint, -1.793, 4.1, -0.143, 1.247, 0.937, 2.62)
  for (let j = 0; j < 11; j++) box(swivel, ink, -2.429, 4.16, -1.086 + 0.188 * j, 0.067, 0.516, 0.077)
  for (const [g, w, l, colour, th] of [
    [boom, 0.725, 11.29, paint, 0.147],
    [insert, 0.486, 11.8, 0xf8e7b7, 0.108],
  ]) {
    const step = l / 8
    for (const a of sides)
      for (const b of sides) {
        beam(k, g, colour, [a * w, b * w, 0], [a * w, b * w, -l], th)
        for (let j = 0; j < 8; j++) {
          if (j % 2 === (b === 1 ? 1 : 0)) {
            beam(k, g, colour, [a * w, b * w, -step * j], [a * w, -b * w, -step * (j + 1)], th * 0.62)
            beam(k, g, colour, [b * w, a * w, -step * j], [-b * w, a * w, -step * (j + 1)], th * 0.62)
          }
          if (j % 2 === 0)
            beam(k, g, colour, [a * w, b * w, -step * j], [b * w, -a * w, -step * j], th * 0.69)
        }
      }
  }
  for (const a of sides) {
    box(boom, navy, a * 0.747, 0, -4.161, 0.086, 0.675, 3.988)
    label(boom, 'FC   75', '#ffcf42', a * 0.799, 0, -4.16, 2.713, 0.577, (a * PI) / 2)
    box(boom, paint, a * 0.724, 0, -11.195, 0.227, 1.72, 0.391)
    box(boom, paint, 0, a * 0.718, -11.195, 1.527, 0.252, 0.39)
    cyl(crown, ink, a * 0.198, 0, 0, 0.364, 0.237, 'x')
    cyl(crown, paint, a * 0.427, 0, 0, 0.422, 0.16, 'x')
  }
  for (const i of sides) {
    // End sheave hub, inspection cover, fairlead and bolts
    cyl(crown, navy, i * 0.528, 0, 0, 0.321, 0.04, 'x')
    cyl(crown, chrome, i * 0.557, 0, 0, 0.141, 0.035, 'x')
    for (let n = 0; n < 8; n++)
      cyl(crown, light, i * 0.551, 0.245 * cos((n * PI) / 4), 0.245 * sin((n * PI) / 4), 0.021, 0.031, 'x')
    cyl(swivel, chrome, 0.804 * i, 10.74, 2.32, 0.145, 0.124, 'x')
    for (let n = 0; n < 7; n++) {
      const z = -1.46 - n * 1.346
      beam(k, boom, steel, [i * 0.77, -0.75, z], [i * 0.77, -0.75, z - 0.634], 0.061)
      beam(k, boom, paint, [i * 0.76, -0.815, z], [i * 0.76, -0.75, z + 0.149], 0.059)
    }
  }
  // Outboard pendant lugs keep both falls outside the lattice chords.
  cyl(head, steel, 0, 0.598, 0, 0.064, 1.925, 'x')
  cyl(swivel, steel, 0, 10.74, 2.32, 0.098, 1.963, 'x')
  for (const a of sides) {
    box(head, paint, a * 0.913, 0.354, 0, 0.09, 0.576, 0.09)
    beam(k, swivel, steel, [a * 0.94, 10.677, 2.009], [a * 0.94, 11.035, 2.32], 0.094)
  }
  const gauge = instruments(swivel, k, false)
  const stays = sides.map((a) => k.link(swivel, ink, 0.055, 0.055, true))
  const cables = sides.map((a) => k.link(swivel, steel, 0.039, 0.039, true))
  const beacon = lantern(head, 0xff210a, 0, 0.495, 0, 0.063)
  return (s) => {
    gauge(s)
    winch.rotation.x = (-s.rope * 8) / 0.644
    crown.rotation.x = -s.rope / 0.364
    swivel.rotation.y = s.slew
    boom.rotation.x = s.boom
    insert.position.z = 11.8 - s.extension
    const r = s.extension * cos(s.boom),
      h = m.pivot + s.extension * sin(s.boom)
    sides.forEach((a, j) => {
      stays[j]([a * 0.952, 11.035, 2.32], [a * 0.923, h + 0.31, -r])
      cables[j]([a * 0.928, 10.677, 2.009], [a * 0.899, h + 0.135, -r])
    })
    beacon.visible = s.time % 1.5 < 0.81
  }
}
export function vessel(m) {
  const root = group(null, m.name),
    boat = group(root, 'Tide · crane vessel'),
    k = kit()
  buildHull(k, boat)
  const radar = bridge(k, boat),
    animate = derrick(k, m, boat)
  k.finish()
  return {
    root,
    update(s) {
      boat.position.y = s.heave
      boat.rotation.set(s.trimHull || 0, 0, -s.list, 'ZXY')
      radar.rotation.y = s.time * 1.57
      animate(s)
    },
  }
}
