// Crane fittings. Fixed details are written into their parent's material batch.
// Only travelling or rotating components require an extra scene node.
import { Vector3, CatmullRomCurve3 } from 'three'
import { black, charcoal, tire, steel, bright, gold, white, sides, half } from './heavy-parts.js'

const up = new Vector3(0, 1, 0)
export const slate = 0x52626e,
  zinc = 0xb6b8b4,
  brass = 0xc69957,
  cord = 0x404852
export function fittings(g) {
  const { box, line, drum, axle, anim, joint, round } = g
  function hose(p, points, r = 0.022, c = tire, n = 10) {
    const curve = new CatmullRomCurve3(points.map((v) => new Vector3(...v)))
    let a = points[0]
    for (let i = 1; i <= n; i++) {
      const b = curve.getPoint(i / n).toArray()
      line(p, c, a, b, r, 0, c === tire ? 2 : 1)
      a = b
    }
  }
  // A single straight reeving run between two moving fairleads.
  function wire(p, r = 0.017, c = cord, label = 'Hoist rope') {
    const q = joint(p, label),
      d = new Vector3()
    drum(q, c, 0, 0.5, 0, r, 1, [], 1, 8)
    return (a, b) => {
      q.position.fromArray(a)
      d.fromArray(b).sub(q.position)
      q.scale.y = d.length()
      q.visible = q.scale.y > 0.001
      if (q.visible) q.quaternion.setFromUnitVectors(up, d.normalize())
    }
  }
  function bolts(p, x, y, z, r, n = 6, size = 0.018, c = bright) {
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n
      axle(p, c, x, y + r * Math.cos(a), z + r * Math.sin(a), size, size * 1.37, 1, 6)
    }
  }
  function ring(p, y, r, n, c = steel, size = 0.035) {
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n
      drum(p, c, Math.cos(a) * r, y, Math.sin(a) * r, size, 0.07, [], 1, 6)
    }
  }
  function sheave(p, x, y, z, r = 0.17, b = 0.086, drive = null, c = charcoal) {
    let u = p
    if (drive) {
      u = joint(p, 'Running sheave', x, y, z)
      anim.push((s) => {
        u.rotation.x = drive(s) / r
      })
      x = y = z = 0
    }
    axle(u, cord, x, y, z, r * 0.93, b, 1, 24)
    axle(u, steel, x, y, z, r * 0.989, b * 0.31, 1, 24)
    for (const k of sides) {
      axle(u, c, x + k * b * 0.47, y, z, r * 1.051, b * 0.16, 1, 24)
      axle(u, zinc, x + k * b * 0.59, y, z, r * 0.42, b * 0.19, 1, 16)
      axle(u, black, x + k * b * 0.7, y, z, r * 0.218, b * 0.2, 1, 6)
      for (let j = 0; j < 5; j++) {
        const a = (Math.PI * 2 * j) / 5
        box(
          u,
          j === 0 ? gold : slate,
          x + k * b * 0.565,
          y + Math.cos(a) * r * 0.654,
          z + Math.sin(a) * r * 0.654,
          b * 0.11,
          r * 0.528,
          r * 0.135,
          [a, 0, 0],
        )
      }
    }
  }
  function winch(p, x, y, z, r, w, c, drive) {
    // Caliper, guarded reduction gearbox, brake lines and level-wind guides.
    const left = x - w * 0.5
    const brake = left - 0.31
    axle(p, slate, brake, y, z, r * 0.721, 0.114, 1, 24)
    axle(p, steel, brake - 0.066, y, z, r * 0.624, 0.037, 1, 24)
    axle(p, black, brake - 0.097, y, z, r * 0.538, 0.052, 1, 24)
    axle(p, zinc, brake - 0.131, y, z, r * 0.231, 0.039, 1, 8)
    bolts(p, brake - 0.131, y, z, r * 0.384, 8, 0.015)
    for (const k of sides) {
      box(p, c, brake - 0.027, y + r * 0.091, z + k * r * 0.638, 0.157, r * 0.667, 0.067)
      drum(p, slate, brake - 0.027, y + r * 0.389, z + k * r * 0.638, 0.041, 0.066, [], 1)
      hose(
        p,
        [
          [brake - 0.027, y + r * 0.42, z + k * r * 0.638],
          [brake - 0.027, y + r * 0.921, z + k * r * 0.646],
          [brake + 0.099, y + r * 0.968, z + k * r * 0.291],
          [brake + 0.132, y + r * 0.211, z + k * r * 0.105],
        ],
        0.016,
      )
    }
    axle(p, black, x, y - r * 0.183, z - r * 1.38, 0.047, w + 0.22, 1)
    axle(p, zinc, x, y + r * 0.11, z - r * 1.381, 0.029, w + 0.027, 1)
    for (const k of sides) {
      const u = x + k * (w / 2 + 0.076)
      line(p, slate, [u, y - r * 1.43, z], [u, y - r * 0.21, z - r * 1.37], 0.047, 0.062)
      line(p, slate, [u, y - r * 0.21, z - r * 1.37], [u, y + r * 0.669, z - r * 1.38], 0.051, 0.051)
      axle(p, zinc, u, y - r * 0.183, z - r * 1.38, 0.03, 0.129, 1, 6)
    }
    const drumBody = joint(p, 'Grooved hoist drum', x, y, z)
    anim.push((s) => {
      drumBody.rotation.x = drive(s) / r
    })
    axle(drumBody, black, 0, 0, 0, r * 0.948, w, 1, 32)
    const n = Math.max(10, Math.round(w / 0.035))
    for (let j = 0; j < n; j++)
      axle(drumBody, j % 4 === 0 ? slate : steel, w * ((j + 0.5) / n - 0.5), 0, 0, r, (0.888 * w) / n, 1, 24)
    for (const k of sides) {
      const edge = k * (w / 2 + 0.025)
      axle(drumBody, c, edge, 0, 0, r * 1.23, 0.05, 0, 28)
      axle(drumBody, black, edge + k * 0.029, 0, 0, r * 1.155, 0.014, 1, 28)
      axle(drumBody, slate, edge + k * 0.04, 0, 0, r * 0.951, 0.028, 1, 24)
      bolts(drumBody, edge + k * 0.065, 0, 0, r * 0.8, 8, 0.014)
      box(drumBody, gold, edge + k * 0.058, r * 0.845, 0, 0.018, r * 0.59, 0.05)
      axle(p, black, x + edge + k * 0.132, y, z, r * 0.44, 0.235, 1)
      box(p, charcoal, x + edge + k * 0.119, y - r * 0.591, z, 0.1, r * 1.89, r * 1.49)
      axle(p, c, x + edge + k * 0.119, y, z, r * 0.72, 0.132)
      axle(p, slate, x + edge + k * 0.204, y, z, r * 0.56, 0.066, 1)
      bolts(p, x + edge + k * 0.24, y, z, r * 0.375)
      box(p, steel, x + edge + k * 0.119, y - r * 1.52, z, 0.23, 0.085, r * 1.973, [], 1)
    }
    const motor = x + w * 0.5 + 0.421
    axle(p, slate, motor, y, z, r * 0.599, 0.352, 1)
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI) / 7
      box(
        p,
        steel,
        motor,
        y + r * 0.615 * Math.cos(a),
        z + r * 0.615 * Math.sin(a),
        0.29,
        0.026,
        0.022,
        [a, 0, 0],
        1,
      )
    }
    axle(p, charcoal, motor + 0.17, y, z, r * 0.626, 0.062, 1)
    axle(p, steel, motor + 0.212, y, z, r * 0.463, 0.024, 1)
    bolts(p, motor + 0.23, y, z, r * 0.301)
    hose(
      p,
      [
        [motor, y, z],
        [motor + 0.05, y + r, z + 0.11],
        [motor - 0.19, y + r * 0.8, z + 0.28],
        [motor - 0.18, y - r * 1.425, z + 0.282],
      ],
      0.021,
    )
    box(p, black, x, y - r * 1.723, z, w + 0.632, 0.119, r * 2.25)
    // Pressure access cover and cable gland on the end drive.
    box(p, charcoal, motor, y + r * 0.503, z, 0.183, 0.163, 0.219)
    box(p, slate, motor, y + r * 0.503 + 0.094, z, 0.217, 0.036, 0.244)
    for (const k of sides)
      for (const j of sides)
        drum(p, zinc, motor + k * 0.081, y + r * 0.503 + 0.121, z + j * 0.094, 0.014, 0.023, [], 1, 6)
    for (const k of sides) {
      hose(
        p,
        [
          [motor + 0.077 * k, y + r * 0.503, z - 0.082],
          [motor + 0.104 * k, y + r * 0.563, z - 0.194],
          [motor + 0.129 * k, y, z - r * 1.13],
          [motor + 0.091 * k, y - r * 1.66, z - r * 0.961],
        ],
        0.017,
      )
      drum(p, slate, motor + 0.091 * k, y - r * 1.612, z - r * 0.961, 0.032, 0.064, [], 1, 6)
    }
  }
  function rail(p, a, b, height = 0.94, c = gold) {
    let n = Math.max(1, Math.ceil(Math.hypot(...a.map((v, i) => v - b[i])) / 1.25))
    for (let i = 0; i <= n; i++) {
      const u = a.map((v, k) => v + ((b[k] - v) * i) / n)
      line(p, c, u, [u[0], u[1] + height, u[2]], 0.024)
      drum(p, black, ...u, 0.045, 0.112, [], 1, 8)
    }
    for (const ratio of [0.5, 1])
      line(p, c, [a[0], a[1] + height * ratio, a[2]], [b[0], b[1] + height * ratio, b[2]], 0.022)
  }
  function tread(p, x, y, z, w, d, c = charcoal) {
    box(p, c, x, y - 0.043, z, w, 0.085, d)
    const horizontal = w > d,
      n = Math.min(65, Math.ceil(Math.max(w, d) / 0.096))
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n - 0.5
      box(
        p,
        steel,
        x + (horizontal ? w * t : 0),
        y + 0.003,
        z + (horizontal ? 0 : d * t),
        horizontal ? (w / n) * 0.35 : w * 0.94,
        0.014,
        horizontal ? d * 0.94 : (d / n) * 0.35,
        [],
        1,
      )
    }
  }
  function light(p, x, y, z, k = -1, width = 0.31) {
    box(p, black, x, y, z, width, 0.169, 0.14)
    for (const j of sides) box(p, steel, x + j * width * 0.5, y - 0.054, z, 0.019, 0.24, 0.103, [], 1)
    box(p, charcoal, x, y - 0.154, z, width + 0.05, 0.044, 0.128)
    box(p, steel, x, y, z + k * 0.073, width * 0.939, 0.126, 0.026, [], 1)
    const lamp = joint(p, 'Working floodlight', x, y, z)
    for (let i = 0; i < 5; i++)
      box(lamp, white, width * (i - 2) * 0.173, 0, 0.094 * k, width * 0.151, 0.098, 0.021, [], 4)
    anim.push((s) => {
      lamp.visible = !!s.lights
    })
  }
  function locker(p, k, x, y, z, h, d, c) {
    box(p, black, x * k, y, z, 0.042, h, d)
    box(p, c, (x + 0.022) * k, y, z, 0.044, h - 0.028, d - 0.028)
    box(p, tire, (x + 0.046) * k, y + h * 0.24, z, 0.018, 0.073, 0.147)
    box(p, steel, (x + 0.06) * k, y + h * 0.24, z, 0.017, 0.032, 0.098, [], 1)
    for (const j of sides) {
      box(p, steel, (x + 0.046) * k, y - h * 0.441, z + j * d * 0.328, 0.029, 0.041, 0.113, [], 1)
      axle(p, zinc, (x + 0.048) * k, y + h * 0.399, z + j * d * 0.426, 0.015, 0.017, 1, 6)
    }
  }
  function cooler(p, x, y, z, r) {
    drum(p, black, x, y, z, r, 0.073, [], 0, 28)
    drum(p, tire, x, y + 0.039, z, r * 0.904, 0.022, [], 2, 28)
    drum(p, slate, x, y + 0.066, z, r * 0.196, 0.066, [], 1)
    for (let i = 0; i < 9; i++) {
      const a = (2 * Math.PI * i) / 9
      box(
        p,
        steel,
        x + Math.cos(a) * r * 0.52,
        y + 0.056,
        z - Math.sin(a) * r * 0.52,
        r * 0.66,
        0.011,
        r * 0.211,
        [0.18, a, 0],
        1,
      )
    }
    for (let i = -5; i <= 5; i++) {
      const d = i * 0.162
      box(p, charcoal, x + d * r, y + 0.095, z, 0.018, 0.025, 2 * r * Math.sqrt(0.932 - d * d))
    }
    for (const k of sides) box(p, black, x, y + 0.108, z + r * 0.43 * k, r * 1.79, 0.024, 0.034)
  }
  return { hose, wire, bolts, ring, sheave, winch, rail, tread, light, locker, cooler }
}
