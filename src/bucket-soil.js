import * as T from 'three'
import { earthMaterial, grains } from './aggregate.js'
import { hash, binSize, binStep } from './soil.js'

// Solve a free surface across the bucket cross section. The steel shell
// limits each column, while the fill fraction limits their total area.
// Y is local to the inside floor and +Z runs from the heel to the teeth.
export function bucketSoil(parent, width, height, depth) {
  const nx = 27,
    nz = 21
  const geo = new T.PlaneGeometry(width * 0.84, 1, nx, nz).rotateX(-Math.PI / 2)
  const p = geo.attributes.position
  const tint = new T.BufferAttribute(new Float32Array(4 * p.count), 4)
  geo.setAttribute('color', tint)
  const rows = []
  let maxArea = 0
  for (let j = 0; j <= nz; j++) {
    const u = j / nz
    const z = depth * (u * 0.931 - 0.079)
    const cap = height * Math.max(0.019, 0.897 - 0.81 * u - 0.152 * u * u)
    const floor = height * 0.135 * Math.max(0, 1 - u * 5) ** 2
    rows.push({ z, cap, floor })
    maxArea += cap - floor
    for (let i = 0; i <= nx; i++) {
      const k = j * (nx + 1) + i
      p.setZ(k, z)
      const c = 0.78 + hash(i, j) * 0.38
      tint.setXYZW(k, c, c, c, 0)
    }
  }
  const mat = earthMaterial(true)
  mat.side = T.DoubleSide
  mat.alphaTest = 0.18
  let sand = true
  const mesh = new T.Mesh(geo, mat)
  mesh.name = 'Bucket · moving spoil surface'
  mesh.frustumCulled = false
  mesh.receiveShadow = mesh.castShadow = true
  parent.add(mesh)
  let last = NaN,
    angle = NaN
  return (s, c) => {
    // Warm the matching material during scene setup, before the first cut.
    if (s.clay && sand !== s.clay.sand) {
      sand = s.clay.sand
      mat.map.dispose()
      mat.map = mat.bumpMap = grains(sand, !sand)
      mat.bumpScale = sand ? 0.009 : 0.011
      last = NaN
    }
    if (!s.fill || (last === s.fill && angle === c)) return
    last = s.fill
    angle = c
    mat.color.setHex(s.clay?.sand ? 0xf1be73 : 0x935b38)
    mat.roughness = s.clay?.sand ? 0.94 : 0.72
    const gradient = Math.tan(Math.min(1.18, c))
    const column = (row, y) => Math.max(row.floor, Math.min(row.cap, y + gradient * row.z))
    let lo = -2,
      hi = 1
    for (let k = 0; k < 12; k++) {
      const h = (lo + hi) * 0.5
      let area = 0
      for (const r of rows) area += column(r, h) - r.floor
      if (area < maxArea * s.fill) lo = h
      else hi = h
    }
    for (let j = 0; j <= nz; j++) {
      const r = rows[j],
        top = column(r, hi)
      for (let i = 0; i <= nx; i++) {
        const k = j * (nx + 1) + i
        const crest = Math.sin((j / nz) * Math.PI) * (1 - ((i * 2) / nx - 1) ** 2)
        const rough =
          0.027 * (hash(i, j) - 0.5) +
          (0.075 + 0.133 * s.fill) * crest +
          0.015 * Math.sin(i * 0.68 + j * 0.42) * crest
        const edge = i === 0 || i === nx || j === 0 || j === nz
        const depth = top - r.floor
        tint.setW(k, Math.min(1, depth * 140))
        p.setY(k, edge ? r.floor : top + rough * Math.min(1, depth * 12))
      }
    }
    p.needsUpdate = tint.needsUpdate = true
    geo.computeVertexNormals()
  }
}

// Render several grains per simulated parcel, with a deterministic spread.
// Reuse the stockpile geometry for deposits and instanced grains for flow.
function receivingBed(root, s) {
  const n = binSize
  const geo = new T.PlaneGeometry((n - 1) * binStep, (n - 1) * binStep, n - 1, n - 1).rotateX(-Math.PI / 2)
  const p = geo.attributes.position
  const tint = new T.BufferAttribute(new Float32Array(3 * p.count), 3)
  geo.setAttribute('color', tint)
  const mesh = new T.Mesh(geo, earthMaterial(s.clay.sand, !s.clay.sand))
  const hue = new T.Color(s.clay.sand ? 0xeabd73 : 0x935831)
  mesh.position.set(s.goal.x, 0.089, s.goal.z)
  mesh.frustumCulled = false
  mesh.castShadow = mesh.receiveShadow = true
  mesh.name = 'Skip · deposited material'
  root.add(mesh)
  let version = -1,
    delivered = -1
  return (b) => {
    mesh.visible = !!b.bin
    if (!b.bin || (version === b.binFrame && delivered === b.delivered)) return
    version = b.binFrame
    delivered = b.delivered
    for (let i = 0; i < p.count; i++) {
      const grain = hash(i, 3)
      const h = b.bin[i]
      p.setY(i, h > 0 ? h + 0.012 * grain : -0.025)
      const v = (0.79 + 0.35 * grain) * (0.83 + 0.17 * Math.min(1, h * 8))
      tint.setXYZ(i, hue.r * v, hue.g * v, hue.b * v)
    }
    p.needsUpdate = tint.needsUpdate = true
    geo.computeVertexNormals()
  }
}
export function soilStream(root, gravel, cargo, s) {
  const bin = s.hopper ? receivingBed(root, s) : null
  const dummy = new T.Object3D(),
    piles = []
  return (b) => {
    if (bin) {
      cargo.visible = false
      bin(b)
    }
    let n = 0
    for (const q of b.flights) {
      const count = b.sand ? 24 : 5
      const scale = Math.min(1.5, Math.cbrt(q.volume / (b.sand ? 0.0023 : 0.0038)))
      for (let j = 0; j < count && n < gravel.instanceMatrix.count; j++) {
        const k = q.seed * 13 + j
        const v = hash(k, 4),
          w = hash(k, 7),
          u = hash(k, 9)
        const spread = 0.09 + 0.19 * q.age
        const across = b.sand ? ((j + u) / count - 0.5) * (0.72 + 0.14 * q.age) - q.side : (u - 0.5) * spread
        const forward = (w - 0.5) * spread
        dummy.position.set(
          q.x + across * q.co + forward * q.si,
          q.y + (v - 0.5) * spread,
          q.z - across * q.si + forward * q.co,
        )
        dummy.rotation.set(b.sand ? 0.05 : w * 6, v * 7 + q.age * 5, b.sand ? 0.11 : u * 6)
        const r = scale * (0.47 + 0.68 * w)
        dummy.scale.set(r, r * (b.sand ? 2.3 + q.age * 4 : 1 + q.age), r * 0.82)
        dummy.updateMatrix()
        gravel.setMatrixAt(n++, dummy.matrix)
      }
    }
    gravel.count = n
    gravel.visible = n > 0
    if (n) {
      gravel.instanceMatrix.clearUpdateRanges()
      gravel.instanceMatrix.addUpdateRange(0, n * 16)
      gravel.instanceMatrix.needsUpdate = true
    }
    for (let i = 0; i < Math.max(b.spots.length, piles.length); i++) {
      const q = b.spots[i]
      if (!piles[i]) {
        const pile = cargo.children[0].clone()
        pile.name = 'Spilled soil'
        root.add(pile)
        piles.push(pile)
      }
      const pile = piles[i]
      pile.visible = !!q
      if (!q) continue
      pile.position.set(q.x, 0.013, q.z)
      pile.scale.setScalar(Math.cbrt(q.volume / 2.08))
      pile.rotation.y = i * 2.31
    }
  }
}
