// Single source of joint locations for the visual rig and contact sensors.
// The two-segment excavator retains manual crowd offset through coordinated boom movement.
export const turn = ([x, y, z], angle) => {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  return [c * x + s * z, y, -s * x + c * z]
}
const add = (a, b) => a.map((v, i) => v + b[i])
export const pitch = ([x, y, z], angle) => {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  return [x, c * y - s * z, s * y + c * z]
}

import { chutePose } from './mix.js'
export function attachment(m, s) {
  if (m.kind === 'mixer') return chutePose(s)
  const lift = s.lift || 0,
    curl = s.curl || 0,
    steer = s.steer || 0
  if (m.kind === 'tipper') {
    const h = { granite: 1.32, terra: 1.7, quarry: 2.07 }[m.id],
      depth = { granite: 5.1, terra: 6.05, quarry: 6.25 }[m.id]
    const hinge = [0, h, m.length * 0.5 - 0.48],
      a = lift * 0.95
    return { hinge, depth, a, tip: add(hinge, pitch([0, 0.16, 0.45], a)) }
  }
  if (m.kind === 'loader') {
    const compact = m.id !== 'forge',
      scale = m.id === 'bobtail' ? 1.1 : 1
    const start = compact ? [0, 1.58 * scale, 0.77 * scale] : [0, 1.52, -0.35]
    const delta = compact ? [0, -1.38 * scale, -1.98 * scale] : [0, -1.17, -2.22]
    const a = lift * (compact ? 1.21 : 1.32),
      end = add(start, pitch(delta, a))
    const lip = compact ? [0, -0.19 * scale, -0.6 * scale] : [0, -0.34, -1.05]
    const b =
      -curl * Math.min(1.01, Math.asin(Math.min(1, (end[1] + lip[1]) / -lip[2]))) + 0.09 * lift * (1 - curl)
    const yaw = compact ? 0 : steer * 0.76
    return { start, delta, end, lip, a, b, yaw, tip: turn(add(end, pitch(lip, b)), yaw) }
  }
  if (m.kind === 'excavator') {
    const scale = m.id === 'cobalt' ? 0.87 : 1,
      yaw = s.slew || 0
    const offset = m.id === 'cobalt' ? 1.56 : 1.44
    const start = [0.32, offset, -0.59],
      a = 0.44 + lift * 0.72,
      b = -1.36 + lift * 0.57 + (s.stick || 0) * ((s.stick || 0) < 0 ? 0.5 - 0.15 * lift : 0.67)
    const arm = 4.55 * scale,
      stick = (offset + Math.sin(0.44) * arm - 0.78 * scale) / Math.sin(1.36)
    const elbow = add(start, pitch([0, 0, -arm], a)),
      end = add(elbow, pitch([0, 0, -stick], b))
    const lip = [0, -0.77 * scale, 0.71 * scale]
    // Bucket cylinder acts independently, including when the teeth are grounded.
    const c = -0.45 + 2.16 * curl + 0.18 * (b + 1.36)
    const heel = turn(add(end, pitch([0, -0.77 * scale, 0], c)), yaw)
    return { start, arm, stick, elbow, end, lip, a, b, c, yaw, heel, tip: turn(add(end, pitch(lip, c)), yaw) }
  }
  if (m.kind === 'dozer') {
    const start = [0, 0.79, -0.01],
      delta = [0, -0.77, -3.18],
      a = lift * 0.411,
      b = curl * 0.26
    // Rotate the fixed-length push arms about the trunnions. Pitch the
    // blade about the push pins, not about its cutting edge.
    const lug = [0, 0.296, 0.392]
    const pin = add(start, pitch(add(delta, lug), a))
    const end = add(
      pin,
      pitch(lug, b).map((v) => -v),
    )
    return { start, delta, end, a, b, tip: end }
  }
  const yaw = steer * 0.78
  return { yaw, tip: turn([0, 0, -1.54], yaw) }
}

// Solve two rigid links in their working plane. No elastic mesh scaling
// on the steel links. The bell crank drives the pin at their intersection.
function jointPoint(a, b, l1, l2, side) {
  const dy = b[1] - a[1],
    dz = b[2] - a[2],
    len = Math.hypot(dy, dz) || 1
  const t = (l1 * l1 - l2 * l2 + len * len) / (2 * len),
    h = Math.sqrt(Math.max(0, l1 * l1 - t * t)) * side
  return [a[0], a[1] + (dy * t - dz * h) / len, a[2] + (dz * t + dy * h) / len]
}

// Locate the idler pivot from the bucket pin, including the compact loader offsets.
export function wristDimensions(f, ex) {
  return ex
    ? { fixed: [0, 0.023, -f.stick + 0.587], anchor: [0, 0.191, -0.129], l1: 0.41, l2: 0.476 }
    : { fixed: [0, f.delta[1] + 0.413, f.delta[2] + 0.528], anchor: [0, 0.297, 0.192], l1: 0.51, l2: 0.565 }
}
export function wristPoints(f, ex) {
  const { fixed, anchor, l1, l2 } = wristDimensions(f, ex)
  const a = add(ex ? f.elbow : f.start, pitch(fixed, ex ? f.b : f.a))
  const b = add(f.end, pitch(anchor, ex ? f.c : f.b))
  return { a, b, meet: jointPoint(a, b, l1, l2, 1) }
}
