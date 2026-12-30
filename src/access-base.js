import { group, steel, ink, black, chrome, orange, gold, light, sides } from './kit.js'
import { panel, glazing, torus, label, tube } from './formed.js'
import {
  hub,
  press,
  workLamp,
  handwheel,
  switchpack,
  placard,
  hazard,
  pin,
  ram,
  loom,
  mix,
  radiator,
} from './fabrication.js'
import { padMount, padPosition, decks } from './access.js'
const { min, max, PI, sin, cos } = Math
export { decks }
export function carrier(k, g, m, steps) {
  const { cyl, box, bar } = k,
    { width: w, length: d, style, paint: c, id } = m,
    h = decks[id],
    truck = style === 'truck',
    spider = style === 'spider',
    tow = style === 'trailer',
    small = style === 'push' || style === 'mast'
  const r = {
    deck: 0.149,
    roughdeck: 0.304,
    lance: 0.421,
    joint: 0.369,
    service: 0.451,
    arachne: 0.24,
    push: 0.068,
    selfmast: 0.135,
    tow: 0.293,
  }[id]
  const neck = small ? 0.395 : tow ? 0.393 : truck ? 0.406 : 0.319
  press(g, 'Tapered axle tunnel', ink, 0, h * 0.609, 0, w * neck, h * 0.63, d * 0.954, 0.126)
  press(g, 'Flanged top plate', steel, 0, h - 0.027, 0, w * (tow ? 0.65 : 0.902), 0.068, d * 0.953, 0.13)
  for (const a of sides) {
    if (spider) {
      const track = group(g, 'Rubber track', a * 0.536, 0.003, 0)
      box(track, black, 0, 0.24, 0, 0.307, 0.408, 2.2)
      for (const b of sides) cyl(track, black, 0, 0.24, b * 1.1, 0.204, 0.303, 'x')
      for (let j = -4; j <= 4; j++) {
        const wheel = group(track, 'Road wheel', 0.157 * a, 0.206, j * 0.267)
        cyl(wheel, steel, 0, 0, 0, 0.147, 0.042, 'x')
        cyl(wheel, c, a * 0.024, 0, 0, 0.113, 0.026, 'x')
        for (let i = 0; i < 5; i++)
          cyl(
            wheel,
            chrome,
            a * 0.041,
            sin(i * PI * 0.4) * 0.067,
            cos(i * PI * 0.4) * 0.067,
            0.012,
            0.016,
            'x',
          )
        steps.push((s) => (wheel.rotation.x = -(s.travel + a * 0.536 * s.yaw) / 0.147))
      }
      const belt = group(track, 'Continuous tread')
      const L = 2.2,
        R = 0.224,
        P = 2 * (L + PI * R)
      const shoe = group(null, 'Shoe datum')
      // One instanced draw per continuous belt.

      for (let j = 0; j < 60; j++) box(belt, ink, 0, 0, 0, 0.334, 0.032, 0.073)
      steps.push((s) => {
        const mesh = belt.children.find((o) => o.isInstancedMesh)
        if (!mesh) return
        const obj = shoe
        for (let i = 0; i < 60; i++) {
          const t = ((((i * P) / 60 - s.travel - a * 0.536 * s.yaw) % P) + P) % P,
            dir = t < P / 2 ? 1 : -1,
            v = t % (P / 2)
          const b = max(0, (v - L) / R)
          obj.position.set(0, 0.24 + dir * R * cos(b), dir * (min(v, L) - L / 2 + R * sin(b)))
          obj.rotation.set(b + (dir < 0 ? PI : 0), 0, 0)
          obj.scale.set(0.334, 0.032, 0.073)
          obj.updateMatrix()
          mesh.setMatrixAt(i, obj.matrix)
        }
        mesh.instanceMatrix.needsUpdate = true
        mesh.frustumCulled = false
      })
    } else {
      const axle = tow ? [0] : truck ? [-0.356, -0.193, 0.33] : [-0.345, 0.345]
      for (const t of axle) {
        const z = t * d,
          x = w * (small ? 0.426 : 0.429),
          wide = min(w * 0.147, r * 0.782)
        const swivel = truck ? t > 0 : t < 0
        if (a === 1) cyl(g, steel, 0, r, z, r * 0.208, 2 * x - (swivel ? 2.16 * r : 1.12 * wide), 'x')
        if (swivel && h > r * 2.27) {
          // Hang the steering kingpin from above the tyre envelope.
          cyl(g, steel, a * x, 2.17 * r, z, r * 0.148, 0.26 * r)
          box(g, ink, a * x * 0.736, 2.216 * r, z, x * 0.59, r * 0.26, r * 0.475)
        }
        steps.push(
          hub(
            k,
            g,
            a * x,
            z,
            r,
            wide,
            small ? chrome : light,
            tow ? 0 : truck ? (t > 0 ? -1 : 0) : t < 0 ? 1 : 0,
          ),
        )
        if (tow || truck) {
          for (let i = -3; i <= 3; i++) {
            const b = i * (truck && t < 0 ? 0.216 : 0.334)
            box(
              g,
              steel,
              a * x,
              r + cos(b) * r * 1.209,
              z + sin(b) * r * 1.209,
              wide + 0.059,
              0.049,
              r * 0.403,
              b,
            )
          }
        }
      }
    }
    if (!tow && !spider) {
      const outside = w * (small ? 0.462 : 0.468)
      const bay = d * (truck ? 0.178 : small ? 0.43 : 0.392)
      for (const b of sides) {
        const z = (truck ? 0.235 : 0) + b * 0.433 * bay
        box(g, steel, a * outside, h * 0.601, z, 0.025, h * 0.404, 0.019)
        cyl(g, ink, a * (outside + 0.012), h * 0.744, z, 0.022, 0.027, 'x')
        box(g, light, a * (outside + 0.028), h * 0.743, z, 0.008, 0.021, 0.018)
        if (!small) {
          box(g, black, a * outside, h * 0.336, z - b * 0.073, 0.024, h * 0.057, 0.131)
          box(g, gold, a * (outside + 0.016), h * 0.336, z - b * 0.073, 0.02, h * 0.036, 0.092)
        }
      }
      if (!small) {
        const lip = group(g, 'Step edge', a * w * 0.456, h * 0.901, truck ? 0.235 : 0)
        lip.rotation.y = (a * PI) / 2
        box(lip, steel, 0, 0, 0, bay * 0.97, 0.075, 0.039)
        for (let j = -4; j <= 4; j++)
          box(lip, j % 2 === 0 ? 0xd84921 : light, bay * 0.104 * j, 0.001, 0.023, bay * 0.098, 0.038, 0.012)
      }
      const len = d * (truck ? 0.178 : small ? 0.43 : 0.392)
      const x = w * (small ? 0.356 : 0.364),
        z = truck ? 0.235 : 0
      press(g, 'Hinged service door', c, a * x, h * 0.609, z, w * 0.201, h * 0.601, len, 0.046)
      radiator(
        k,
        g,
        a * w * (small ? 0.457 : 0.466),
        h * 0.598,
        z + len * 0.184,
        h * 0.39,
        len * 0.422,
        a,
        small ? 4 : 7,
      )
      placard(
        k,
        g,
        a * w * (small ? 0.459 : 0.468),
        h * 0.652,
        z - len * 0.229,
        a,
        min(h * 1.04, len * 0.393),
        m.name.split(' ').slice(-1)[0],
      )
      for (const b of sides) box(g, chrome, a * w * 0.456, h * 0.384, z + b * 0.36 * len, 0.029, 0.028, 0.082)
    }
    for (const b of sides) {
      workLamp(k, g, a * w * 0.27, h * 0.783, b * d * 0.473, b, small ? 0.019 : 0.039)
      if (!m.legs) continue
      const upper = padMount(m, a, b),
        scale = small ? 0.52 : 1
      const anchor = group(g, 'Outrigger saddle', ...upper)
      pin(k, anchor, 0, 0, 0, 0.081 * scale, 0.19 * scale)
      box(anchor, steel, 0, 0.114 * scale, 0, 0.091 * scale, 0.225 * scale, 0.088 * scale)
      const foot = group(g, 'Levelling jack')
      cyl(foot, ink, 0, 0.021 * scale, 0, 0.152 * scale, 0.042 * scale)
      cyl(foot, steel, 0, 0.048 * scale, 0, 0.139 * scale, 0.026 * scale)
      // Model only the rod below the packing gland. Its working length is
      // determined by the sole plate and barrel, including the folded position.
      const rod = k.link(g, chrome, 0.086 * scale, 0.086 * scale, true)
      const jack = group(g, 'Vertical ram')
      cyl(jack, c, 0, 0.095 * scale, 0, 0.079 * scale, 0.252 * scale)
      for (const u of sides) cyl(jack, ink, 0, (0.091 + u * 0.113) * scale, 0, 0.09 * scale, 0.061 * scale)
      const arm = k.link(g, c, 0.145 * scale, 0.178 * scale),
        brace = k.link(g, steel, 0.117 * scale, 0.127 * scale)
      const piston = ram(k, g, 0.039 * scale),
        pipe = loom(k, g, 0.018 * scale, 4)
      steps.push((s) => {
        const t = s.leg || 0,
          [x, y, z] = padPosition(m, a, b, t)
        foot.position.set(x, y, z)
        const pinY = (0.351 + 0.052 * (1 - t)) * scale
        const end = [x, pinY, z]
        jack.position.set(...end)
        rod([x, y + 0.061 * scale, z], [x, pinY - 0.053 * scale, z])
        const len = Math.hypot(x - upper[0], pinY - upper[1], z - upper[2])
        const joint = mix(upper, end, 0.55)
        arm(mix(upper, end, ((small ? 0.146 : 0.046) * scale) / len), joint)
        brace(joint, mix(upper, end, 1 - (0.052 * scale) / len))
        piston([upper[0], upper[1] + 0.172 * scale, upper[2]], [x, pinY + 0.168 * scale, z])
        pipe(
          [upper[0], upper[1] + 0.244 * scale, upper[2]],
          [x, pinY + 0.236 * scale, z],
          -0.032 * scale,
          a * 0.068 * scale,
        )
      })
    }
  }
  if (tow) {
    for (const a of sides) bar(g, steel, [a * 0.44, 0.43, 1.22], [0, 0.426, 3.17], 0.114)
    cyl(g, chrome, 0, 0.434, 3.08, 0.081, 0.468, 'z')
    torus(g, ink, 0, 0.438, 3.341, 0.094, 0.029, 'y')
    cyl(g, steel, 0.185, 0.417, 2.794, 0.047, 0.55)
    cyl(g, black, 0.185, 0.107, 2.794, 0.107, 0.084, 'x')
    for (const a of sides) {
      press(g, 'Battery chest', c, a * 0.435, 0.768, -0.91, 0.43, 0.417, 0.79, 0.076)
      press(g, 'Chest gasket', ink, a * 0.435, 0.979, -0.91, 0.436, 0.038, 0.79, 0.041)
      radiator(k, g, a * 0.653, 0.769, -0.814, 0.198, 0.337, a, 5)
      placard(k, g, a * 0.658, 0.797, -1.125, a, 0.247, '12 V')
      for (const v of sides) box(g, chrome, a * 0.653, 0.922, -0.899 + v * 0.298, 0.029, 0.062, 0.049)
      tube(
        k,
        g,
        black,
        0.04,
        [a * 0.527, 0.616, -0.638],
        [a * 0.521, 0.596, 0.142],
        [a * 0.277, 0.537, 1.688],
        [a * 0.054, 0.487, 2.82],
      )
      cyl(g, steel, a * 0.497, 0.426, 1.724, 0.061, 0.434, 'z')
      box(g, ink, a * 0.448, 0.371, 1.866, 0.269, 0.181, 0.066)
      box(g, 0xc62419, a * 0.443, 0.381, 1.907, 0.232, 0.121, 0.028)
      if (a === 1) for (let j = 0; j < 6; j++) cyl(g, black, 0, 0.431, 2.927 + j * 0.034, 0.107, 0.024, 'z')
    }
  }
  if (truck) roadCab(k, g, steps)
  if (m.boom) {
    // Deck fittings, recessed step bays and power cabinets clear the slew ring.
    const z = id === 'lance' ? -1.18 : id === 'joint' ? 0.934 : spider ? 0.65 : truck ? -1.786 : -1.38
    const len = id === 'lance' ? 1.569 : truck ? 1.75 : spider ? 0.63 : tow ? 0.88 : 1.284
    const size = id === 'lance' ? 0.302 : truck ? 0.415 : spider ? 0.31 : tow ? 0.199 : 0.488
    if (!tow)
      for (const a of sides) {
        const u = w * 0.284 * a
        const pod = group(g, 'Vented hydraulic pack', u, h + 0.032, z)
        press(pod, 'Contoured bonnet', a > 0 ? ink : c, 0, size / 2, 0, w * 0.318, size, len, 0.145)
        radiator(k, pod, a * w * 0.16, size * 0.51, -len * 0.126, size * 0.541, len * 0.544, a, 7)
        for (const b of sides) {
          box(pod, chrome, a * w * 0.16, 0.091, b * len * 0.378, 0.031, 0.039, 0.098)
          for (let j = 0; j < 8; j++)
            box(pod, steel, b * w * 0.054, size + 0.006, len * (j - 3.5) * 0.084, w * 0.092, 0.015, 0.024)
        }
        cyl(pod, black, 0, size + 0.021, len * 0.364, 0.057, 0.042)
        if (!spider) {
          for (const b of sides)
            tube(
              k,
              pod,
              steel,
              0.027,
              [a * w * 0.112, 0.103, len * 0.26 * b],
              [a * w * 0.142, 0.211, len * 0.26 * b],
              [a * w * 0.142, 0.211, len * 0.378 * b],
              [a * w * 0.112, 0.103, len * 0.378 * b],
            )
        }
      }
    if (!spider)
      for (const a of sides) {
        for (let j = -4; j <= 4; j++)
          box(g, steel, a * w * 0.404, h + 0.018, z + len * 0.047 * j, 0.116, 0.019, 0.013)
        for (let j = -1; j <= 1; j++)
          box(
            g,
            chrome,
            a * w * 0.46,
            h * (0.495 + j * 0.126),
            truck ? -0.16 : id === 'joint' ? 0 : z + len * 0.18,
            0.159,
            0.029,
            0.474,
          )
      }
    if (truck) {
      for (const a of sides) {
        tube(
          k,
          g,
          steel,
          0.051,
          [a * 0.834, h + 0.027, -3.08],
          [a * 0.834, 1.64, -3.08],
          [a * 0.834, 1.64, -2.53],
          [a * 0.834, h + 0.019, -2.53],
        )
        box(g, orange, a * 0.862, 0.733, -3.434, 0.257, 0.165, 0.11)
      }
      hazard(k, g, 0, 0.811, -3.461, 1.33, 0.113, PI, 10)
      for (let j = 0; j < 2; j++) {
        cyl(g, chrome, -0.82 + j * 1.64, 0.679, 0.535, 0.238, 1.152, 'z')
        for (const a of sides) cyl(g, ink, -0.82 + j * 1.64, 0.679, 0.535 + a * 0.45, 0.245, 0.069, 'z')
      }
    }
  }
  if (small) {
    const y = h + 0.022,
      back = style === 'push' ? 0.742 : 0.844
    // Leave a central well through the ballast for the nested mast.
    for (const a of sides)
      press(g, 'Battery ballast', c, a * w * 0.319, y + 0.206, back, w * 0.226, 0.409, 0.184, 0.035)
    for (const a of sides) radiator(k, g, a * w * 0.436, y + 0.228, back, 0.219, 0.151, a, 4)
    if (style === 'mast') {
      for (const a of sides)
        tube(
          k,
          g,
          ink,
          0.036,
          [a * 0.449, 0.245, 0.238],
          [a * 0.449, 0.641, 0.272],
          [a * 0.451, 0.694, 0.674],
          [a * 0.451, 0.284, 0.814],
        )
      hazard(k, g, 0, 0.488, 0.806, 0.631, 0.088)
    }
  }

  if (m.scissor) {
    for (const a of sides) {
      const bay = group(g, 'Ground control rail', a * w * 0.449, h * 0.91, 0)
      bay.rotation.y = (a * PI) / 2
      for (let j = 0; j < 3; j++) {
        box(bay, ink, (j - 1) * d * 0.073, -0.077, 0, 0.132, 0.123, 0.049)
        cyl(
          bay,
          j === 0 ? orange : j === 1 ? gold : light,
          (j - 1) * d * 0.073,
          -0.071,
          0.043,
          0.032,
          0.055,
          'z',
        )
      }
    }
    const rack = group(g, 'Boarding ladder', 0, h * 0.57, d * 0.482)
    for (const a of sides)
      tube(
        k,
        rack,
        steel,
        0.038,
        [a * 0.239, -h * 0.23, 0.096],
        [a * 0.239, h * 0.41, 0.096],
        [a * 0.239, h * 0.41, 0],
      )
    for (let i = 0; i < 3; i++) box(rack, chrome, 0, h * (i * 0.251 - 0.2), 0.094, 0.48, 0.023, 0.087)
    if (id === 'deck')
      for (const a of sides) {
        const flap = group(g, 'Pothole bar', a * w * 0.433, 0.123, 0)
        box(flap, ink, -a * 0.055, 0, 0, 0.11, 0.027, 1.143)
        steps.push((s) => (flap.rotation.z = a * min(1, s.lift * 18) * 1.57))
      }
  }
  return h
}
function roadCab(k, g, steps) {
  const p = group(g, 'Road cab', 0, 0, 2.407),
    { box, bar, cyl } = k,
    glass = glazing()
  press(p, 'Cab apron', light, 0, 1.516, 0, 2.394, 0.833, 2.132, 0.261)
  press(p, 'Crash beam', ink, 0, 0.958, 1.014, 2.46, 0.274, 0.336, 0.087)
  press(p, 'Aerodynamic roof', light, 0, 2.986, -0.051, 2.453, 0.199, 1.99, 0.23)
  panel(
    p,
    'Windscreen',
    glass,
    [-1.107, 1.872, 1.028],
    [1.107, 1.872, 1.028],
    [1.089, 2.918, 0.819],
    [-1.089, 2.918, 0.819],
  )
  box(p, ink, 0, 2.34, -0.964, 2.245, 1.128, 0.107)
  for (const a of sides) {
    box(p, light, a * 0.982, 2.308, -1.031, 0.249, 1.124, 0.078)
    for (let j = 0; j < 9; j++) box(p, steel, a * 0.392, 2.123 + 0.068 * j, -1.036, 0.741, 0.028, 0.053)
    tube(
      k,
      p,
      steel,
      0.054,
      [a * 0.849, 1.317, -1.062],
      [a * 0.849, 2.698, -1.062],
      [a * 0.835, 2.831, -1.037],
    )
  }
  label(p, 'LINE', '#ffffff', 0, 2.83, -1.057, 0.433, 0.119, PI)
  for (const a of sides) {
    panel(
      p,
      'Quarter light',
      glass,
      [a * 1.111, 1.88, 1.016],
      [a * 1.111, 1.88, -0.831],
      [a * 1.105, 2.918, -0.831],
      [a * 1.105, 2.918, 0.819],
    )
    bar(p, light, [a * 1.12, 1.891, 1.028], [a * 1.12, 2.935, 0.81], 0.098)
    box(p, light, a * 1.112, 2.421, -0.864, 0.109, 1.04, 0.179)
    box(p, steel, a * 1.192, 1.743, -0.35, 0.073, 0.049, 0.271)
    press(p, 'Suspended seat', ink, a * 0.541, 2.186, -0.434, 0.625, 0.815, 0.175, 0.072)
    tube(k, p, steel, 0.04, [a * 1.084, 2.674, 0.677], [a * 1.396, 2.611, 0.714], [a * 1.396, 2.119, 0.713])
    press(p, 'Wing mirror', ink, a * 1.388, 2.323, 0.699, 0.169, 0.37, 0.145, 0.054)
    for (let j = 0; j < 2; j++) workLamp(k, p, a * (0.836 + j * 0.198), 1.197, 1.059, 1, 0.081)
    for (let j = 0; j < 3; j++) box(p, steel, a * 1.074, 0.511 + j * 0.173, -0.772, 0.252, 0.05, 0.361)
    cyl(p, orange, a * 0.805, 3.184, 0, 0.077, 0.158)
    bar(p, black, [a * 0.85, 1.918, 1.036], [a * 0.21, 2.284, 0.966], 0.025)
  }
  // Sloping dash, column, door seals, pull handles and running boards.
  press(p, 'Dashboard moulding', ink, 0, 2.008, 0.801, 2.198, 0.228, 0.429, 0.107)
  bar(p, steel, [0.541, 1.926, 0.709], [0.541, 2.104, 0.354], 0.081, 0.076, true)
  steps.push(handwheel(k, p, 0.541, 2.104, 0.354, 0.199))
  const cluster = group(p, 'Driver instruments', 0.543, 2.093, 0.606)
  cluster.rotation.y = PI
  switchpack(k, cluster, 0, 0, 0, 0.54, 0.137, orange)
  for (const a of sides) {
    const side = group(p, 'Door hardware', a * 1.202, 0, 0)
    side.rotation.y = (a * PI) / 2
    box(side, steel, 0, 1.508, 0, 1.559, 0.612, 0.018)
    box(side, light, 0, 1.519, 0.011, 1.526, 0.561, 0.019)
    box(side, 0x202e3d, 0, 1.334, 0.024, 1.511, 0.176, 0.011)
    box(side, orange, 0, 1.242, 0.023, 1.525, 0.037, 0.014)
    label(side, 'LINE    /   20', '#f0f5f7', 0, 1.341, 0.034, 0.741, 0.116)
    for (let i = 0; i < 3; i++)
      box(side, orange, -a * (0.498 + 0.083 * i), 1.334, 0.033, 0.045, 0.128, 0.014, 0, 0, -0.37)
    for (const b of sides) box(side, chrome, -a * 0.751, 1.524 + b * 0.17, 0.024, 0.039, 0.081, 0.037)
    press(side, 'Recessed grip', ink, a * 0.538, 1.711, 0.046, 0.272, 0.069, 0.06, 0.031)
    box(side, chrome, a * 0.534, 1.722, 0.081, 0.198, 0.019, 0.013)
    for (const l of [1.921, 2.857])
      tube(k, p, ink, 0.043, [a * 1.119, l, -0.829], [a * 1.119, l, l > 2 ? 0.822 : 0.989])
    tube(k, p, ink, 0.053, [a * 1.116, 1.937, 0.626], [a * 1.116, 2.901, 0.522])
    box(p, ink, a * 1.107, 2.397, -0.746, 0.054, 0.981, 0.071)
    bar(p, ink, [a * 1.131, 1.942, 0.966], [a * 1.127, 2.861, 0.78], 0.041)
    box(p, chrome, a * 1.391, 2.333, 0.627, 0.126, 0.314, 0.012)
    press(p, 'Seat squab', ink, a * 0.541, 1.967, -0.194, 0.618, 0.127, 0.579, 0.096)
    press(p, 'Headrest', steel, a * 0.541, 2.673, -0.448, 0.297, 0.207, 0.129, 0.053)
    tube(
      k,
      p,
      steel,
      0.029,
      [a * 0.792, 2.596, -0.378],
      [a * 0.792, 2.344, -0.365],
      [a * 0.319, 1.986, -0.168],
    )
    box(p, ink, a * 1.122, 1.076, 0.014, 0.146, 0.129, 1.718)
    for (let i = -2; i <= 2; i++) cyl(p, chrome, a * 1.201, 1.093, i * 0.356, 0.017, 0.018, 'x')
    for (const b of sides) {
      box(p, orange, a * 1.188, 1.105, b * 0.676, 0.072, 0.053, 0.136)
      box(p, ink, a * 0.95, 2.84, 0.869, 0.257, 0.074, 0.174)
      box(p, gold, a * 0.95, 2.838, 0.962, 0.185, 0.048, 0.035)
    }
    for (let i = 0; i < 3; i++)
      for (let j = -2; j <= 2; j++)
        box(p, ink, a * 1.085, 0.54 + i * 0.173, -0.772 + j * 0.065, 0.209, 0.011, 0.023)
    tube(k, p, ink, 0.038, [a * 1.068, 0.503, -0.958], [a * 1.068, 1.064, -0.958])
    tube(k, p, ink, 0.033, [a * 0.798, 3.078, 0], [a * 0.798, 3.096, 0])
    for (let j = -2; j <= 2; j++) box(p, chrome, a * (0.56 + j * 0.134), 3.091, -0.255, 0.028, 0.021, 1.037)
    for (let j = 0; j < 3; j++) box(p, chrome, a * 0.877, 1.773 - j * 0.083, 1.058, 0.251, 0.028, 0.03)
  }
  press(p, 'Roof escape hatch', ink, 0, 3.102, -0.35, 0.766, 0.049, 0.537, 0.081)
  press(p, 'Hatch cover', light, 0, 3.135, -0.354, 0.748, 0.032, 0.526, 0.075)
  box(p, ink, 0, 2.932, 0.889, 2.224, 0.152, 0.097)
  label(p, 'LINE     •     AERIAL', '#ebf0f1', 0, 2.933, 0.941, 1.033, 0.111)
  box(p, ink, 0, 1.439, 1.067, 1.382, 0.587, 0.044)
  for (let j = -3; j <= 3; j++) box(p, steel, 0, 1.439 + j * 0.075, 1.101, 1.364, 0.029, 0.052)
  label(p, 'LINE   TM 20', '#ffffff', 0, 1.462, 1.14, 0.813, 0.127, 0, 0, '#203342')
  hazard(k, p, 0, 0.971, 1.19, 1.85, 0.121, 0, 14)
}
