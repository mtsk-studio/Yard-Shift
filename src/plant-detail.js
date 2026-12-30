import * as T from 'three'
import { sides, half, black, charcoal, tire, steel, bright, gold, white, red } from './heavy-parts.js'
import { pitch, turn } from './heavy-kinematics.js'
export const add = (a, b) => a.map((v, i) => v + b[i])
export const at = (origin, p, a) => add(origin, pitch(p, a))
export const scale = (a, k) => a.map((v) => v * k)
export const carbon = 0x42494d,
  edge = 0x777268,
  bronze = 0xa88753
export const arc = (r, i, n) => [r * Math.sin((i * 2 * Math.PI) / n), r * Math.cos((i * 2 * Math.PI) / n)]

// A cylinder is assembled in its own frame along local Y. Eye bosses are
// carried by the connected parts so their pin axes remain horizontal.
export function hardware(g, m) {
  const { line, box, round, axle, drum, joint, panel, anim, vents, decal } = g,
    c = m.paint
  function tube(p, color, r, points, key = 0) {
    for (let k = 1; k < points.length; k++) line(p, color, points[k - 1], points[k], r, 0, key)
  }
  function pipe(p, color, r, x, ...yz) {
    tube(
      p,
      color,
      r,
      yz.map((pt) => [x, ...pt]),
    )
  }
  function hex(p, x, y, z, r = 0.019, color = bright) {
    axle(p, color, x, y, z, r, r * 1.15, 1, 6)
  }
  function pin(p, x, y, z, r, w, n = 4) {
    axle(p, black, x, y, z, r, w, 0, 24)
    for (const i of sides) {
      const xx = x + i * w * 0.5
      axle(p, steel, xx, y, z, r * 0.83, r * 0.28, 1)
      axle(p, charcoal, xx + i * r * 0.14, y, z, r * 0.59, r * 0.17)
      hex(p, xx + i * r * 0.27, y, z, r * 0.24, bronze)
      for (let k = 0; k < n; k++) {
        const [dy, dz] = arc(r * 0.68, k, n)
        hex(p, xx + i * r * 0.15, y + dy, z + dz, r * 0.105)
      }
    }
  }
  function ram(p, color, r, len, stages = 1) {
    const barrel = joint(p, 'Hydraulic barrel'),
      shaft = joint(p, 'Chromed actuator')
    drum(barrel, color, 0, 0.5, 0, r * 1.64, 1, [], 0, 24)
    for (const y of [0.105, 0.88]) {
      drum(barrel, charcoal, 0, y, 0, r * 1.84, 0.064, [], 0, 20)
      drum(barrel, steel, 0, y + 0.032, 0, r * 1.88, 0.019, [], 0, 20)
      drum(barrel, bronze, 0, y, -r * 1.79, r * 0.37, r * 0.89, [half, 0, 0], 0, 8)
    }
    box(barrel, white, 0, 0.73, -r * 1.63, r * 0.83, 0.076, 0.012)
    drum(barrel, tire, 0, 0.995, 0, r * 1.54, 0.052, [], 0, 20)
    drum(barrel, steel, 0, 0.95, 0, r * 1.71, 0.058, [], 0, 20)
    line(barrel, black, [0, 0.105, -r * 2.1], [0, 0.88, -r * 2.1], r * 0.205)
    for (let j = 0; j < stages; j++) {
      const sr = (r * (1.24 - 0.21 * j)) / stages ** 0.06
      drum(shaft, bright, 0, (j + 0.5) / stages, 0, sr, 1.04 / stages, [], 1, 20)
      if (j < stages - 1) drum(shaft, steel, 0, (j + 1) / stages, 0, sr * 1.14, 0.036, [], 1, 20)
    }
    const v = new T.Vector3(),
      axis = new T.Vector3(0, 1, 0)
    return (a, b) => {
      barrel.position.fromArray(a)
      v.fromArray(b).sub(barrel.position)
      const d = v.length(),
        travel = Math.min(len, d * 0.89)
      barrel.quaternion.setFromUnitVectors(axis, v.normalize())
      barrel.scale.y = travel
      shaft.position.copy(barrel.position).addScaledVector(v, travel * 0.98)
      shaft.quaternion.copy(barrel.quaternion)
      shaft.scale.y = d - 0.98 * travel
    }
  }
  // Reuse a single skinned hose strip per bundle. Sweep orthonormal rings
  // along a changing service loop to allow full travel without detached ends.
  function hose(p, r = 0.017, count = 2, spacing = 0.047) {
    const N = 14,
      S = 8,
      total = (N + 1) * S * count
    const geo = new T.BufferGeometry(),
      xyz = new T.BufferAttribute(new Float32Array(total * 3), 3),
      normal = new T.BufferAttribute(new Float32Array(total * 3), 3)
    const indices = []
    for (let j = 0; j < count; j++)
      for (let k = 0; k < N; k++)
        for (let i = 0; i < S; i++) {
          const a = (j * (N + 1) + k) * S,
            b = a + i,
            d = a + ((i + 1) % S)
          indices.push(b, d, b + S, d, d + S, b + S)
        }
    geo.setIndex(indices)
    geo.setAttribute('position', xyz.setUsage(T.DynamicDrawUsage))
    geo.setAttribute('normal', normal.setUsage(T.DynamicDrawUsage))
    const bundle = new T.Mesh(geo, new T.MeshStandardMaterial({ color: 0x13171a, roughness: 0.61 }))
    bundle.name = 'Flexible hydraulic lines'
    bundle.frustumCulled = false
    p.add(bundle)
    const path = new T.CubicBezierCurve3(),
      v = new T.Vector3(),
      dir = new T.Vector3(),
      x = new T.Vector3(),
      y = new T.Vector3()
    const ring = Array.from({ length: S }, (_, i) => arc(1, i, S)),
      prev = new Float64Array(12).fill(NaN)
    return (a, b, c, d) => {
      let same = true,
        o = 0
      for (const pt of [a, b, c, d])
        for (const n of pt) {
          if (prev[o] !== n) same = false
          prev[o++] = n
        }
      if (same) return
      path.v0.fromArray(a)
      path.v1.fromArray(b)
      path.v2.fromArray(c)
      path.v3.fromArray(d)
      for (let k = 0; k <= N; k++) {
        path.getPoint(k / N, v)
        path.getTangent(k / N, dir)
        if (!k) x.set(1, 0, 0)
        if (Math.abs(x.dot(dir)) > 0.99) x.set(0, 0, 1)
        y.crossVectors(dir, x).normalize()
        x.crossVectors(y, dir).normalize()
        for (let j = 0; j < count; j++)
          for (let i = 0; i < S; i++) {
            const [sn, cs] = ring[i],
              index = (j * (N + 1) + k) * S + i,
              offset = (j - (count - 1) * 0.5) * spacing
            const nx = cs * x.x + sn * y.x,
              ny = cs * x.y + sn * y.y,
              nz = cs * x.z + sn * y.z
            xyz.setXYZ(index, v.x + nx * r + offset, v.y + ny * r, v.z + nz * r)
            normal.setXYZ(index, nx, ny, nz)
          }
      }
      xyz.needsUpdate = normal.needsUpdate = true
      geo.computeBoundingSphere()
    }
  }
  function lamp(p, x, y, z, w, back = false) {
    const dir = back ? 1 : -1,
      h = 0.49 * w
    round(p, tire, x, y, z, w, h, 0.11, 0.027)
    round(p, steel, x, y, z + dir * 0.04, w * 0.92, h * 0.81, 0.052, 0.016)
    round(p, back ? red : bright, x - w * 0.095, y, z + dir * 0.062, w * 0.61, h * 0.69, 0.035, 0.013)
    box(p, 0xff9826, x + w * 0.31, y, z + dir * 0.064, w * 0.19, h * 0.68, 0.035)
    const lens = joint(p, back ? 'Stop light' : 'Work light', x - w * 0.095, y, z + dir * 0.082)
    box(lens, back ? red : white, 0, 0, 0, w * 0.6, h * 0.65, 0.012, [], 4)
    lens.visible = false
    anim.push((s) => {
      lens.visible = !!(back ? s.braking : s.lights)
    })
    for (const i of sides) box(p, black, x, y + i * h * 0.235, z + dir * 0.093, w * 0.93, 0.009, 0.012)
  }
  function service(p, i, x, y, z, h, d, color = c, louvres = false) {
    round(p, black, i * x, y, z, 0.04, h, d, 0.019)
    round(p, color, i * (x + 0.019), y, z, 0.041, h - 0.024, d - 0.024, 0.017)
    if (louvres) vents(p, i, x + 0.033, y, z - 0.04 * d, 0.7 * h, 0.72 * d, Math.max(5, Math.floor(h / 0.06)))
    for (const j of sides) {
      drum(p, steel, i * (x + 0.041), y + j * h * 0.296, z - 0.469 * d, 0.019, h * 0.17, [], 1, 10)
      for (const k of sides) hex(p, i * (x + 0.041), y + j * h * 0.414, z + k * d * 0.422, 0.011)
    }
    round(p, tire, i * (x + 0.042), y, z + d * 0.39, 0.024, h * 0.2, 0.062, 0.01)
    hex(p, i * (x + 0.057), y, z + d * 0.39, 0.014)
  }
  function hazard(p, i, x, y, z, w = 0.22) {
    box(p, tire, i * x, y, z, 0.014, w * 0.68, w)
    box(p, gold, i * (x + 0.008), y + w * 0.161, z, 0.009, w * 0.26, w * 0.91)
    for (let j = 0; j < 3; j++)
      box(p, bright, i * (x + 0.009), y - w * (0.041 + 0.09 * j), z, 0.008, w * 0.04, w * (0.76 - j * 0.07))
    for (let j = -1; j <= 1; j++)
      box(
        p,
        black,
        i * (x + 0.016),
        y + w * 0.16,
        z + j * w * 0.26,
        0.008,
        w * 0.208,
        w * 0.071,
        [-0.5, 0, 0],
      )
  }
  function grille(p, x, y, z, w, h, dir = 1, n = 11) {
    round(p, black, x, y, z, w, h, 0.088, 0.033)
    box(p, tire, x, y, z + dir * 0.04, w * 0.94, h * 0.91, 0.022)
    for (let i = 0; i < n; i++)
      box(
        p,
        carbon,
        x,
        y + h * 0.85 * ((i + 0.5) / n - 0.5),
        z + dir * 0.062,
        w * 0.92,
        (0.31 * h) / n,
        0.04,
        [-dir * 0.2, 0, 0],
      )
    for (let j = -4; j <= 4; j++) box(p, black, x + j * w * 0.098, y, z + dir * 0.078, 0.014, h * 0.91, 0.023)
  }
  function stack(p, x, y, z, h, r = 0.08, intake = false) {
    drum(p, black, x, y + 0.5 * h, z, r, h)
    drum(p, intake ? black : steel, x, y + 0.38 * h, z, 1.48 * r, h * 0.59, [], 1, 24)
    for (const a of [0.138, 0.585, 0.65]) drum(p, charcoal, x, y + h * a, z, r * 1.59, 0.037)
    if (intake) {
      drum(p, black, x, y + h, z, 1.68 * r, h * 0.21)
      for (let j = 0; j < 4; j++) drum(p, charcoal, x, y + h * (0.928 + j * 0.04), z, 1.82 * r, h * 0.021)
      drum(p, black, x, y + h * 1.09, z, 2 * r, h * 0.049)
    } else {
      line(p, black, [x, y + h - 0.042, z], [x, y + h + 0.06, z + 0.12], r)
      for (let i = 0; i < 7; i++) drum(p, carbon, x, y + h * (0.23 + i * 0.044), z, 1.494 * r, 0.012)
    }
  }
  function steps(p, i, x, y, z, h, w, n) {
    for (const j of sides)
      line(p, charcoal, [i * x, y, z + j * w * 0.413], [i * x, y + h, z + j * w * 0.413], 0.035, 0.054)
    for (let k = 0; k < n; k++) {
      const yy = y + 0.05 + (h * k) / n
      round(p, black, i * x, yy, z, 0.199, 0.064, w, 0.015)
      for (let j = -2; j <= 2; j++)
        box(p, steel, i * (x + j * 0.036), yy + 0.034, z, 0.018, 0.01, w * 0.96, [], 1)
      box(p, gold, i * (x + 0.101), yy, z, 0.008, 0.028, w * 0.97)
    }
  }
  function hitch(p, y, z, r = 0.1) {
    for (const j of sides) round(p, charcoal, 0, y + j * r, z, 4 * r, r * 0.57, 3.6 * r, 0.024)
    drum(p, steel, 0, y, z + r * 0.64, r * 0.55, r * 3.38, [], 1)
    drum(p, bronze, 0, y + r * 1.66, z + r * 0.64, r * 0.86, r * 0.38)
    for (const j of sides) line(p, black, [j * r, y, z - r], [j * 2 * r, y + 1.25 * r, z - r * 3], r * 0.52)
  }
  function coupling(front, root, y, r, l) {
    drum(root, tire, 0, y, 0, r * 0.31, r * 1.53)
    for (const j of sides) {
      round(root, charcoal, 0, y + j * r * 0.69, 0.45, r * 1.44, r * 0.3, 1.31, 0.08)
      round(front, c, 0, y + j * r * 0.4, -0.39, r * 1.37, r * 0.295, 1.25, 0.08)
      drum(root, steel, 0, y + j * r * 0.86, 0, r * 0.41, r * 0.18, [], 1)
      const actuator = ram(root, c, 0.03, l * 0.371),
        flex = hose(root)
      const a = [j * r * 0.991, y, 0.432 * l],
        b = [j * r * 1.026, y, -0.402 * l]
      // Steering eyes rotate on vertical pins. The clevis plates straddle
      // the actuator rather than cutting across the rod at full lock.
      for (const [parent, pt] of [
        [root, a],
        [front, b],
      ]) {
        const [x, h, z] = pt
        drum(parent, steel, x, h, z, 0.036, 0.214, [], 1)
        for (const side of sides) {
          const mount = h + 0.09 * side
          drum(parent, bronze, x, mount, z, 0.058, 0.024)
          line(parent, charcoal, [x, mount, z], [0.417 * x, mount, z], 0.032, 0.065)
        }
      }
      anim.push(() => {
        const yaw = front.rotation.y
        actuator(a, turn(b, yaw))
        flex(
          [j * 0.136, y + 0.426, 0.47],
          [j * 0.37, y + 0.76, 0.21],
          turn([j * 0.31, y + 0.521, -0.25], yaw),
          turn([j * 0.159, y + (m.id === 'stride' ? 0.279 : 0.575), -0.339], yaw),
        )
      })
    }
  }
  function axleSet(p, z, r, w) {
    axle(p, black, 0, r, z, 0.23 * r, w * 0.85, 0, 20)
    axle(p, charcoal, 0, r, z, 0.405 * r, 0.55 * r, 0, 24)
    for (const i of sides) {
      const x = i * w * (m.id === 'cobalt' ? 0.163 : 0.221)
      axle(p, steel, x, r, z, 0.26 * r, 0.107, 1)
      for (let j = 0; j < 4; j++) {
        const l = r * (0.93 - j * 0.113)
        for (const d of sides)
          line(
            p,
            charcoal,
            [x, r * 1.22 - 0.029 * j, z],
            [x, r * 1.4 - 0.029 * j, z + d * l],
            r * 0.23,
            0.031,
          )
      }
      for (const d of sides) {
        line(p, black, [x, r, z + d * r * 0.19], [x, r * 1.64, z + d * r * 0.23], 0.025)
        line(p, steel, [x, r * 1.04, z + d * r * 0.09], [x * 0.81, r * 1.84, z + d * r * 0.39], 0.045, 0, 1)
      }
    }
  }
  function fender(p, x, z, r, w, color, drop = false) {
    const contour = (d, a) => [r - r * d * Math.sin(a), z + r * d * Math.cos(a)]
    const arc = Array.from({ length: 13 }, (_, i) => Math.PI * (1.1 + (0.8 * i) / 12))
    for (const [xx, ww, d, col] of [
      [x, w, 1.122, color],
      [x + Math.sign(x) * w * 0.487, 0.045, 1.144, black],
    ]) {
      panel(p, col, xx, ww, [
        ...arc.map((a) => contour(d, a)),
        ...arc
          .slice()
          .reverse()
          .map((a) => contour(1.055, a)),
      ])
    }
    for (const a of [1.18, 1.5, 1.82])
      hex(p, x + Math.sign(x) * w * 0.53, ...contour(1.102, Math.PI * a), 0.018)
    if (drop) {
      const back = z + 1.05 * r
      box(p, tire, x, r * 0.81, back, w, r * 1.15, 0.049, [0.09, 0, 0], 2)
      box(p, white, x, r * 0.46, back + 0.067, w * 0.86, 0.035, 0.018)
    }
  }
  return {
    ...g,
    tube,
    pipe,
    pin,
    hex,
    ram,
    hose,
    lamp,
    service,
    hazard,
    grille,
    stack,
    steps,
    hitch,
    coupling,
    axleSet,
    fender,
  }
}
