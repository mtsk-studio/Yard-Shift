import * as T from 'three'
const { PI, cos, sin } = Math
export const steel = 0x475866,
  ink = 0x18222b,
  black = 0x10191e,
  light = 0xd4dfe2,
  chrome = 0x87969e,
  gold = 0xf6b724,
  orange = 0xe85a25,
  glass = 0x244353
export const sides = [-1, 1]
export function group(parent, name, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.name = name
  g.position.set(x, y, z)
  parent?.add(g)
  return g
}
export function kit() {
  const cube = new T.BoxGeometry(),
    round = new T.CylinderGeometry(0.5, 0.5, 1, 20),
    orb = new T.SphereGeometry(0.5, 24, 12)
  const mat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.47, metalness: 0.25 })
  const batches = new Map(),
    o = new T.Object3D(),
    up = new T.Vector3(0, 1, 0),
    axis = new T.Vector3()
  function push(g, geometry, color) {
    if (!batches.has(g)) batches.set(g, new Map())
    const target = batches.get(g)
    if (!target.has(geometry)) target.set(geometry, [])
    o.updateMatrix()
    target.get(geometry).push([o.matrix.clone(), color])
  }
  function box(g, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, geo = cube) {
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.rotation.set(rx, ry, rz)
    push(g, geo, color)
  }
  const cyl = (g, c, x, y, z, r, h, dir = 'y') =>
    box(g, c, x, y, z, r * 2, h, r * 2, dir === 'z' ? PI / 2 : 0, 0, dir === 'x' ? PI / 2 : 0, round)
  const egg = (g, c, x, y, z, w, h, d) => box(g, c, x, y, z, w, h, d, 0, 0, 0, orb)
  function bar(g, c, a, b, r, s = r, circle = false) {
    axis.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const d = axis.length()
    if (d < 0.0001) return
    o.position.set(...a).addScaledVector(axis, 0.5)
    o.scale.set(r, d, s)
    o.quaternion.setFromUnitVectors(up, axis.normalize())
    push(g, circle ? round : cube, c)
  }
  function link(g, c, r, w = r, circle = false) {
    const obj = group(g, 'Pin-to-pin linkage')
    box(obj, c, 0, 0.5, 0, r, 1, w, 0, 0, 0, circle ? round : cube)
    return (a, b) => {
      axis.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      obj.position.set(...a)
      obj.scale.y = maxLength(axis.length())
      obj.quaternion.setFromUnitVectors(up, axis.normalize())
    }
  }
  function maxLength(v) {
    return Math.max(v, 0.00001)
  }
  function wheel(g, x, r, z, w, c, steers, travel = true) {
    const knuckle = group(g, 'Steering knuckle', x, r, z),
      tyre = group(knuckle, 'Wheel')
    const k = Math.sign(x) || 1
    cyl(tyre, black, 0, 0, 0, r * 0.964, w, 'x')
    for (let i = 0; i < 24; i++) {
      const a = (i * PI) / 12
      box(tyre, ink, 0, sin(a) * r * 0.96, cos(a) * r * 0.96, w * 1.03, r * 0.171, r * 0.076, -a)
    }
    cyl(tyre, steel, w * k * 0.484, 0, 0, r * 0.69, w * 0.112, 'x')
    cyl(tyre, c, w * k * 0.525, 0, 0, r * 0.55, w * 0.12, 'x')
    cyl(tyre, chrome, w * k * 0.601, 0, 0, r * 0.21, w * 0.165, 'x')
    for (let i = 0; i < 8; i++)
      cyl(
        tyre,
        light,
        k * w * 0.607,
        cos((i * PI) / 4) * r * 0.36,
        sin((i * PI) / 4) * r * 0.36,
        r * 0.041,
        w * 0.052,
        'x',
      )
    return (s) => {
      knuckle.rotation.y = s.crabAngle
        ? -s.crabAngle
        : steers
          ? Math.atan2(
              Math.sin(s.steer) * steers,
              Math.cos(s.steer) + (x * Math.sin(s.steer)) / s.m.wheelbase,
            )
          : 0
      tyre.rotation.x = travel ? -(s.travel + x * s.yaw) / r : 0
    }
  }
  function rail(g, c, x, y, z, w, d) {
    box(g, steel, x, y - 0.062, z, w, 0.124, d)
    for (const k of sides) {
      for (const j of sides)
        cyl(g, c, x + k * (w * 0.5 - 0.035), y + 0.535, z + j * (d * 0.5 - 0.035), 0.024, 1.07)
      for (const h of [0.1, 0.54, 1.065]) {
        box(g, c, x + k * (w * 0.5 - 0.035), y + h, z, 0.042, h < 0.2 ? 0.165 : 0.044, d)
        box(g, c, x, y + h, z + k * (d * 0.5 - 0.035), w, h < 0.2 ? 0.165 : 0.044, 0.041)
      }
    }
  }
  function cab(g, c, x, y, z, w = 2.35, h = 2.11, d = 2.04) {
    const shell = group(g, 'Operator station', x, y, z)
    box(shell, c, 0, h * 0.25, 0, w, h * 0.5, d)
    box(shell, glass, 0, h * 0.722, 0, w * 0.974, h * 0.464, d * 0.971)
    box(shell, c, 0, h * 0.978, 0, w, 0.117, d)
    box(shell, ink, 0, h * 0.178, -d * 0.506, w * 0.63, h * 0.235, 0.066)
    for (let i = 0; i < 4; i++)
      box(shell, chrome, 0, h * (0.092 + i * 0.052), -d * 0.532, w * 0.52, 0.017, 0.022)
    for (const a of sides) {
      for (const b of sides) box(shell, c, w * a * 0.48, h * 0.703, d * b * 0.48, 0.09, h * 0.54, 0.09)
      box(shell, light, a * w * 0.39, h * 0.154, -d * 0.507, w * 0.16, 0.137, 0.07)
      box(shell, orange, a * w * 0.45, h * 0.21, -d * 0.508, 0.084, 0.071, 0.061)
      box(shell, ink, a * w * 0.503, h * 0.345, 0, 0.035, 0.065, 0.263)
      box(shell, steel, a * w * 0.556, h * 0.68, -d * 0.416, 0.087, 0.36, 0.15)
      bar(shell, black, [a * w * 0.45, h * 0.79, -d * 0.433], [a * w * 0.556, h * 0.79, -d * 0.416], 0.044)
      bar(shell, black, [a * w * 0.334, h * 0.509, -d * 0.493], [a * w * 0.063, h * 0.73, -d * 0.493], 0.023)
      cyl(shell, orange, a * w * 0.327, h + 0.124, 0.087, 0.071, 0.16)
      for (let i = 0; i < 3; i++)
        box(
          shell,
          steel,
          w * a * 0.481 + 0.015 * a,
          h * (0.04 + i * 0.086),
          d * 0.18,
          0.106,
          0.034,
          d * 0.343,
        )
    }
    box(shell, steel, 0, 0.046, -d * 0.531, w, 0.12, 0.17)
  }
  function finish() {
    for (const [g, geo] of batches)
      for (const [shape, list] of geo) {
        const mesh = new T.InstancedMesh(shape, mat, list.length),
          colour = new T.Color()
        list.forEach(([m, c], i) => {
          mesh.setMatrixAt(i, m)
          mesh.setColorAt(i, colour.setHex(c))
        })
        mesh.castShadow = mesh.receiveShadow = true
        mesh.name = g.name + ' / details'
        g.add(mesh)
      }
    batches.clear()
  }
  return { box, cyl, egg, bar, link, wheel, rail, cab, finish }
}
