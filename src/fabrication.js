import * as T from 'three'
import { formed, label, tube, torus } from './formed.js'
import { ink, steel, chrome, light, gold, black, orange, group, sides } from './kit.js'
const { min, cos, sin, PI } = Math
export const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t)
export const add = (p, x, y, z) => [p[0] + x, p[1] + y, p[2] + z]
// A folded pressing around rounded horizontal stations. Each ring can have
// its own setback, crown and end radius. Half widths in the profile.
export function press(parent, name, c, x, y, z, w, h, d, r = 0.1, slope = 0.055) {
  const radius = min(r, w * 0.43, d * 0.43)
  const ring = (height, sx, sz, dz) => {
    const loop = []
    const R = min(sx * 0.92, sz * 0.92, radius)
    for (let j = 0; j < 4; j++)
      for (let i = 0; i <= 4; i++) {
        const a = (j + i / 4) * PI * 0.5
        loop.push([
          x + (j === 0 || j === 3 ? sx - R : R - sx) + R * cos(a),
          y + height,
          z + dz + (j < 2 ? sz - R : R - sz) + R * sin(a),
        ])
      }
    return loop
  }
  return formed(parent, name, c, [
    ring(-h * 0.5, w * 0.462, d * 0.456, 0),
    ring(-h * 0.372, w * 0.5, d * 0.5, 0),
    ring(h * 0.32, w * 0.5, d * 0.5, 0),
    ring(h * 0.5, w * (0.5 - slope), d * (0.5 - slope), -d * slope * 0.42),
  ])
}
export function wrap(parent, name, c, axis, length, w, h, bevel) {
  const u = w * 0.5,
    v = h * 0.5,
    b = min(bevel, u * 0.82, v * 0.82)
  const ring = (z) =>
    [
      [u - b, v],
      [-u + b, v],
      [-u, v - b],
      [-u, -v + b],
      [-u + b, -v],
      [u - b, -v],
      [u, -v + b],
      [u, v - b],
    ].map(([x, y]) => (axis === 'x' ? [z, y, x] : [x, y, z]))
  return formed(parent, name, c, [ring(-length / 2), ring(length / 2)])
}
export function radiator(k, g, x, y, z, h, d, side, n = 7) {
  k.box(g, ink, x, y, z, 0.016, h, d)
  for (let i = 0; i < n; i++)
    k.box(
      g,
      steel,
      x + 0.014 * side,
      y + ((i - (n - 1) / 2) * h) / (n + 0.75),
      z,
      0.025,
      h / (n * 2.68),
      d * 0.93,
      0,
      0,
      side * 0.38,
    )
  for (const a of sides)
    for (const b of sides)
      k.cyl(g, chrome, x + 0.011 * side, y + a * h * 0.45, z + b * d * 0.48, 0.009, 0.021, 'x')
}
export function hazard(k, g, x, y, z, w, h, yaw = 0, N = 8) {
  const face = group(g, 'Reflective chevrons', x, y, z)
  face.rotation.y = yaw
  k.box(face, gold, 0, 0, 0, w, h, 0.012)
  const gap = w / N
  for (let j = 1; j < N; j += 2)
    k.box(face, ink, (j - N / 2) * gap, 0, 0.007, gap * 0.88, h * 0.96, 0.006, 0, 0, 0.36)
  return face
}
export function pin(k, g, x, y, z, r, d, c = steel) {
  k.cyl(g, c, x, y, z, r, d, 'x')
  for (const a of sides) {
    k.cyl(g, ink, x + a * d * 0.5, y, z, r * 0.78, 0.019, 'x')
    k.cyl(g, chrome, x + a * (d * 0.5 + 0.013), y, z, r * 0.5, 0.014, 'x')
    k.cyl(g, light, x + a * (d * 0.5 + 0.024), y, z, r * 0.22, 0.009, 'x')
  }
}
export function ram(k, g, r, c = steel) {
  const body = k.link(g, c, r * 2, r * 2, true),
    shaft = k.link(g, 0xc2cdd3, r * 1.16, r * 1.16, true),
    ferrule = k.link(g, ink, r * 2.27, r * 2.27, true)
  return (a, b, ratio = 0.54) => {
    const end = mix(a, b, ratio)
    const band = mix(a, b, ratio - 0.056)
    body(a, band)
    shaft(end, b)
    ferrule(band, end)
  }
}
export function loom(k, g, r = 0.019, segments = 6) {
  const sections = Array.from({ length: segments }, () => k.link(g, black, r, r, true))
  return (a, b, slack = 0.145, offset = 0) => {
    let p = a
    for (let j = 1; j <= segments; j++) {
      const t = j / segments,
        v = 4 * t * (1 - t),
        q = add(mix(a, b, t), offset * v, -slack * v, 0)
      sections[j - 1](p, q)
      p = q
    }
  }
}
export function switchpack(k, g, x, y, z, w, h, c) {
  k.box(g, ink, x, y, z, w, h, 0.055)
  k.box(g, steel, x, y, z + 0.032, w * 0.94, h * 0.91, 0.014)
  for (let j = 0; j < 4; j++) {
    const u = x + w * (j - 1.5) * 0.22
    k.cyl(g, black, u, y - h * 0.202, z + 0.052, h * 0.104, 0.035, 'z')
    k.cyl(
      g,
      [0x93d876, gold, light, orange][j],
      u,
      y - h * 0.202,
      z + 0.075,
      h * (j === 3 ? 0.11 : 0.065),
      0.016,
      'z',
    )
  }
  k.box(g, 0x0f2d39, x - w * 0.14, y + h * 0.198, z + 0.043, w * 0.49, h * 0.268, 0.023)
  for (let j = -1; j <= 1; j++)
    k.box(g, 0x8eeddf, x - w * 0.14 + j * w * 0.107, y + h * 0.19, z + 0.058, w * 0.07, h * 0.08, 0.01)
  k.cyl(g, c, x + w * 0.281, y + h * 0.198, z + 0.059, h * 0.112, 0.043, 'z')
}
export function handwheel(k, p, x, y, z, r, angle = -1.18) {
  const wheel = group(p, 'Handwheel', x, y, z)
  wheel.rotation.x = angle
  const rim = group(wheel, 'Steering input')
  torus(rim, black, 0, 0, 0, r, r * 0.105, 'z')
  for (let j = 0; j < 3; j++) {
    const a = (j * 2 * PI) / 3
    k.bar(rim, ink, [0, 0, 0], [sin(a) * r, cos(a) * r, 0], r * 0.146)
  }
  k.cyl(rim, steel, 0, 0, 0.004, r * 0.256, 0.038, 'z')
  return (s) => (rim.rotation.z = 3.1 * s.steer)
}
export function workLamp(k, g, x, y, z, a = 1, r = 0.052) {
  k.cyl(g, ink, x, y, z, r * 1.17, 0.112, 'z')
  k.cyl(g, chrome, x, y, z + a * 0.056, r, 0.013, 'z')
  k.cyl(g, 0xfff7c9, x, y, z + a * 0.065, r * 0.82, 0.009, 'z')
}
export function placard(k, g, x, y, z, a, w, t, c = '#f5c04b') {
  k.box(g, ink, x, y, z, 0.011, w * 0.239, w)
  label(g, t, '#fafaff', x + a * 0.009, y, z, w * 0.89, w * 0.182, (a * PI) / 2)
  k.box(g, gold, x + a * 0.006, y - w * 0.116, z, 0.007, 0.009, w)
}
export function hub(k, parent, x, z, r, w, paint, steer) {
  const turn = group(parent, 'Drive upright', x, r, z),
    ty = group(turn, 'Tread and hub')
  const a = Math.sign(x)
  k.cyl(ty, black, 0, 0, 0, r * 0.916, w * 0.994, 'x')
  torus(ty, 0x232a30, a * w * 0.336, 0, 0, r * 0.801, min(w * 0.192, r * 0.169))
  k.cyl(ty, steel, a * w * 0.485, 0, 0, r * 0.685, w * 0.132, 'x')
  k.cyl(ty, paint, a * w * 0.536, 0, 0, r * 0.578, w * 0.103, 'x')
  k.cyl(ty, ink, a * w * 0.575, 0, 0, r * 0.38, w * 0.094, 'x')
  k.cyl(ty, chrome, a * w * 0.608, 0, 0, r * 0.222, w * 0.126, 'x')
  for (let j = 0; j < 28; j++) {
    const b = (j * PI) / 14
    for (const dir of sides)
      k.box(
        ty,
        ink,
        dir * 0.245 * w,
        sin(b) * r * 0.957,
        cos(b) * r * 0.957,
        w * 0.487,
        r * 0.134,
        r * 0.074,
        -b,
        0,
        dir * 0.13,
      )
    if (!(j % 4))
      k.cyl(ty, light, a * w * 0.63, sin(b) * r * 0.302, cos(b) * r * 0.302, r * 0.043, 0.023, 'x')
  }
  return (s) => {
    turn.rotation.y = steer
      ? Math.atan2(steer * sin(s.steer), cos(s.steer) + (x * sin(s.steer)) / s.m.wheelbase)
      : 0
    ty.rotation.x = -(s.travel + x * s.yaw) / r
  }
}
