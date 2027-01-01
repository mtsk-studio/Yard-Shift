// Contact geometry shares the articulation points used for rendering.
import { alpineContact } from './alpine-ground.js'
import { attachment, turn, pitch, wristPoints } from './heavy-kinematics.js'
import { accessPose, padPosition, padMount } from './access.js'
import { testShape } from './contact.js'
const { sin, cos, abs, max, min, hypot } = Math
export function point(s, p) {
  const [x, y, z] = p,
    c = cos(s.yaw),
    a = sin(s.yaw)
  return { x: s.x + x * c + z * a, y, z: s.z + z * c - x * a }
}
export function shape(s, p, w, d, h, yaw, label) {
  if (!testShape(s, p, w, d, yaw, p.y - h * 0.5, h)) return false
  s.contact.part = label
  return true
}
// Orient each slice along the link. Subdivide only the vertical span,
// so a horizontal reach cannot tunnel between sparse sample points.
function segment(s, a, b, width, thickness, label) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    dy = b.y - a.y,
    d = hypot(dx, dz)
  // Broad phase rejects clear links without running an SAT per slice.
  const margin = width + thickness,
    lo = Math.min(a.y, b.y) - thickness
  const bounds = s.world.bounds
  if (max(abs(a.x), abs(b.x)) + margin < bounds.x && max(abs(a.z), abs(b.z)) + margin < bounds.z) {
    const cx = (a.x + b.x) * 0.5,
      cz = (a.z + b.z) * 0.5,
      rx = abs(dx) * 0.5 + margin,
      rz = abs(dz) * 0.5 + margin
    let near = false
    for (const o of s.solids) {
      if ((o.h ?? 9) < lo) continue
      const r = o.yaw ? (o.w + o.d) * 0.5 : 0
      if (abs(o.x - cx) < rx + (r || o.w * 0.5) && abs(o.z - cz) < rz + (r || o.d * 0.5)) {
        near = true
        break
      }
    }
    if (!near) return false
  }
  const yaw = Math.atan2(dx, dz)
  const n = max(1, Math.ceil(abs(dy) / max(0.19, thickness * 0.85)))
  for (let j = 0; j < n; j++) {
    const t = (j + 0.5) / n
    if (
      shape(
        s,
        { x: a.x + t * dx, z: a.z + t * dz, y: a.y + t * dy },
        width,
        d / n + thickness * 0.41,
        abs(dy) / n + thickness,
        yaw,
        label,
      )
    )
      return true
  }
  return false
}
export function fltContact(s) {
  const m = s.m,
    q = s.physical,
    f = s.fork,
    yaw = f.yaw,
    ca = cos(yaw),
    sa = sin(yaw),
    a = s.tilt
  const at = (x, d, y) => ({ x: f.x + x * ca - d * sa, y, z: f.z - x * sa - d * ca })
  const base = f.y - 0.6 * sin(a)
  for (const side of [-1, 1]) {
    const x = side * s.forkSpacing * 0.5
    if (
      segment(
        s,
        at(x, -0.594, base - 0.023),
        at(x, 0.544, base + 1.138 * sin(a) - 0.023),
        0.109,
        0.046,
        side < 0 ? 'Left tine' : 'Right tine',
      )
    )
      return true
  }
  if (m.variant !== 'jack') {
    if (
      shape(
        s,
        at(0, -0.661 - q.backrest * 0.5 * sin(a), base + q.backrest * 0.5),
        q.mast,
        0.127 + 0.5 * abs(sin(a)),
        q.backrest,
        yaw,
        'Load backrest',
      )
    )
      return true
    if (m.id === 'flt-orion') {
      if (
        segment(
          s,
          point(s, [0.086, 1.716, 1.63]),
          at(0.086, -0.6 - 0.366 * cos(a) - 0.975 * sin(a), base + 0.975 * cos(a) - 0.366 * sin(a)),
          0.47,
          0.48,
          'Telehandler boom',
        )
      )
        return true
    } else {
      const top = max(2.08, base + q.backrest)
      const d = -0.84 + s.reach
      for (const k of [-1, 1]) {
        const x = k * q.mast * 0.38 - s.sideShift
        if (
          segment(
            s,
            at(x, d + (base - 0.18) * sin(a), 0.18),
            at(x, d + (base - top) * sin(a), top),
            0.112,
            0.126,
            'Mast upright',
          )
        )
          return true
      }
    }
  }
  if (['flt-vector', 'flt-scout', 'flt-extend'].includes(m.id))
    for (const k of [-1, 1]) {
      if (
        shape(
          s,
          point(s, [k * (m.width * 0.5 - 0.107), 0.115, -(m.heel + s.balance.front + 0.46) * 0.5]),
          0.188,
          max(0.23, s.balance.front + 0.46 - m.heel),
          0.23,
          s.yaw,
          'Straddle leg',
        )
      )
        return true
    }
  if (
    m.variant === 'artic' &&
    shape(
      s,
      point(s, turn([0, 0.47, -m.length * 0.322], s.joint)),
      m.width * 0.92,
      m.length * 0.31,
      0.85,
      yaw,
      'Articulated nose',
    )
  )
    return true
  if (
    m.variant === 'picker' &&
    shape(
      s,
      point(s, [0, 1.42 + s.height, 0.055 + (s.height - 0.32) * sin(s.tilt)]),
      m.width * 0.76,
      1.32,
      1.91,
      s.yaw,
      'Rising station',
    )
  )
    return true
  return false
}
export function accessContact(s, legsOnly = false) {
  const m = s.m,
    p = accessPose(m, s),
    y = s.yaw + s.slew
  if (m.legs) {
    const t = s.leg
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const xyz = padPosition(m, a, b, t)
        xyz[1] += 0.22
        const end = point(s, xyz)
        if (
          shape(s, end, 0.32, 0.32, 0.44, s.yaw, 'Jack pad') ||
          segment(s, point(s, padMount(m, a, b)), end, 0.13, 0.13, 'Outrigger')
        )
          return true
      }
  }
  if (legsOnly) return false
  if (m.style === 'trailer' && shape(s, point(s, [0, 0.48, 2.28]), 0.42, 1.92, 0.26, s.yaw, 'Drawbar'))
    return true
  if (m.style === 'truck' && shape(s, point(s, [0, 1.9, 2.38]), 2.54, 2.22, 2.3, s.yaw, 'Road cab'))
    return true
  const c = point(s, p.tip)
  const w = m.scissor ? m.width * 0.952 : m.boom ? 1.51 : 0.782,
    d = m.scissor ? m.length * 0.91 : m.boom ? 1.09 : 0.862
  if (shape(s, { ...c, y: c.y + 0.539 }, w, d, 1.34, y, 'Platform rail')) return true
  if (m.scissor && shape(s, point(s, [0, c.y + 0.463, 0]), m.width, d, 1.33, y, 'Fixed deck')) return true
  if (!m.boom) {
    if (m.scissor)
      return shape(
        s,
        point(s, [0, c.y * 0.5, 0]),
        m.width * 0.74,
        m.length * 0.83,
        c.y,
        s.yaw,
        'Scissor pack',
      )
    return shape(s, point(s, [0, c.y * 0.5 + 0.76, 0.43]), 0.76, 0.44, c.y + 1.38, s.yaw, 'Mast')
  }
  const base = point(s, p.base),
    hinge = point(s, p.joint),
    end = point(s, p.end)
  return (
    (p.first &&
      (segment(s, base, point(s, p.riser), 0.4, 0.35, 'Lower boom') ||
        segment(s, point(s, p.riser), hinge, 0.595, 0.22, 'Elbow'))) ||
    segment(s, hinge, end, 0.4, 0.36, 'Telescopic section') ||
    segment(s, end, c, 0.15, 0.15, 'Jib')
  )
}
export function workContact(s) {
  const m = s.m,
    q = s.physical
  const a = attachment(m, s)
  const yaw = s.yaw + (a.yaw || 0)
  const place = (p) => point(s, turn(p, a.yaw || 0))
  if (m.kind === 'tipper') {
    const [x, y, z] = a.hinge
    const bed = (u, v) => {
      const [dx, dy, dz] = pitch([0, v, -u], a.a)
      return point(s, [x + dx, y + dy, z + dz])
    }
    const depth = a.depth,
      h = m.id === 'quarry' ? 2.21 : m.id === 'terra' ? 1.88 : 1.54
    for (let i = 0; i < 4; i++) {
      const l = depth * 0.25
      if (
        shape(
          s,
          bed((i + 0.5) * l, h * 0.5),
          q.tool,
          l * cos(a.a) + h * sin(a.a),
          h * cos(a.a) + l * sin(a.a),
          yaw,
          'Tipper body',
        )
      )
        return true
    }
    return false
  }
  if (m.kind === 'loader' || m.kind === 'excavator') {
    const dig = m.kind === 'excavator'
    const base = place(a.start),
      end = place(a.end)
    const wrists = wristPoints(a, dig)
    const knuckle = place(wrists.meet)
    if (
      shape(s, knuckle, dig ? 0.55 : 0.37, 0.18, 0.18, yaw, 'Bucket linkage') ||
      segment(s, place(wrists.a), knuckle, 0.46, 0.14, 'Bucket idler') ||
      segment(s, place(wrists.b), knuckle, 0.24, 0.14, 'Bucket link')
    )
      return true
    if (dig) {
      const elbow = place(a.elbow)
      if (
        segment(s, base, elbow, 0.52, 0.55, 'Excavator boom') ||
        segment(s, elbow, end, 0.41, 0.39, 'Dipper arm')
      )
        return true
    } else
      for (const sign of [-1, 1]) {
        const offset = sign * m.width * 0.347
        const start = place([offset, ...a.start.slice(1)]),
          finish = place([offset, ...a.end.slice(1)])
        if (segment(s, start, finish, 0.162, 0.223, 'Loader arm')) return true
      }
    if (dig) {
      const heel = point(s, a.heel)
      const width = s.m.id === 'cobalt' ? 0.932 : 1.087
      return (
        segment(s, end, heel, width, 0.172, 'Bucket back') ||
        segment(s, heel, s.tool, width, 0.105, 'Bucket cutting edge') ||
        segment(s, end, s.tool, width, 0.095, 'Bucket side plates')
      )
    }
    return segment(s, end, s.tool, q.tool, 0.142, 'Bucket shell')
  }
  if (m.kind === 'roller')
    return shape(
      s,
      point(
        s,
        a.tip.map((v, i) => (i === 1 ? 0.75 : v)),
      ),
      q.tool,
      1.58,
      1.49,
      yaw,
      'Roller drum',
    )
  if (m.kind === 'dozer')
    return shape(s, { ...s.tool, y: s.tool.y + 0.58 }, q.tool, 0.6 + 0.28 * s.curl, 1.17, yaw, 'Blade')
  return false
}
export function upperContact(s, head) {
  const m = s.m,
    q = s.physical,
    y = s.slew
  if (m.rig === 'air') {
    if (alpineContact(s, head)) return true
    const theta = s.heading || 0,
      dx = sin(theta),
      dz = cos(theta)
    const at = (y, z, x = 0) => {
      const u = x * cos(s.bank) - y * sin(s.bank),
        h = x * sin(s.bank) + y * cos(s.bank),
        v = h * sin(s.airPitch) + z * cos(s.airPitch)
      return {
        x: head.x + u * dz + v * dx,
        y: head.y + h * cos(s.airPitch) - z * sin(s.airPitch),
        z: head.z + v * dz - u * dx,
      }
    }
    const rotor = at(3.38, 0)
    // Intersect the tilted swept plane at the obstacle, including upward
    // coning towards the tips. A high blade clears a mast on the high side.
    const nx = -sin(s.bank) * dz + cos(s.bank) * sin(s.airPitch) * dx
    const nz = sin(s.bank) * dx + cos(s.bank) * sin(s.airPitch) * dz
    const ny = cos(s.bank) * cos(s.airPitch)
    for (const o of s.solids) {
      if (o.h < rotor.y - 5.2 || (o.bottom || 0) > rotor.y + 5.4) continue
      const x = o.x - rotor.x,
        z = o.z - rotor.z
      const a = max(0, abs(x) - o.w / 2),
        b = max(0, abs(z) - o.d / 2)
      if (a * a + b * b > 121) continue
      const high = rotor.y - (nx * x + nz * z) / ny
      const span = ((abs(nx) * o.w + abs(nz) * o.d) * 0.5) / ny
      if (
        o.h < high - span - 0.105 + max(0, hypot(a, b) - 1.34) * 0.033 ||
        (o.bottom || 0) > high + span + 0.49
      )
        continue
      s.contact = { part: 'Rotor disc', object: o, p: rotor }
      return true
    }
    return (
      shape(s, at(0.96, -1.99), 3.21, 9.1, 3.67, theta, 'Fuselage') ||
      shape(s, at(-1.46, -4.9), 0.63, 0.67, 0.68, theta, 'Nose wheel') ||
      shape(s, at(-0.76, 1.04, -2.61), 0.6, 1.03, 2.3, theta, 'Landing gear') ||
      shape(s, at(-0.76, 1.04, 2.61), 0.6, 1.03, 2.3, theta, 'Landing gear') ||
      shape(s, at(2.1, 11.56), 4.66, 0.92, 0.28, theta, 'Tailplane') ||
      shape(s, at(3.45, 13.5, 0.846), 0.57, 3.99, 4.09, theta, 'Tail rotor') ||
      segment(s, at(1.27, 2.45), at(1.94, 13.58), 1.03, 1.04, 'Tail boom')
    )
  }
  if (m.kind === 'gantry') {
    for (const sign of m.rig === 'tandem' ? [-1, 1] : [0]) {
      const axis = { x: head.x, y: m.pivot + 0.39, z: head.z + sign * 2.81 }
      if (shape(s, axis, 1.84, 1.63, 1.16, 0, 'Hoist trolley')) return true
    }
    return false
  }
  const root = { x: 0, z: 0, y: m.pivot }
  const back = { x: q.counter * sin(y), z: q.counter * cos(y), y: m.pivot }
  const end = m.kind === 'tower' ? { x: -sin(y) * m.maxExt, z: -cos(y) * m.maxExt, y: m.pivot } : head
  return (
    segment(s, root, end, q.chord, q.chord * 0.75, 'Boom') ||
    segment(s, root, back, m.kind === 'tower' ? 1.2 : min(m.width * 0.44, 2.65), 1.17, 'Counterweight')
  )
}
