import * as T from 'three'

// Faceted crushed stone. Vary grain scale and fracture planes without one draw
// call per particle. The underside is darkened to seat the heap on the ground.
export function crushedRock(parent, count, scatter, seed = 5683) {
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const geo = new T.IcosahedronGeometry(1, 0)
  const { position: p } = geo.attributes,
    n = p.count
  const pos = new Float32Array(3 * count * n),
    rgb = new Float32Array(pos.length)
  const tones = [0x856446, 0x644b37, 0x927353, 0xb79a78, 0x817263, 0x695e53, 0x776150, 0x9e876e].map(
    (c) => new T.Color(c),
  )
  const rot = new T.Euler(),
    v = new T.Vector3()
  for (let i = 0; i < count; i++) {
    const [x, y, z, r] = scatter(random, i)
    const color = tones[Math.floor(random() * tones.length)]
    rot.set(random() * 6.28, random() * 6.28, random() * 6.28)
    const sx = r * (1.03 + 0.33 * random()),
      sy = r * (0.52 + 0.39 * random()),
      sz = r * (0.72 + 0.29 * random())
    const d = 1.6 + random() * 9
    for (let j = 0; j < n; j++) {
      v.fromBufferAttribute(p, j).applyEuler(rot)
      const f = 0.92 + 0.153 * Math.sin(7 * v.z + 4 * v.x + 2 * v.y + d)
      const at = (i * n + j) * 3
      pos[at] = x + v.x * f * sx
      pos[at + 1] = y + v.y * f * sy
      pos[at + 2] = z + v.z * f * sz
      const light = 0.76 + 0.38 * v.y
      rgb[at] = color.r * light
      rgb[at + 1] = color.g * light
      rgb[at + 2] = color.b * light
    }
  }
  geo.dispose()
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.BufferAttribute(pos, 3))
  shape.setAttribute('color', new T.BufferAttribute(rgb, 3))
  shape.computeVertexNormals()
  const stones = new T.Mesh(
    shape,
    new T.MeshStandardMaterial({ roughness: 0.96, metalness: 0, vertexColors: true }),
  )
  stones.name = 'Broken aggregate'
  stones.castShadow = stones.receiveShadow = true
  parent.add(stones)
  return stones
}

import { hash, noise, relief } from './soil.js'
const { sin, cos } = Math
const clamp = (v) => Math.max(0, Math.min(1, v))
// One tile of periodic sediment. Its red channel is also a grain-scale height map.
// Large shapes and cuts are displaced in metres on the shared CPU grid instead.
const tiles = new Map()
export function grains(sand, wet) {
  const kind = sand ? 'sand' : wet ? 'clay' : 'earth'
  if (!tiles.has(kind)) {
    const n = 256,
      data = new Uint8Array(n * n * 4)
    for (let z = 0; z < n; z++)
      for (let x = 0; x < n; x++) {
        const u = x / n,
          v = z / n
        const warp = noise(5 * u, 5 * v, 5)
        const drift =
          0.32 * noise(u * 8, v * 8, 8) +
          0.28 * noise(17 * u, 17 * v, 17) +
          0.22 * noise(38 * u, 38 * v, 38) +
          0.18 * noise(97 * u, 97 * v, 97)
        const lamina = sin(2 * Math.PI * (11 * u + 4 * v) + warp * 14 + drift * 11)
        const grit = hash(x + 112, z - 7)
        // Break long ripples into windward and lee faces. Clay has a finer
        // polished surface with darker seams between clods.
        const wave = 2 * Math.PI * (3 * u + 13 * v) + warp * 12 + drift * 4
        const ridge = Math.pow(0.5 + 0.5 * cos(wave), 3) * (1.1 - warp)
        const seam = Math.max(0, 1 - 23 * Math.abs(noise(u * 18, v * 18, 18) - 0.5))
        const val = clamp(
          0.695 +
            (drift - 0.5) * 0.68 +
            (sand ? 0.1 * ridge + 0.018 * lamina : wet ? -0.083 * seam + 0.023 * lamina : 0.035 * lamina) +
            (wet ? 0.23 : sand ? 0.44 : 0.37) * (grit - 0.5) +
            (grit > 0.967 ? 0.14 : grit < 0.032 ? -0.22 : 0),
        )
        const k = (z * n + x) * 4
        data[k] = 255 * val
        const mineral = (drift - 0.5) * 0.21 + (grit - 0.5) * 0.07
        data[k + 1] = 255 * clamp(val * (1 - 0.4 * mineral))
        data[k + 2] = 255 * clamp(val * (1 - mineral))
        data[k + 3] = 255
      }
    tiles.set(kind, data)
  }
  const tex = new T.DataTexture(tiles.get(kind), 256, 256)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}
export function earthMaterial(sand = false, wet = false) {
  const map = grains(sand, wet)
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    map,
    bumpMap: map,
    bumpScale: sand ? 0.009 : wet ? 0.011 : 0.01,
    roughness: wet ? 0.62 : 0.93,
    metalness: 0,
  })
  material.name = sand
    ? 'Sand · silicate grains'
    : wet
      ? 'Clay · wet aggregate'
      : 'Earth · screened aggregate'
  return material
}
export function heap(group, sand = false) {
  const width = 3.86
  const body = new T.PlaneGeometry(width, width, 50, 50).rotateX(-Math.PI / 2)
  const pos = body.attributes.position,
    uv = body.attributes.uv
  const colors = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
  const tone = new T.Color(sand ? 0xe7b874 : 0x977052)
  const height = (x, z) => {
    const r = relief(x * 2.8 + 16, z * 2.8 + 38)
    const cone = 0.875 - 0.586 * Math.hypot((x + 0.094) * 0.91, z + 0.08 * sin(x * 4))
    const flank = 0.46 - 0.47 * Math.hypot(x - 0.77, z + 0.19)
    const toe = Math.max(cone, flank) + 0.19 * (r - 0.53) + 0.032 * sin(x * 7.6 + z * 5)
    return Math.max(-0.055, toe) * clamp((1.93 - Math.max(Math.abs(x), Math.abs(z))) * 3) - 0.018
  }
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      h = height(x, z)
    const v = 0.74 + 0.46 * noise(x * 4, z * 4) + 0.055 * sin(z * 18 + 4 * x)
    pos.setY(i, h)
    uv.setXY(i, x * 0.82, z * 0.82)
    colors.setXYZ(i, tone.r * v, tone.g * v, tone.b * v)
  }
  // Trim the buried grid, so even on the raised skip floor there is no square skirt.
  const triangles = []
  for (let i = 0; i < body.index.count; i += 3) {
    const a = body.index.getX(i),
      b = body.index.getX(i + 1),
      c = body.index.getX(i + 2)
    if (Math.max(pos.getY(a), pos.getY(b), pos.getY(c)) > 0) triangles.push(a, b, c)
  }
  body.setIndex(triangles)
  body.setAttribute('color', colors)
  body.computeVertexNormals()
  const rock = new T.Mesh(body, earthMaterial(sand))
  rock.castShadow = rock.receiveShadow = true
  rock.name = 'Stockpile · displaced loose fill'
  group.add(rock)
  crushedRock(group, sand ? 315 : 655, (random) => {
    const x = 3.54 * (random() - 0.5),
      z = 3.54 * (random() - 0.5),
      h = height(x, z)
    const scale = (sand ? 0.014 : 0.026) + (sand ? 0.033 : 0.071) * random() ** 2
    return [x, Math.max(h, 0.008), z, scale * (h < 0 ? 0.49 : 1)]
  })
}
