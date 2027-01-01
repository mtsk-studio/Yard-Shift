import { wristPoints, wristDimensions } from './heavy-kinematics.js'
import { bucketSoil } from './bucket-soil.js'
import { crushedRock } from './aggregate.js'
import { sides, half, black, charcoal, tire, steel, bright, gold, white } from './heavy-parts.js'
import { add, at, arc, carbon, edge, bronze } from './plant-detail.js'

// A worn cutting strip, replaceable tooth adapters, cheek plates, internal
// gussets and curved shell. Tooth ends terminate at the shared lip sensor.
export function bucket(g, m, p, f) {
  const { box, round, panel, axle, line, anim, joint, pin, hex, pipe } = g
  const ex = m.kind === 'excavator',
    large = m.id === 'forge',
    tracked = m.id === 'bobtail'
  const W = ex ? (m.id === 'cobalt' ? 0.932 : 1.087) : large ? 2.85 : tracked ? 1.964 : 1.786
  const y = f.lip[1],
    z = f.lip[2],
    H = ex ? -y * 1.131 : large ? 0.935 : -y * 2.69
  const d = Math.sign(z)
  // Leave the tooth tips proud of the heel plate. The tip coordinate z
  // remains the cutting sensor on both excavators.
  const plateZ = ex ? z * 0.825 : z
  const tool = joint(p, 'Bucket'),
    earth = joint(tool, 'Bucket fill', 0, y + (ex ? 0.087 : large ? 0.071 : 0.051), 0)
  const thick = ex ? 0.064 : large ? 0.053 : 0.034
  const profile = [
    [y, plateZ * 0.918],
    [y, z * 0.18],
    [y + 0.049 * H, -0.033 * d],
    [y + 0.182 * H, -0.153 * H * d],
    [y + 0.471 * H, -0.228 * H * d],
    [y + 0.788 * H, -0.218 * H * d],
    [y + H, -0.064 * H * d],
  ]
  const inner = profile.map(([a, b], i) => [
    a + thick * Math.max(0, 1 - i / 5),
    b + d * thick * Math.min(1, i * 0.42),
  ])
  panel(tool, carbon, 0, W, [...profile, ...inner.slice().reverse()], 1)
  const cheek = [
    ...profile,
    [y + H, z * 0.084],
    [y + 0.742 * H, plateZ * (ex ? 0.47 : 0.273)],
    [y + 0.276 * H, plateZ * 0.782],
    [y + 0.127 * H, plateZ * 0.914],
  ]
  const lipHeight = y + H
  for (const i of sides) {
    const x = i * (W * 0.5 - thick * 0.5)
    panel(tool, charcoal, x, thick, cheek)
    panel(
      tool,
      edge,
      x + i * thick * 0.5,
      0.016,
      [
        [y + 0.027, plateZ * 0.854],
        [y + 0.096, plateZ * 0.905],
        [y + H * 0.93, z * 0.092],
        [y + 0.796 * H, z * 0.034],
      ],
      1,
    )
    for (const u of [0.17, 0.38, 0.7]) {
      const a = y + H * (0.925 - 0.9 * u),
        b = plateZ * (0.062 + 0.836 * u)
      hex(tool, x + i * (thick * 0.5 + 0.016), a, b, thick * 0.41, steel)
    }
    pipe(tool, black, 0.016, x + i * (0.5 * thick), ...profile.slice(2))
  }
  round(tool, black, 0, lipHeight, -0.055 * d * H, W + 0.026, 0.096, 0.151, 0.021)
  for (let j = -2; j <= 2; j++) {
    const x = W * 0.181 * j
    panel(
      tool,
      edge,
      x,
      W * 0.042,
      profile.slice(1).concat(
        profile
          .slice(1)
          .map(([a, b], k) => [a - (k === 0 ? 0.001 : 0.006), b - d * (k === 0 ? 0.002 : 0.015)])
          .reverse(),
      ),
      1,
    )
    line(tool, edge, [x, y + 0.047, 0.151 * z], [x, y + 0.022, 0.79 * plateZ], 0.014, 0.014, 1)
  }
  panel(
    tool,
    steel,
    0,
    W + 0.019,
    [
      [y, 0.862 * plateZ],
      [y, 0.963 * plateZ],
      [y + 0.024, 0.937 * plateZ],
      [y + 0.063, 0.802 * plateZ],
    ],
    1,
  )
  const n = large ? 9 : ex ? 5 : 7
  for (let k = 0; k < n; k++) {
    const x = ((k - (n - 1) * 0.5) * W * 0.916) / (n - 1),
      u = W / n
    if (ex) {
      // Cast adapter, pin and replaceable wear point. The centre tooth
      // is paired with two narrower side cutters at the cheeks.
      panel(
        tool,
        charcoal,
        x,
        0.58 * u,
        [
          [y + 0.002, z * 0.625],
          [y + 0.002, z * 0.845],
          [y + 0.058, z * 0.866],
          [y + 0.103, z * 0.748],
          [y + 0.081, z * 0.59],
        ],
        1,
      )
      panel(
        tool,
        edge,
        x,
        0.43 * u,
        [
          [y + 0.002, z * 0.803],
          [y, z],
          [y + 0.017, z],
          [y + 0.076, z * 0.862],
          [y + 0.082, z * 0.8],
        ],
        1,
      )
      panel(
        tool,
        bright,
        x,
        0.435 * u,
        [
          [y + 0.018, z * 0.991],
          [y + 0.018, z],
          [y + 0.045, z * 0.941],
          [y + 0.044, z * 0.936],
        ],
        1,
      )
      box(tool, steel, x, y + 0.087, z * 0.754, 0.24 * u, 0.038, 0.062, [], 1)
      pin(tool, x, y + 0.049, 0.814 * z, 0.028, 0.63 * u)
      continue
    }
    panel(
      tool,
      edge,
      x,
      u * 0.38,
      [
        [y, 0.778 * z],
        [y, z],
        [y + 0.019, z],
        [y + 0.081, 0.85 * z],
        [y + 0.076, 0.775 * z],
      ],
      1,
    )
    box(tool, steel, x, y + 0.077, 0.82 * z, u * 0.179, 0.018, 0.048, [], 1)
    if (k > 0) g.drum(tool, charcoal, x - u * 0.488, y + 0.047, z * 0.866, 0.013, 0.026, [], 0, 6)
  }
  if (!ex) {
    // Manual quick hitch and lock levers ride with the attachment.
    round(tool, black, 0, 0.065, 0.072, W * 0.793, H * 0.558, 0.058, 0.027)
    for (const i of sides) {
      const x = i * W * 0.31
      box(tool, steel, x, 0.121, 0.153, 0.083, 0.271, 0.076)
      line(tool, redLock, [x, 0.206, 0.175], [x - i * 0.169, 0.269, 0.181], 0.021)
      pin(tool, x, 0.149, 0.157, 0.044, 0.128, 3)
    }
  }
  const mount = ex ? 0.166 * W : large ? 0.611 : tracked ? 0.53 : 0.582
  for (const i of sides) {
    const x = i * mount
    panel(tool, black, x, ex ? 0.073 : 0.091, [
      [y + 0.06, 0],
      [-0.034, -d * 0.192],
      [0.105, -d * 0.193],
      [H * 0.296, -d * 0.064],
      [0.098, 0.013 * d],
    ])
    if (!ex) pin(tool, x, 0, 0, H * 0.108, 0.241)
  }
  if (ex) pin(tool, 0, 0, 0, 0.112, 0.506)
  const surface = ex ? bucketSoil(earth, W, H, plateZ) : null
  if (!ex) {
    panel(earth, 0x715840, 0, W * 0.901, [
      [0, z * 0.316],
      [H * 0.645, z * 0.318],
      [H * 0.566, z * 0.454],
      [H * 0.194, z * 0.641],
      [0.018, z * 0.751],
    ])
    crushedRock(earth, 175, (random) => {
      const v = random()
      return [
        (random() - 0.5) * W * 0.826,
        H * (0.659 - 0.456 * v),
        z * (v * 0.374 + 0.331),
        H * (0.034 + 0.049 * random()),
      ]
    })
  }
  anim.push((s) => {
    tool.position.fromArray(f.end)
    tool.rotation.x = ex ? f.c : f.b
    earth.visible = !!s.loaded || s.fill > 0
    if (surface) surface(s, f.c)
    else earth.scale.y = Math.max(0.01, s.fill ?? 1)
  })
  return tool
}
const redLock = 0xb54224

export function wrist(g, p, m, f, arm, tool) {
  const { joint, pin, panel, box, anim, ram, hose } = g,
    ex = m.kind === 'excavator',
    c = m.paint
  const { fixed, anchor, l1, l2 } = wristDimensions(f, ex)
  const armPin = ex ? [0, 0.322, 0.103] : [0, -0.248, -0.885]

  const idler = joint(p, 'Bucket idler links'),
    link = joint(p, 'Bucket connecting link')
  const piston = ram(p, c, ex ? 0.049 : 0.036, ex ? 0.988 : 0.83)
  const tubing = hose(p, 0.014, 2, 0.049)
  pin(arm, ...fixed, 0.091, ex ? 0.485 : 0.331)
  pin(arm, ...armPin, 0.091, 0.313)
  pin(tool, ...anchor, 0.084, ex ? 0.338 : 0.293)
  for (const i of sides) {
    const x = i * (ex ? 0.211 : 0.134)
    panel(idler, c, x, 0.059, [
      [-0.079, -0.021],
      [-0.062, -l1],
      [0.063, -l1],
      [0.073, -0.019],
      [0.048, 0.036],
      [-0.044, 0.036],
    ])
    panel(link, carbon, i * 0.085, 0.078, [
      [-0.073, 0.03],
      [-0.069, -l2],
      [0.052, -l2],
      [0.091, -0.041],
      [0.038, 0.051],
    ])
    box(link, steel, i * 0.085, 0.064, -l2 * 0.55, 0.084, 0.026, 0.41 * l2)
    if (ex)
      panel(tool, carbon, i * 0.122, 0.059, [
        [0.274, -0.142],
        [0.219, -0.221],
        [-0.041, -0.143],
        [-0.038, 0.044],
        [0.196, 0.008],
      ])
    else
      panel(tool, carbon, i * 0.102, 0.073, [
        [-0.081, 0.12],
        [0.418, 0.147],
        [0.391, 0.026],
        [0.007, -0.045],
      ])
  }
  pin(idler, 0, 0, -l1, 0.081, ex ? 0.552 : 0.365)
  const place = (part, a, b) => {
    part.position.fromArray(a)
    part.rotation.x = Math.atan2(b[1] - a[1], a[2] - b[2])
  }
  anim.push(() => {
    const basis = ex ? f.elbow : f.start,
      angle = ex ? f.b : f.a
    const { a, b, meet } = wristPoints(f, ex)
    const tail = at(basis, armPin, angle)

    place(idler, a, meet)
    place(link, b, meet)
    piston(tail, meet)
    tubing(
      at(basis, ex ? [0.092, 0.287, 0.21] : [0.092, -0.182, -0.867], angle),
      at(basis, ex ? [0.156, 0.604, 0.241] : [0.156, -0.058, -1.021], angle),
      at(basis, ex ? [0.14, 0.566, -0.431] : [0.14, -0.144, -1.134], angle),
      tail.map((v, j) => v * 0.86 + meet[j] * 0.14),
    )
  })
}
