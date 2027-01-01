import * as T from 'three'
import { relief, bedHeight } from './soil.js'
import { crushedRock, earthMaterial } from './aggregate.js'
const { min, max, abs, sin, cos } = Math
const clamp = (x) => max(0, min(1, x))
function colours(geometry) {
  const c = new T.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3)
  geometry.setAttribute('color', c)
  return c
}
function setTone(attr, k, pigment, d, warm = 0) {
  attr.setXYZ(k, pigment.r * d * (1 + warm), pigment.g * d, pigment.b * d * (1 - warm))
}
function patch(parent, name, geometry, material) {
  const mesh = new T.Mesh(geometry, material)
  mesh.name = name
  mesh.receiveShadow = mesh.castShadow = true
  geometry.computeVertexNormals()
  parent.add(mesh)
  return mesh
}
// The quarry floor is one continuous mesh. It includes layered cut faces,
// vehicle ruts, run-off channels and spill fans outside the operating pad.
export function quarry(parent, s) {
  const b = s.clay,
    sand = b.sand
  const material = earthMaterial(sand, !sand)
  const compact = typeof innerWidth !== 'undefined' && innerWidth < 800
  if (s.place === 'mud') {
    const ground = new T.PlaneGeometry(76, 89, compact ? 108 : 160, compact ? 128 : 188).rotateX(-Math.PI / 2)
    const vertices = ground.attributes.position,
      uv = ground.attributes.uv,
      colors = colours(ground)
    const hue = new T.Color(sand ? 0xd9b483 : 0x906349)
    const field = (x, z) => {
      const m = relief(0.34 * x + 6, 0.39 * z + 5),
        q = relief(0.93 * x, z * 0.84 + 7)
      const shoulder = clamp((Math.max(abs(x) * 0.86, abs(z) * 0.58) - 4.8) / 5.5)
      const face = -x - 10.4 + 2.31 * sin(z * 0.22) + 3.9 * (m - 0.45)
      const berm = clamp(face * 0.39) * clamp((11.7 - face) * 0.235) * clamp((29 - abs(z + 1)) * 0.18)
      const spine = 2.4 + 1.07 * sin(z * 0.29) + 1.58 * q
      const cut = berm * (spine + 0.107 * sin(6.8 * face + q * 5))
      const edge = clamp((abs(x) - 19) / 10) + clamp((abs(z) - 26) / 9)
      const rut = abs(abs(x) - 1.16)
      const track = clamp(1 - rut * 3.5) * clamp((z - 0.7) * 2) * clamp((17 - z) * 0.27)
      const y =
        0.006 + 0.012 * (q - 0.45) + shoulder * (0.043 + 0.234 * m * m + 0.21 * q * q) + 0.19 * m * edge + cut
      return [y, m, q, track, berm]
    }
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i),
        z = vertices.getZ(i)
      const [h, m, q, track, berm] = field(x, z)
      const layer = sin(13 * h + 0.31 * z + q * 1.64)
      const light = (0.68 + 0.51 * m + 0.37 * (q - 0.5) + berm * (0.124 * layer - 0.163)) * (1 - 0.31 * track)
      setTone(colors, i, hue, light, (m - 0.5) * 0.33 + 0.061 * layer)
      vertices.setY(i, h)
      uv.setXY(i, x * 0.47 + 0.28 * q + 0.17 * m, z * 0.56 + 0.32 * m + 0.11 * q)
    }
    const apron = patch(parent, 'Excavation · weathered cut and spoil fans', ground, material)
    apron.castShadow = false
    crushedRock(parent, compact ? 600 : 1250, (rng) => {
      const x = (rng() - 0.5) * 43,
        z = (rng() - 0.5) * 50
      const y = field(x, z)[0],
        r = (0.038 + 0.196 * rng() ** 3) * (abs(x) < 7 && abs(z) < 11 ? 0.19 : 1)
      return [x, y + r * 0.04, z, r]
    })
  }
  const geo = new T.PlaneGeometry((b.n - 1) * b.step, (b.n - 1) * b.step, b.n - 1, b.n - 1).rotateX(
    -Math.PI / 2,
  )
  const pos = geo.attributes.position,
    tex = geo.attributes.uv,
    tint = colours(geo)
  pos.setUsage(T.DynamicDrawUsage)
  tint.setUsage(T.DynamicDrawUsage)
  const normal = geo.attributes.normal.setUsage(T.DynamicDrawUsage)
  const base = new T.Color(sand ? 0xf2c587 : 0x925339)
  const grain = new Float32Array(pos.count)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i)
    const r = relief(x * 1.6, z * 1.6)
    const layer = relief(3.64 * x + 1.42 * z, 1.98 * z - 1.13 * x)
    grain[i] = 0.77 + 0.33 * r + 0.23 * layer + 0.046 * sin(9.6 * z + 4.75 * x + 3.9 * r)
    tex.setXY(i, x * 0.75 + 0.126 * r, z * 0.83 + 0.164 * r)
  }
  const bank = patch(parent, 'Excavation · live cut surface', geo, material)
  bank.position.set(b.x, 0, b.z)
  bank.frustumCulled = false
  // Survey ribbons follow the live ground. Gaps mark the boundaries of the
  // individual bucket-width cuts instead of covering the soil with floor decals.
  const ribbons = []
  if (sand && s.job) {
    const mats = [0xfaf1d9, 0xff9011, 0x20ad8d].map(
      (color) => new T.MeshBasicMaterial({ color, side: T.DoubleSide }),
    )
    for (const [index, p] of s.job.cuts.entries()) {
      const line = s.job.cuts.filter((q) => q.path === p.path)
      const prev = line[max(0, p.section - 2)],
        next = line[min(line.length - 1, p.section)]
      const ang = Math.atan2(next.x - prev.x, next.z - prev.z)
      if (p.section === 1) {
        const x = p.x,
          z = p.z - 0.69,
          y = bedHeight(b, x, z)
        const pole = new T.Mesh(
          new T.CylinderGeometry(0.016, 0.019, 0.83, 8),
          new T.MeshStandardMaterial({ color: 0xe8d4b7 }),
        )
        pole.position.set(x, y + 0.34, z)
        pole.castShadow = true
        parent.add(pole)
        const tag = new T.Mesh(
          new T.BoxGeometry(0.24, 0.14, 0.012),
          new T.MeshStandardMaterial({ color: p.path === 1 ? 0xff740f : 0x19b2b5 }),
        )
        tag.position.set(x + 0.11, y + 0.67, z)
        parent.add(tag)
        for (let a = 0; a < p.path; a++) {
          const stripe = new T.Mesh(
            new T.BoxGeometry(0.023, 0.108, 0.014),
            new T.MeshStandardMaterial({ color: 0xfff7dc }),
          )
          stripe.position.set(x + 0.079 + a * 0.052, y + 0.67, z)
          parent.add(stripe)
        }
      }
      const width = s.m.id === 'cobalt' ? 0.49 : 0.58
      for (const side of [-1, 1]) {
        const ribbon = new T.PlaneGeometry(0.059, 0.58, 1, 9).rotateX(-Math.PI / 2)
        const q = ribbon.attributes.position
        for (let k = 0; k < q.count; k++) {
          const dx = q.getX(k) + side * width,
            dz = q.getZ(k)
          q.setXYZ(k, p.x + dx * cos(ang) + dz * sin(ang), 0, p.z - dx * sin(ang) + dz * cos(ang))
        }
        const mesh = new T.Mesh(ribbon, mats[0])
        mesh.frustumCulled = false
        parent.add(mesh)
        ribbons.push({ mesh, q, index, mats })
      }
    }
  }
  let version = -1,
    round = -1
  return () => {
    if (version === b.version && round === s.job?.round) return
    const changed = b.changed,
      full = version < 0 || !changed || version > b.version
    b.changed = null
    version = b.version
    round = s.job?.round
    const h = b.heights,
      n = b.n,
      x0 = full ? 0 : max(0, changed.x0 - 1),
      x1 = full ? n - 1 : min(n - 1, changed.x1 + 1),
      z0 = full ? 0 : max(0, changed.z0 - 1),
      z1 = full ? n - 1 : min(n - 1, changed.z1 + 1)
    // Central differences need a one-cell halo around the displaced patch.
    // Rebuild the whole grid only on first load and on a replay seek.
    for (let j = z0; j <= z1; j++)
      for (let i = x0; i <= x1; i++) {
        const k = j * n + i,
          height = h[k],
          exposed = clamp((b.initial[k] - height) * 4.6),
          dx = h[i ? k - 1 : k] - h[i === n - 1 ? k : k + 1],
          dz = h[j ? k - n : k] - h[j === n - 1 ? k : k + n],
          dy = 2 * b.step,
          inv = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz),
          strata = sin(34 * height + pos.getX(k) * 1.75),
          scuff = clamp((height - b.initial[k]) * 5),
          damp = sand ? 0.24 : 0.34
        // Keep the skirt below grade so the material ends at its actual
        // footprint, including where a cut has exposed bare pavement.
        pos.setY(k, height + 0.003 - 0.036 * (1 - clamp(height / 0.022)))
        normal.setXYZ(k, dx * inv, dy * inv, dz * inv)
        setTone(
          tint,
          k,
          base,
          grain[k] * (1 - exposed * damp + exposed * 0.083 * strata + 0.052 * scuff),
          0.049 * strata - 0.047 * exposed,
        )
      }
    for (const attr of [pos, normal, tint]) {
      attr.clearUpdateRanges()
      attr.addUpdateRange((z0 * n + x0) * 3, ((z1 - z0) * n + x1 - x0 + 1) * 3)
      attr.needsUpdate = true
    }
    for (const { mesh, q, index, mats } of ribbons) {
      mesh.material = mats[index === round ? 1 : index < round ? 2 : 0]
      for (let k = 0; k < q.count; k++) q.setY(k, 0.031 + bedHeight(b, q.getX(k), q.getZ(k)))
      q.needsUpdate = true
    }
  }
}
