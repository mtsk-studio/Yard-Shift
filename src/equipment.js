// The extra equipment is anchored to the moving group that owns it.
// Local coordinates stay in metres through articulation and replay.
import { kit, group, ink, black, chrome, steel, light, orange, gold, sides } from './kit.js'
import { pin, hazard, press, ram, switchpack, workLamp, loom, radiator, placard } from './fabrication.js'
import { label, tube, torus, lantern, formed } from './formed.js'
import { attachment } from './heavy-kinematics.js'
const { min, max, PI, sin, cos, abs } = Math
function flash(k, parent, x, y, z, r, steps) {
  const base = group(parent, 'Warning lamp', x, y, z)
  k.cyl(base, ink, 0, 0.013, 0, r * 1.16, 0.036)
  k.cyl(base, orange, 0, r * 0.96, 0, r, r * 1.43)
  const lens = lantern(base, 0xffc22f, 0, r * 1.32, 0, r)
  steps.push(
    (s) =>
      (lens.visible =
        (s.braking || s.lights || s.speed < -0.04 || s.pump > 0.1) && (s.time * 2.83) % 1 < 0.31),
  )
}
function fork(k, root, m, steps) {
  const { box, cyl } = k,
    { id, width: w, color: c } = m
  const [x, eye, z] = m.cab,
    beam = root.getObjectByName('Carriage') || root.getObjectByName('Quick coupler')
  if (beam && id !== 'titan') {
    // A graduated backplate moves with the carrier and the slip marker
    // follows the side-shift slide, including during replays.
    box(beam, steel, 0, 0.623, 0.161, 0.455, 0.087, 0.047)
    for (let j = -6; j <= 6; j++)
      box(beam, j === 0 ? gold : chrome, j * 0.031, 0.62, 0.188, 0.008, j % 2 ? 0.033 : 0.061, 0.008)
    const idx = group(beam, 'Shift index')
    box(idx, orange, 0, 0.608, 0.204, 0.023, 0.053, 0.018)
    steps.push((s) => (idx.position.x = s.sideShift))
  }
  if (id === 'flt-orion') {
    const p = root.getObjectByName('Telescope 2')
    for (let j = 0; j < 13; j++)
      k.box(p, j % 5 ? light : gold, 0.147, 0.023, 0.199 + j * 0.169, 0.007, j % 5 ? 0.081 : 0.219, 0.025)
    for (const a of sides) {
      tube(
        k,
        beam,
        steel,
        0.032,
        [a * 0.314, 0.337, 0.229],
        [a * 0.362, 0.58, 0.215],
        [a * 0.326, 0.794, 0.224],
      )
      for (let j = 0; j < 3; j++) cyl(beam, chrome, a * 0.329, 0.451 + 0.071 * j, 0.238, 0.018, 0.104, 'x')
    }
    return
  }
  if (['flt-vector', 'flt-extend', 'flt-scout'].includes(id)) {
    const end = m.length - m.heel - (id === 'flt-scout' ? 0.159 : 0.213) - m.wheelbase
    for (const a of sides) {
      const q = a * (w / 2 - 0.092)
      const h = id === 'flt-scout' ? 0.254 : 0.283
      tube(k, root, steel, 0.024, [q, h, 0.054], [q, h, end + 0.19], [q, h - 0.044, end + 0.118])
      for (let j = 1; j <= 4; j++)
        box(root, ink, q, h + 0.011, end + ((0.046 - end) * j) / 5, 0.116, 0.016, 0.035)
      const rail = group(root, 'Fork runner cap', q, h - 0.041, end - 0.09)
      k.cyl(rail, orange, 0, 0, 0, 0.037, 0.115, 'x')
    }
    if (id === 'flt-scout') {
      const p = root.getObjectByName('Tiller yoke')
      for (const a of sides)
        tube(
          k,
          p,
          steel,
          0.021,
          [a * 0.266, 0.854, 0.598],
          [a * 0.209, 0.935, 0.599],
          [a * 0.068, 0.906, 0.585],
        )
      switchpack(k, root, 0.33, 1.105, 0.285, 0.223, 0.117, gold)
    } else {
      const high = id === 'flt-extend'
      for (const a of sides) {
        const p = root.getObjectByName('Crosshead')
        const pair = high ? 2 : 1
        for (let i = 0; i < pair; i++) {
          const feed = loom(k, p, 0.017, 7)
          steps.push((s) =>
            feed(
              [a * 0.477 + i * 0.048, 0.654, 0.225 + i * 0.045],
              [a * 0.455 + i * 0.046, 0.683, 0.241 - s.reach],
              0.149 + i * 0.07,
              0.035 * a,
            ),
          )
        }
      }
    }
    return
  }
  const y = eye + 0.304,
    back = min(m.length - m.heel - 0.052, z + 0.397)
  const width = min(w - 0.136, 1.107)
  if (id === 'titan') {
    // Clamp the reversing camera and wire to the rear guard of the imported rig.
    const p = group(root, 'Rear camera rail', 0, 2.093, 0.721)
    k.cyl(p, ink, 0, 0, 0, 0.024, 1.053, 'x')
    for (const a of sides) tube(k, p, steel, 0.029, [0.509 * a, 0, 0], [0.509 * a, 0.046, -0.118])
    press(p, 'Sealed reversing camera', black, 0.261, -0.038, 0.036, 0.161, 0.098, 0.089, 0.024)
    cyl(p, 0x27526c, 0.261, -0.041, 0.087, 0.034, 0.033, 'z')
    for (const a of sides) workLamp(k, p, 0.424 * a, 0.001, 0.046, 1, 0.039)
    return
  }
  if (id === 'flt-nova') {
    const grab = group(root, 'Entry rail', 0, 1.007, back - 0.036)
    tube(
      k,
      grab,
      ink,
      0.037,
      [-0.387, -0.098, 0],
      [-0.384, 0.144, 0],
      [-0.259, 0.241, 0],
      [0.26, 0.241, 0],
      [0.387, 0.141, 0],
      [0.387, -0.1, 0],
    )
    for (const a of sides) cyl(grab, chrome, a * 0.387, 0.004, 0, 0.033, 0.071)
    return
  }
  if (id === 'flt-metro' || id === 'flt-axis') {
    const u = group(root, 'Overhead protection', x, y + 0.081, back - 0.408)
    const depth = id === 'flt-axis' ? 0.621 : 0.476
    press(u, 'Moulded sun shield', c, 0, 0, 0, width * 0.819, 0.064, depth, 0.122)
    for (let j = -3; j <= 3; j++) box(u, ink, j * 0.087, 0.033, 0, 0.029, 0.011, depth * 0.7)
    if (id === 'flt-axis') flash(k, u, -0.29, 0.041, 0.12, 0.052, steps)
    else workLamp(k, u, 0.241, -0.092, 0.417, 1, 0.046)
  } else {
    const rough = id === 'flt-terra'
    const frame = group(root, 'Cab perimeter', x, y + 0.071, back - 0.421)
    for (const a of sides) {
      const xx = a * width * 0.483
      tube(
        k,
        frame,
        ink,
        0.038,
        [xx, -0.031, -0.691],
        [xx, 0.062, -0.62],
        [xx, 0.062, 0.31],
        [xx, -0.031, 0.378],
      )
      if (rough)
        for (let j = 0; j < 5; j++)
          box(frame, steel, xx * 0.965, 0.071, -0.533 + j * 0.188, 0.085, 0.024, 0.076)
      else workLamp(k, frame, xx * 0.717, -0.084, 0.49, 1, 0.066)
    }
    if (rough) for (let j = -2; j <= 2; j++) workLamp(k, frame, j * 0.153, 0.043, -0.64, -1, 0.052)
    else {
      press(frame, 'Filtered roof intake', steel, 0, 0.024, -0.161, 0.815, 0.129, 0.716, 0.106)
      for (let j = -4; j <= 4; j++) box(frame, black, 0, 0.092, -0.163 + j * 0.064, 0.63, 0.012, 0.028)
    }
  }
}
function lifting(k, root, m, steps) {
  const { id, paint: c } = m,
    { box, cyl } = k,
    p = root.getObjectByName('Slewing platform')
  const data = {
    atlas: [0.633, 8],
    meridian: [0.58, 7],
    summit: [0.586, 6],
    tundra: [0.654, 7],
    mantis: [0.49, 5],
    brutus: [0.75, 9],
    kestrel: [0.739, 7],
    spire: [0.831, 7],
    vertex: [0.756, 6],
    portal: [0.857, 8],
  }
  const [r, n] = data[id]
  if (m.kind === 'gantry' || m.kind === 'tower') {
    const bridge = m.kind === 'gantry'
    const rider = root.getObjectByName(bridge ? 'Gantry trolley' : 'Jib trolley')
    const drive = group(rider, 'Traverse motor', 0, bridge ? 12.443 : -0.223, 0)
    for (const a of sides) {
      const spinning = group(drive, 'Traverse drive', a * (bridge ? r * 0.85 : 0.46), 0, 0)
      cyl(spinning, steel, 0, 0, 0, 0.147, 0.191, 'x')
      for (let i = 0; i < n; i++)
        cyl(
          spinning,
          chrome,
          a * 0.11,
          0.093 * sin((i * PI * 2) / n),
          0.093 * cos((i * PI * 2) / n),
          0.016,
          0.042,
          'x',
        )
      steps.push((s) => (spinning.rotation.x = (bridge ? s.slide : -s.extension) / 0.147))
    }
    if (bridge) {
      for (const a of sides) {
        const x = a * 9.407
        for (let i = 0; i < 31; i++) {
          const z = -0.229 - i * 0.613
          box(root, steel, x, 0.056, z, 1.017, 0.096, 0.153)
          for (const side of sides) cyl(root, chrome, x + side * 0.341, 0.114, z, 0.032, 0.057)
        }
        hazard(k, root, x, 0.275, -0.149, 0.921, 0.152)
      }
    } else {
      const peak = id === 'spire' ? 4.753 : 1.381
      const mast = group(p, 'Wind instrument', 0.341, peak, 0.009)
      cyl(mast, steel, 0, 0.337, 0, 0.034, 0.779)
      const cups = group(mast, 'Anemometer rotor', 0, 0.675, 0)
      for (let j = 0; j < 3; j++) {
        const a = (j * 2 * PI) / 3,
          u = 0.253 * cos(a),
          v = 0.253 * sin(a)
        k.bar(cups, steel, [0, 0, 0], [u, 0, v], 0.023)
        k.egg(cups, orange, u, 0, v, 0.118, 0.097, 0.11)
      }
      steps.push(
        (s) => (cups.rotation.y = s.time * (0.16 + Math.hypot(s.wind?.x || 0, s.wind?.z || 0) * 1.6)),
      )
      flash(k, p, 0, 1.419, 5.813, 0.106, steps)
    }
  } else {
    const hook = root.getObjectByName('Head sheave')
    const guard = group(hook, 'Anti two-block weight')
    const chain = k.link(guard, ink, 0.015, 0.015, true),
      weight = group(guard, 'Limit switch')
    cyl(weight, gold, 0, 0, 0, 0.062, 0.182)
    cyl(weight, black, 0, 0, 0, 0.066, 0.063)
    steps.push((s) => {
      guard.rotation.x = -s.boom
      const between = min(0.59, max(0.438, (s.rope - 0.67) * 0.498))
      weight.position.set(0.41, -between, -0.163)
      chain([0.323, 0.054, -0.151], [0.41, -between, -0.163])
    })
    for (const a of sides) {
      const pad = group(hook, 'Axle cap', a * 0.288, 0.047, 0.088)
      cyl(pad, steel, 0, 0, 0, 0.067, 0.035, 'x')
      for (let j = 0; j < n; j++)
        cyl(
          pad,
          light,
          a * 0.024,
          0.048 * sin((2 * j * PI) / n),
          0.048 * cos((2 * j * PI) / n),
          0.008,
          0.023,
          'x',
        )
      if (m.minExt !== m.maxExt) {
        const section = root.getObjectByName('Extension 1'),
          compact = id === 'mantis'
        const width = compact ? 0.326 : 0.441
        const length = m.minExt - 1.18
        tube(
          k,
          section,
          ink,
          0.026,
          [a * width, 0.285, -0.392],
          [a * (width + 0.028), 0.286, -length + 0.41],
          [a * width, 0.188, -length + 0.27],
        )
        for (let j = 0; j < n; j++)
          box(
            section,
            chrome,
            a * (width + 0.012),
            0.291,
            -0.528 - ((length - 1.158) * j) / (n - 1),
            0.056,
            0.071,
            0.053,
          )
        if (id === 'tundra' || id === 'summit')
          workLamp(k, section, a * (width + 0.064), 0.198, -length + 0.329, -1, 0.087)
        if (id === 'atlas' || id === 'meridian')
          hazard(k, section, a * (width + 0.008), -0.258, -length + 0.932, 1.186, 0.146, a * PI * 0.5, 10)
      } else {
        const section = root.getObjectByName('Boom elevation')
        for (let j = 0; j < n; j++)
          k.cyl(
            section,
            steel,
            a * 0.468,
            0.518,
            -1.15 - (j * (m.minExt - 2.119)) / (n - 1),
            0.061,
            0.114,
            'z',
          )
        flash(k, hook, a * 0.208, 0.521, 0.174, 0.068, steps)
      }
    }
  }
}
function construction(k, root, m, steps) {
  const { box, cyl } = k,
    { id, paint: c } = m
  const f = attachment(m, {})
  if (m.kind === 'tipper') {
    const bed = root.getObjectByName('Tipping body'),
      gate = root.getObjectByName('Top-hung discharge gate')
    const [h, pitch] = { granite: [1.222, 0.081], terra: [1.487, 0.103], quarry: [2.048, 0.146] }[id]
    for (const a of sides) {
      const x = a * m.width * 0.461
      tube(
        k,
        bed,
        ink,
        pitch,
        [x, h + 0.014, 0.258],
        [x, h + 0.014, 1 - f.depth],
        [x * 0.91, h + 0.018, 0.464 - f.depth],
      )
      for (let j = 0; j < 8; j++)
        cyl(bed, steel, x, h + 0.014, 0.196 - (j * (f.depth - 0.892)) / 7, pitch * 0.667, 0.074, 'z')
      const gr = group(gate, 'Gate lug', x * 0.726, -h * 0.582, 0.097)
      tube(k, gr, steel, pitch * 0.529, [-0.117, 0, 0], [-0.117, 0, 0.098], [0.117, 0, 0.098], [0.117, 0, 0])
      if (id === 'granite') hazard(k, gate, x * 0.642, -h * 0.76, 0.114, m.width * 0.238, 0.109)
      if (id === 'terra')
        for (let j = 0; j < 5; j++)
          box(gate, steel, x * 0.915, -0.192 - j * 0.246, 0.108, 0.128, 0.065, 0.148)
      if (id === 'quarry')
        for (let j = 0; j < 4; j++)
          k.bar(bed, ink, [x, h * 0.513, -0.7 - j * 1.2], [x, h * 0.79, -1.277 - j * 1.2], 0.082)
    }
  } else if (m.kind === 'loader' || m.kind === 'excavator') {
    const bucket = root.getObjectByName('Bucket'),
      exc = m.kind === 'excavator'
    const w = { forge: 2.85, lynx: 1.786, bobtail: 1.964, strata: 1.087, cobalt: 0.932 }[id]
    const arm = root.getObjectByName(exc ? 'Dipper' : 'Boom')
    const ht = exc ? 0.812 : id === 'forge' ? 0.935 : -f.lip[1] * 2.69
    for (const a of sides) {
      const x = a * (w * 0.5 + 0.018)
      const shield = group(bucket, 'Wear strip', x, f.lip[1] + ht * 0.268, f.lip[2] * 0.275)
      const route = [
        [0, 0, f.lip[2] * 0.281],
        [0, 0.019, 0],
        [0, ht * 0.212, -f.lip[2] * 0.283],
      ]
      tube(k, shield, steel, 0.044, ...route)
      for (let j = 0; j < 3; j++) cyl(shield, chrome, 0, route[j][1], route[j][2], 0.026, 0.064, 'x')
      if (exc) {
        const length = f.stick
        tube(
          k,
          arm,
          black,
          0.031,
          [a * 0.184, 0.074, 0.261],
          [a * 0.218, 0.086, -0.152],
          [a * 0.218, 0.077, -length * 0.763],
          [a * 0.19, 0, -length * 0.84],
        )
        for (let j = 0; j < 5; j++)
          box(arm, steel, a * 0.195, 0.079, -0.215 - j * length * 0.149, 0.079, 0.064, 0.062)
      } else {
        const u = id === 'forge' ? 0.734 : id === 'lynx' ? 0.664 : 0.621
        const last = f.delta
        tube(
          k,
          arm,
          ink,
          0.032,
          [a * u, 0.078, -0.059],
          [a * u, -0.15, -1.333],
          [a * u, last[1] + 0.092, last[2] + 0.033],
        )
        if (id === 'forge') workLamp(k, arm, a * u, 0.04, -0.518, -1, 0.068)
      }
    }
  } else if (id === 'ridge') {
    const p = root.getObjectByName('Grading blade')
    for (const a of sides) {
      const u = a * 1.584
      cyl(p, steel, u, 1.492, 0.076, 0.053, 0.585)
      cyl(p, orange, u, 1.876, 0.076, 0.04, 0.359)
      for (let j = 0; j < 3; j++) cyl(p, light, u, 1.795 + j * 0.096, 0.076, 0.041, 0.037)
      k.egg(p, gold, u, 2.068, 0.076, 0.108, 0.108, 0.108)
    }
  } else if (id === 'stride') {
    const p = root.getObjectByName('Articulated front frame')
    cyl(p, steel, 0, 1.678, -1.544, 0.031, 2.148, 'x')
    for (let j = -5; j <= 5; j++) cyl(p, chrome, j * 0.192, 1.634, -1.544, 0.021, 0.067)
    for (const a of sides)
      tube(k, p, ink, 0.039, [a * 1.11, 1.322, -0.411], [a * 1.11, 1.632, -1.171], [a * 1.055, 1.681, -1.548])
  } else if (id === 'mixer') {
    const p = root.getObjectByName('Drum rotor')
    for (const z of [-0.992, 0.418]) {
      torus(p, steel, 0, 0, z, 1.173, 0.033, 'z')
      for (let j = 0; j < 38; j++) {
        const a = (2 * PI * j) / 38
        box(p, chrome, 1.182 * sin(a), 1.182 * cos(a), z, 0.058, 0.055, 0.058, 0, 0, -a)
      }
    }
    for (const a of sides) {
      tube(
        k,
        root,
        steel,
        0.041,
        [a * 1.043, 2.889, 3.659],
        [a * 1.043, 3.846, 3.659],
        [a * 1.043, 3.846, 3.112],
        [a * 1.043, 2.92, 3.112],
      )
      cyl(root, steel, a * 1.044, 3.311, 3.379, 0.018, 0.514, 'z')
      cyl(root, light, a * 0.994, 1.496, -0.722, 0.185, 1.254, 'z')
      for (const b of sides) cyl(root, steel, a * 0.994, 1.496, -0.722 + b * 0.437, 0.19, 0.074, 'z')
    }
    switchpack(k, root, -0.904, 1.551, 3.823, 0.411, 0.241, orange)
    tube(k, root, black, 0.052, [-0.891, 1.411, 3.788], [-0.889, 0.964, 3.803])
  }
}
export function equipment(m, rig) {
  if (m.rig || m.access || m.variant) return rig
  const k = kit(),
    steps = []
  if (m.heel) fork(k, rig.root, m, steps)
  else if (m.pivot) lifting(k, rig.root, m, steps)
  else construction(k, rig.root, m, steps)
  k.finish()
  const update = rig.update
  rig.update = (s, dt) => {
    update(s, dt)
    for (const fn of steps) fn(s)
  }
  return rig
}
