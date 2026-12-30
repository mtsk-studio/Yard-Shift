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

export function heap(group) {
  const ring = new T.CylinderGeometry(0.245, 1.402, 0.756, 38, 10)
  const p = ring.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      y = p.getY(i)
    const rough = 0.037 * Math.sin(x * 13 + z * 11) + 0.03 * Math.cos(x * 7 - z * 17)
    p.setY(i, y + rough * Math.max(0, Math.min(1, 4 * (y + 0.378))))
  }
  ring.computeVertexNormals()
  const rock = new T.Mesh(ring, new T.MeshStandardMaterial({ color: 0x705339, roughness: 1 }))
  rock.position.y = 0.364
  rock.castShadow = rock.receiveShadow = true
  group.add(rock)
  crushedRock(group, 645, (random, i) => {
    const a = random() * Math.PI * 2
    const r = 1.54 * Math.sqrt(random())
    const h = Math.max(0.01, 0.747 - 0.64 * Math.max(0, r - 0.22))
    const scale = 0.028 + 0.115 * random() ** 2
    return [Math.sin(a) * r, h + scale * 0.068, Math.cos(a) * r, scale * (r > 1.4 ? 0.47 : 1)]
  })
}
