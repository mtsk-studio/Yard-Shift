import { kit, group, sides, steel, ink, chrome, black, orange, light, gold } from './kit.js'
import { mast } from './lift-masts.js'
import { label, torus, tube, glazing, panel } from './formed.js'
import {
  press,
  wrap,
  ram,
  loom,
  radiator,
  hazard,
  handwheel,
  workLamp,
  placard,
  switchpack,
  pin,
  hub,
} from './fabrication.js'
const { sin, cos, PI } = Math
function relay(k, g, m, steps) {
  const { box, cyl, bar } = k,
    c = m.color
  press(g, 'Wraparound skirt', ink, 0, 0.202, -0.096, 0.41, 0.237, 0.344, 0.227)
  press(g, 'Motor cover', c, 0, 0.617, 0.099, 0.812, 0.146, 0.748, 0.225)
  press(g, 'Battery lid', steel, 0, 0.728, 0.048, 0.795, 0.103, 0.673, 0.212)
  press(g, 'Hydraulic valve housing', ink, 0, 0.707, 0.325, 0.504, 0.189, 0.328, 0.147)
  const handle = group(g, 'Tiller', 0, 0.841, 0.492)
  pin(k, handle, 0, 0, 0, 0.077, 0.257)
  tube(k, handle, ink, 0.087, [0, 0, 0], [0, 0.376, 0.389], [0, 0.514, 0.547])
  const head = group(handle, 'Butterfly throttle', 0, 0.515, 0.533)
  press(head, 'Throttle cluster', ink, 0, 0, 0, 0.23, 0.188, 0.195, 0.078)
  k.egg(head, orange, 0, 0.043, 0.085, 0.155, 0.124, 0.096)
  const sled = group(g, 'Low lift carriage')
  press(sled, 'Yoke', steel, 0, 0.094, 0.124, 0.714, 0.231, 0.219, 0.065)
  label(g, 'RELAY   P20', '#ffffff', 0, 0.427, 0.481, 0.349, 0.079, 0, 0, '#18222b')
  // Steered central drive wheel. The two smaller side castors carry the roll moment.
  const cylinder = ram(k, g, 0.039)
  steps.push(hub(k, g, 0, 0.328, 0.152, 0.134, ink, -1))
  cyl(g, steel, 0, 0.438, 0.328, 0.052, 0.214)
  cyl(g, ink, 0, 0.55, 0.328, 0.142, 0.058)
  for (const a of sides) {
    radiator(k, g, a * 0.407, 0.447, 0.114, 0.198, 0.231, a, 6)
    placard(k, g, a * 0.407, 0.622, 0.059, a, 0.254, 'P20')
    tube(
      k,
      head,
      steel,
      0.031,
      [a * 0.059, -0.06, 0],
      [a * 0.215, -0.08, 0],
      [a * 0.281, 0.058, 0],
      [a * 0.228, 0.119, 0],
      [a * 0.069, 0.084, 0],
    )
    cyl(head, black, a * 0.171, 0.101, 0, 0.029, 0.139, 'x')
    cyl(head, gold, a * 0.085, 0.061, 0.057, 0.024, 0.039, 'z')
    for (let j = -1; j <= 1; j++) box(g, ink, a * 0.399, 0.253, 0.123 + j * 0.073, 0.017, 0.049, 0.044)
    tube(k, g, chrome, 0.024, [a * 0.409, 0.286, 0.098], [a * 0.409, 0.592, 0.098], [a * 0.396, 0.642, 0.028])
    steps.push(hub(k, g, a * 0.317, 0.004, 0.134, 0.101, chrome, 0))
    const shoe = group(sled, a === 1 ? 'Right fork' : 'Left fork')
    // Leave a through-slot around the tandem rollers when the forks are down.
    const plate = wrap(shoe, 'Pressed fork channel', c, 'z', 0.795, 0.138, 0.052, 0.013)
    plate.position.set(0, -0.026, -0.3975)
    for (const side of sides) box(shoe, c, side * 0.063, -0.024, -0.922, 0.012, 0.048, 0.267)
    box(shoe, c, 0, -0.026, -1.089, 0.138, 0.052, 0.114)
    box(shoe, steel, 0, -0.029, -1.084, 0.115, 0.015, 0.124, -0.16)
    box(shoe, c, 0, 0.093, 0.032, 0.113, 0.215, 0.099)
    const truck = group(g, 'Tandem bogie')
    for (const b of sides) {
      const roller = group(truck, 'Load roller', 0, 0, b * 0.049)
      pin(k, roller, 0, 0, 0, 0.039, 0.05, black)
      cyl(roller, steel, 0.038, 0.018, 0, 0.006, 0.009, 'x')
      steps.push((s) => {
        roller.rotation.x = -(s.travel + a * s.forkSpacing * 0.5 * s.yaw) / 0.039
      })
    }
    const rise = k.link(g, steel, 0.024, 0.026),
      tie = k.link(g, chrome, 0.019, 0.019, true)
    steps.push((s) => {
      const x = a * s.forkSpacing * 0.5
      shoe.position.x = x
      const z = -m.heel - 0.919 * cos(s.tilt) + (s.height - 0.32) * sin(s.tilt)
      const y = s.fork.y + 0.319 * sin(s.tilt)
      truck.position.set(x + s.sideShift, 0.039, z)
      truck.rotation.x = 0
      const anchor = [x + s.sideShift, y - 0.033, z + 0.154]
      rise(anchor, [x + s.sideShift, 0.041, z + 0.049])
      tie(anchor, [x + s.sideShift, s.fork.y + 0.018, z + 0.659])
    })
  }
  switchpack(k, g, 0, 0.875, -0.132, 0.262, 0.133, gold)
  steps.push((s) => {
    handle.rotation.y = -s.steer
    sled.position.set(
      s.sideShift,
      0.32 + (s.height - 0.32) * cos(s.tilt),
      -m.heel + (s.height - 0.32) * sin(s.tilt),
    )
    sled.rotation.x = s.tilt
    cylinder([0, 0.643, -0.281], [s.sideShift, sled.position.y + 0.13, -0.417])
  })
}
function cab(k, g, m, steps) {
  const { box, cyl } = k,
    c = m.color,
    w = m.variant === 'crab' ? 1.16 : 0.913,
    picker = m.variant === 'picker',
    art = m.variant === 'artic'
  const mid = art ? 0.425 : picker ? 0.055 : 0.023
  const p = group(g, 'Guarded station', 0, 0, mid),
    r = w * 0.49
  press(p, 'Operator floor', ink, 0, 0.629, 0, w, 0.121, 0.965, 0.077)
  box(p, steel, 0, 0.701, 0, w * 0.818, 0.013, 0.914)
  for (let i = -5; i <= 5; i++) box(p, ink, 0, 0.712, i * 0.074, w * 0.755, 0.012, 0.021)
  for (const a of sides) {
    tube(
      k,
      p,
      ink,
      0.063,
      [r * a, 0.677, 0.449],
      [r * a, 2.19, 0.449],
      [r * a, 2.327, 0.341],
      [r * a, 2.327, -0.344],
      [r * a, 2.192, -0.446],
      [r * a, 0.682, -0.446],
    )
    for (const b of sides) {
      cyl(p, chrome, a * r, 1.463, b * 0.447, 0.038, 0.089)
      box(p, ink, a * (r - 0.045), 1.92, b * 0.456, 0.083, 0.152, 0.035)
    }
    if (picker) {
      for (const y of [0.841, 1.152, 1.616]) tube(k, p, c, 0.042, [r * a, y, -0.441], [r * a, y, 0.441])
      box(p, c, a * r, 0.818, 0, 0.037, 0.202, 0.88)
      box(p, chrome, a * (r + 0.007), 1.244, 0, 0.029, 0.74, 0.035)
    } else {
      tube(k, p, steel, 0.037, [r * a, 0.753, 0.162], [r * a, 1.304, 0.188], [r * a, 1.304, 0.404])
      press(p, 'Armrest', ink, a * 0.298, 1.152, 0.187, 0.122, 0.108, 0.382, 0.051)
      if (!art)
        for (let j = 0; j < 2; j++) box(p, chrome, a * r, 0.434 + j * 0.122, -0.017, 0.153, 0.029, 0.356)
    }
    workLamp(k, p, r * a, 2.266, -0.44, -1, 0.057)
    workLamp(k, p, r * a, 2.266, 0.44, 1, 0.048)
    box(p, c, a * r, 2.35, 0, 0.066, 0.072, 0.906)
    placard(k, p, a * (r + 0.034), 2.351, 0, a, 0.321, m.name.split(' ')[0].toUpperCase())
    if (art || picker) k.bar(p, steel, [a * r, 0.727, 0.434], [a * r, 1.176, 0.035], 0.042)
  }
  for (let j = -4; j <= 4; j++) box(p, steel, j * w * 0.108, 2.337, 0, 0.034, 0.043, 0.885)
  for (const b of sides) box(p, c, 0, 2.348, b * 0.452, w, 0.087, 0.069)
  cyl(p, ink, 0.268, 2.427, 0.345, 0.052, 0.096)
  cyl(p, orange, 0.268, 2.516, 0.345, 0.048, 0.101)
  if (!picker) {
    press(p, 'Seat base', ink, 0, 0.917, 0.173, 0.492, 0.412, 0.41, 0.043)
    press(p, 'Cushion', 0x30353a, 0, 1.082, 0.154, 0.523, 0.117, 0.478, 0.076)
    press(p, 'Head restraint', black, 0, 1.384, 0.406, 0.524, 0.521, 0.131, 0.053)
    k.bar(p, steel, [-0.115, 0.723, -0.319], [-0.115, 1.28, -0.179], 0.067)
    steps.push(handwheel(k, p, -0.115, 1.366, -0.143, 0.149, -0.844))
  } else {
    tube(k, p, c, 0.041, [-r, 1.141, -0.447], [r, 1.141, -0.447])
    box(p, c, 0, 0.943, -0.445, w, 0.452, 0.045)
    panel(
      p,
      'Safety shield',
      glazing(),
      [-r, 1.193, -0.446],
      [r, 1.193, -0.446],
      [r, 2.274, -0.446],
      [-r, 2.274, -0.446],
    )
  }
  switchpack(k, p, 0.217, 1.206, -0.359, 0.301, 0.184, gold)
  for (let j = 0; j < 3; j++) {
    const q = group(p, 'Hydraulic lever', 0.136 + j * 0.082, 1.316, -0.319)
    cyl(q, steel, 0, 0.084, 0, 0.009, 0.167)
    k.egg(q, j === 1 ? gold : ink, 0, 0.179, 0, 0.036, 0.068, 0.036)
    steps.push(
      (s) => (q.rotation.x = Math.max(-0.31, Math.min(0.31, [s.liftV, s.tiltV * 3, s.shiftV * 3][j] || 0))),
    )
  }
  if (picker)
    steps.push((s) => {
      p.position.y = s.height - 0.09
      p.position.z = mid + (s.height - 0.32) * sin(s.tilt)
    })
  return p
}
export function specialLift(m) {
  const root = group(null, m.name),
    k = kit(),
    steps = [],
    { box, cyl, bar } = k
  const c = m.color,
    w = m.width,
    d = m.length,
    art = m.variant === 'artic',
    crab = m.variant === 'crab',
    picker = m.variant === 'picker'
  const front = group(root, 'Front module')
  if (m.variant === 'jack') relay(k, root, m, steps)
  else {
    const length = art ? d * 0.39 : d * 0.716
    press(
      root,
      'Lower monocoque',
      ink,
      0,
      picker ? 0.334 : 0.376,
      art ? 0.792 : 0.112,
      w * 0.4,
      0.368,
      length,
      0.147,
    )
    press(
      root,
      'Upper ring',
      steel,
      0,
      picker ? 0.464 : 0.549,
      art ? 0.776 : 0.114,
      w * 0.391,
      0.109,
      length,
      0.069,
    )
    const z = picker ? 1.006 : art ? 1.237 : 1.097,
      depth = picker ? 0.747 : art ? 0.621 : 1.116
    press(root, 'Counterweight casting', c, 0, 0.949, z, w * 0.957, 0.67, depth, 0.233)
    press(root, 'Power pack lid', ink, 0, 1.264, z, w * 0.927, 0.106, depth * 0.969, 0.172)
    press(
      root,
      'Impact skirt',
      steel,
      0,
      crab ? 0.685 : 0.627,
      z + depth * 0.164,
      w * 0.943,
      0.111,
      depth * 0.762,
      0.108,
    )
    for (const a of sides) {
      const skin = group(root, 'Service cover', a * w * 0.48, 0.962, z)
      skin.rotation.y = (a * PI) / 2
      for (const side of sides) {
        const u = side * depth * 0.258
        box(skin, steel, u, 0.014, 0, 0.016, 0.427, 0.012)
        for (const b of sides) cyl(skin, chrome, u, 0.177 * b, 0.01, 0.018, 0.015, 'z')
        box(skin, ink, u, -0.212, 0.005, 0.134, 0.053, 0.013)
        box(skin, orange, u, -0.211, 0.014, 0.081, 0.026, 0.014)
      }
      box(skin, 0x243038, 0, 0.21, 0.002, depth * 0.482, 0.077, 0.014)
      label(skin, m.name.split(' ')[1].toUpperCase(), '#ffffff', 0, 0.207, 0.012, 0.211, 0.061)
      tube(
        k,
        root,
        steel,
        0.035,
        [a * w * 0.316, 1.29, z - depth * 0.272],
        [a * w * 0.316, 1.381, z - depth * 0.24],
        [a * w * 0.316, 1.381, z + depth * 0.247],
        [a * w * 0.316, 1.294, z + depth * 0.263],
      )
      for (let i = -3; i <= 3; i++)
        box(root, steel, a * w * 0.144, 1.321, z + depth * 0.072 * i, w * 0.214, 0.011, 0.021)
      if (!picker) {
        for (const v of sides) {
          const off = art ? 0.358 : 0
          tube(
            k,
            root,
            steel,
            0.035,
            [a * 0.391, 0.659, off + v * 0.214],
            [a * 0.54, 0.522, off + v * 0.214],
            [a * 0.542, 0.347, off + v * 0.214],
          )
          box(root, steel, a * 0.526, v < 0 ? 0.351 : 0.493, off, 0.149, 0.029, 0.468)
        }
      }
      radiator(k, root, a * w * 0.479, 0.967, z, 0.278, depth * 0.358, a, 7)
      for (const b of sides) {
        const axle = b < 0 ? front : root
        const r = crab ? 0.299 : picker ? 0.229 : 0.268,
          px = w * 0.429 * a,
          pz = d * (b < 0 ? (art ? 0.197 : picker ? 0.194 : 0.276) : 0.33) * b
        if (a === 1) cyl(axle, steel, 0, r, pz, 0.068, w * (crab || picker ? 0.461 : 0.555), 'x')
        const move = hub(k, axle, px, pz, r, w * 0.128, chrome, art ? 0 : b > 0 ? -1 : 0)
        const joint = axle.children[axle.children.length - 1]
        steps.push((s) => {
          move(s)
          if (crab && s.crabAngle) joint.rotation.y = -s.crabAngle
        })
        if (crab) {
          cyl(axle, ink, px, 0.655, pz, 0.265, 0.074)
          cyl(axle, c, px, 0.712, pz, 0.221, 0.058)
          for (let j = 0; j < 8; j++)
            cyl(
              axle,
              chrome,
              px + sin((j * PI) / 4) * 0.194,
              0.725,
              pz + cos((j * PI) / 4) * 0.194,
              0.021,
              0.029,
            )
        }
      }
      const x = a * w * 0.244
      box(root, ink, x, 1.059, z + depth * 0.499, 0.178, 0.114, 0.056)
      box(root, 0xea3b21, x, 1.071, z + depth * 0.534, 0.122, 0.065, 0.022)
      if (crab) {
        press(root, 'Side deck', c, a * 0.836, 0.722, -0.16, 0.407, 0.263, 1.376, 0.087)
        placard(k, root, a * 1.041, 0.721, -0.106, a, 0.779, 'COMPASS')
      }
      if (art) {
        const jack = ram(k, root, 0.041)
        steps.push((s) =>
          jack(
            [a * 0.32, 0.371, 0.266],
            [
              a * 0.28 * cos(s.joint) - 0.443 * sin(s.joint),
              0.371,
              -0.443 * cos(s.joint) - a * 0.28 * sin(s.joint),
            ],
          ),
        )
        bar(front, steel, [a * 0.12, 0.423, -0.101], [a * 0.414, 0.423, -1.07], 0.123)
      }
      if (picker) {
        bar(root, steel, [a * 0.359, 0.496, -0.316], [a * 0.331, 0.347, -0.793], 0.074)
        const chain = loom(k, root, 0.022)
        steps.push((s) =>
          chain(
            [a * 0.409, 0.591, -0.696],
            [a * 0.396, s.height + 0.609, -0.398 + (s.height - 0.32) * sin(s.tilt)],
            0.093,
            0.059 * a,
          ),
        )
      }
    }
    if (art) {
      // Steering pivots on a vertical kingpin, between the two steering cylinders.
      cyl(root, steel, 0, 0.366, 0, 0.098, 0.342)
      for (const y of [0.214, 0.518]) cyl(root, chrome, 0, y, 0, 0.126, 0.035)
    }
    press(front, 'Front bolster', c, 0, 0.439, -d * 0.244, w * 0.463, 0.195, d * 0.149, 0.099)
    label(root, m.name.toUpperCase(), '#fff', 0, 0.916, z + depth * 0.504, w * 0.574, 0.115, 0, 0, '#1e2c3a')
    hazard(k, root, 0, 0.727, z + depth * 0.502, w * 0.642, 0.069)
    cab(k, root, m, steps)
    const update = mast(front, m)
    steps.push((s) => {
      update(s)
      front.rotation.y = s.joint || 0
    })
  }
  k.finish()
  return {
    root,
    update(s) {
      for (const f of steps) f(s)
    },
  }
}
