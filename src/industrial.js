import * as T from 'three'
import { group, kit, black, ink, steel, chrome, light, orange, gold, sides } from './kit.js'
import { seedRandom, canopy } from './alpine.js'
import { label, torus, stoneBatch, tube } from './formed.js'
import { hazard, press, workLamp, wrap } from './fabrication.js'
const { min, max, abs, sin, cos, PI } = Math
// Material and equipment lifts share the same hook datum. The slings
// converge at 1.90 m above the bottom so rigging and pickup stay aligned.
export function cargoRig(p, s) {
  const m = s.m,
    k = kit(),
    { box, cyl } = k
  const coil = ['brutus', 'tundra', 'summit', 'bridge'].includes(m.id)
  const pipe = ['spire', 'vertex', 'kestrel', 'portal'].includes(m.id)
  const c = coil ? 0x3d7a8f : pipe ? 0xa4532f : 0x297b78
  for (const a of sides) {
    box(p, steel, 0, 0.076, a * 0.661, 2.288, 0.152, 0.153)
    box(p, c, 0, 0.155, a * 0.659, 2.289, 0.041, 0.179)
    box(p, steel, 1.04 * a, 0.103, 0, 0.136, 0.135, 1.497)
    for (const b of sides) {
      const x = 1.034 * a,
        z = 0.659 * b
      tube(k, p, black, 0.026, [x, 0.843, z], [0, 1.9, 0])
      tube(k, p, orange, 0.041, [x, 0.843, z], [x * 0.86, 0.991, z * 0.86])
      tube(k, p, orange, 0.039, [x * 0.14, 1.752, z * 0.14], [0, 1.9, 0])
      cyl(p, steel, x, 0.515, z, 0.043, 0.75)
      torus(p, gold, x, 0.837, z, 0.073, 0.021, 'z')
      for (const y of [0.176, 0.729]) box(p, c, x, y, z, 0.122, 0.109, 0.145)
    }
    tube(k, p, c, 0.054, [-1.047, 0.784, a * 0.666], [1.047, 0.784, a * 0.666])
  }
  if (coil) {
    for (const a of sides) {
      const x = a * 0.431
      for (let j = -1; j <= 1; j++) {
        const u = x + j * 0.222
        const mesh = new T.Mesh(
          new T.CylinderGeometry(0.393, 0.393, 0.211, 40, 1, true),
          new T.MeshStandardMaterial({
            color: 0x78838c,
            metalness: 0.62,
            roughness: 0.401,
            side: T.DoubleSide,
          }),
        )
        mesh.rotation.z = PI / 2
        mesh.position.set(u, 0.547, 0)
        mesh.castShadow = true
        p.add(mesh)
        for (const end of sides) {
          const edge = new T.Mesh(
            new T.RingGeometry(0.154, 0.393, 46),
            new T.MeshStandardMaterial({
              color: 0xb0b7bc,
              metalness: 0.518,
              roughness: 0.45,
              side: T.DoubleSide,
            }),
          )
          edge.rotation.y = PI / 2
          edge.position.set(u + end * 0.105, 0.547, 0)
          p.add(edge)
        }
        torus(p, ink, u, 0.547, 0, 0.394, 0.012)
      }
      for (const b of sides) box(p, 0xa27949, x, 0.197, b * 0.237, 0.821, 0.176, 0.145, b * 0.476)
    }
  } else if (pipe) {
    // Three saddled rows of bundled pipe, with hollow end bores.
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 5 - j; i++) {
        const y = 0.292 + j * 0.229,
          z = (i - (4 - j) / 2) * 0.266
        cyl(p, 0x657683, 0, y, z, 0.129, 1.908, 'x')
        for (const side of sides) {
          cyl(p, light, 0.955 * side, y, z, 0.13, 0.015, 'x')
          cyl(p, black, 0.966 * side, y, z, 0.105, 0.014, 'x')
        }
      }
    for (const a of sides)
      tube(
        k,
        p,
        orange,
        0.042,
        [a * 0.642, 0.164, -0.656],
        [a * 0.642, 0.387, -0.619],
        [a * 0.642, 0.894, -0.346],
        [a * 0.642, 0.894, 0.346],
        [a * 0.642, 0.387, 0.619],
        [a * 0.642, 0.164, 0.656],
      )
  } else {
    box(p, ink, 0, 0.177, 0, 1.981, 0.047, 1.312)
    for (const a of sides) {
      cyl(p, c, -0.106, 0.551, a * 0.321, 0.303, 1.434, 'x')
      for (let j = -4; j <= 4; j++) cyl(p, steel, j * 0.123 - 0.19, 0.551, a * 0.321, 0.321, 0.048, 'x')
      for (const b of sides) {
        cyl(p, chrome, b * 0.698 - 0.106, 0.551, a * 0.321, 0.316, 0.044, 'x')
        cyl(p, ink, b * 0.729 - 0.106, 0.551, a * 0.321, 0.204, 0.04, 'x')
        for (let j = 0; j < 8; j++)
          cyl(
            p,
            light,
            b * 0.759 - 0.106,
            0.551 + a * 0.246 * sin((j * PI) / 4),
            a * 0.321 + 0.246 * cos((j * PI) / 4),
            0.018,
            0.031,
            'x',
          )
      }
    }
    tube(
      k,
      p,
      chrome,
      0.119,
      [0.427, 0.623, -0.332],
      [0.427, 0.929, -0.332],
      [0.427, 0.929, 0.332],
      [0.427, 0.623, 0.332],
    )
    press(p, 'Pump manifold', c, 0.751, 0.531, 0, 0.229, 0.613, 0.781, 0.069)
  }
  label(
    p,
    Math.round(s.mass).toLocaleString('en-US') + ' kg',
    '#ffffff',
    0,
    0.531,
    0.691,
    0.874,
    0.191,
    0,
    0,
    '#1f2b36',
  )
  box(p, ink, 0, 0.532, 0.664, 0.89, 0.214, 0.046)
  for (const a of sides) box(p, chrome, a * 0.321, 0.693, 0.664, 0.029, 0.181, 0.025)
  k.finish()
}
function pineBelt(p, rand, cut) {
  const W = 534,
    shape = new T.PlaneGeometry(0.617, 1)
  shape.translate(0, 0.5, 0)
  const trees = new T.InstancedMesh(
    shape,
    new T.MeshLambertMaterial({ map: canopy(8137), alphaTest: 0.51, side: T.DoubleSide }),
    W * 2,
  )
  const o = new T.Object3D()
  for (let i = 0; i < W; i++) {
    const a = rand() * 2 * PI,
      d = (cut ? 36 : 43) + rand() * 17
    o.position.set(cos(a) * d, -0.26, sin(a) * (d + 10))
    o.scale.setScalar((cut ? 5 : 3.9) + rand() * (cut ? 12 : 6.1))
    const hue = new T.Color().setHSL(0.243 + rand() * 0.069, 0.16 + rand() * 0.16, 0.798 + rand() * 0.157)
    for (let j = 0; j < 2; j++) {
      o.rotation.y = a + (j * PI) / 2 + rand() * 0.2
      o.updateMatrix()
      trees.setMatrixAt(2 * i + j, o.matrix)
      trees.setColorAt(2 * i + j, hue)
    }
  }
  p.add(trees)
}
function spoil(p, rand, isClay) {
  const cols = 116,
    levels = 8,
    positions = [],
    colors = [],
    index = []
  for (let i = 0; i <= cols; i++) {
    const t = ((i % cols) / cols) * PI * 2,
      h = 5.47 + 3.11 * cos(t * 6) + 1.16 * sin(t * 11)
    for (let j = 0; j < levels; j++) {
      const u = j / (levels - 1),
        r = 33 + u * 30 + rand() * 1.3
      positions.push(r * cos(t), -1 + Math.sin(u * PI) * h + rand() * 0.79, (r + 9) * sin(t))
      const col = new T.Color(isClay ? 0x84583a : 0x766652).multiplyScalar(0.779 + rand() * 0.476 + 0.228 * u)
      colors.push(col.r, col.g, col.b)
      const q = i * levels + j
      if (i && j) index.push(q - levels - 1, q - levels, q, q - levels - 1, q, q - 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const bank = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.99,
      flatShading: true,
    }),
  )
  bank.name = 'Benched cut face'
  bank.receiveShadow = true
  p.add(bank)
  stoneBatch(p, 380, rand, (i) => {
    const a = rand() * PI * 2,
      r = 34 + rand() * 7
    return [
      cos(a) * r,
      rand() * 0.441,
      sin(a) * (r + 9),
      0.234 + rand() * 1.12,
      rand() * 1.36,
      0.454 + rand() * 1.53,
    ]
  })
}
function vent(k, p, x, y, z, r, steps) {
  const cage = group(p, 'Axial ventilator', x, y, z)
  k.cyl(cage, steel, 0, 0, 0, r * 1.055, 0.134, 'z')
  k.cyl(cage, black, 0, 0, 0.073, r, 0.048, 'z')
  const rotor = group(cage, 'Fan wheel', 0, 0, 0.111)
  for (let j = 0; j < 7; j++) {
    const a = (2 * PI * j) / 7
    k.box(
      rotor,
      chrome,
      r * 0.476 * cos(a),
      r * 0.476 * sin(a),
      0,
      r * 0.792,
      r * 0.19,
      0.028,
      0.186,
      0,
      a + 0.168,
    )
  }
  k.cyl(rotor, ink, 0, 0, 0, r * 0.216, 0.067, 'z')
  for (let i = -4; i <= 4; i++)
    k.box(cage, steel, 0, i * r * 0.211, 0.163, 2 * r * Math.sqrt(1 - (i * 0.211) ** 2), 0.022, 0.021)
  steps.push((s) => (rotor.rotation.z = s.time * 3.79))
}

export function district(root, s, k, steps) {
  const area = s.place,
    m = s.m,
    p = group(root, 'Working district'),
    { box, cyl, bar } = k
  const rand = seedRandom(884 + Math.round(m.capacity / 10))
  function turn(fn) {
    steps.push(() => fn(s))
  }
  const fans = { push: turn }
  if (area === 'warehouse') {
    for (const a of sides) {
      // Suspended smoke extraction lines follow the roof trusses, over the racks.
      cyl(p, 0x799299, a * 6.94, 9.37, 0, 0.369, 44.62, 'z')
      for (let j = -9; j <= 9; j++) {
        const z = j * 2.36
        cyl(p, steel, a * 6.94, 9.37, z, 0.401, 0.071, 'z')
        for (const b of sides)
          k.bar(p, steel, [a * 6.94 + b * 0.372, 9.33, z], [a * 6.94 + b * 0.372, 11.561, z], 0.025)
        if (j % 3 === 0) box(p, steel, a * 6.94, 9.081, z, 0.632, 0.234, 0.851)
      }
      for (let j = -2; j <= 2; j++) {
        const x = j * 4.68
        for (let u = 0; u < 4; u++) {
          const y = 6.19 + u * 0.091
          cyl(p, u === 0 ? orange : steel, x, y, a * 23.63, 0.033, 4.699, 'x')
        }
        if (a === -1) vent(k, p, x, 7.57, -23.629, 0.742, fans)
      }
      for (let j = -3; j <= 3; j++) {
        const z = j * 5.46
        box(p, 0xf2d583, a * 4.962, 0.014, z, 0.056, 0.01, 4.397)
        for (let i = -3; i <= 3; i++)
          box(p, gold, a * 5.206, 0.018, z + i * 0.462, 0.31, 0.011, 0.064, 0, a * 0.426)
      }
    }
    return
  }
  if (area === 'works') {
    for (const a of sides) {
      for (let i = 0; i < 10; i++) {
        const z = 8 - i * 3.77
        for (let j = 0; j < 4; j++)
          cyl(p, j === 2 ? orange : chrome, a * 12.33, 4.81 + j * 0.246, z - 1.89, 0.077, 3.784, 'z')
        box(p, steel, a * 12.34, 5.171, z, 0.49, 0.994, 0.086)
        for (let q = -1; q <= 1; q++) {
          const x = a * 11.134 + q * 0.351
          cyl(p, steel, x, 1.527, z - 1.845, 0.162, 3.538, 'z')
          cyl(p, ink, x, 1.527, z - 0.065, 0.139, 0.032, 'z')
        }
      }
      for (let j = -2; j <= 2; j++) {
        const z = -9.729 + j * 6.33
        box(p, 0xf3ba33, a * 8.427, 0.015, z, 0.08, 0.02, 4.18)
        for (let t = 0; t < 6; t++)
          box(p, light, a * 8.69, 0.017, z + t * 0.57 - 1.67, 0.283, 0.009, 0.064, 0, 0.37)
      }
    }
    for (let j = -2; j <= 2; j++) vent(k, p, j * 4.688, 11.103, -27.526, 0.973, fans)
    return
  }
  if (m.access) {
    const z = s.job?.wall ?? min(s.goal.z - 1.44, -2.5)
    const left = area === 'terminal' ? -6.14 : -8.1
    for (const side of sides) {
      const x = side * 10.126
      for (let j = 0; j < 4; j++) {
        const y = 2.78 + j * 4.211
        vent(k, p, x, y, z - 0.147, 0.77, fans)
        for (const a of sides)
          tube(
            k,
            p,
            steel,
            0.056,
            [x + a * 0.835, y - 0.788, z - 0.111],
            [x + a * 0.835, y + 0.641, z - 0.111],
            [x + a * 0.691, y + 0.79, z - 0.111],
          )
      }
      for (let j = 0; j < 3; j++) {
        const x = side * (6.801 + j * 0.182)
        cyl(p, j === 0 ? orange : chrome, x, 9.462, z - 0.04, 0.051, 18.825)
        for (let q = 0; q < 9; q++) cyl(p, steel, x, 0.694 + q * 2.153, z - 0.04, 0.074, 0.048)
      }
      for (let j = 0; j < 6; j++) {
        const x = side * (j * 1.53 + 1)
        workLamp(k, p, x, 3.47, z + 0.075, 1, 0.11)
        tube(k, p, ink, 0.034, [x, 3.741, z - 0.169], [x, 3.72, z + 0.044], [x, 3.453, z + 0.044])
      }
    }
    const t = s.goal
    for (const a of sides) {
      tube(
        k,
        p,
        steel,
        0.028,
        [t.x + 0.339 * a, t.y + 1.23, z + 0.042],
        [t.x + 0.671 * a, t.y + 1.23, z + 0.042],
        [t.x + 0.671 * a, t.y + 1.937, z + 0.042],
        [t.x + 1.291 * a, t.y + 1.937, z - 0.13],
      )
    }
    label(
      p,
      area === 'terminal' ? 'BAY    03' : 'SERVICE    01',
      '#f7fbfd',
      t.x,
      t.y + 2.015,
      z + 0.056,
      1.109,
      0.201,
      0,
      0,
      '#203849',
    )
    for (let j = 0; j < 3; j++) {
      box(p, chrome, left, 2.904 + j * 0.174, z - 0.061, 2.047, 0.091, 0.066)
    }
    for (const a of sides)
      for (let i = 0; i < 8; i++) box(p, gold, a * 2.42, 0.018, 1.85 + i * 0.531, 0.191, 0.012, 0.09, 0, 0.43)
    return
  }
  if (area === 'dispatch' || area === 'freight') {
    for (const a of sides) {
      for (let i = 0; i < 7; i++) {
        box(p, 0xe7eada, a * 4.281, 0.017, -21 + i * 3.137, 0.086, 0.01, 1.985)
        for (let j = -2; j <= 2; j++)
          box(p, gold, a * 4.65, 0.018, -21 + i * 3.137 + j * 0.425, 0.344, 0.01, 0.077, 0, 0.45)
      }
      if (area === 'dispatch')
        for (let j = 0; j < 3; j++) {
          const x = a * (5.075 + j * 2.684)
          vent(k, p, x, 6.13, -3.621, 0.497, fans)
        }
    }
    pineBelt(p, rand, false)
    return
  }
  if (m.pivot) {
    // Unfinished neighbouring bays with suspended edge screens and rebar cages.
    for (const side of sides) {
      const site = group(p, 'Formwork bay', side * 36, 0, -18)
      for (let i = 0; i < 4; i++) {
        const y = i * 3.84
        for (let j = 0; j <= 4; j++) {
          const z = j * 4.51 - 9
          for (const a of sides) {
            box(site, 0x989794, a * 2.814, y + 1.818, z, 0.47, 3.636, 0.49)
            for (const b of sides)
              bar(site, steel, [a * 2.847, y + 0.102, z], [a * 2.847, y + 1.77, z + 1.031 * b], 0.079)
          }
          if (j < 4) {
            box(site, 0xb5aea1, 0, y + 3.667, z + 2.241, 6.723, 0.281, 4.516)
            box(site, orange, -side * 3.351, y + 3.931, z + 2.251, 0.071, 0.219, 4.507)
            for (const h of [0.48, 0.97])
              cyl(site, gold, -side * 3.258, y + 3.783 + h, z + 2.25, 0.029, 4.517, 'z')
            cyl(site, gold, -side * 3.258, y + 4.281, z, 0.039, 1.037)
          }
          if (i === 3)
            for (let q = 0; q < 6; q++) cyl(site, 0x824831, -2.881 + 0.095 * q, 15.761, z, 0.025, 1.48)
        }
      }
    }
    return
  }
  const clay = area === 'mud',
    cut = clay || ['excavator', 'dozer', 'roller'].includes(m.kind) || m.id === 'quarry'
  if (cut && area !== 'transfer') spoil(p, rand, clay)
  pineBelt(p, rand, cut && area !== 'transfer')
  if (m.kind === 'roller' || m.kind === 'dozer') {
    for (const a of sides)
      for (let i = 0; i < 18; i++) {
        box(p, 0xd4b68a, s.source.x + a * 1.643, 0.019, -0.37 - i * 0.657, 0.081, 0.014, 0.362)
      }
    stoneBatch(p, 330, rand, () => [
      s.source.x + (rand() > 0.5 ? 1 : -1) * (1.663 + rand() * 0.436),
      0.017,
      -rand() * 12,
      0.043 + rand() * 0.1,
      rand() * 0.073,
      0.102,
    ])
  }
  if (clay) {
    stoneBatch(p, 256, rand, () => [
      (rand() > 0.5 ? 1 : -1) * (7 + rand() * 14),
      0.062,
      -7 + rand() * 22,
      0.18 + rand() * 0.253,
      0.019 + rand() * 0.138,
      0.093 + rand() * 0.221,
    ])
  }
}
