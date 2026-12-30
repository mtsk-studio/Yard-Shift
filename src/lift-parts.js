import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const dark = 0x27313c,
  black = 0x10191e,
  metal = 0x627281,
  bright = 0xb9c8d3,
  rubber = 0x232528,
  red = 0xd6311b,
  amber = 0xffb817,
  white = 0xe8f5f9
export const pair = [-1, 1],
  v = (...p) => new T.Vector3(...p)
const { sin, cos, PI } = Math
const up = v(0, 1, 0)
export function pivot(parent, name, x = 0, y = 0, z = 0) {
  const child = new T.Group()
  child.name = name
  child.position.set(x, y, z)
  parent.add(child)
  return child
}

// One draw per rigid assembly. Vertex colours preserve high-detail hardware without
// hundreds of material switches. Builders are used only during machine creation.
export class Parts {
  constructor(parent) {
    this.parent = parent
    this.items = []
  }
  shape(g, c, x, y, z, rotation) {
    const geometry = g.index ? g.toNonIndexed() : g
    if (rotation) geometry.applyQuaternion(rotation)
    geometry.translate(x, y, z)
    geometry.deleteAttribute('uv')
    const count = geometry.attributes.position.count
    const rgb = new T.Color(c),
      data = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) rgb.toArray(data, 3 * i)
    geometry.setAttribute('color', new T.BufferAttribute(data, 3))
    this.items.push(geometry)
  }
  box(c, x, y, z, w, h, d, r = 0, rx = 0, ry = 0, rz = 0) {
    const g = r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d)
    this.shape(
      g,
      c,
      x,
      y,
      z,
      rx || ry || rz ? new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)) : null,
    )
  }
  cylinder(c, x, y, z, r, length, axis = 'y', n = 16) {
    const g = new T.CylinderGeometry(r, r, length, n)
    if (axis === 'x') g.rotateZ(PI / 2)
    if (axis === 'z') g.rotateX(PI / 2)
    this.shape(g, c, x, y, z)
  }
  rod(c, a, b, r, n = 12) {
    const start = v(...a),
      end = v(...b),
      dir = end.clone().sub(start),
      mid = start.lerp(end, 0.5)
    const g = new T.CylinderGeometry(r, r, dir.length(), n)
    this.shape(g, c, ...mid.toArray(), new T.Quaternion().setFromUnitVectors(up, dir.normalize()))
  }
  ring(c, x, y, z, r, t, axis = 'x') {
    const g = new T.TorusGeometry(r, t, 8, 32)
    if (axis === 'x') g.rotateY(PI / 2)
    if (axis === 'y') g.rotateX(PI / 2)
    this.shape(g, c, x, y, z)
  }
  // Formed hose and conduit runs are baked into their parent rigid assembly.
  hose(c, points, r = 0.009, n = 6) {
    const path = new T.CatmullRomCurve3(points.map((pt) => v(...pt)))
    this.shape(new T.TubeGeometry(path, (points.length - 1) * 3, r, n, false), c, 0, 0, 0)
  }
  finish(name, metalness = 0.32, roughness = 0.51) {
    const g = mergeGeometries(this.items)
    const mesh = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, metalness, roughness }))
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = true
    this.parent.add(mesh)
    this.items.length = 0
    return mesh
  }
}

export function decalFactory(spec) {
  if (typeof document === 'undefined') return () => {}
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 144
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#151e27'
  ctx.fillRect(0, 0, 640, 144)
  ctx.fillStyle = '#f9b425'
  for (let i = -1; i < 3; i++) {
    ctx.beginPath()
    ctx.moveTo(28 * i, 144)
    ctx.lineTo(28 * i + 53, 0)
    ctx.lineTo(28 * i + 70, 0)
    ctx.lineTo(28 * i + 17, 144)
    ctx.fill()
  }
  const [make, number] = spec.name.toUpperCase().split(' ')
  ctx.fillStyle = '#eff2f3'
  ctx.font = 'italic 1000 84px Arial'
  ctx.fillText(make, 139, 103, 296)
  ctx.fillStyle = '#ffcf56'
  ctx.font = '800 66px Arial'
  ctx.fillText(number, 457, 98, 164)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const mat = new T.MeshStandardMaterial({ map, roughness: 0.47 })
  return (parent, x, y, z, angle, width) => {
    const decal = new T.Mesh(new T.PlaneGeometry(width, width * 0.225), mat)
    decal.name = 'Data plate'
    decal.position.set(x, y, z)
    decal.rotation.y = angle
    parent.add(decal)
  }
}

export function wheel(parent, side, x, r, z, width, paint, cleats = false, twin = false) {
  const axle = pivot(parent, 'Axle', x, r, z)
  const hub = pivot(axle, 'Tyre')
  const p = new Parts(hub)
  const tread = cleats ? 0.093 : 0.039
  function tire(cx) {
    const rim = r * (1 - tread)
    p.cylinder(rubber, cx, 0, 0, rim, width * 0.91, 'x', 32)
    for (const k of pair) {
      p.ring(0x191d20, cx + k * width * 0.38, 0, 0, rim * 0.9, rim * 0.105)
      p.ring(0x141a1d, cx + k * width * 0.454, 0, 0, rim * 0.73, rim * 0.023)
    }
    // Shoulder ribs, moulded wear marks, crossed lugs on pneumatic tyres.
    const n = cleats ? 18 : 34
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * PI) / n
      for (const k of pair) {
        const b = a + (k === 1 ? 0 : 0.024)
        p.box(
          0x222629,
          cx + k * width * 0.223,
          r * cos(b) * (1 - tread / 2 - (cleats ? 0.0076 : r < 0.14 ? 0.0095 : 0.0039)),
          r * sin(b) * (1 - tread / 2 - (cleats ? 0.0076 : r < 0.14 ? 0.0095 : 0.0039)),
          width * 0.465,
          r * tread * 1.06,
          r * (cleats ? 0.147 : 0.123),
          0,
          b,
          k * (cleats ? 0.42 : 0.17),
        )
      }
      p.box(
        0x2a2e30,
        cx + side * width * 0.455,
        r * cos(a) * 0.76,
        r * sin(a) * 0.76,
        r * 0.016,
        r * 0.064,
        r * 0.036,
        0,
        a,
      )
    }
  }
  tire(0)
  if (twin) tire(-side * (width + 0.025))
  const face = side * width * 0.46
  p.cylinder(paint, face, 0, 0, r * 0.602, r * 0.078, 'x', 32)
  p.ring(paint, face + 0.04 * side * r, 0, 0, r * 0.55, r * 0.038)
  p.cylinder(dark, face + side * r * 0.033, 0, 0, r * 0.443, r * 0.065, 'x', 24)
  p.cylinder(metal, face + side * r * 0.077, 0, 0, r * 0.25, r * 0.128, 'x', 16)
  p.cylinder(black, face + side * r * 0.146, 0, 0, r * 0.177, r * 0.02, 'x', 12)
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    const dy = 0.348 * r * cos(a),
      dz = 0.348 * r * sin(a)
    p.cylinder(black, face + side * r * 0.064, dy, dz, r * 0.078, r * 0.032, 'x', 10)
    p.cylinder(metal, face + side * r * 0.083, dy, dz, r * 0.062, r * 0.019, 'x', 10)
    p.cylinder(black, face + side * r * 0.115, dy, dz, r * 0.021, r * 0.019, 'x', 8)
    p.cylinder(
      bright,
      face + side * r * 0.077,
      0.348 * r * cos(a),
      0.348 * r * sin(a),
      0.05 * r,
      0.07 * r,
      'x',
      6,
    )
  }
  p.cylinder(metal, face + side * r * 0.16, 0, 0, r * 0.094, r * 0.031, 'x', 12)
  p.cylinder(paint, face + side * r * 0.177, 0, 0, r * 0.07, r * 0.023, 'x', 8)
  p.cylinder(black, face + side * r * 0.072, r * 0.45, r * 0.19, r * 0.018, r * 0.05, 'x', 8)
  p.cylinder(amber, face + side * r * 0.108, r * 0.45, r * 0.19, r * 0.021, r * 0.024, 'x', 8)
  p.finish('Tyre, tread and eight-lug rim', 0.17, 0.71)
  // Fit every lug corner to the rolling circle throughout a revolution.
  let radius2 = r * r
  for (const part of hub.children) {
    const points = part.geometry?.attributes.position
    if (!points) continue
    for (let i = 0; i < points.count; i++)
      radius2 = Math.max(radius2, points.getY(i) ** 2 + points.getZ(i) ** 2)
  }
  hub.scale.y = hub.scale.z = r / Math.sqrt(radius2)
  return { axle, hub, r, x }
}

export function forkhead(parent, narrow = false) {
  const guide = narrow ? 0.442 : 0.504
  const slide = pivot(parent, 'Hydraulic sideshift')
  const mount = new Parts(parent),
    p = new Parts(slide)
  const tines = []
  for (const side of pair) {
    const tine = pivot(slide, side < 0 ? 'Left fork' : 'Right fork', side * 0.281)
    tines.push(tine)
    const shoe = new Parts(tine)
    shoe.box(metal, 0, -0.029, -0.45, 0.116, 0.05, 0.95, 0.008)
    shoe.box(metal, 0, -0.019, -1.027, 0.115, 0.034, 0.237, 0.006, -0.076)
    shoe.box(bright, 0, -0.003, -0.45, 0.114, 0.006, 0.9, 0.002)
    shoe.box(metal, 0, 0.259, 0.02, 0.118, 0.569, 0.06, 0.009)
    for (const y of [0.117, 0.493]) {
      shoe.box(black, 0, y, 0.077, 0.131, 0.081, 0.133, 0.009)
      shoe.box(dark, 0, y, 0.142, 0.131, 0.096, 0.023, 0.005)
      shoe.cylinder(metal, 0, y, 0.08, 0.022, 0.143, 'x')
    }
    shoe.cylinder(amber, 0, 0.559, 0.06, 0.016, 0.052)
    shoe.cylinder(metal, 0, 0.588, 0.06, 0.023, 0.012)
    shoe.rod(amber, [0, 0.585, 0.06], [side * 0.049, 0.595, 0.06], 0.009)
    // Inboard ends of the positioning rams track the two shoes.
    shoe.cylinder(bright, -side * 0.095, 0.202, 0.069, 0.014, 0.207, 'x')
    shoe.box(dark, 0, 0.2, 0.06, 0.045, 0.082, 0.067, 0.007)
    shoe.finish('Tapered fork, heel, keepers and locking pin', 0.56, 0.39)
    p.cylinder(metal, side * 0.106, 0.202, 0.069, 0.025, 0.209, 'x')
    p.cylinder(black, side * 0.205, 0.202, 0.069, 0.03, 0.025, 'x')
    p.box(dark, side * guide, 0.532, 0.101, 0.046, 1.008, 0.075, 0.009)
    for (const y of [0.14, 0.49]) {
      p.cylinder(bright, side * guide, y, 0.143, 0.019, 0.018, 'z', 6)
      mount.box(black, side * 0.24, y, 0.16, 0.109, 0.087, 0.032, 0.006)
      mount.cylinder(bright, 0, y, 0.162, 0.017, 0.626, 'x')
    }
    mount.box(dark, side * 0.345, 0.321, 0.116, 0.038, 0.12, 0.053, 0.008)
    mount.cylinder(metal, side * 0.345, 0.321, 0.145, 0.022, 0.016, 'z', 6)
    p.hose(
      black,
      [
        [side * 0.024, 0.225, 0.064],
        [side * 0.037, 0.261, 0.089],
        [side * 0.081, 0.279, 0.108],
        [side * 0.089, 0.314, 0.109],
      ],
      0.008,
    )
  }
  mount.cylinder(bright, 0, 0.321, 0.091, 0.019, 0.704, 'x')
  mount.finish('Sideshift guide rails and rod')
  p.cylinder(dark, 0, 0.321, 0.091, 0.036, 0.369, 'x')
  p.box(metal, 0, 0.32, 0.127, 0.092, 0.072, 0.038, 0.009)
  for (const side of pair) p.cylinder(metal, side * 0.176, 0.321, 0.091, 0.04, 0.029, 'x')
  for (let i = -4; i <= 4; i++) p.box(0x45515d, i * 0.104, 0.769, 0.102, 0.023, 0.48, 0.032)
  for (const y of [0.15, 0.493, 1.014])
    p.box(dark, 0, y, 0.1, guide * 2 + 0.032, y > 1 ? 0.047 : 0.08, 0.079, 0.008)
  for (let i = -5; i <= 5; i++) p.box(amber, i * 0.083, 1.015, 0.142, 0.052, 0.044, 0.004, 0, 0, 0.46)
  for (let i = -8; i <= 8; i++) p.box(black, i * 0.054, 0.535, 0.094, 0.018, 0.005, 0.06)
  p.finish('Fork positioner and load backrest', 0.55, 0.41)
  return (s) => {
    slide.position.x = s.sideShift || 0
    const half = (s.forkSpacing ?? 0.562) * 0.5
    tines[0].position.x = -half
    tines[1].position.x = half
  }
}
