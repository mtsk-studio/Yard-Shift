import * as T from 'three'

// Part-local UVs keep scratches fixed to a moving cylinder or wheel. Bake a
// single seeded, mipmapped enamel map per machine, including low panel grime.
function enamel(m) {
  let seed = Array.from(m.id).reduce((a, c) => Math.imul(a, 31) + c.charCodeAt(0), 37)
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const c = canvas.getContext('2d'),
    img = c.createImageData(512, 512)
  for (let i = 0; i < img.data.length; i += 4) {
    const k = 247 + rnd() * 8 - (rnd() < 0.029 ? rnd() * 49 : 0)
    img.data[i] = img.data[i + 1] = img.data[i + 2] = k
    img.data[i + 3] = 255
  }
  c.putImageData(img, 0, 0)
  for (let i = 0; i < 360; i++) {
    const x = 512 * rnd(),
      y = 512 * rnd()
    const size = 7 + rnd() * 35,
      grad = c.createRadialGradient(x, y, 0, x, y, size)
    grad.addColorStop(0, '#6939190a')
    grad.addColorStop(1, '#83513a00')
    c.fillStyle = grad
    c.fillRect(x - size, y - size, size * 2, size * 2)
  }
  for (let i = 0; i < (m.heel ? 85 : 155); i++) {
    const x = 512 * rnd(),
      y = 512 * rnd(),
      l = 2 + rnd() ** 3 * 36
    c.save()
    c.translate(x, y)
    c.rotate(rnd() * Math.PI)
    c.fillStyle = '#36210d52'
    c.fillRect(0, 0, l, 0.3 + rnd() * 0.95)
    c.fillStyle = '#ffffffc9'
    c.fillRect(0, 1, l * 0.89, 0.64)
    for (let j = 0; j < 8; j++) {
      c.fillStyle = '#48342248'
      c.fillRect(rnd() * l, rnd() * 6 - 3, rnd() * 2, rnd() * 1.45)
    }
    c.restore()
  }
  const tex = new T.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 2
  tex.colorSpace = T.SRGBColorSpace
  return tex
}
export function finishRig(m, rig) {
  if (typeof document === 'undefined') return rig
  const paint = enamel(m)
  const scale = m.heel ? 0.76 : m.pivot ? 0.4 : 0.59
  const handled = new Set()
  rig.root.updateMatrixWorld(true)
  rig.root.traverse((o) => {
    const g = o.geometry,
      mat = o.material
    if (
      !o.isMesh ||
      !mat?.isMeshStandardMaterial ||
      mat.transparent ||
      mat.emissive?.getHex() ||
      !mat.vertexColors ||
      (mat.map && mat.map !== paint)
    )
      return
    const { position: p, normal: n, color: c } = g.attributes
    if (!p || !c || !n || handled.has(g)) return
    handled.add(g)
    const uv = new Float32Array(p.count * 2)
    const e = o.matrixWorld.elements
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const a = Math.abs(n.getX(i)),
        b = Math.abs(n.getY(i)),
        d = Math.abs(n.getZ(i))
      uv[2 * i] = (a > b && a > d ? z : x) * scale
      uv[2 * i + 1] = (b > a && b > d ? z : y) * scale
      const height = x * e[1] + y * e[5] + z * e[9] + e[13]
      const shade = Math.min(1, Math.max(0, 1 - height / (m.heel ? 0.5 : 1.3)))
      const dust = shade * shade * (m.heel ? 0.032 : 0.123)
      const r = c.getX(i),
        v = c.getY(i),
        u = c.getZ(i)
      const bright = 1.055 + 0.039 * n.getY(i) - 0.142 * shade
      c.setXYZ(i, r * bright + dust * 0.276, v * bright + dust * 0.142, u * bright + dust * 0.056)
    }
    g.setAttribute('uv', new T.BufferAttribute(uv, 2))
    mat.map = paint
    mat.roughnessMap = paint
  })
  return rig
}

// Lofted panels have no stock UVs. Split their edge normals for separate
// planar projections on each face. Keep the map in local space as parts turn.
export function surfaceFinish(m, rig) {
  if (typeof document === 'undefined') return rig
  const tex = enamel(m)
  const seen = new Set()
  rig.root.traverse((o) => {
    const mat = o.material
    if (!o.isMesh || !mat?.isMeshStandardMaterial || mat.transparent || mat.map || mat.emissive?.getHex())
      return
    if (o.isInstancedMesh) {
      if (o.geometry.attributes.uv) {
        mat.map = tex
        mat.roughnessMap = tex
      }
      return
    }
    if (!o.geometry.attributes.uv && !seen.has(o.geometry)) {
      const before = o.geometry,
        geo = before.index ? before.toNonIndexed() : before
      if (before !== geo) {
        o.geometry = geo
        before.dispose()
      }
      geo.computeVertexNormals()
      const { position: p, normal: n } = geo.attributes,
        uv = []
      if (!n || !p) return
      for (let j = 0; j < p.count; j++) {
        const x = Math.abs(n.getX(j)),
          y = Math.abs(n.getY(j)),
          z = Math.abs(n.getZ(j))
        uv.push(
          (x > y && x > z ? p.getZ(j) : p.getX(j)) * 0.888,
          (y > x && y > z ? p.getZ(j) : p.getY(j)) * 0.888,
        )
      }
      geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      seen.add(geo)
    }
    mat.map = tex
    mat.roughnessMap = tex
    mat.metalness = 0.29
    mat.roughness = 0.52
  })
  return rig
}
