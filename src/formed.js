import * as T from 'three'
// Section lofts. Each profile is an ordered loop in machine coordinates.
export function formed(parent, name, colour, loops, options = {}) {
  const geo = new T.BufferGeometry(),
    points = [],
    ix = []
  const n = loops[0].length
  for (let j = 0; j < loops.length; j++) {
    for (let i = 0; i < n; i++) {
      points.push(...loops[j][i])
      if (j > 0 && (!options.open || i < n - 1)) {
        const a = j * n + i,
          b = j * n + ((i + 1) % n)
        ix.push(a - n, b - n, b, a - n, b, a)
      }
    }
  }
  if (!options.open && !options.endsOpen) {
    const l = n * (loops.length - 1)
    for (let i = 1; i < n - 1; i++) ix.push(0, i + 1, i, l, l + i, l + i + 1)
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setIndex(ix)
  geo.computeVertexNormals()
  const mat = colour.isMaterial
    ? colour
    : new T.MeshStandardMaterial({
        color: colour,
        metalness: 0.24,
        roughness: 0.44,
        side: T.DoubleSide,
        flatShading: !options.smooth,
      })
  const obj = new T.Mesh(geo, mat)
  obj.name = name
  parent.add(obj)
  obj.castShadow = !mat.transparent
  obj.receiveShadow = true
  return obj
}
export function fuselage(p, n, c, sections, exponent = 0.72) {
  const shape = (x) => Math.sign(x) * Math.abs(x) ** exponent
  return formed(
    p,
    n,
    c,
    sections.map(([z, y, w, h]) =>
      Array.from({ length: 32 }, (_, i) => {
        const a = (i * Math.PI) / 16
        return [w * shape(Math.cos(a)), y + h * shape(Math.sin(a)), z]
      }),
    ),
    { smooth: true },
  )
}
export function panel(p, n, c, a, b, d, e) {
  return formed(
    p,
    n,
    c,
    [
      [a, b],
      [e, d],
    ],
    { open: true },
  )
}
export function glazing() {
  return new T.MeshPhysicalMaterial({
    color: 0x134363,
    metalness: 0.27,
    roughness: 0.14,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.73,
    depthWrite: false,
    side: T.DoubleSide,
  })
}
export function label(p, t, ink, x, y, z, w, h, yaw = 0, roll = 0, bg = null) {
  if (typeof document === 'undefined') return
  const cv = document.createElement('canvas')
  cv.width = 768
  cv.height = 160
  const ctx = cv.getContext('2d')
  if (bg) {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 768, 160)
  }
  ctx.font = '900 137px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = ink
  ctx.fillText(t, 384, 88, 738)
  const map = new T.CanvasTexture(cv)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshStandardMaterial({
      map,
      transparent: true,
      depthWrite: false,
      roughness: 0.52,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  )
  m.name = t
  p.add(m)
  m.position.set(x, y, z)
  m.rotation.set(0, yaw, roll, 'YXZ')
  return m
}
export function torus(parent, c, x, y, z, r, th, axis = 'x') {
  const mesh = new T.Mesh(
    new T.TorusGeometry(r, th, 10, 30),
    new T.MeshStandardMaterial({ color: c, roughness: 0.61, metalness: 0.16 }),
  )
  mesh.rotation.set(axis === 'y' ? Math.PI / 2 : 0, axis === 'x' ? Math.PI / 2 : 0, 0)
  mesh.position.set(x, y, z)
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}
export function beam(k, p, c, a, b, r) {
  k.bar(p, c, a, b, r, r, true)
}
export function tube(k, p, c, r, ...path) {
  for (let i = 1; i < path.length; i++) beam(k, p, c, path[i - 1], path[i], r)
}
export function lantern(p, c, x, y, z, r) {
  const b = new T.Mesh(
    new T.SphereGeometry(r, 10, 8),
    new T.MeshBasicMaterial({ color: c, toneMapped: false }),
  )
  b.position.set(x, y, z)
  p.add(b)
  return b
}

export function stoneBatch(parent, n, rand, generate) {
  const geo = new T.DodecahedronGeometry(1, 0)
  const p = geo.attributes.position
  for (let j = 0; j < p.count; j++) {
    const x = p.getX(j),
      y = p.getY(j),
      z = p.getZ(j)
    const r = 0.88 + 0.15 * Math.cos(8.4 * x - 4 * y + 7 * z)
    p.setXYZ(j, r * (x + 0.23 * y), r * y, r * (z + 0.12 * y))
  }
  geo.computeVertexNormals()
  const rocks = new T.InstancedMesh(
    geo,
    new T.MeshStandardMaterial({ flatShading: true, roughness: 0.92 }),
    n,
  )
  const o = new T.Object3D()
  let count = 0
  for (let i = 0; i < n; i++) {
    const v = generate(i)
    if (!v) continue
    const [x, y, z, w, h, d] = v
    o.position.set(x, y, z)
    o.rotation.set(rand() * 0.4, rand() * 6.28, rand() * 0.41)
    o.scale.set(w, h, d)
    o.updateMatrix()
    rocks.setMatrixAt(count, o.matrix)
    rocks.setColorAt(
      count++,
      new T.Color().setHSL(0.08 + rand() * 0.07, 0.053 + rand() * 0.091, 0.061 + rand() * 0.152),
    )
  }
  rocks.count = count
  rocks.name = 'Rock outcrop'
  rocks.receiveShadow = rocks.castShadow = true
  parent.add(rocks)
}
