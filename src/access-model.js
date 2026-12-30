import { sleeve } from './sleeves.js'
import { kit, group, steel, black, ink, light, chrome, gold, orange, sides } from './kit.js'
import { accessPose, articulated } from './access.js'
import { carrier } from './access-base.js'
import { label, torus, tube } from './formed.js'
import {
  press,
  wrap,
  pin,
  loom,
  ram,
  add,
  hazard,
  switchpack,
  placard,
  radiator,
  workLamp,
} from './fabrication.js'
const { sin, cos, min, max, PI } = Math
function cage(k, g, m, w, d, steps) {
  const { box, cyl, bar } = k,
    c = m.paint,
    s = m.scissor,
    small = !s && !m.boom
  const x = w * 0.5 - 0.033,
    z = d * 0.5 - 0.033
  press(g, 'Pressed toe pan', c, 0, -0.059, 0, w, 0.094, d, 0.085)
  box(g, steel, 0, -0.008, 0, w - 0.04, 0.019, d - 0.04)
  for (let i = 0; i < d / 0.084 - 1; i++)
    box(g, ink, 0, 0.004, i * 0.084 - z + 0.064, w - 0.121, 0.006, 0.014)
  for (const a of sides) {
    const count = s ? 3 : 2
    for (let j = 0; j < count; j++) {
      const u = z * ((2 * j) / (count - 1) - 1)
      cyl(g, c, x * a, 0.549, u, 0.022, 1.098)
      cyl(g, steel, x * a, 0.167, u, 0.029, 0.256)
      for (const b of sides) cyl(g, chrome, (x + 0.019) * a, 0.156 + b * 0.059, u, 0.009, 0.028, 'x')
    }
    for (const h of [0.558, 1.093]) {
      tube(
        k,
        g,
        c,
        0.044,
        [a * (x - 0.099), h, -z],
        [a * (x - 0.029), h, -z + 0.019],
        [a * x, h, -z + 0.058],
        [a * x, h, z - 0.061],
        [a * (x - 0.029), h, z - 0.013],
        [a * (x - 0.092), h, z],
      )
      if (a === 1) tube(k, g, c, 0.044, [-x + 0.088, h, -z], [x - 0.088, h, -z])
      if (!s) {
        tube(k, g, c, 0.044, [a * (x - 0.089), h, z], [a * 0.268, h, z])
        cyl(g, c, a * 0.271, 0.624, z, 0.021, 0.958)
      }
    }
    box(g, c, a * x, 0.087, 0, 0.031, 0.174, d - 0.064)
    box(g, c, 0, 0.084, a * z, w - 0.105, 0.168, 0.026)
    placard(
      k,
      g,
      (x + 0.019) * a,
      0.088,
      -d * 0.137,
      a,
      min(0.544, d * 0.477),
      m.name.split(' ')[0].toUpperCase(),
    )
    if (m.boom) torus(g, steel, a * 0.566, 0.181, z - 0.043, 0.041, 0.012, 'z')
  }
  if (s) {
    // Inner rolling platform passes between the two fixed side rails.
    const fixed = group(g.parent, 'Fixed boarding platform')
    const fw = m.width * 0.5 - 0.025
    press(fixed, 'Guide bed', c, 0, -0.154, 0, fw * 2, 0.084, d + 0.015, 0.04)
    for (const a of sides) {
      for (const u of [-z, 0, z]) cyl(fixed, c, fw * a, 0.519, u, 0.022, 1.218)
      for (const h of [0.497, 1.119])
        tube(k, fixed, c, 0.043, [fw * a, h, -z], [fw * a, h, z], [a * 0.26, h, z])
      box(fixed, c, fw * a, 0.029, 0, 0.031, 0.21, d)
      for (let i = -2; i <= 2; i++) cyl(fixed, steel, fw * a, -0.124, i * d * 0.192, 0.036, 0.059, 'x')
    }
    steps.push((s, p) => (fixed.position.y = p.tip[1]))
  }
  const gate = group(g, 'Spring entry gate', 0, 0.833, z)
  for (const a of sides) {
    cyl(gate, chrome, -0.267, a * 0.169, 0, 0.029, 0.097)
    bar(gate, a === 1 ? gold : steel, [-0.265, a * 0.202, 0], [0.264, a * 0.202, 0], 0.038, 0.038, true)
  }
  box(gate, ink, 0.243, 0, 0, 0.043, 0.471, 0.046)
  if (s) {
    const bed = g.parent.getObjectByName('Fixed boarding platform')
    bed.add(gate)
    for (const a of sides) k.cyl(bed, c, a * 0.272, 0.571, z, 0.023, 1.094)
  }
  // Welded mesh floor, lanyard eyes, control cable and side kick strips.
  for (let j = 0; j < w / 0.062 - 1; j++)
    box(g, ink, -w / 2 + 0.061 + j * 0.062, 0.004, 0, 0.007, 0.006, d - 0.105)
  for (const a of sides) {
    const q = group(g, 'Rail clips', a * (x + 0.018), 0, 0)
    q.rotation.y = (a * PI) / 2
    for (const b of sides) {
      for (const level of [0.536, 1.062]) cyl(g, steel, a * x, level, b * z, 0.027, 0.074)
      for (let j = 0; j < 3; j++)
        box(
          q,
          j === 1 ? ink : gold,
          b * (z - 0.086 - j * 0.041),
          0.094,
          0.004,
          0.036,
          0.109,
          0.009,
          0,
          0,
          0.32,
        )
    }
    if (!s) {
      tube(
        k,
        g,
        steel,
        0.026,
        [a * 0.273, 0.613, z],
        [a * 0.273, 0.506, z - 0.017],
        [a * 0.154, 0.262, z - 0.017],
        [a * 0.154, 0.16, z],
      )
      tube(k, g, ink, 0.035, [a * (x - 0.104), 1.093, z], [a * 0.288, 1.093, z])
    }
  }
  const controls = group(g, 'Platform console', small ? 0.116 : w * 0.202, 1.014, -z + 0.058)
  press(controls, 'Joystick housing', ink, 0, 0, 0, 0.426, 0.175, 0.218, 0.032)
  switchpack(k, controls, 0, 0, 0.094, 0.371, 0.174, gold)
  for (const a of sides) {
    const stick = group(controls, 'Proportional stick', a * 0.133, 0.089, 0.001)
    cyl(stick, black, 0, 0.043, 0, 0.014, 0.11)
    k.egg(stick, steel, 0, 0.114, 0, 0.05, 0.092, 0.054)
    steps.push((s) => {
      stick.rotation.x = a < 0 ? (-s.speed / m.speed) * 0.41 : -(s.liftV || 0) * 2.31
      stick.rotation.z = a < 0 ? s.steer * 0.46 : (s.slewV || s.extendRate || 0) * 0.97
    })
  }
  cyl(controls, gold, 0, 0.093, 0, 0.052, 0.008)
  cyl(controls, orange, 0, 0.121, 0, 0.028, 0.044)
  cyl(controls, 0xdd401a, 0, 0.146, 0, 0.037, 0.017)
  for (const a of sides) {
    for (let j = 0; j < 4; j++)
      cyl(controls, 0x363f47, a * 0.133, 0.096 + j * 0.009, 0.001, 0.041 - 0.006 * j, 0.008)
    for (let j = 0; j < 5; j++) {
      const x = a * (0.058 + j * 0.029)
      box(controls, black, x, 0.09, 0.071, 0.021, 0.003, 0.021)
      box(controls, j === 0 ? gold : j === 1 ? 0x7ade8b : light, x, 0.093, 0.071, 0.014, 0.004, 0.01)
    }
    tube(
      k,
      controls,
      ink,
      0.018,
      [a * 0.205, 0.045, 0.094],
      [a * 0.205, 0.141, 0.094],
      [a * 0.205, 0.166, 0.057],
      [a * 0.205, 0.166, -0.069],
      [a * 0.205, 0.045, -0.069],
    )
  }
  tube(
    k,
    controls,
    ink,
    0.024,
    [-0.149, -0.066, -0.024],
    [-0.168, -0.216, -0.065],
    [-0.163, -0.407, -0.088],
    [-0.087, -0.789, -0.041],
    [-0.088, -1, -0.042],
  )
  for (const v of [0.24, 0.38, 0.566]) cyl(controls, chrome, -0.153, -v, -0.071, 0.016, 0.032)
  label(controls, 'DRIVE              LIFT', '#d9e3ee', 0, 0.056, 0.146, 0.343, 0.043, 0, 0, '#243844')
  label(controls, 'SWL ' + m.capacity + ' kg', '#151719', 0, -0.15, 0.117, 0.341, 0.065, 0, 0, '#ffd036')
  hazard(k, g, 0, 0.085, -z - 0.019, w * 0.662, 0.089, PI, 8)
}
function scissors(k, g, m, steps, deck) {
  const n = m.id === 'deck' ? 4 : 5,
    L = m.maxHeight / n + 0.018,
    c = m.paint,
    w = m.width
  const r = m.id === 'deck' ? 0.034 : 0.059,
    base = deck + r + 0.029,
    arms = []
  for (const a of sides) {
    for (const h of [deck + 0.017]) {
      k.box(g, steel, a * w * 0.316, h, 0, 0.166, 0.042, L + 0.124)
    }
    for (let i = 0; i < n; i++)
      for (const b of sides) {
        const p = group(g, 'Pantograph ' + i, a * (w * 0.313 + b * (r + 0.006)), 0, 0)
        wrap(p, 'Chamfered steel link', i % 2 ? steel : c, 'z', L, 2 * r, r * 1.94, r * 0.32)
        k.box(p, i % 2 ? chrome : light, a * (r + 0.002), 0, 0, 0.005, r * 0.206, L * 0.788)
        for (const j of [-1, 0, 1]) {
          k.cyl(p, i % 2 ? steel : c, 0, 0, j * L * 0.5, r, 2 * r, 'x')
          if ((!j && b > 0) || (j && i % 2 === 0))
            pin(k, p, -a * b * (r + 0.006), 0, j * L * 0.5, r * 0.788, 4 * r + 0.028)
        }
        arms.push({ p, i, b })
      }
  }
  const cross = Array.from({ length: n }, () => group(g, 'Cross brace'))
  for (const p of cross) k.cyl(p, steel, 0, 0, 0, r * 0.62, w * 0.626 - 4 * r - 0.016, 'x')
  for (const a of sides) {
    const slider = group(g, 'Sliding shoe')
    pin(k, slider, 0, 0, 0, r * 0.87, 0.21)
    k.box(slider, ink, 0, -r * 0.57, 0, 0.149, 0.023, 0.158)
    steps.push((s, p) =>
      slider.position.set(
        a * w * 0.313,
        base,
        Math.sqrt(L ** 2 - ((p.tip[1] - 0.239 - base) / n) ** 2) * 0.5,
      ),
    )
  }
  const lifts = [ram(k, g, 0.052, ink), ram(k, g, 0.052, ink)],
    hose = loom(k, g, 0.022, 7)
  steps.push((s, p) => {
    const dh = (p.tip[1] - 0.239 - base) / n,
      theta = Math.asin(dh / L)
    const along = L * cos(theta)
    for (const { p, i, b } of arms) {
      p.position.y = base + (i + 0.5) * dh
      p.rotation.x = b * theta
    }
    // Alternate cross ties between the end pins. The cylinder strokes
    // run in the clear centre channel between the two pantographs.
    cross.forEach((p, j) => p.position.set(0, base + j * dh, (j % 2 ? -0.5 : 0.5) * along))
    for (const a of sides) {
      const from = [a * w * 0.126, base + 0.45 * dh, 0.275 * along],
        to = [a * w * 0.126, base + 2.68 * dh, -0.139 * along]
      lifts[a > 0 ? 0 : 1](from, to, 0.58)
      if (a === 1) hose(add(from, 0.047, 0.02, 0), add(to, 0.047, 0, 0), 0.039, 0.042)
    }
  })
}
function vertical(k, g, m, steps, deck) {
  const c = m.paint,
    n = m.style === 'push' ? 5 : 6,
    rails = []
  const stride = 0.069,
    low = m.low - 0.135
  for (let i = 0; i < n; i++) {
    const width = 0.308 - i * 0.029,
      z = 0.297 + (n - 1 - i) * stride
    const rail = group(g, 'Mast stage ' + i, 0, low, z)
    for (const a of sides) {
      k.box(rail, i % 2 ? steel : chrome, a * width, 0.951, 0, 0.062, 1.901, 0.057)
      k.box(rail, light, a * width, 0.944, -0.029, 0.027, 1.845, 0.006)
      k.box(rail, black, a * (width - 0.039), 0.957, 0, 0.012, 1.864, 0.017)
      k.cyl(rail, ink, a * (width - 0.039), 1.815, 0, 0.039, 0.028, 'x')
      k.cyl(rail, chrome, a * (width - 0.039), 1.815, 0, 0.024, 0.035, 'x')
    }
    for (const y of [0.092, 1.742]) k.box(rail, c, 0, y, 0, width * 2, 0.068, 0.05)
    k.cyl(rail, steel, 0, 0.948, 0, 0.025, 1.843)
    for (const a of sides) {
      const u = a * (width - 0.079)
      k.cyl(rail, black, u, 0.947, 0, 0.011, 1.814)
      for (let j = 0; j < 24; j++) k.box(rail, ink, u, 0.112 + j * 0.073, 0.003, 0.027, 0.029, 0.027)
      k.box(rail, ink, a * (width + 0.032), 0.527, 0, 0.011, 0.516, 0.048)
      for (let j = 0; j < 6; j++)
        k.box(rail, chrome, a * (width + 0.039), 0.317 + j * 0.076, 0, 0.009, 0.012, 0.043)
      for (const v of [0.158, 1.632]) k.cyl(rail, chrome, a * (width + 0.036), v, 0, 0.017, 0.019, 'x')
    }
    if (i === n - 1)
      for (const a of sides) {
        k.bar(rail, c, [a * 0.172, 0.42, 0], [a * 0.21, 0.123, -0.112], 0.048)
        k.box(rail, ink, a * 0.187, 0.109, -0.076, 0.077, 0.115, 0.179)
      }
    rails.push(rail)
  }
  for (const a of sides)
    tube(
      k,
      g,
      steel,
      0.035,
      [a * 0.277, deck, 0.529],
      [a * 0.277, 1.071, 0.568 + (n - 5) * stride],
      [a * 0.277, 1.032, 0.747 + (n - 5) * stride],
    )
  tube(k, g, ink, 0.057, [-0.277, 1.032, 0.747 + (n - 5) * stride], [0.277, 1.032, 0.747 + (n - 5) * stride])
  switchpack(k, g, 0, 0.794, 0.613 + (n - 5) * stride, 0.33, 0.204, orange)
  steps.push((s, p) => rails.forEach((q, i) => (q.position.y = low + ((p.tip[1] - m.low) * i) / (n - 1))))
}
function boom(k, g, m, steps, h) {
  const c = m.paint,
    fold = articulated(m),
    w = m.width,
    d = m.length,
    truck = m.style === 'truck'
  const rest = accessPose(m, {}),
    base = rest.base
  const turn = group(g, 'Slew bearing', 0, 0, base[2])
  const r = min(0.776, w * 0.315),
    top = base[1]
  k.cyl(g, black, 0, h + 0.089, base[2], r, 0.174)
  k.cyl(turn, steel, 0, h + 0.204, 0, r * 0.937, 0.087)
  for (let j = 0; j < 32; j++)
    k.cyl(
      turn,
      chrome,
      sin((j * PI) / 16) * r * 0.972,
      h + 0.181,
      cos((j * PI) / 16) * r * 0.972,
      0.018,
      0.033,
    )
  const back = fold ? 0.22 : truck ? 0.15 : 0.266,
    size = min(w * 0.819, 1.783)
  press(
    turn,
    'Rotating power unit',
    c,
    0,
    (h + 0.24 + top - 0.18) * 0.5,
    back,
    size,
    top - h - 0.404,
    truck ? 1.341 : 1.571,
    0.247,
  )
  for (const a of sides) {
    radiator(
      k,
      turn,
      a * (size * 0.5 + 0.002),
      h + 0.24 + (top - h - 0.404) * 0.46,
      back + 0.218,
      (top - h - 0.404) * 0.501,
      0.434,
      a,
      5,
    )
    for (const side of [a]) {
      k.bar(turn, steel, [a * 0.237, top - 0.445, 0], [a * 0.237, top, 0], 0.089, 0.29)
      k.cyl(turn, steel, a * 0.237, top, 0, 0.146, 0.089, 'x')
    }
  }
  switchpack(k, turn, 0, top - 0.324, back + (truck ? 0.671 : 0.785), 0.386, 0.188, gold)
  pin(k, turn, 0, top, 0, 0.128, 0.599)
  const counter = group(turn, 'Cast ballast', 0, top - 0.236, fold ? -0.378 : truck ? 0.457 : 0.647)
  const width = size * 0.925
  for (const a of sides) {
    const u = a * width * 0.329
    press(counter, 'Cast cheek', c, u, 0, 0, width * 0.336, 0.517, 0.758, 0.181)
    k.box(counter, ink, a * width * 0.496, -0.047, 0, 0.016, 0.131, 0.512)
    k.cyl(counter, chrome, u, 0.272, 0, 0.073, 0.059)
    for (let j = 0; j < 6; j++)
      k.box(counter, steel, u, 0.266, -0.209 + j * 0.042, width * 0.228, 0.018, 0.018)
    workLamp(k, counter, u, 0.079, 0.378, 1, 0.047)
  }
  if (!fold) hazard(k, counter, 0, -0.167, 0.386, width * 0.959, 0.115, 0, 12)
  const upper = group(turn, 'Upper pivot'),
    elbow = group(turn, 'Elbow yoke')
  if (fold) {
    pin(k, elbow, 0, 0, 0, 0.149, 0.661)
    pin(k, elbow, 0, -0.438, 0, 0.109, 0.644)
    for (const a of sides) {
      k.bar(elbow, steel, [a * 0.239, 0, 0], [a * 0.239, -0.438, 0], 0.066, 0.178)
      k.bar(elbow, c, [a * 0.241, -0.438, 0], [a * 0.241, -0.178, 0.111], 0.074, 0.122)
      k.bar(elbow, c, [a * 0.241, -0.178, 0.111], [a * 0.241, 0, 0], 0.074, 0.122)
      for (const v of [-0.306, -0.219, -0.132]) k.cyl(elbow, chrome, a * 0.276, v, 0.021, 0.019, 0.029, 'x')
    }
  }
  const stages = [],
    N = fold ? 3 : 4,
    L = rest.ext
  for (let i = 0; i < N; i++) {
    const stage = group(upper, 'Telescopic section ' + (i + 1)),
      w = 0.369 - i * 0.058,
      h = 0.404 - i * 0.064
    // Stagger collars at full retraction. Each inner rail keeps a positive
    // overlap with its parent even at maximum extension.
    const length = L - (N - 1) * 0.191
    const coat = i === 0 ? c : i === 1 ? steel : chrome
    sleeve(stage, 'Pressed boom section', coat, w, h, length, 0.011, 0.052 - i * 0.012)
    if (i < N - 1) {
      sleeve(
        stage,
        'Sliding guide collar',
        ink,
        w + 0.033,
        h + 0.031,
        0.154,
        0.027,
        0.058 - i * 0.012,
        -length + 0.154,
      )
      for (const a of sides)
        k.box(stage, chrome, a * (w * 0.5 + 0.02), 0, -length + 0.077, 0.018, 0.136, 0.124)
    }
    if (i === 0) {
      for (const a of sides) {
        placard(
          k,
          stage,
          (w * 0.5 + 0.006) * a,
          0,
          -length * 0.425,
          a,
          min(1.55, length * 0.475),
          m.name.toUpperCase(),
        )
        // Paired pipes, ferrules and retaining bands stay with the outer section.
        for (let j = 0; j <= 6; j++) {
          const z = -length * (0.073 + j * 0.141)
          k.box(stage, steel, a * 0.106, h * 0.5 + 0.036, z, 0.063, 0.062, 0.029)
          k.cyl(stage, chrome, a * 0.106, h * 0.5 + 0.079, z, 0.012, 0.027)
          k.cyl(stage, chrome, a * (w * 0.5 + 0.006), -0.134, z, 0.018, 0.014, 'x')
        }
        k.box(stage, steel, a * (w * 0.5 + 0.002), 0.157, -length * 0.485, 0.01, 0.029, length * 0.899)
        k.box(stage, light, a * (w * 0.5 + 0.005), -0.091, -length * 0.334, 0.008, 0.016, length * 0.427)
        for (const z of [-0.196, -length + 0.239]) {
          k.box(stage, ink, a * (w * 0.5 + 0.004), 0, z, 0.014, 0.29, 0.101)
          for (const vertical of sides)
            k.cyl(stage, light, a * (w * 0.5 + 0.011), vertical * 0.096, z, 0.022, 0.015, 'x')
        }
        for (let j = 0; j < 2; j++)
          k.cyl(
            stage,
            black,
            a * 0.106,
            h * 0.5 + 0.015 + j * 0.024,
            -length * 0.5,
            0.012,
            length * 0.898,
            'z',
          )
        hazard(k, stage, (w * 0.5 + 0.006) * a, 0, -length * 0.806, 0.661, 0.154, a * PI * 0.5, 6)
      }
    }
    if (i > 0)
      for (const a of sides) {
        k.box(stage, steel, a * (w * 0.5 + 0.001), -0.041, -length * 0.5, 0.005, 0.024, length * 0.939)
        for (let j = 0; j < 12; j++)
          k.box(
            stage,
            j % 3 ? ink : gold,
            a * (w * 0.5 + 0.001),
            0.051,
            -length * (0.071 + j * 0.073),
            0.004,
            0.074,
            0.017,
          )
      }
    stages.push(stage)
  }
  const distal = group(turn, 'Levelling knuckle')
  pin(k, distal, 0, 0, 0, 0.117, 0.495)
  for (const a of sides) {
    k.bar(distal, steel, [a * 0.206, 0, 0], [a * 0.206, -0.411, -0.358], 0.091, 0.116)
    k.bar(distal, ink, [a * 0.264, 0, 0], [a * 0.264, -0.143, -0.355], 0.042)
    workLamp(k, distal, a * 0.237, -0.209, -0.294, -1, 0.033)
  }
  pin(k, distal, 0, -0.417, -0.395, 0.069, 0.47)
  const lower = group(turn, 'Riser assembly', 0, top, 0)
  if (fold) {
    for (const a of sides) {
      const shell = wrap(lower, 'Parallel lift arm', c, 'z', rest.first, 0.103, 0.205, 0.039)
      shell.position.set(a * 0.146, 0, -rest.first / 2)
      k.bar(lower, steel, [a * 0.146, 0.181, 0], [a * 0.146, 0.181, -rest.first], 0.068, 0.068)
      for (let j = 1; j <= 6; j++) {
        const z = (-j * rest.first) / 7
        k.box(lower, ink, a * 0.202, 0.017, z, 0.028, 0.08, 0.047)
        k.cyl(lower, chrome, a * 0.216, 0.029, z, 0.016, 0.013, 'x')
      }
      for (const v of [-0.021, 0.024])
        k.cyl(lower, ink, a * 0.212, v, -rest.first * 0.5, 0.011, rest.first * 0.961, 'z')
      for (const z of [0, -rest.first]) k.bar(lower, steel, [a * 0.146, 0.18, z], [a * 0.146, 0, z], 0.076)
    }
  }
  // Two cheek plates support the trunnion below the nested shells.
  for (const a of sides) {
    k.bar(upper, steel, [a * 0.109, -0.201, -0.33 * L], [a * 0.109, -0.305, -0.33 * L], 0.048, 0.103)
    const heel = fold ? elbow : turn
    k.bar(
      heel,
      steel,
      [a * 0.123, (fold ? 0 : top) - 0.391, 0],
      [a * 0.123, (fold ? 0 : top) - 0.386, -0.352],
      0.068,
      0.11,
    )
  }
  pin(k, upper, 0, -0.305, -0.33 * L, 0.046, 0.32)
  pin(k, fold ? elbow : turn, 0, (fold ? 0 : top) - 0.386, -0.352, 0.046, 0.32)
  const cylinder = ram(k, turn, 0.066, ink),
    lowerRam = fold && ram(k, turn, 0.061, steel)
  const line = loom(k, turn, 0.031),
    bundle = loom(k, turn, 0.026)
  steps.push((s, p) => {
    turn.rotation.y = s.slew
    lower.rotation.x = p.pitch
    const joint = [0, p.joint[1], -p.first * cos(p.pitch)]
    const end = add(joint, 0, p.ext * sin(p.angle), -p.ext * cos(p.angle))
    elbow.position.set(...joint)
    upper.position.copy(elbow.position)
    upper.rotation.x = p.angle
    distal.position.set(...end)
    stages.forEach((stage, i) => (stage.position.z = (-(p.ext - L) * i) / (N - 1) - i * 0.191))
    const from = add(joint, 0, -0.386, -0.352),
      to = add(
        joint,
        0,
        0.33 * L * sin(p.angle) - 0.305 * cos(p.angle),
        -0.33 * L * cos(p.angle) - 0.305 * sin(p.angle),
      )
    cylinder(from, to)
    if (fold)
      lowerRam(
        [0, top - 0.141, 0.095],
        [0, top + p.first * 0.544 * sin(p.pitch) - 0.105, -p.first * 0.544 * cos(p.pitch)],
      )
    line(add(joint, 0.385, 0.029, 0.094), add(to, 0.25, 0.063, 0), 0.176, 0.124)
    bundle(add(end, -0.206, 0.025, 0.084), add(end, -0.197, -0.342, -0.348), 0.102, -0.087)
  })
}
export function accessRig(m) {
  const root = group(null, m.name),
    frame = group(root, 'Carrier'),
    platform = group(root, 'Self levelling platform'),
    k = kit(),
    steps = []
  const deck = carrier(k, frame, m, steps)
  cage(
    k,
    platform,
    m,
    m.scissor ? m.width - 0.202 : m.boom ? 1.51 : 0.782,
    m.scissor ? m.length * 0.91 : m.boom ? 1.02 : 0.862,
    steps,
  )
  if (m.scissor) scissors(k, frame, m, steps, deck)
  else if (m.boom) boom(k, frame, m, steps, deck)
  else vertical(k, frame, m, steps, deck)
  k.finish()
  return {
    root,
    update(s) {
      const p = accessPose(m, s)
      platform.position.set(...p.tip)
      platform.rotation.y = s.slew || 0
      for (const fn of steps) fn(s, p)
    },
  }
}
