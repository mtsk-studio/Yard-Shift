// SI units. Finite line segments for the ropes, rotating members and tapered
// sections. Test the entire segment, including parallel and end-on contacts.
import { bladeRigContact, jawPose } from './yoke-contact.js'
import { padStation, rigAngle, bladeFloor, bladeSection, padFit } from './blade-grip.js'
const { min, max, abs, sin, cos } = Math
const sides = [-1, 1]
const sat = (x) => min(1, max(0, x))
const at = (x, y, z) => ({ x, y, z })
export function touches(a, b, c, d, r) {
  const x = b.x - a.x,
    y = b.y - a.y,
    z = b.z - a.z,
    u = d.x - c.x,
    v = d.y - c.y,
    w = d.z - c.z,
    i = a.x - c.x,
    j = a.y - c.y,
    k = a.z - c.z
  const A = x * x + y * y + z * z,
    B = x * u + y * v + z * w,
    C = u * u + v * v + w * w,
    D = x * i + y * j + z * k,
    E = u * i + v * j + w * k,
    den = A * C - B * B
  let s = den > 1e-10 ? sat((B * E - C * D) / den) : 0
  const t = C > 1e-10 ? sat((B * s + E) / C) : 0
  if (A > 1e-10) s = sat((B * t - D) / A)
  return (i + s * x - t * u) ** 2 + (j + s * y - t * v) ** 2 + (k + s * z - t * w) ** 2 < r * r
}
function segmentBox(a, b, r, o) {
  if (o[7]) {
    const x = (o[0] + o[3]) * 0.5,
      z = (o[2] + o[5]) * 0.5,
      c = o[8],
      t = o[9]
    const local = (q) => at(x + c * (q.x - x) - t * (q.z - z), q.y, z + t * (q.x - x) + c * (q.z - z))
    a = local(a)
    b = local(b)
  }
  let lo = 0,
    hi = 1
  for (let k = 0; k < 3; k++) {
    const x = k === 0 ? a.x : k === 1 ? a.y : a.z
    const v = (k === 0 ? b.x : k === 1 ? b.y : b.z) - x
    const l = o[k] - r - x,
      h = o[k + 3] + r - x
    if (abs(v) < 1e-8) {
      if (l > 0 || h < 0) return false
      continue
    }
    const e = l / v,
      f = h / v
    lo = max(lo, min(e, f))
    hi = min(hi, max(e, f))
    if (hi < lo) return false
  }
  return true
}
export const poleLocations = (wind) =>
  wind
    ? [
        [13, 8, 12],
        [-24, 8, 11],
        [53, 7, -30],
      ]
    : [
        [8, 74, -23.5],
        [30, 73.3, -1],
        [-10, 7, -24],
      ]
function structures(s) {
  const p = s.project
  if (p.hulls?.index === p.index) return p.hulls
  const boxes = [],
    rotor = []
  const box = (label, x, z, w, d, floor, top, yaw = 0) =>
    boxes.push([x - w / 2, floor, z - d / 2, x + w / 2, top, z + d / 2, label, yaw, cos(yaw), sin(yaw)])
  for (const [x, y, z] of poleLocations(p.wind))
    box('Windsock mast', x, z, 0.157, 0.157, y > 70 ? 68.4 : 0, y + 0.221)
  box('Perimeter fence', 0, 29, 94.9, 0.102, 0, 1.35)
  if (!p.wind) box('Perimeter fence', 0, -51, 94.9, 0.102, 0, 1.35)
  for (let i = 0; i < 5; i++) box('Site cabin', -36 + i * 7.5, 23, 7.06, 3.55, 0, 3.03)
  box('Steel stack', -38.375, -8, 8.49, 15, 0, 3.08)
  for (const [x, z] of [
    [-29, 7],
    [24, 16],
  ]) {
    box('Vehicle cab', x, z - 3, 2.6, 2.4, 0, 3.1)
    box('Truck bed', x, z + 0.35, 2.8, 9.28, 0, 1.57)
    box('Pipe load', x, z + 1.7, 2.16, 5.9, 1.57, 2.62)
  }
  for (const a of sides) box('Timber', -23.32, a * 2.5, 4.94, 3, 0, 0.66)
  if (p.wind) {
    const y = p.hub,
      z = -p.setback
    box('Nacelle', -10, z - 9, 4.92, 11.96, y - 2.15, y + 3.3)
    for (const a of sides) {
      box('Beacon', -10 + a, z - 12, 0.29, 0.29, y + 3.3, y + 5.12)
      // Same blade sections, pitch bearing, pre-bend and rotor angles as
      // the two blades already fitted to the stopped turbine.
      const point = (x, dy, dz) =>
        at(-10 - 0.5 * x - a * 0.8660254 * dy, y + a * 0.8660254 * x - 0.5 * dy, z + dz)
      rotor.push([point(1.8, 0, 0), point(3, 0, 0), 1.91])
      for (let i = 0; i < 16; i++) {
        const f = i / 16
        const section = (t) => point(3 + p.length * t, ...bladeSection(t, 0, 0))
        rotor.push([section(f), section(f + 1 / 16), f < 0.12 ? 1.91 : 0.14 + 2.28 * (1 - f) ** 0.62])
      }
    }
    for (const side of sides) box('Track', side * 5.2, 0, 3.16, 15.26, 0, 3.05)
    box('Carrier', 0, 0, 8.19, 8.19, 0.65, 4.2)
  } else {
    box('Mast', 0, 0, 3.56, 3.56, 0, 82)
    box('Foundation', 0, 0, 9, 9, 0, 1.2)
    box('Climbing collar', 0, 0, 4.4, 4.4, 73.84, 82)
    box('Curtain wall', 19, -12, 25.06, 25.06, 0, 46.8)
    box('Core', 19, -10, 6.7, 8, 46.8, 67.5)
    for (const x of [7, 15, 23, 31])
      for (const z of [-24, -18, -12, -6, 0]) box('Pillar', x, z, 0.56, 0.56, 46.8, 68.4)
    for (let i = 13; i <= 19; i++) {
      const top = i * 3.6
      box('Floor slab', 19, -12, 24.72, 24.72, top - 0.36, top)
      if (i < 19)
        for (const a of sides) {
          box('Edge rail', 19 + a * 12.3, -12, 0.09, 24.68, top, top + 1.15)
          box('Edge rail', 19, -12 + a * 12.3, 24.68, 0.09, top, top + 1.15)
        }
    }
    for (let i = 0; i < p.bays.length; i++) {
      const x = -15 - 6 * i,
        z = -25 + 2.5 * (s.level % 3) + 5.3 * i
      if (i > p.index) box('Stacked girder', x, z, 7.72, 0.626, 0.61, 1.59, p.startYaw)
      for (const a of sides) {
        const u = x + 2.67 * a * cos(p.startYaw),
          v = z - 2.67 * a * sin(p.startYaw)
        box('Girder support', u, v, 0.84, 1.92, 0, 0.61, p.startYaw)
        for (const b of sides)
          box(
            'Saddle stop',
            u + 0.51 * b * sin(p.startYaw),
            v + 0.51 * b * cos(p.startYaw),
            0.72,
            0.14,
            0.61,
            0.84,
            p.startYaw,
          )
      }
    }
    box('Hoist mast', 18, 0.91, 2.34, 0.23, 0, 68.4)
    box('Construction hoist', 18, 2.16, 3.3, 2.39, 54.3, 57.7)
    for (const y of [18, 39.6, 61.2])
      for (const a of sides) {
        box('Tie plate', 7, -4 + 4 * a, 0.45, 0.82, y - 0.675, y + 0.675)
        for (const b of sides) {
          const z = -4 + 4 * b,
            h = a === b ? 0.175 : 0.093
          box(
            'Wall tie',
            4.23,
            (z + 1.5 * a) / 2,
            Math.hypot(5.54, z - 1.5 * a),
            2 * h,
            y - h,
            y + h,
            Math.atan2(1.5 * a - z, 5.54),
          )
        }
      }
    for (const a of sides) {
      for (const y of [53.63, 64.43]) {
        box('Catch deck', 19 + a * 12.85, -12, 1.58, 26, y - 0.085, y + 0.085)
        box('Catch deck', 19, -12 + a * 12.85, 26, 1.58, y - 0.085, y + 0.085)
      }
      box('Guardrail', 19 + a * 12.3, -12, 0.09, 24.6, 68.4, 69.54)
      box('Guardrail', 19, -12 + a * 12.3, 24.6, 0.09, 68.4, 69.54)
    }
    for (const x of [7, 15, 23, 31]) {
      for (const z of [-23.6, -0.5]) box('Rebar', x, z, 0.59, 0.61, 68.4, 71.14)
      for (const z of [-20, -14, -8]) {
        box('Column', x, z, 0.52, 0.72, 68.4, 71.92)
        box('Bearing', x, z, 0.9, 0.95, 71.92, 72)
      }
      box('Crossbeam', x, -14, 0.31, 12, 71.39, 71.81)
    }
    for (let i = 0; i < 9; i++) {
      const j = p.bays.indexOf(i)
      if (j >= p.index) continue
      box(
        'Adjacent girder',
        11 + 8 * (i % 3),
        -20 + 6 * Math.floor(i / 3),
        7.72,
        0.57,
        72,
        j < 0 ? 72.538 : 73.03,
      )
    }
  }
  p.hulls = { index: p.index, boxes, rotor }
  return p.hulls
}
// Deck-mounted volumes are local to the rotating frame; the tracks stay fixed.
const machinery = [
  [-5.1, 4.06, -6.12, 5.1, 5.14, 8, 'Deck'],
  [-6.5, 4.25, 7.07, 6.5, 5.28, 12.68, 'Deck'],
  [-5.44, 5.19, -6.44, -3.4, 7.69, -3.76, 'Cab'],
]
for (const side of sides) {
  machinery.push([side * 4.16 - 2.21, 5.23, 7.25, side * 4.16 + 2.21, 11.31, 12.43, 'Counterweight'])
  machinery.push([side * 3.685 - 1.03, 5.15, -1.38, side * 3.685 + 1.03, 7.18, 5.65, 'Engine housing'])
}
function yields(s, o) {
  if (!s.project.failed?.drop || o[6] !== 'Windsock mast') return false
  // A light marker pole folds under a falling load and cannot support it.
  const d = s.project.failed
  d.bent ??= {}
  d.bent[Math.round((o[0] + o[3]) / 2)] ??= s.incidentTime
  return true
}
function structure(s, a, b, r, boom = false) {
  const p = s.project
  const { boxes, rotor } = structures(s)
  if (p.wind) {
    const z = -p.setback,
      y = p.hub
    if (!boom && min(a.y, b.y) - r < 11.35 && max(a.y, b.y) + r > 4) {
      const co = cos(s.slew),
        si = sin(s.slew)
      const local = (q) => at(q.x * co - q.z * si, q.y, q.z * co + q.x * si)
      const u = local(a),
        v = local(b)
      for (const part of machinery) if (segmentBox(u, v, r, part)) return part[6]
    }
    if (touches(a, b, at(-10, y, z - 0.3), at(-10, y, z + 0.65), r + 3.06)) return 'Hub'
    if (
      min(a.x, b.x) < -6 + r &&
      max(a.x, b.x) > -14 - r &&
      min(a.z, b.z) < z - 3 + r &&
      max(a.z, b.z) > z - 11 - r
    )
      for (let i = 0; i < 6; i++) {
        if (touches(a, b, at(-10, (y * i) / 6, z - 7), at(-10, (y * (i + 1)) / 6, z - 7), r + 3.61 - 0.3 * i))
          return 'Tower'
      }
    if (min(a.x, b.x) < -6 + r && max(a.z, b.z) > z - 3 - r && min(a.z, b.z) < z + 5 + r)
      for (const seg of rotor) if (touches(a, b, seg[0], seg[1], r + seg[2])) return 'Rotor'
  }
  for (const o of boxes) {
    if (min(a.y, b.y) - r > o[4] || max(a.y, b.y) + r < o[1]) continue
    if (boom && o[6] === 'Carrier') continue
    if (segmentBox(a, b, r, o) && !yields(s, o)) return o[6]
  }
  return ''
}
export function rigContact(s) {
  const p = s.project,
    h = s.head,
    b = s.hook
  const theta = rigAngle(s),
    co = cos(theta),
    si = sin(theta)
  const seated = p.wind && p.seat > 0
  const shift = seated ? 1.15 * p.seat * p.seat * (3 - 2 * p.seat) : 0
  const height = seated && p.secured ? max(b.y, s.goal.y + p.rigHeight) : b.y
  const pt = (x, y, z = 0) => at(b.x - shift + co * x + si * z, height + y, b.z - si * x + co * z)
  const base = at(-2.5 * sin(s.slew), 5.5, -2.5 * cos(s.slew))
  const hit = (u, v, r, boom = false) => {
    const item = structure(s, u, v, r, boom)
    if (item) p.struck = item
    return item
  }
  p.struck = ''
  if (p.wind && hit(base, h, 1.64, true)) return 'Boom strike'
  if (hit(h, b, 0.095)) return 'Rope strike'
  if (hit(b, pt(0, -0.68), 0.32)) return 'Hook strike'
  if (!p.wind) {
    if (hit(pt(-2.65, -1.88), pt(2.65, -1.88), 0.224)) return 'Spreader strike'
    for (const i of sides) {
      const eye = pt(2.53 * i, -1.6)
      if (hit(b, eye, 0.069) || hit(eye, pt(2.53 * i, -2.21), 0.123)) return 'Spreader strike'
      if (s.loaded && hit(eye, pt(2.53 * i, -4.12), 0.054)) return 'Sling strike'
    }
    return ''
  }
  const intercepted = bladeRigContact(s)
  if (intercepted) {
    p.struck = 'Blade'
    return intercepted
  }
  const fit = s.phase === 1 ? padFit(s) : p.grip
  const open = 0.54 * (1 - p.clamp)
  for (const i of sides) {
    if (hit(pt(-6.99, -3.35, i * 1.2), pt(6.99, -3.35, i * 1.2), 0.61)) return 'Yoke strike'
    if (hit(pt(-6.94, -3.84, i * 0.46), pt(6.94, -3.84, i * 0.46), 0.56)) return 'Yoke strike'
    const end = padStation * i
    if (hit(pt(end, -4.11, -1.8), pt(end, -4.11, 1.8), 0.82)) return 'Yoke strike'
    for (const side of sides) {
      if (hit(pt(0.1 * i, -0.64), pt(end, -2.91, 0.83 * side), 0.065)) return 'Bridle strike'
      const heel = pt(end, -4.43 - 3.37 * cos(open), side * (2 + 3.37 * sin(open)))
      const j = jawPose(s, i, side, fit)
      const pad = pt(end, j.dy, j.dz)
      const pivot = pt(end, -4.43, 2 * side)
      if (hit(pivot, heel, 0.81) || touches(base, h, pivot, heel, 2.44)) return 'Jaw strike'
      for (const edge of sides) {
        const dy = edge * 0.54 * cos(j.angle + j.tilt),
          dz = edge * 0.54 * sin(j.angle + j.tilt)
        if (
          hit(pt(end - 0.75, j.dy + dy, j.dz + dz), pt(end + 0.75, j.dy + dy, j.dz + dz), 0.23) ||
          hit(
            pt(end + 0.65 * edge, -4.43, 2 * side),
            pt(end + 0.65 * edge, heel.y - height, side * (2 + 3.37 * sin(open))),
            0.46,
          )
        )
          return 'Jaw strike'
      }
      if (hit(heel, pad, 0.39) || hit(pt(end - 0.73, j.dy, j.dz), pt(end + 0.73, j.dy, j.dz), 0.56))
        return 'Pad strike'
    }
  }
  return ''
}
export function bladeContact(s, q) {
  const p = s.project,
    c = cos(p.yaw),
    t = sin(p.yaw),
    a = cos(p.list || 0),
    l = sin(p.list || 0)
  const base = at(-2.5 * sin(s.slew), 5.5, -2.5 * cos(s.slew))
  // Match the pre-bend and aerofoil twist used in the rendered blade. A
  // bundle of smaller swept sections after the flange narrows when pitched.
  const cr = cos(p.roll),
    sr = sin(p.roll)
  function station(f, edge) {
    const along = f * p.length - p.offset,
      round = sat((f - 0.038) * 6.8)
    const half = 1.59 * (1 - round) + round * (0.06 + 2.22 * (1 - f) ** 0.62)
    const chord = half * (edge - 0.27) * round
    const twist = 0.25 * (1 - f) - 0.074 + p.roll
    const dy = chord * cos(twist) + 0.74 * f * f * cr - 1.52 * f ** 3 * sr
    const dz = chord * sin(twist) + 0.74 * f * f * sr + 1.52 * f ** 3 * cr
    const x = a * along - l * dy
    return at(q.x + c * x + t * dz, q.y + l * along + a * dy, q.z - t * x + c * dz)
  }
  let floor
  function check(v, w, r) {
    if (q.y < 4.8 && !p.failed?.drop && (floor ??= bladeFloor(p)) > q.y + 0.0001)
      return 'Blade ground contact'
    const hit = structure(s, v, w, r)
    if (hit) return hit + ' strike'
    if (touches(base, s.head, v, w, r + 1.46)) return 'Blade against boom'
    return ''
  }
  const root = check(station(1.49 / p.length, 0), station(0.073, 0), 1.66)
  if (root) return root
  for (const edge of [-0.72, 0, 0.72]) {
    let v = station(0.073, edge)
    for (let i = 1; i <= 9; i++) {
      const f = 0.073 + (0.927 * i) / 9,
        w = station(f, edge)
      const r =
        i === 1 ? (edge === 0 ? 1.28 : 0.624) : 0.042 + (edge === 0 ? 0.83 : 0.68) * (1 - f + 0.103) ** 0.62
      const hit = check(v, w, r)
      if (hit) return hit
      v = w
    }
  }
  return ''
}
// Test the footprint at the current heading, including corners and both ends.
export function steelHit(s, q) {
  const p = s.project,
    co = cos(p.yaw),
    si = sin(p.yaw)
  const boxes = structures(s).boxes
  for (const o of boxes) {
    if (q.y >= o[4] + 0.4499 || q.y + 0.53 <= o[1]) continue
    const dx = q.x - (o[0] + o[3]) * 0.5,
      dz = q.z - (o[2] + o[5]) * 0.5,
      x = dx * o[8] - dz * o[9],
      z = dz * o[8] + dx * o[9],
      c = co * o[8] + si * o[9],
      t = si * o[8] - co * o[9],
      a = (o[3] - o[0]) * 0.5,
      b = (o[5] - o[2]) * 0.5
    if (
      abs(x) < a + 3.86 * abs(c) + 0.312 * abs(t) &&
      abs(z) < b + 3.86 * abs(t) + 0.312 * abs(c) &&
      abs(x * c - z * t) < 3.86 + a * abs(c) + b * abs(t) &&
      abs(x * t + z * c) < 0.312 + a * abs(t) + b * abs(c) &&
      !yields(s, o)
    )
      return o
  }
  return null
}
