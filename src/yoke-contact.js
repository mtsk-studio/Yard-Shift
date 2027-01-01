// Colliders in the fixed blade's own frame. Only the loose and the fully
// installed blade are independent of the beam. During the lift the two
// pressure faces travel with the clamped section.
import { Matrix3, Vector3 } from 'three'
import { OBB } from 'three/addons/math/OBB.js'
import { bladeSection, padStation, rigAngle, padFit } from './blade-grip.js'
const { sin, cos, max, min, abs } = Math
const sides = [-1, 1]
const cache = new WeakMap()
const body = new OBB()
const mat = new Matrix3()
const clamp = (t) => max(0, min(1, t))

// Shared by the rendered jaw, hydraulic rod, contact pad and solver.
export function jawPose(s, a, side, fit) {
  const p = s.project,
    c = p.clamp
  const contact = fit && !p.failed ? min(1, (a < 0 ? fit.left : fit.right) * 3) * (1 - p.seat) : 0
  const transverse = contact ? fit.across - a * padStation * sin(fit.angle) : 0
  const t = clamp((p.offset + a * padStation + (contact ? fit.along : 0)) / p.length)
  const theta = 0.25 * (1 - t) - 0.074 + p.roll
  const face = (0.06 + 2.22 * (1 - t) ** 0.62) * (0.066 + 0.16 * side) + 1.52 * t ** 3
  const angle = -side * 0.54 * (1 - c)
  const y =
    -3.37 -
    c * ((face + 0.1 * side) * sin(theta) - 0.74 * t * t * cos(p.roll)) -
    (contact ? fit.up * c * contact : 0)
  const z = -side * (0.67 * (1 - c) + (2 - (side * face + 0.113) * cos(theta)) * c) - transverse * c * contact
  return {
    angle,
    y,
    z,
    tilt: theta * c,
    contact,
    dy: -4.43 + y * cos(angle) - z * sin(angle),
    dz: side * 2 + y * sin(angle) + z * cos(angle),
  }
}

// 84 longitudinal slices match the mesh. Split each elliptical section
// into seven chord bands to preserve the narrow edges at a rolled pickup.
function shell(p) {
  const old = cache.get(p)
  if (old) return old
  const bands = []
  for (let i = 0; i < 84; i++) {
    const strip = []
    for (let j = 0; j < 14; j += 2) {
      let y0 = Infinity,
        z0 = Infinity,
        y1 = -Infinity,
        z1 = -Infinity
      for (let k = i; k <= i + 1; k++)
        for (let n = j; n <= j + 2; n++)
          for (const side of sides) {
            const a = (n * Math.PI) / 14
            const [y, z] = bladeSection(k / 84, cos(a), side * sin(a))
            y0 = min(y0, y)
            y1 = max(y1, y)
            z0 = min(z0, z)
            z1 = max(z1, z)
          }
      strip.push(
        new OBB(
          new Vector3(((i + 0.5) * p.length) / 84, (y0 + y1) / 2, (z0 + z1) / 2),
          new Vector3(p.length / 168, (y1 - y0) / 2, (z1 - z0) / 2),
        ),
      )
    }
    bands.push(strip)
  }
  cache.set(p, bands)
  return bands
}

export function bladeRigContact(s) {
  const p = s.project
  if (!p.wind || (s.phase !== 1 && s.phase !== 7)) return ''
  const onStand = s.phase === 1
  const yaw = onStand ? p.startYaw : 0,
    roll = onStand ? p.startRoll : 0
  const origin = onStand ? s.source : s.goal
  const b = s.hook
  const dx = b.x - origin.x - (onStand ? 0 : 1.15),
    dz = b.z - origin.z
  const along = dx * cos(yaw) - dz * sin(yaw) + p.offset
  const cross = dx * sin(yaw) + dz * cos(yaw)
  const up = onStand ? b.y - origin.y : max(p.rigHeight, b.y - origin.y)
  if (up > 12 || up < -0.7 || along < -9 || along > p.length + 9 || abs(cross) > 12) return ''
  const angle = rigAngle(s) - yaw
  const c = cos(angle),
    t = sin(angle),
    cr = cos(roll),
    sr = sin(roll)
  const skin = shell(p)
  const fit = onStand ? padFit(s) : null
  const test = (x, y, z, w, h, d, rot = 0, face = false) => {
    const cy = up + y,
      cz = cross - t * x + c * z
    const cx = along + c * x + t * z
    const a = cos(rot),
      l = sin(rot)
    const radius = (abs(c) * w + abs(t) * (abs(l) * h + abs(a) * d)) * 0.5
    if (cx + radius < 0 || cx - radius > p.length) return false
    body.halfSize.set(w / 2, h / 2, d / 2)
    mat.set(c, t * l, t * a, 0, a, -l, -t, c * l, c * a)
    if (onStand && cy < 0.62) {
      body.center.set(cx, cy + origin.y, cz)
      body.rotation.copy(mat)
      // The blue transport blocks and their inclined steel stops.
      for (const q of (p.saddles ??= saddleShapes(p))) if (body.intersectsOBB(q)) return true
    }
    if (face) return false
    body.center.set(cx, cr * cy + sr * cz, cr * cz - sr * cy)
    if (abs(body.center.z) > 2.1 + 0.5 * (w + h + d) || abs(body.center.y) > 2.85 + 0.5 * (h + d))
      return false
    body.rotation.set(1, 0, 0, 0, cr, sr, 0, -sr, cr).multiply(mat)
    const lo = max(0, Math.floor(((cx - radius) * 84) / p.length))
    const hi = min(83, Math.floor(((cx + radius) * 84) / p.length))
    for (let i = lo; i <= hi; i++) for (const band of skin[i]) if (body.intersectsOBB(band)) return true
    return false
  }
  if (test(0, -3.35, 0, 14.16, 1.42, 2.78)) return 'Yoke strike'
  for (const a of sides) {
    const x = a * padStation
    if (test(x, -4.13, 0, 2.01, 0.82, 4.4)) return 'Yoke strike'
    for (const side of sides) {
      const j = jawPose(s, a, side, fit)
      const row = (y, z, w, h, d) =>
        test(
          x,
          -4.43 + y * cos(j.angle) - z * sin(j.angle),
          2 * side + z * cos(j.angle) + y * sin(j.angle),
          w,
          h,
          d,
          j.angle,
        )
      if (
        row(-1.88, 0, 1.39, 3.91, 0.46) ||
        row(-3.36, 0, 1.57, 1.12, 0.72) ||
        row(-1.35, 0.33 * side, 0.25, 2.6, 0.25)
      )
        return 'Jaw strike'
      // Contact compliance is local to an engaged pair. A closed, empty
      // clamp or one that missed the blade still has solid pads.
      const seating = onStand && p.held && j.contact > 0
      if (test(x, j.dy, j.dz, 1.74, 1.23, 0.27, j.angle + j.tilt, seating)) return 'Pad strike'
    }
  }
  return ''
}
function saddleShapes(p) {
  const boxes = []
  for (const s of sides) {
    const x = s < 0 ? 3.9 : p.length * 0.65,
      h = s < 0 ? 1.15 : 1.05
    boxes.push(new OBB(new Vector3(x, h / 2, 0), new Vector3(0.765, h / 2, 2.315)))
    for (const sign of sides) {
      const a = sign * 0.47
      boxes.push(
        new OBB(
          new Vector3(x, h + 0.58, sign * 1.36),
          new Vector3(0.755, 0.675, 0.14),
          new Matrix3().set(1, 0, 0, 0, cos(a), -sin(a), 0, sin(a), cos(a)),
        ),
      )
    }
  }
  return boxes
}
