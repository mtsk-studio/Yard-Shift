import { Vector3 } from 'three'
import { fittings, slate, zinc, brass, cord } from './crane-detail.js'
import { black, charcoal, tire, steel, bright, red, gold, white, sides, half } from './heavy-parts.js'
import { pitch } from './heavy-kinematics.js'
import { profiles } from './dynamics.js'

export function detailStage(m, g, p, i, w, h, span) {
  const { box, axle, line, drum, panel, decal } = g
  const { bolts, hose } = fittings(g),
    c = m.paint
  const spider = m.id === 'mantis',
    colour = i ? slate : c
  // Wear pads on the returning faces, keeper plates, clamping shoes.
  for (const k of sides) {
    box(
      p,
      i ? steel : charcoal,
      k * (w * 0.5 + 0.004),
      -h * 0.336,
      -span * 0.509,
      0.014,
      h * 0.066,
      span - 0.416,
      [],
      1,
    )
    for (const j of sides) {
      box(p, colour, k * (w * 0.5 + 0.052), h * 0.336 * j, -span + 0.075, 0.035, h * 0.282, 0.162)
      for (const t of sides)
        axle(p, zinc, k * (w * 0.5 + 0.075), h * 0.336 * j, -span + 0.075 + t * 0.041, 0.017, 0.023, 1, 6)
      box(p, steel, k * w * 0.294, j * (h * 0.5 + 0.052), -span + 0.069, w * 0.276, 0.031, 0.155, [], 1)
      drum(p, black, k * w * 0.294, j * (h * 0.5 + 0.075), -span + 0.069, 0.019, 0.026, [], 1, 6)
    }
    if (i) {
      for (let t = 0; t < 4; t++)
        box(
          p,
          t % 2 ? white : red,
          k * (w * 0.5 + 0.005),
          0,
          -span + 0.319 + t * 0.099,
          0.019,
          h * 0.574,
          0.086,
          [-0.179, 0, 0],
        )
      continue
    }
    // Heel gussets and ram-to-boom bosses
    const lug = m.minExt * 0.36
    panel(p, c, k * (w * 0.5 + 0.035), 0.091, [
      [-h * 0.38, -lug - 0.509],
      [-h * 0.629, -lug - 0.132],
      [-h * 0.629, -lug + 0.141],
      [-h * 0.378, -lug + 0.528],
    ])
    axle(p, black, k * (w * 0.5 + 0.011), -h * 0.32, -lug, 0.169, 0.126)
    axle(p, steel, k * (w * 0.5 + 0.086), -h * 0.32, -lug, 0.138, 0.085, 1)
    axle(p, charcoal, k * (w * 0.5 + 0.133), -h * 0.32, -lug, 0.061, 0.035, 1, 6)
    bolts(p, k * (w * 0.5 + 0.136), -h * 0.32, -lug, 0.104, 6, 0.013)
    for (let j = 0; j < 3; j++) {
      const y = h * (0.324 + j * 0.067)
      line(
        p,
        j === 1 ? steel : tire,
        [k * (w * 0.5 + 0.027), y, -0.536],
        [k * (w * 0.5 + 0.027), y, -span + 0.246],
        0.014,
        0,
        j === 1 ? 1 : 2,
      )
      for (let t = 0; t < 6; t++)
        box(p, slate, k * (w * 0.5 + 0.032), y, -span * (0.143 + t * 0.154), 0.054, 0.056, 0.051)
      hose(
        p,
        [
          [k * (w * 0.5 + 0.027), y, -0.541],
          [k * (w * 0.5 + 0.054), y - 0.014, -0.349],
          [k * (w * 0.5 + 0.067), 0.116, -0.291],
          [k * (w * 0.5), 0.043, -0.185],
        ],
        0.014,
      )
    }
    for (let t = 0; t < 4; t++)
      box(
        p,
        t % 2 ? white : red,
        k * (w * 0.5 + 0.01),
        0,
        -span + 0.33 + t * 0.127,
        0.022,
        h * 0.566,
        0.118,
        [-0.147, 0, 0],
      )
    if (k > 0) {
      // Spring-return cable reel for the extension transducer
      const X = w * 0.5 + 0.134,
        z = -span * 0.232
      axle(p, slate, X - 0.083, 0.083, z, 0.222, 0.188)
      axle(p, black, X + 0.021, 0.083, z, 0.188, 0.061, 2)
      axle(p, c, X + 0.067, 0.083, z, 0.217, 0.032)
      axle(p, zinc, X + 0.091, 0.083, z, 0.081, 0.04, 1)
      bolts(p, X + 0.09, 0.083, z, 0.142)
      line(p, steel, [X, 0.297, z], [X, 0.297, -span + 0.22], 0.011, 0, 1)
      box(p, c, X - 0.054, 0.297, -span + 0.22, 0.172, 0.072, 0.061)
    }
  }
  if (!i && m.id === 'atlas') {
    // Stowed lattice fly extension on the right side
    const start = -span * 0.274,
      end = -span + 0.372
    for (const j of sides) {
      const x = 0.787,
        y = 0.189 * j
      line(p, c, [x, y, start], [x, y, end], 0.034)
      for (const z of [start, end]) {
        line(p, black, [0.43, y, z], [x, y, z], 0.044, 0.042)
        axle(p, zinc, x, y, z, 0.052, 0.113, 1)
      }
    }
    line(p, c, [0.57, 0, start], [0.57, 0, end], 0.041)
    for (let j = 0; j < 10; j++) {
      const a = start + ((end - start) * j) / 10,
        b = a + (end - start) / 10
      const y = j % 2 ? 0.189 : -0.189
      line(p, c, [0.787, y, a], [0.787, -y, b], 0.023)
      line(p, c, [0.787, y, a], [0.57, 0, b], 0.021)
    }
  }
}
export function detailRams(m, g, p) {
  const { joint, drum, axle, line, box, anim } = g,
    { hose, bolts } = fittings(g),
    c = m.paint
  const spider = m.id === 'mantis',
    r = spider ? 0.074 : 0.104
  // Connection points are evaluated in the slew frame. Cylinder bodies retain
  // their manufactured length while only the chrome rods telescope.
  const up = new Vector3(0, 1, 0)
  for (const k of sides) {
    const a = [k * (spider ? 0.512 : m.id === 'summit' ? 0.74 : 0.686), -0.54, -0.65]
    const attach = [k * (spider ? 0.511 : m.id === 'summit' ? 0.726 : 0.674), -m.minExt * 0.36]
    const barrel = joint(p, 'Luffing ram and pressure rail', ...a)
    const rod = joint(barrel, 'Exposed piston')
    const body = m.minExt * 0.198 - 0.062
    drum(barrel, c, 0, body * 0.5, 0, r, body)
    for (const t of [0.034, 0.908, 0.988]) {
      drum(barrel, black, 0, body * t, 0, r * 1.092, 0.058, [], 1)
      drum(barrel, steel, 0, body * t + 0.036, 0, r * 1.076, 0.018, [], 1)
    }
    drum(rod, bright, 0, 0.5, 0, r * 0.621, 1, [], 1, 18)
    rod.position.y = body
    axle(p, black, ...a, r * 1.39, 0.318, 1)
    bolts(p, a[0] + k * 0.17, a[1], a[2], r * 0.881, 6, 0.014)
    for (const t of [0.131, 0.895]) {
      axle(barrel, brass, k * r, body * t, 0, r * 0.219, 0.134, 1, 6)
      box(barrel, slate, k * r, body * t + 0.048, 0, r * 0.22, 0.041, r * 0.62)
    }
    hose(
      barrel,
      [
        [k * r, 0.131 * body, 0],
        [k * (r + 0.058), 0.162 * body, 0],
        [k * (r + 0.06), body * 0.626, 0],
        [k * (r + 0.06), body * 0.86, 0],
        [k * r, body * 0.895, 0],
      ],
      0.017,
      steel,
    )
    hose(
      barrel,
      [
        [k * (r + 0.049), 0.142 * body, 0],
        [k * (r + 0.081), 0.094 * body, 0.088],
        [k * (r + 0.047), -0.013, 0.12],
        [k * r, -0.023, 0.045],
      ],
      0.022,
    )
    const dir = new Vector3(),
      start = new Vector3(...a)
    anim.push((s) => {
      dir.fromArray(pitch([attach[0], -(spider ? 0.215 : 0.29), attach[1]], s.boom)).sub(start)
      rod.scale.y = Math.max(0.005, dir.length() - body)
      barrel.quaternion.setFromUnitVectors(up, dir.normalize())
    })
  }
}

export function detailBoom(m, g, p, q, head) {
  const { axle, line, box, drum, anim, panel, beacon } = g
  const { winch, wire, bolts, sheave, light, rail } = fittings(g)
  const spider = m.id === 'mantis',
    lattice = m.maxExt === m.minExt
  const length = m.minExt,
    c = m.paint,
    falls = profiles[m.id].falls
  const main = (s) => (s.rope || 0) * falls + (s.extension || length)
  const winding = (s) => -main(s)
  const radius = spider ? 0.183 : lattice ? 0.319 : 0.263,
    spindle = spider ? 0.489 : lattice ? 0.804 : 0.693,
    z = spider ? 1.082 : lattice ? 1.674 : 1.247
  const lead = spider ? 0.494 : lattice ? 0.693 : 0.629
  const reach = spider ? 0.612 : 0.847
  const headY = spider ? 0.376 : 0.476
  winch(p, 0, spindle, z, radius, spider ? 0.41 : 0.657, c, winding)
  for (const k of sides) {
    line(
      p,
      slate,
      [k * (spider ? 0.378 : 0.474), spindle - radius * 1.764, z],
      [k * 0.392, -0.693, z - 0.318],
      0.093,
      0.111,
    )
    panel(q, slate, 0.136 * k, 0.049, [
      [lattice ? 0.021 : spider ? 0.327 : 0.457, -0.719],
      [lead + 0.041, -reach - 0.086],
      [lead + 0.046, -reach + 0.114],
      [lattice ? 0.129 : spider ? 0.329 : 0.462, -0.111],
    ])
    axle(q, black, k * 0.129, lead, -reach, 0.065, 0.122)
    axle(q, zinc, k * 0.2, lead, -reach, 0.037, 0.023, 1, 6)
    panel(head, c, k * 0.198, 0.045, [
      [0.273, 0.407],
      [headY + 0.055, 0.299],
      [headY + 0.072, 0.057],
      [0.075, -0.195],
      [-0.218, 0.077],
      [-0.216, 0.321],
    ])
    axle(head, black, k * 0.19, headY, 0.171, 0.079, 0.106, 1)
    axle(head, bright, k * 0.248, headY, 0.171, 0.052, 0.028, 1, 6)
    bolts(head, k * 0.262, 0.05, 0.087, 0.118, 6, 0.012)
    box(head, gold, k * 0.194, -0.142, 0.182, 0.041, 0.046, 0.235)
    line(
      head,
      slate,
      [k * 0.187, 0.067, 0.263],
      [k * (lattice ? 0.512 : spider ? 0.132 : 0.244), 0.128, lattice ? 0.665 : 0.47],
      0.075,
      0.074,
    )
  }
  const fair = wire(p, 0.018, cord, 'Drum to heel')
  const run = wire(q, 0.018, cord, 'Telescoping hoist line')
  const y = lead + 0.12
  sheave(q, 0, lead, -reach, 0.119, 0.138, winding)
  sheave(head, 0, headY, 0.171, 0.139, 0.147, winding)
  line(head, cord, [0, headY + 0.096, 0.08], [0, 0.124, -0.183], 0.017, 0, 1)
  for (let i = 0; i < falls / 2; i++) {
    const x = falls === 2 ? 0 : (i / (falls / 2 - 1) - 0.5) * 0.226
    sheave(head, x, 0, 0, 0.216, falls === 8 ? 0.068 : 0.094, i === 0 ? winding : null)
  }
  axle(head, steel, 0, 0, 0, 0.051, 0.465, 1)
  beacon(head, 0, headY + 0.163, 0.498)
  box(head, black, 0, headY + 0.077, 0.485, 0.188, 0.071, 0.105)
  light(head, 0, -0.162, -0.226, -1, 0.202)
  anim.push((s) => {
    // Tangent lead from the top of the hoist drum to the heel sheave.
    const exit = pitch([0, y, -reach], s.boom)
    const angle = Math.atan2(exit[1] - spindle, z - exit[2])
    fair([0, spindle + (radius + 0.012) * Math.cos(angle), z + (radius + 0.012) * Math.sin(angle)], exit)
    run([0, y, -reach], [0, headY + 0.14, -s.extension + 0.171])
  })
  if (!lattice) return
  // Section connection plates and crossing truss chords at pinned splices
  const luff = m.id === 'kestrel'
  detailTruss(g, q, c, 0, -length, 0.518, -0.453, 0.94, 1.22, 3)
  for (const k of sides) {
    const x = 0.552 * k
    for (const z of [-0.58, -length + 0.594]) {
      panel(q, c, k * 0.529, 0.066, [
        [-0.445, z - 0.254],
        [0.487, z - 0.242],
        [0.487, z + 0.244],
        [-0.448, z + 0.184],
      ])
      axle(q, black, k * 0.575, 0.391, z, 0.104, 0.052)
      axle(q, zinc, k * 0.61, 0.391, z, 0.061, 0.035, 1, 6)
    }
    // Extension and compression bracing on the luffing A-frame.
    for (let j = 0; j < 4; j++) {
      const f = (t) => [x, -0.54 + 3.78 * t, 0.486 + 1.425 * t]
      const b = (t) => [x, -0.61 + 3.85 * t, 2.71 - 0.799 * t]
      line(p, c, f(j / 4), b((j + 1) / 4), 0.051, 0.064)
      line(p, c, b(j / 4), f((j + 1) / 4), 0.042, 0.049)
      line(p, c, f(j / 4), b(j / 4), 0.072, 0.06)
      if (k > 0) {
        const a = f(j / 4),
          end = f((j + 1) / 4)
        line(p, c, [-x, a[1], a[2]], a, 0.042)
        if (j !== 1) line(p, c, [-x, a[1], a[2]], end, 0.035)
        else line(p, c, [-x, a[1], a[2]], [-x + 0.24, end[1], end[2]], 0.035)
      }
    }
    panel(p, c, k * 0.636, 0.074, [
      [2.765, 1.656],
      [3.339, 1.739],
      [3.442, 2.016],
      [2.767, 2.155],
    ])
    axle(p, black, k * 0.676, 3.24, 1.911, 0.145, 0.088)
    bolts(p, k * 0.731, 3.24, 1.911, 0.093)
    const pendant = wire(p, 0.021, steel, 'Luffing tackle')
    anim.push((s) => pendant([k * 0.392, 3.416, 1.911], pitch([k * 0.404, 0.457, -length + 0.572], s.boom)))
    line(p, cord, [k * 0.554, 3.243, 1.914], [k * (luff ? 1.139 : 1.041), 0.231, luff ? 4.16 : 2.779], 0.028)
    box(p, black, k * (luff ? 1.139 : 1.041), 0.23, luff ? 4.16 : 2.779, 0.13, 0.23, 0.173)
    sheave(p, k * 0.417, 3.245, 1.911, 0.219, 0.112, (s) => -s.boom * 3.1, c)
    line(p, cord, [k * 0.417, 3.271, 2.109], [k * 0.33, 1.198, 2.623], 0.022)
  }
  axle(p, steel, 0, 1.198, 2.623, 0.088, 1.029, 1)
  winch(p, 0, 1.198, 2.623, 0.269, 0.672, c, (s) => 5.8 * s.boom)
  for (const k of sides) line(p, slate, [k * 0.448, 0.757, 2.623], [k * 0.448, 0.053, 2.693], 0.138, 0.19)
  beacon(p, 0.614, 3.422, 1.912)
}

export function detailTruss(g, q, c, a, b, r, y, h, pitch, step) {
  const { line, box, axle, drum } = g
  const count = Math.ceil(Math.abs(b - a) / pitch)
  for (let i = 0; i <= count; i++) {
    const z = a + ((b - a) * i) / count
    if (i < count) line(q, c, [-r, y, z], [r, y, z + (b - a) / count], 0.027)
    if (i % step !== 0 && i !== count) continue
    line(q, c, [-r, y + h, z], [r, y + h, z], 0.035)
    for (const k of sides) {
      line(q, c, [k * r, y, z], [-k * r, y + h, z], 0.033)
      for (const dy of [y, y + h]) {
        box(q, c, k * r, dy, z, 0.196, 0.191, 0.239)
        for (const j of sides) {
          box(q, slate, k * r, dy, z + j * 0.026, 0.202, 0.202, 0.023)
          axle(q, bright, k * (r + 0.104), dy, z + j * 0.073, 0.026, 0.029, 1, 6)
        }
        drum(q, steel, k * r, dy + 0.104, z, 0.043, 0.035, [], 1, 6)
      }
    }
  }
}
