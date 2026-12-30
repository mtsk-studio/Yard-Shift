import { sleeve } from './sleeves.js'
import {
  assembly,
  black,
  charcoal,
  tire,
  steel,
  bright,
  red,
  gold,
  white,
  sides,
  half,
} from './heavy-parts.js'
import { detailCarrier, machineryHouse } from './crane-detail-carriers.js'
import { detailStage, detailRams, detailBoom } from './crane-detail-booms.js'
import { detailMast, detailJib, detailPortal } from './crane-detail-towers.js'
import { pitch } from './heavy-kinematics.js'

import { legAssembly, padStroke } from './mechanics.js'
function carrier(m, g) {
  const { root: p, box, round, line, drum, axle, cab, decal, ladder, bars, wheel, track, vents } = g
  const crawler = ['brutus', 'tundra'].includes(m.id),
    spider = m.id === 'mantis'
  const c = m.paint,
    deck = m.pivot - 1.19
  const w = spider ? 1.7 : crawler ? 3.54 : m.id === 'summit' ? 3.15 : 2.62
  const d = spider ? 3.35 : crawler ? 4.5 : m.id === 'summit' ? 5.9 : m.length
  const front = -d / 2,
    rear = d / 2
  if (crawler || spider) {
    const h = spider ? 0.55 : 1.25,
      shoe = spider ? 0.37 : 1.02
    for (const k of sides)
      track(p, k * (spider ? 0.663 : (m.width - shoe) * 0.5), spider ? 3.02 : m.length, shoe, h, false)
    for (const k of sides)
      axle(p, black, 0, h * 0.63, k * d * 0.33, h * 0.23, spider ? 1.4 : m.width - 0.85, 1)
    round(p, charcoal, 0, deck * 0.63, 0, w, deck * 0.59, d, 0.1)
    for (const k of sides) bars(p, 0, deck * 0.79, k * (rear + 0.018), w * 0.76, 0.19, 9)
  } else {
    const r = m.id === 'summit' ? 0.775 : 0.588
    const wheels =
      m.id === 'atlas'
        ? [-3.22, -1.57, 1.64, 3.25]
        : m.id === 'meridian'
          ? [-3.62, 1.67, 3.18]
          : [-1.88, 1.88]
    box(p, black, 0, r, 0, w * 0.68, 0.64, d - 0.19)
    box(p, charcoal, 0, deck - 0.207, 0, w, 0.383, d)
    round(p, c, 0, deck - 0.46, 0, w * 0.702, 0.478, d - 0.11, 0.066)
    for (const z of wheels) {
      axle(p, charcoal, 0, r, z, 0.18, w - 0.26, 1)
      for (const k of sides) {
        wheel(p, k * (w / 2 - 0.249), z, r, 0.482, c, false, false, true)
        box(p, black, k * (w / 2 - 0.239), r * 2 + 0.088, z, 0.55, 0.113, r * 2.33)
      }
    }
    if (m.id !== 'summit') {
      const highway = m.id === 'meridian'
      const seat = [0, highway ? 2.54 : 2.49, front + 1.02]
      cab(p, seat, 2.48, 1.71, 1.88, highway ? white : c)
      round(p, highway ? white : c, 0, 1.29, front + 0.74, 2.5, 0.77, 1.45, 0.085)
      box(p, black, 0, 1.245, front - 0.02, 1.58, 0.49, 0.052)
      for (let j = 0; j < 6; j++) box(p, steel, 0, 1.055 + 0.075 * j, front - 0.055, 1.5, 0.018, 0.02)
      for (const k of sides) {
        box(p, bright, k * 0.998, 1.15, front - 0.014, 0.337, 0.18, 0.067, [], 4)
        box(p, black, k * 1.25, 1.65, front + 0.832, 0.05, 0.07, 1.03)
      }
      bars(p, 0, 0.796, front - 0.017, w * 0.89, 0.206)
    }
    const tail = rear - 0.84,
      tailHeight = deck - (m.id === 'summit' ? 0.295 : 0)
    round(p, c, 0, tailHeight + 0.032, tail, w - 0.08, 0.69, 1.61, 0.092)
    for (const k of sides) {
      vents(p, k, w / 2 - 0.031, tailHeight + 0.083, tail, 0.413, 1.158)
      box(p, red, k * (w / 2 - 0.33), deck - 0.39, rear + 0.008, 0.296, 0.132, 0.043)
      box(p, black, k * (w / 2 - 0.066), deck - 0.093, 0, 0.16, 0.17, 2.25)
      for (let j = 0; j < 3; j++)
        box(p, steel, k * (w / 2 - 0.032), deck - 0.46 - 0.25 * j, 0.3, 0.196, 0.065, 0.65, [], 1)
    }
    if (m.id !== 'summit') decal(p, m.name.split(' ')[0], 0, deck + 0.04, rear - 0.02, 1.27, 0.32, 0)
    bars(p, 0, deck - 0.525, rear + 0.024, w * 0.84, 0.247)
  }
  // Deployed telescopic outriggers. Pads and jacks are integral to the fixed base.
  if (!crawler)
    for (const k of sides)
      for (const j of sides) {
        const spider = m.id === 'mantis'
        const x = k * (m.width * 0.5 - 0.32)
        const z = j * (spider ? 2.25 : m.id === 'summit' ? 2.89 : 3.43)
        const h = spider ? 0.694 : m.id === 'summit' ? 1.06 : 1.425
        const shoe = legAssembly(m, g, k, 'shoe'),
          post = legAssembly(m, g, k)
        box(shoe, 0x695640, x, 0.067, z, 0.69, 0.134, 0.69)
        drum(shoe, black, x, 0.188, z, 0.279, 0.108)
        // Each visible shaft runs from the moving shoe to its lower gland.
        const shaft = g.joint(shoe, 'Exposed jack rod', x, 0.242, z)
        drum(shaft, bright, 0, 0.5, 0, 0.078, 1, [], 1)
        const low = h - (spider ? 0.156 : 0.219)
        drum(post, steel, x, h, z, 0.175, 0.182)
        drum(post, c, x, (low + h + 0.308) / 2, z, 0.149, h + 0.308 - low)
        drum(post, black, x, h + 0.314, z, 0.162, 0.072)
        drum(post, red, x, low + 0.032, z, 0.153, 0.064)
        // A trunnion points the two slides at the pad centre. Their cross
        // sections, weld collars and pin diameters remain constant.
        const start = spider ? 0.925 : m.id === 'summit' ? 1.52 : 1.18
        const az = j * (spider ? 1.37 : m.id === 'summit' ? 2.72 : 3.14)
        const pivot = g.joint(g.root, 'Telescopic outrigger', k * start, h, az)
        const saddle = g.joint(pivot, 'Telescopic outrigger')
        const inner = g.joint(pivot, 'Telescopic outrigger')
        const depth = spider ? 0.154 : 0.246
        drum(g.root, steel, k * start, h, az, depth * 0.56, depth + 0.081)
        line(g.root, c, [k * (start - 0.39), h, az], [k * start, h, az], depth, depth)
        box(saddle, c, 0, 0, -0.5, depth, depth, 1)
        box(inner, charcoal, 0, 0, -0.5, depth * 0.814, depth * 0.814, 1)
        for (let t = 0; t < 6; t++)
          box(inner, t % 2 ? red : white, 0, 0, -(0.1 + 0.15 * t), depth * 0.835, depth * 0.835, 0.143)
        for (const side of sides) {
          box(saddle, black, side * depth * 0.372, depth * 0.522, -0.5, 0.022, 0.024, 1)
          box(inner, steel, side * depth * 0.372, depth * 0.445, -0.5, 0.016, 0.018, 1)
        }
        g.anim.push((s) => {
          const { outer, rise } = padStroke(m, s.jack ?? 1)
          shaft.scale.y = low - 0.242 - rise
          const dx = k * (outer - start),
            dz = z - az,
            d = Math.hypot(dx, dz) - 0.178
          pivot.rotation.y = Math.atan2(-dx, -dz)
          saddle.scale.z = Math.min(d * 0.69, spider ? 0.56 : 0.48)
          inner.position.z = -saddle.scale.z
          inner.scale.z = d - saddle.scale.z
        })
      }
  detailCarrier(m, g, w, d, deck)
  drum(p, black, 0, deck, 0, spider ? 0.68 : 1.178, 0.187, [], 1, 36)
  drum(p, steel, 0, deck + 0.113, 0, spider ? 0.599 : 1.042, 0.078, [], 1, 36)
}

function slewDeck(m, g, p) {
  const { box, round, drum, axle, line, vents, cab, decal, bars, ladder } = g
  const spider = m.id === 'mantis',
    luff = m.id === 'kestrel'
  const w = spider ? 2.18 : 2.99,
    // A shorter swing radius keeps the ballast clear of the highway cabs.
    d = spider ? 2.01 : luff ? 4.77 : m.id === 'atlas' ? 2.63 : m.id === 'meridian' ? 2.69 : 3.12,
    c = m.paint
  round(p, charcoal, 0, -0.924, (d - 1.55) / 2, w, 0.26, d + 1.573, 0.05)
  round(p, c, 0, -0.762, (d - 1.55) / 2, w + 0.032, 0.123, d + 1.58, 0.038)
  const [x, y, z] = m.cab
  cab(p, [x, y - m.pivot, z], spider ? 0.828 : 1.062, 1.694, 1.578, spider ? white : c, false, luff)
  const wt = luff ? 1.9 : spider ? 0.684 : 1.12
  machineryHouse(m, g, p, w, d, wt)
  round(p, black, 0, -0.79 + wt / 2, d - 0.547, w + 0.046, wt, 1.193, 0.114)
  for (let j = 0; j < 3; j++)
    round(
      p,
      luff ? 0x92979b : c,
      0,
      -0.79 + (wt * (j + 0.5)) / 3,
      d - 0.465,
      w + 0.129,
      wt / 3 - 0.024,
      1.123,
      0.069,
    )
  decal(p, m.name.split(' ')[0], 0, -0.79 + wt * 0.599, d + 0.104, w * 0.65, 0.33, 0)
  bars(p, 0, -0.724, d + 0.12, w * 0.91, 0.18, 11)
  ladder(p, w * 0.47, -0.68, d + 0.132, wt + 0.31, 0.201)
  for (const k of sides) {
    box(p, 0xd94732, k * w * 0.377, -0.903, d + 0.02, 0.19, 0.091, 0.067)
    line(p, black, [k * 0.602, -0.77, 0.49], [k * 0.602, 0.206, 0], 0.135, 0.22)
    axle(p, steel, k * 0.59, 0, 0, 0.21, 0.109, 1, 28)
    axle(p, black, k * 0.657, 0, 0, 0.166, 0.07, 1, 22)
  }
}

function truss(g, p, z0, z1, halfWidth, y0, height, colour, pitch = 0.99, thick = 0.056) {
  const { line } = g
  const n = Math.ceil(Math.abs(z1 - z0) / pitch)
  for (const side of sides) {
    const x = halfWidth * side
    for (const y of [y0, y0 + height]) line(p, colour, [x, y, z0], [x, y, z1], thick)
    for (let i = 0; i <= n; i++) {
      const z = z0 + ((z1 - z0) * i) / n,
        next = z0 + ((z1 - z0) * (i + 1)) / n
      if (i % 3 === 0 || i === n) line(p, colour, [x, y0, z], [x, y0 + height, z], thick * 0.63)
      if (i < n)
        line(p, colour, [x, y0 + (i % 2) * height, z], [x, y0 + (1 - (i % 2)) * height, next], thick * 0.61)
      if (side > 0) {
        line(p, colour, [-x, y0, z], [x, y0, z], thick * 0.74)
        if (i < n) line(p, colour, [x, y0 + height, z], [-x, y0 + height, next], thick * 0.55)
      }
    }
  }
}

function boom(m, g, p) {
  const { joint, box, round, line, axle, drum, decal, hydraulic, anim } = g
  const q = joint(p, 'Boom elevation'),
    c = m.paint
  const length = m.minExt,
    fixed = m.maxExt === m.minExt
  const head = joint(q, 'Head sheave', 0, 0, -length)
  for (const k of sides) {
    round(head, charcoal, k * 0.199, 0.042, 0.058, 0.072, 0.554, 0.635, 0.047)
    axle(head, red, k * 0.225, 0.05, 0.087, 0.172, 0.057, 0, 24)
    axle(head, white, k * 0.261, 0.05, 0.087, 0.073, 0.032, 1)

    line(head, black, [k * 0.17, 0.184, 0.313], [k * 0.17, 0.459, 0.028], 0.031)
  }
  detailBoom(m, g, p, q, head)
  if (!fixed) {
    const sections = 4,
      gap = 0.237
    const span = length - 3 * gap - 0.353
    const stages = []
    for (let i = 0; i < sections; i++) {
      const stage = joint(q, 'Extension ' + (i + 1))
      const w = (m.id === 'mantis' ? 0.65 : 0.878) - i * 0.126,
        h = w * 1.032
      const coat = i === 0 ? c : i === 1 ? charcoal : i === 2 ? 0x505b66 : 0x39404b
      sleeve(stage, 'Boom tube', coat, w, h, span, 0.016, 0.064)
      sleeve(
        stage,
        'End bearing',
        i ? black : charcoal,
        w + 0.087,
        h + 0.087,
        0.202,
        0.059,
        0.068,
        -span + 0.187,
      )
      for (const k of sides) {
        line(
          stage,
          i ? steel : black,
          [k * w * 0.434, h * 0.492, -0.272],
          [k * w * 0.434, h * 0.492, -span + 0.32],
          0.019,
          0,
          1,
        )
        if (!i) {
          decal(
            stage,
            m.name,
            k * (w * 0.5 + 0.005),
            0,
            -span * 0.57,
            Math.min(2.73, span * 0.49),
            h * 0.591,
            k * half,
          )
          line(
            stage,
            black,
            [k * w * 0.529, -h * 0.397, -0.23],
            [k * w * 0.529, -h * 0.397, -span + 0.378],
            0.022,
          )
          for (let j = 0; j < 5; j++)
            box(stage, steel, k * w * 0.491, -h * 0.399, -span * (0.2 + 0.127 * j), 0.066, 0.104, 0.053)
        }
      }
      detailStage(m, g, stage, i, w, h, span)
      stages.push(stage)
    }
    detailRams(m, g, p)
    anim.push((s) => {
      q.rotation.x = s.boom
      head.position.z = -s.extension
      for (let i = 0; i < sections; i++) stages[i].position.z = -i * (gap + (s.extension - length) / 3)
    })
  } else {
    truss(g, q, 0, -length, 0.518, -0.453, 0.94, c, 1.22, 0.073)
    for (const k of sides) {
      line(p, c, [k * 0.529, -0.54, 0.486], [k * 0.552, 3.24, 1.911], 0.123, 0.19)
      line(p, c, [k * 0.533, -0.61, 2.71], [k * 0.552, 3.24, 1.911], 0.089, 0.142)
      if (m.id === 'kestrel') line(p, black, [k * 0.55, 3.24, 1.911], [k * 0.819, 0.564, 4.32], 0.026)
      const stay = joint(p, 'Luffing pendant')
      drum(stay, black, 0, 0.5, 0, 0.031, 1)
      const fn = hydraulic(p, black, 1.06, 0.022)
      // Small cylinders double as equalizer links on the A-frame.
      anim.push((s) => {
        fn([k * 0.737, -0.594, -0.43], pitch([k * 0.701, -0.343, -2.487], s.boom))
        const [x, y, z] = pitch([k * 0.62, 0.391, -length + 0.42], s.boom)
        const dy = y - 3.24,
          dz = z - 1.911
        stay.position.set(x, 3.24, 1.911)
        stay.scale.y = Math.hypot(dy, dz)
        stay.rotation.x = Math.atan2(dz, dy)
      })
      decal(q, m.name, k * 0.579, 0, -length * 0.237, 2.382, 0.501, k * half)
    }
    axle(p, steel, 0, 3.24, 1.911, 0.104, 1.324, 1)
    anim.push((s) => {
      q.rotation.x = s.boom
    })
  }
}

function mast(m, g) {
  const { root: p, box, drum, line, ladder, bars } = g
  const luff = m.id === 'kestrel',
    c = m.paint,
    h = m.pivot - (luff ? 1.21 : 2.673),
    r = 0.81
  box(p, 0x767e81, 0, 0.208, 0, 4, 0.416, 4)
  for (const x of sides)
    for (const z of sides) {
      box(p, charcoal, 1.231 * x, 0.56, 1.231 * z, 0.572, 0.327, 0.572)
      line(p, c, [x * r, 2.779, z * r], [x * 1.566, 0.477, z * 1.566], 0.138, 0.148)
      box(p, c, x * r, (h + 0.43) * 0.5, z * r, 0.185, h - 0.43, 0.185)
      const count = Math.round(h / 1.45)
      for (let i = 0; i < count; i++) {
        const y = 0.42 + ((h - 0.42) * i) / count,
          top = 0.42 + ((h - 0.42) * (i + 1)) / count
        box(p, i % 3 ? c : charcoal, x * r, y, z * r, 0.226, 0.158, 0.226)
        if (x > 0) {
          box(p, c, 0, y, z * r, r * 2, 0.125, 0.112)
          const k = i % 2 ? 1 : -1
          line(p, c, [-r * k, y, z * r], [r * k, top, z * r], 0.075, 0.08)
        }
        if (z > 0) {
          box(p, c, x * r, y, 0, 0.121, 0.123, r * 2)
          const k = i % 2 ? 1 : -1
          line(p, c, [x * r, y, -r * k], [x * r, top, r * k], 0.075, 0.08)
        }
      }
    }
  detailMast(m, g, h)
  // The hanging cab sweeps below the jib. A slim riser clears the rotating
  // floor while keeping fixed access platforms below its swept envelope.
  if (!luff) {
    drum(p, charcoal, 0, h + 0.854, 0, 0.952, 0.989, [], 0, 36)
    for (const dy of [0.487, 1.272]) drum(p, steel, 0, h + dy, 0, 1.046, 0.093, [], 1, 36)
    for (let i = 0; i < 20; i++) {
      const a = (Math.PI * i) / 10
      box(p, c, 0.961 * Math.cos(a), h + 0.883, -0.961 * Math.sin(a), 0.084, 0.738, 0.078, [0, a, 0])
      drum(p, black, 0.996 * Math.cos(a), h + 0.555, -0.996 * Math.sin(a), 0.029, 0.069, [], 1, 6)
    }
    drum(p, black, 0, h + 1.365, 0, 1.004, 0.138, [], 1, 36)
  }
  for (const k of sides) bars(p, 0, 0.257, k * 2, 2.32, 0.19, 10)
  ladder(p, 0, 0.478, 0.413, h - 0.27)
  box(p, charcoal, 0, h, 0, 2.389, 0.241, 2.389)
  drum(p, steel, 0, h + 0.159, 0, 1.158, 0.177, [], 1, 40)
  drum(p, black, 0, h + 0.318, 0, 1.135, 0.171, [], 1, 40)
  for (let i = 0; i < 22; i++)
    drum(
      p,
      steel,
      Math.cos((i * Math.PI) / 11) * 1.158,
      h + 0.269,
      Math.sin((i * Math.PI) / 11) * 1.158,
      0.052,
      0.176,
      [],
      1,
      6,
    )
}

function jib(m, g, p) {
  const { joint, box, line, cab, decal, axle, anim, bars } = g
  const c = m.paint,
    spire = m.id === 'spire',
    end = m.maxExt + 1.265
  box(p, c, 0, -0.996, 0.173, 1.98, 0.523, 2.37)
  box(p, charcoal, 0, -0.626, 0, 1.72, 0.39, 1.79)
  const [x, y, z] = m.cab
  box(p, charcoal, -1.19, -0.235, -0.91, 0.87, 0.11, 0.3)
  cab(p, [x, y - m.pivot, z], 1.147, 1.929, 1.873, c, false, true)
  box(p, charcoal, 0, -0.187, 0.23, 2.359, 0.59, 2.367)
  truss(g, p, 6, -end, 0.583, 0.281, spire ? 1.017 : 1.377, c, 1.094, 0.077)
  for (const k of sides) {
    box(p, black, k * 0.567, 0.171, (6 - end) / 2, 0.129, 0.12, end + 6)
    decal(p, m.name, k * 0.674, 0.822, 2.28, 2.519, 0.655, k * half)
    line(p, black, [k * 0.579, 1.482, -0.71], [k * 0.579, 1.482, 5.93], 0.026)
    for (let j = 0; j < 5; j++)
      line(p, black, [k * 0.579, 0.37, 1.477 * j], [k * 0.579, 1.482, 1.477 * j], 0.026)
    if (spire) {
      line(p, c, [k * 0.612, 0.37, -0.807], [k * 0.377, 4.681, 0.03], 0.095, 0.109)
      line(p, c, [k * 0.612, 0.37, 0.812], [k * 0.377, 4.681, 0.03], 0.095, 0.109)
      for (const z of [5.93, -end * 0.44, -end + 0.291])
        line(p, charcoal, [k * 0.377, 4.678, 0.03], [k * 0.573, 1.287, z], 0.036)
    }
  }
  if (spire) axle(p, black, 0, 4.683, 0.03, 0.172, 0.976, 1)
  for (let i = 0; i < 5; i++) box(p, 0x848c92, 0, 0.077, 4.25 + i * 0.366, 1.61, 2.595, 0.344)
  bars(p, 0, 0.932, 5.934, 1.43, 0.229)
  const trolley = joint(p, 'Jib trolley')
  detailJib(m, g, p, end, trolley)
  box(trolley, black, 0, 0.065, 0, 1.462, 0.191, 0.896)
  for (const k of sides) {
    box(trolley, c, k * 0.769, 0.126, 0, 0.099, 0.317, 0.982)
    for (const z of [-0.258, 0.258]) axle(trolley, steel, k * 0.784, 0.146, z, 0.105, 0.152, 1)
  }
  anim.push((s) => {
    trolley.position.z = -s.extension
  })
}

function portal(m, g) {
  const { root: p, box, line, joint, ladder, bars, cab, axle, decal, anim } = g
  const c = m.paint,
    bridge = joint(p, 'Travelling bridge'),
    trolley = joint(bridge, 'Gantry trolley')
  for (const k of sides) {
    const x = k * 9.407
    box(p, steel, x, 0.079, -9.5, 0.433, 0.158, 19.56, [], 1)
    box(p, black, x, 0.182, -9.5, 0.219, 0.061, 19.56)
    box(bridge, charcoal, x, 0.689, 0, 0.689, 0.297, 5.18)

    for (const j of sides) {
      line(bridge, c, [x, 0.643, j * 2.129], [x, 10.561, j * 0.591], 0.59, 0.683)
      box(bridge, red, x, 1.67, j * 1.967, 0.652, 0.28, 0.74)
      box(bridge, white, x, 1.94, j * 1.925, 0.652, 0.28, 0.74)
      box(bridge, charcoal, x, 0.644, j * 2.646, 0.576, 0.337, 0.23)
    }
    box(bridge, c, x, 3.637, 0, 0.403, 0.435, 3.352)
    line(bridge, black, [x, 3.77, 1.587], [x, 9.61, -0.616], 0.123, 0.132)
    ladder(bridge, x + k * 0.381, 0.65, 0, 10.896, 0.379)
    box(bridge, c, 0, 10.963, k * 0.635, 19.98, 1.366, 0.492)
    box(bridge, black, 0, 11.687, k * 0.635, 19.98, 0.132, 0.55)
    box(bridge, charcoal, 0, 10.235, k * 0.635, 19.98, 0.098, 0.55)
    decal(bridge, m.name, 0, 10.941, k * 0.885, 3.64, 0.777, k < 0 ? Math.PI : 0)
  }
  const pod = joint(bridge, 'Gantry operator cabin', m.cab[0], m.cab[1], m.cab[2])
  pod.rotation.y = -1.41
  cab(pod, [0, 0, 0], 1.216, 1.904, 1.984, white, false, true)
  box(bridge, charcoal, -8.37, 9.721, 1.176, 0.58, 1.143, 0.55)
  box(trolley, black, 0, 12.202, 0, 1.786, 0.164, 1.954)
  detailPortal(m, g, bridge, trolley)
  anim.push((s) => {
    bridge.position.z = -s.extension
    trolley.position.x = s.slide || 0
  })
}

export function buildCrane(m, root) {
  const g = assembly(root)
  if (m.kind === 'gantry') portal(m, g)
  else {
    const p = g.joint(root, 'Slewing platform', 0, m.pivot, 0)
    if (m.id === 'kestrel' || m.kind === 'tower') mast(m, g)
    else {
      const chassis = g.joint(root, 'Stabilized carrier')
      if (m.id === 'atlas' || m.id === 'meridian') chassis.rotation.y = -half
      carrier(m, { ...g, root: chassis })
    }
    if (m.kind === 'tower') jib(m, g, p)
    else {
      slewDeck(m, g, p)
      boom(m, g, p)
    }
    g.anim.push((s) => {
      p.rotation.y = s.slew || 0
    })
  }
  return g.finish()
}
