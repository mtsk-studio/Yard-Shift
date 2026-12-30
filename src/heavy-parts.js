import { operatorStation } from './cab-controls.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// One geometry batch per material per moving body, with paint in vertex colors.
// Dimensions are metres. Local subassemblies are named for inspection.
export const black = 0x20262d,
  charcoal = 0x363e46,
  tire = 0x181b1e,
  steel = 0x87939b,
  bright = 0xdde3e3,
  red = 0xe53d25,
  gold = 0xffb51a,
  white = 0xf2f4ee,
  glass = 0x78afc3
export const sides = [-1, 1],
  half = Math.PI / 2
const axis = new T.Vector3(0, 1, 0)
const unitBox = new T.BoxGeometry()
const cylinders = new Map()
const cyl = (n) => {
  if (!cylinders.has(n)) cylinders.set(n, new T.CylinderGeometry(1, 1, 1, n))
  return cylinders.get(n)
}
const matDefs = [
  { roughness: 0.49, metalness: 0.17 },
  { roughness: 0.35, metalness: 0.69 },
  { roughness: 0.86, metalness: 0.025 },
  {
    roughness: 0.14,
    metalness: 0.44,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    side: T.DoubleSide,
    envMapIntensity: 1.6,
  },
  { roughness: 0.29, metalness: 0.25, emissive: 0xfff1ce, emissiveIntensity: 0.68 },
]
export function assembly(root) {
  const batches = new Map(),
    materials = new Map(),
    anim = []
  function material(key) {
    if (!materials.has(key))
      materials.set(key, new T.MeshStandardMaterial({ ...matDefs[key], vertexColors: true }))
    return materials.get(key)
  }
  function joint(p, name, x = 0, y = 0, z = 0) {
    const g = new T.Group()
    g.position.set(x, y, z)
    g.name = name
    p.add(g)
    return g
  }
  function write(p, g, colour, pos, size, rot, key = 0) {
    if (!batches.has(p)) batches.set(p, new Map())
    const pool = batches.get(p)
    if (!pool.has(key)) pool.set(key, [])
    const q = rot?.isQuaternion ? rot : new T.Quaternion().setFromEuler(new T.Euler(...rot))
    const m = new T.Matrix4().compose(new T.Vector3(...pos), q, new T.Vector3(...size))
    pool.get(key).push({ g, c: new T.Color(colour), m, n: new T.Matrix3().getNormalMatrix(m) })
  }
  function finish() {
    const v = new T.Vector3()
    for (const [p, pool] of batches)
      for (const [key, parts] of pool) {
        let vertices = 0,
          indices = 0
        for (const { g } of parts) {
          vertices += g.attributes.position.count
          indices += g.index?.count ?? g.attributes.position.count
        }
        const pos = new Float32Array(vertices * 3),
          norm = new Float32Array(vertices * 3),
          col = new Float32Array(vertices * 3)
        const ix = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices)
        let base = 0,
          idx = 0
        for (const { g, c, m, n } of parts) {
          const { position, normal } = g.attributes
          for (let i = 0; i < position.count; i++) {
            const off = (base + i) * 3
            v.fromBufferAttribute(position, i).applyMatrix4(m).toArray(pos, off)
            v.fromBufferAttribute(normal, i).applyMatrix3(n).normalize().toArray(norm, off)
            c.toArray(col, off)
          }
          const count = g.index?.count ?? position.count
          for (let i = 0; i < count; i++) ix[idx++] = base + (g.index ? g.index.getX(i) : i)
          base += position.count
        }
        const g = new T.BufferGeometry()
        g.setIndex(new T.BufferAttribute(ix, 1))
        for (const [name, array] of [
          ['position', pos],
          ['normal', norm],
          ['color', col],
        ])
          g.setAttribute(name, new T.BufferAttribute(array, 3))
        g.computeBoundingSphere()
        const mesh = new T.Mesh(g, material(key))
        mesh.castShadow = key !== 3 && key !== 4
        mesh.receiveShadow = key !== 3
        mesh.name = p.name + ' / ' + ['paint', 'metal', 'rubber', 'glass', 'lens'][key]
        p.add(mesh)
      }
    batches.clear()
    return (s) => {
      for (const fn of anim) fn(s)
    }
  }
  const box = (p, c, x, y, z, w, h, d, rot = [], key = 0) =>
    write(p, unitBox, c, [x, y, z], [w, h, d], rot, key)
  const round = (p, c, x, y, z, w, h, d, r = 0.06, rot = [], key = 0) =>
    write(p, new RoundedBoxGeometry(w, h, d, 1, r), c, [x, y, z], [1, 1, 1], rot, key)
  const drum = (p, c, x, y, z, r, h, rot = [], key = 0, n = 16) =>
    write(p, cyl(n), c, [x, y, z], [r, h, r], rot, key)
  const axle = (p, c, x, y, z, r, w, key = 0, n = 20) => drum(p, c, x, y, z, r, w, [0, 0, half], key, n)
  function line(p, c, a, b, w, h = 0, key = 0) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b),
      dir = end.clone().sub(start),
      len = dir.length()
    if (len < 0.0001) return
    const q = new T.Quaternion().setFromUnitVectors(axis, dir.normalize())
    write(p, h ? unitBox : cyl(8), c, start.lerp(end, 0.5).toArray(), [w, len, h || w], q, key)
  }
  function panel(p, c, x, width, points, key = 0) {
    // Cross-section in [y,z], extruded along +X.
    const path = new T.Shape(points.map(([y, z]) => new T.Vector2(-z, y)))
    const g = new T.ExtrudeGeometry(path, { depth: width, bevelEnabled: false })
    write(p, g, c, [x - width * 0.5, 0, 0], [1, 1, 1], [0, half, 0], key)
  }
  function decal(p, text, x, y, z, w, h, yaw = 0, ink = '#f7f6e9', back = '#22292d') {
    if (typeof document === 'undefined') return
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 128
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = back
    ctx.fillRect(0, 0, 512, 128)
    ctx.fillStyle = ink
    ctx.font = 'italic 900 96px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text.toUpperCase(), 259, 70, 460)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, roughness: 0.45 }))
    mesh.position.set(x, y, z)
    mesh.rotation.y = yaw
    mesh.receiveShadow = true
    mesh.name = 'ID ' + text
    p.add(mesh)
  }
  function bars(p, x, y, z, width, height, count = 8, warning = red) {
    const w = width / count
    box(p, white, x, y, z, width, height, 0.035)
    for (let i = 0; i < count; i++)
      box(p, warning, x - width * 0.5 + (i + 0.5) * w, y, z + 0.019, w * 0.46, height * 0.97, 0.009, [
        0,
        0,
        (i < count / 2 ? -1 : 1) * 0.37,
      ])
  }
  function ladder(p, x, y, z, height, w = 0.42) {
    for (const k of sides) line(p, black, [x + (k * w) / 2, y, z], [x + (k * w) / 2, y + height, z], 0.024)
    const n = Math.max(2, Math.round(height / 0.31))
    for (let i = 0; i < n; i++)
      line(
        p,
        steel,
        [x - w / 2, y + 0.13 + (height * i) / n, z],
        [x + w / 2, y + 0.13 + (height * i) / n, z],
        0.019,
        0,
        1,
      )
  }
  function beacon(p, x, y, z) {
    drum(p, black, x, y, z, 0.085, 0.07)
    drum(p, 0xff8d07, x, y + 0.098, z, 0.071, 0.14, [], 4)
    drum(p, 0xf48108, x, y + 0.185, z, 0.065, 0.03)
  }
  function vents(p, side, x, y, z, h, d, count = 9) {
    box(p, tire, side * x, y, z, 0.046, h, d)
    for (let i = 0; i < count; i++)
      box(
        p,
        charcoal,
        side * (x + 0.025),
        y - h * 0.45 + (h * 0.9 * (i + 0.5)) / count,
        z,
        0.03,
        (0.34 * h) / count,
        d * 0.95,
      )
  }
  function cab(p, eye, w, h, d, paint, protect = false, panoramic = false) {
    const [x, y, z] = eye,
      floor = y - h * 0.75,
      roof = floor + h,
      front = z - d * 0.54,
      rear = z + d * 0.46
    const post = Math.min(0.07, w * 0.055)
    if (panoramic) {
      round(p, paint, x, floor + 0.08 * h, z + 0.28 * d, w, 0.21 * h, d * 0.36, 0.05)
      box(p, glass, x, floor, front + d * 0.32, w, 0.024, d * 0.64, [], 3)
      for (const k of sides) box(p, black, x + k * (w / 2 - 0.035), floor, z - 0.05 * d, 0.07, 0.08, d)
      box(p, black, x, floor, front, w, 0.07, 0.06)
    } else round(p, paint, x, floor + 0.11 * h, z - 0.04 * d, w, 0.28 * h, d, 0.05)
    round(p, black, x, roof, z - 0.04 * d, w + 0.065, 0.09, d + 0.1, 0.032)
    round(p, paint, x, roof + 0.043, z - 0.04 * d, w + 0.075, 0.062, d + 0.106, 0.025)
    if (!panoramic) box(p, charcoal, x, floor + 0.31 * h, z - 0.04 * d, w, 0.075, d)
    box(
      p,
      glass,
      x,
      floor + h * (panoramic ? 0.5 : 0.648),
      front + 0.035,
      w - 0.04,
      h * (panoramic ? 0.99 : 0.674),
      0.026,
      [],
      3,
    )
    box(p, glass, x, floor + h * 0.65, rear - 0.034, w - 0.04, h * 0.675, 0.024, [], 3)
    for (const k of sides) {
      const px = x + k * (w * 0.5 - post * 0.5)
      for (const zz of [front + 0.035, rear - 0.036])
        box(p, black, px, floor + (panoramic ? 0.5 : 0.637) * h, zz, post, (panoramic ? 1 : 0.728) * h, post)
      box(p, glass, px, floor + h * 0.65, z - 0.04 * d, 0.025, h * 0.67, d - 0.11, [], 3)
      box(p, black, px, floor + h * 0.65, z + 0.19 * d, post * 0.85, h * 0.7, 0.043)
      box(p, black, x + k * (w * 0.5 + 0.01), floor + 0.372 * h, z + 0.09 * d, 0.028, 0.048, 0.16)
      if (protect) {
        for (let i = 0; i < 8; i++)
          box(
            p,
            charcoal,
            px + k * 0.023,
            floor + h * 0.651,
            front + 0.12 + ((d - 0.25) * i) / 7,
            0.02,
            0.66 * h,
            0.02,
          )
        for (let i = 0; i < 5; i++)
          box(p, charcoal, px + k * 0.026, floor + h * (0.4 + i * 0.121), z - 0.04 * d, 0.02, 0.019, d - 0.09)
      } else {
        // On an offset operator station, fold the boom-side mirror in over the glass.
        const offset = x * k < -0.38 ? -0.089 : 0.24
        line(p, black, [px, roof - 0.12, front + 0.1], [px + k * offset, roof - 0.17, front - 0.07], 0.016)
        round(p, black, px + k * offset, roof - 0.26, front - 0.07, 0.13, 0.25, 0.07, 0.029)
        box(p, steel, px + k * offset, roof - 0.26, front - 0.031, 0.112, 0.212, 0.009, [], 1)
      }
      box(p, charcoal, x + k * w * 0.34, roof + 0.049, front - 0.055, 0.21, 0.103, 0.087)
      box(p, white, x + k * w * 0.34, roof + 0.049, front - 0.104, 0.165, 0.066, 0.012, [], 4)
    }
    operatorStation({ round, box, joint, drum, line, anim }, root.userData.unit, p, eye, w, h, d, panoramic)
    line(
      p,
      tire,
      [x - 0.39 * w, floor + 0.365 * h, front - 0.005],
      [x + 0.223 * w, floor + 0.41 * h, front - 0.005],
      0.012,
    )
    beacon(p, x + 0.2 * w, roof + 0.11, z + 0.26 * d)
  }
  function wheel(p, x, z, r, w, colour, steered = false, rolling = true, chunky = false) {
    const side = Math.sign(x)
    const hub = joint(p, 'Steering knuckle', x, r, z),
      rim = joint(hub, 'Wheel')
    axle(rim, tire, 0, 0, 0, r * 0.957, w * 0.94, 2, 32)
    axle(rim, black, 0, 0, 0, r * 0.806, w * 0.989, 2, 32)
    axle(rim, tire, 0, 0, 0, r * 0.73, w, 2, 32)
    const n = chunky ? 22 : 31
    // The staggered outer corner of a lug traces a larger radius than its centre.
    const lug =
      Math.sqrt(r * r - (w * 0.485 * Math.sin(0.09) + ((2.14 * r) / n) * Math.cos(0.09)) ** 2) - 0.032 * r
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n
      box(
        rim,
        0x25292c,
        0,
        lug * Math.cos(a),
        lug * Math.sin(a),
        w * 0.97,
        r * 0.064,
        (4.28 * r) / n,
        [a, (i % 2 ? 1 : -1) * 0.09, 0],
        2,
      )
    }
    const t = side * w * 0.5
    axle(rim, steel, t, 0, 0, r * 0.59, 0.038, 1, 24)
    axle(rim, charcoal, t + side * 0.018, 0, 0, r * 0.514, 0.04, 1, 24)
    axle(rim, colour, t + side * 0.038, 0, 0, r * 0.423, 0.067, 0, 24)
    axle(rim, black, t + side * 0.071, 0, 0, r * 0.21, 0.08, 1)
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4
      axle(
        rim,
        bright,
        t + side * 0.077,
        Math.cos(a) * r * 0.314,
        Math.sin(a) * r * 0.314,
        0.025 * r + 0.005,
        0.025,
        1,
        6,
      )
    }
    if (rolling)
      anim.push((s) => {
        rim.rotation.x = -((s.travel || 0) + x * (s.yaw || 0)) / r
        if (steered) {
          const a = (s.steer || 0) * (steered === true ? 1 : steered),
            wb = root.userData.unit.wheelbase || 4
          hub.rotation.y = Math.atan2(wb * Math.tan(a), wb + x * Math.tan(a))
        }
      })
  }
  function track(p, cx, len, w, h, moves = true) {
    const r = h * 0.5,
      D = len - h,
      circ = 2 * D + 2 * Math.PI * r,
      side = Math.sign(cx)
    const count = Math.round(circ / (0.19 * h))
    box(p, tire, cx, r, 0, w * 0.88, h * 0.84, D, [], 2)
    box(p, charcoal, cx, r, 0, w * 0.94, h * 0.49, D, [], 1)
    for (const k of sides) axle(p, tire, cx, r, k * D * 0.5, 0.848 * r, w * 0.9, 2, 22)
    const N = Math.ceil(D / (0.67 * h))
    for (let i = 0; i <= N; i++) {
      const z = D * (i / N - 0.5),
        end = !i || i === N,
        rr = r * (end ? 0.748 : 0.547),
        y = end ? r : 0.72 * r,
        x = cx + side * w * 0.45
      axle(p, black, x, y, z, rr, 0.083, 1)
      axle(p, steel, x + side * 0.04, y, z, 0.79 * rr, 0.054, 1)
      axle(p, charcoal, x + side * 0.072, y, z, 0.588 * rr, 0.037, 1)
      axle(p, black, x + side * 0.089, y, z, 0.329 * rr, 0.036)
      if (end)
        for (let j = 0; j < 8; j++)
          axle(
            p,
            bright,
            x + side * 0.099,
            y + 0.46 * rr * Math.cos((j * Math.PI) / 4),
            z + 0.46 * rr * Math.sin((j * Math.PI) / 4),
            0.027,
            0.022,
            1,
            6,
          )
    }
    const geo = new T.BoxGeometry(w, 0.126 * r, (circ / count) * 0.9)
    const mat = new T.MeshStandardMaterial({ color: 0x3a4145, metalness: 0.46, roughness: 0.74 })
    const plates = new T.InstancedMesh(geo, mat, count)
    plates.name = 'Track shoes'
    plates.castShadow = true
    plates.receiveShadow = true
    p.add(plates)
    const m = new T.Matrix4()
    let last = NaN
    function cycle(s) {
      const dist = (s.travel || 0) + cx * (s.yaw || 0)
      if (dist === last) return
      last = dist
      for (let i = 0; i < count; i++) {
        const t = ((((i * circ) / count + dist) % circ) + circ) % circ
        const radius = r * 0.936
        let a, y, z
        if (t < D) {
          a = 0
          y = r - radius
          z = t - 0.5 * D
        } else if (t < D + Math.PI * r) {
          a = (t - D) / r
          y = r - radius * Math.cos(a)
          z = D * 0.5 + radius * Math.sin(a)
        } else if (t < 2 * D + Math.PI * r) {
          a = Math.PI
          y = r + radius
          z = 1.5 * D + Math.PI * r - t
        } else {
          a = (t - 2 * D) / r
          y = r - radius * Math.cos(a)
          z = -D * 0.5 + radius * Math.sin(a)
        }
        // The corner of a rigid shoe reaches the floor before its
        // centre completes the lower arc around the sprocket.
        const sole = 0.063 * r * Math.abs(Math.cos(a)) + ((0.45 * circ) / count) * Math.abs(Math.sin(a))
        m.makeRotationX(-a).setPosition(cx, Math.max(y, sole), z)
        plates.setMatrixAt(i, m)
      }
      plates.instanceMatrix.needsUpdate = true
    }
    cycle({})
    plates.computeBoundingSphere()
    if (moves) anim.push(cycle)
  }
  function hydraulic(p, c, key, rod = 0.047) {
    const body = joint(p, 'Hydraulic cylinder'),
      piston = joint(p, 'Chrome rod')
    drum(body, c, 0, 0.5, 0, rod * 1.67, 1, [], 0, 12)
    for (const y of [0.09, 0.95]) drum(body, black, 0, y, 0, rod * 1.92, 0.067, [], 1, 12)
    drum(piston, bright, 0, 0.5, 0, rod, 1, [], 1, 12)
    const v = new T.Vector3(),
      w = new T.Vector3()
    return (from, to) => {
      v.fromArray(from)
      w.fromArray(to).sub(v)
      const d = w.length(),
        a = Math.min(key, d * 0.92)
      body.position.copy(v)
      body.quaternion.setFromUnitVectors(axis, w.normalize())
      body.scale.y = a
      piston.position.copy(v).addScaledVector(w, a * 0.99)
      piston.quaternion.copy(body.quaternion)
      piston.scale.y = d - 0.99 * a
    }
  }
  return {
    root,
    box,
    round,
    drum,
    axle,
    line,
    panel,
    decal,
    bars,
    ladder,
    beacon,
    vents,
    cab,
    wheel,
    track,
    hydraulic,
    joint,
    anim,
    finish,
  }
}
