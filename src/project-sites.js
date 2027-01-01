import { padStation, rigAngle } from './blade-grip.js'
import { slingSet, liftEyes, windFlags } from './crane-rigging.js'
import * as T from 'three'
import { group, kit, ink, steel, black, chrome, light, orange, sides } from './kit.js'
import { girderGoal, stagingPoint } from './installation.js'
const { sin, cos, PI, max, min, abs, round, hypot } = Math
const white = 0xeeefeb,
  blue = 0x126c89,
  sea = 0x17c1a0,
  yellow = 0xffb71d,
  red = 0xd8422b,
  stone = 0xbcb7aa,
  navy = 0x233844
function random(seed = 28) {
  return () => ((seed = Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
const set = (g, p) => g.position.set(p.x, p.y, p.z)
function cones(k, g, x, z, n) {
  for (let i = 0; i < n; i++) {
    k.box(g, black, x + i * 2.4, 0.066, z, 0.55, 0.13, 0.55)
    k.cyl(g, orange, x + i * 2.4, 0.39, z, 0.126, 0.66)
    k.cyl(g, white, x + i * 2.4, 0.53, z, 0.14, 0.16)
  }
}
function road(k, g, x, z, w, d) {
  k.box(g, 0x424950, x, w > d ? 0.018 : 0.001, z, w, 0.066, d)
  const long = d > w
  for (let i = 0; i < Math.max(w, d) - 2; i += 6)
    k.box(
      g,
      white,
      x + (long ? 0 : -w / 2 + 1 + i),
      0.07,
      z + (long ? -d / 2 + 1 + i : 0),
      long ? 0.17 : 2.8,
      0.028,
      long ? 2.8 : 0.17,
    )
}
function serviceTruck(k, parent, x, z, paint) {
  const g = group(parent, 'Site transport', x, 0, z)
  k.cab(g, paint, 0, 0.82, -3, 2.6, 2.28, 2.4)
  k.box(g, steel, 0, 0.9, 0.1, 2.45, 0.52, 8.65)
  k.box(g, light, 0, 1.45, 1.7, 2.64, 0.24, 6.55)
  for (const a of sides)
    for (const b of [-2.95, 1.9, 3.39]) {
      k.cyl(g, black, 1.13 * a, 0.55, b, 0.55, 0.43, 'x')
      k.cyl(g, chrome, 1.36 * a, 0.55, b, 0.31, 0.09, 'x')
    }
  for (let i = 0; i < 7; i++)
    k.cyl(g, 0x8a9ca4, ((i % 4) - 1.5) * 0.54, 1.84 + 0.52 * Math.floor(i / 4), 1.7, 0.26, 5.9, 'z')
}
// Millimetre-scale surface noise plus broad bands left by graders and tyres.
function apron(g, wind) {
  const size = 512,
    raw = new Uint8Array(size * size * 4),
    rng = random(479)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const f = (j * size + i) * 4
      const wave = sin((i * PI) / 64 + 0.4 * sin((j * PI) / 64))
      const mark = wind && abs(wave) > 0.96 ? -15 : 0
      const joint = !wind && (!(i % 128) || !(j % 128)) ? -47 : 0
      const v = round(
        211 + 12 * wave + mark + joint + (rng() - 0.5) * (wind ? 53 : 27) + sin((j * PI) / 16) * 4,
      )
      raw[f] = raw[f + 1] = raw[f + 2] = min(255, v)
      raw[f + 3] = 255
    }
  const texture = new T.DataTexture(raw, size, size)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.repeat.set(wind ? 8 : 6, wind ? 6 : 5)
  texture.generateMipmaps = true
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.magFilter = T.LinearFilter
  texture.anisotropy = 4
  texture.needsUpdate = true
  const slab = new T.Mesh(
    new T.PlaneGeometry(wind ? 170 : 116, wind ? 124 : 98),
    new T.MeshStandardMaterial({
      color: wind ? 0xb7a587 : 0xa2a19b,
      map: texture,
      bumpMap: texture,
      bumpScale: 0.03,
      roughness: 0.96,
    }),
  )
  slab.rotation.x = -PI / 2
  slab.position.set(0, -0.01, -10)
  slab.receiveShadow = true
  g.add(slab)
}
function siteBase(k, root, wind) {
  const rng = random(),
    distant = group(root, 'Surrounding district')
  const { box, cyl, bar } = k
  // The textured apron is the only receiving surface at grade.
  apron(root, wind)
  for (let i = 0; i < 15; i++) {
    const z = -50 + i * 5
    for (const x of [-49, 46]) {
      box(root, white, x, 0.021, z, 0.19, 0.01, 3)
      box(root, yellow, x + 2, 0.021, z, 1.37, 0.01, 0.15)
    }
  }
  for (const a of sides)
    for (let i = -6; i <= 6; i++) {
      const x = i * 7.3,
        z = a === 1 ? 29 : -51
      if (!wind || a === 1) {
        for (const side of sides) box(root, steel, x + side * 3.58, 0.66, z, 0.071, 1.35, 0.082)
        for (let j = -1; j <= 1; j++)
          box(root, j === 1 ? orange : white, x, 0.75 + j * 0.42, z, 7.26, 0.13, 0.09)
      }
    }
  if (wind) {
    road(k, root, 0, 36, 235, 8)
    for (const a of sides)
      for (let i = 0; i < 10; i++) box(root, 0x5f5650, 6 * a, 0.06, i * 2.4 - 11, 8, 0.11, 2.29)
    const geo = new T.PlaneGeometry(1340, 1340, 123, 123).rotateX(-PI / 2)
    const pos = geo.attributes.position,
      colors = new T.BufferAttribute(new Float32Array(pos.count * 3), 3),
      color = new T.Color()
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        z = pos.getZ(i)
      const d = Math.hypot(x, z)
      const h =
        max(0, d - 95) * (0.068 + 0.058 * cos(x * 0.014 + z * 0.025) + 0.027 * sin(z * 0.028) + rng() * 0.012)
      pos.setY(i, h - 0.7)
      color.setHex([0x768852, 0x93a060, 0x697f4f, 0x859559, 0x8d9e5e][min(4, Math.floor(rng() * 5))])
      colors.setXYZ(i, color.r, color.g, color.b)
    }
    geo.setAttribute('color', colors)
    geo.computeVertexNormals()
    const hills = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 }))
    distant.add(hills)
    const pine = new T.ConeGeometry(0.5, 1, 9)
    const crown = new T.DodecahedronGeometry(0.52, 0)
    for (let i = 0; i < 545; i++) {
      const angle = rng() * PI * 2,
        d = 88 + rng() * 76
      const x = cos(angle) * d,
        z = sin(angle) * d
      const y = max(0, d - 95) * (0.074 + 0.058 * cos(x * 0.014 + z * 0.025) + 0.027 * sin(z * 0.028)) - 0.68
      const h = 4 + 8 * rng()
      if (absRoad(x, z)) continue
      box(distant, 0x65472b, x, y + h * 0.21 - 0.4, z, h * 0.055, h * 0.62 + 1.2, h * 0.05)
      const evergreen = rng() < 0.68
      for (let j = 0; j < 3; j++) {
        const col = (evergreen ? [0x183829, 0x234b33, 0x365a3d] : [0x375834, 0x4f753c, 0x668a45])[j]
        const w = h * (evergreen ? 0.53 - j * 0.089 : 0.49 - j * 0.045)
        box(
          distant,
          col,
          x + (evergreen ? 0 : cos(angle + j * 2) * h * 0.12),
          y + h * (0.41 + 0.17 * j),
          z,
          w,
          h * 0.52,
          w,
          0.045,
          angle + j * 0.19,
          0.06,
          evergreen ? pine : crown,
        )
      }
    }
    for (const [x, z] of [
      [-96, -160],
      [146, -115],
      [265, 46],
      [-245, 56],
      [39, -246],
    ]) {
      const base =
        max(0, hypot(x, z) - 95) * (0.074 + 0.058 * cos(x * 0.014 + z * 0.025) + 0.027 * sin(z * 0.028)) -
        0.68
      cyl(distant, light, x, base + 40, z, 1.62, 88)
      box(distant, white, x, base + 84, z, 4.4, 4, 8)
      cyl(distant, light, x, base + 84, z + 4, 2.72, 3.2, 'z')
      for (let i = 0; i < 3; i++) {
        const a = (i * PI * 2) / 3 + 0.52
        bar(
          distant,
          white,
          [x, base + 84, z + 5],
          [x + cos(a) * 49, base + 84 + sin(a) * 49, z + 5],
          1.3,
          1.05,
        )
      }
    }
  } else {
    box(distant, 0x7e898c, 0, -0.73, 0, 930, 1.2, 930)
    for (const x of [-61, 61]) road(k, root, x, 0, 10, 350)
    for (const z of [-68, 45]) road(k, root, 0, z, 396, 11)
    for (let i = -6; i <= 6; i++)
      for (let j = -6; j <= 6; j++) {
        if (Math.abs(i) < 2 && Math.abs(j) < 2) continue
        const x = i * 51,
          z = j * 51,
          w = 21 + rng() * 18,
          d = 19 + rng() * 21
        const h = 9 + (Math.abs(i) + Math.abs(j) > 4 ? 1 : 0.38) * (rng() ** 2 * 118 + 11)
        const col = [0x647e8d, 0x667681, 0x496375, 0x989c9c, 0x657482][Math.floor(rng() * 5)]
        box(distant, col, x, h / 2, z, w, h, d)
        box(distant, 0x879299, x, h + 1.9, z, w * 0.6, 3.8, d * 0.5)
        for (let v = 2; v < h; v += 4.35) box(distant, 0xb7bdbe, x, v, z, w + 0.48, 0.42, d + 0.48)
        if (h > 47)
          for (let a = -2; a <= 2; a++) box(distant, 0x9badb2, x + a * w * 0.21, h * 0.5, z, 1.1, h, d + 0.8)
      }
  }
  for (let i = 0; i < 5; i++) {
    const x = -36 + i * 7.5
    box(root, i % 2 ? blue : white, x, 1.45, 23, 6.8, 2.88, 3.3)
    box(root, navy, x, 1.66, 21.29, 3.94, 1, 0.09)
    box(root, chrome, x, 2.94, 23, 7.06, 0.18, 3.55)
  }
  for (const a of sides)
    for (let i = 0; i < 3; i++) box(root, 0x9a7a54, -25 + i * 1.68, 0.33, a * 2.5, 1.58, 0.66, 3)
  for (let i = 0; i < 6; i++) {
    const x = -42 + i * 1.45
    box(root, steel, x, 1.5, -8, 1.22, 3, 15)
    for (const j of [-1, 1]) box(root, orange, x, 1.55, -8 + 5 * j, 1.23, 3.06, 0.15)
  }
  serviceTruck(k, root, -29, 7, orange)
  serviceTruck(k, root, 24, 16, blue)
  cones(k, root, -12, 12, 11)
  return distant
}
function absRoad(x, z) {
  return Math.abs(z - 36) < 7 || (Math.abs(x) < 90 && Math.abs(z) < 78)
}
function highRise(k, root, s) {
  const { box, bar, cyl } = k,
    rng = random(17)
  const facade = group(root, 'Crown Square · concrete frame and curtain wall')
  const glaze = [0x26465c, 0x3c5c70, 0x42677e, 0x53778a, 0x568299, 0x284757]
  for (let j = 0; j <= 19; j++) {
    const y = j * 3.6
    box(facade, j === 19 ? 0xccc7b9 : 0xabb1b0, 19, y - 0.18, -12, 24.72, 0.36, 24.72)
    if (j === 19) {
      for (const side of sides) {
        for (let i = 0; i <= 12; i++) {
          box(facade, orange, 19 + 12.3 * side, y + 0.57, -24 + i * 2, 0.065, 1.14, 0.065)
          box(facade, orange, 7 + i * 2, y + 0.57, -12 + 12.3 * side, 0.065, 1.14, 0.065)
        }
        for (const h of [0.1, 0.56, 1.1]) {
          box(facade, yellow, 19 + 12.3 * side, y + h, -12, 0.07, h < 0.2 ? 0.2 : 0.071, 24.6)
          box(facade, yellow, 19, y + h, -12 + 12.3 * side, 24.6, h < 0.2 ? 0.2 : 0.071, 0.07)
        }
      }
      break
    }
    for (let a = 0; a < 4; a++)
      for (let b = 0; b <= 4; b++) box(facade, 0xb4b3ab, 7 + a * 8, y + 1.63, -24 + b * 6, 0.56, 3.26, 0.56)
    if (j < 13) {
      for (const side of sides)
        for (let b = 0; b < 15; b++) {
          const nx = 7.8 + b * 1.6,
            nz = -23.2 + b * 1.6
          const col = glaze[Math.floor(rng() * glaze.length)]
          box(facade, col, 19 + side * 12.36, y + 1.6, nz, 0.145, 3.16, 1.53)
          box(facade, col, nx, y + 1.6, -12 + side * 12.36, 1.53, 3.16, 0.145)
          box(facade, steel, 19 + side * 12.46, y + 1.6, nz - 0.8, 0.14, 3.28, 0.09)
          box(facade, steel, nx - 0.8, y + 1.6, -12 + side * 12.46, 0.09, 3.28, 0.14)
        }
      for (const a of sides) {
        box(facade, ink, 19 + 12.47 * a, y + 0.32, -12, 0.15, 0.59, 24.95)
        box(facade, ink, 19, y + 0.32, -12 + 12.47 * a, 24.95, 0.59, 0.15)
      }
    } else
      for (const side of sides) {
        for (let i = 0; i <= 12; i++) {
          box(facade, orange, 19 + side * 12.3, y + 0.57, -24 + i * 2, 0.07, 1.14, 0.07)
          box(facade, orange, 7 + i * 2, y + 0.57, -12 + 12.3 * side, 0.07, 1.14, 0.07)
        }
        for (const v of [0.23, 0.62, 1.11]) {
          box(
            facade,
            v === 0.23 ? blue : yellow,
            19 + side * 12.3,
            y + v,
            -12,
            0.09,
            v === 0.23 ? 0.46 : 0.075,
            24.68,
          )
          box(
            facade,
            v === 0.23 ? blue : yellow,
            19,
            y + v,
            -12 + side * 12.3,
            24.68,
            v === 0.23 ? 0.46 : 0.075,
            0.09,
          )
        }
        if (j === 15 || j === 18) {
          box(facade, blue, 19 + side * 12.85, y - 0.37, -12, 1.58, 0.17, 26)
          box(facade, blue, 19, y - 0.37, -12 + side * 12.85, 26, 0.17, 1.58)
        }
      }
  }
  box(facade, 0x8e928c, 19, 33.75, -10, 6.7, 67.5, 8)
  for (let i = 0; i < 4; i++) {
    const x = 7 + i * 8
    for (let j = 0; j < 3; j++) {
      const z = -20 + j * 6
      box(facade, steel, x, 70.2, z, 0.42, 3.6, 0.6)
      box(facade, chrome, x, 71.96, z, 0.9, 0.08, 0.95)
      for (const a of sides) box(facade, navy, x + a * 0.22, 70.2, z, 0.075, 3.58, 0.72)
      if (j !== 2) box(facade, 0x506371, x, 71.6, z + 3, 0.31, 0.42, 5.7)
    }
    for (const z of [-23.6, -0.5]) {
      box(facade, stone, x, 69.1, z, 0.59, 1.42, 0.61)
      for (const a of sides)
        for (const b of sides) cyl(facade, 0x8e532f, x + 0.19 * a, 70.34, z + 0.19 * b, 0.024, 1.6)
    }
  }
  for (let i = 0; i < 9; i++)
    if (!s.project.bays.includes(i)) {
      const { x, z } = girderGoal(i)
      box(facade, steel, x, 72.25, z, 7.72, 0.47, 0.27)
      box(facade, 0x889aaa, x, 72.5, z, 7.72, 0.075, 0.57)
    }
  for (const a of sides) {
    box(facade, orange, 18 + 1.05 * a, 34.2, 0.91, 0.19, 68.4, 0.19)
    for (let i = 0; i < 30; i++)
      bar(facade, yellow, [18 + a, 2.28 * i, 0.91], [18 - a, 2.28 * (i + 1), 0.91], 0.105)
  }
  box(facade, orange, 18, 56, 2.16, 3.3, 3.4, 2.13)
  box(facade, navy, 18, 56.3, 3.25, 3.08, 1.96, 0.12)
  for (let i = 0; i < 6; i++) box(facade, yellow, 16.62 + i * 0.55, 56.29, 3.34, 0.05, 2.26, 0.08)
}
function beam(k, g, paint) {
  liftEyes(k, g)
  for (const a of sides) {
    k.box(g, paint, 1.93 * a, 0, 0, 3.86, 0.77, 0.105)
    for (const b of sides) k.box(g, paint, 1.93 * a, 0.406 * b, 0, 3.86, 0.086, 0.62)
    k.box(g, chrome, 3.81 * a, 0, 0, 0.095, 0.79, 0.61)
    for (let j = 0; j < 5; j++) k.box(g, steel, a * (0.86 * j + 0.28), 0, 0, 0.046, 0.76, 0.5)
    for (const b of sides)
      for (let j = 0; j < 2; j++) k.cyl(g, ink, a * (3.54 + 0.21 * j), 0.475, 0.206 * b, 0.046, 0.077)
  }
}
// Swept, twisted aerofoil with a circular root, asymmetric camber and a
// tapered pressure side. Axis +X runs from the flange to the blade tip.
function blade(parent, length) {
  const g = group(parent, 'Composite blade · ' + length + ' m')
  const N = 84,
    M = 28,
    verts = new Float32Array((N + 1) * M * 3),
    rgb = new Float32Array(verts.length),
    uv = new Float32Array((N + 1) * M * 2),
    indices = []
  for (let i = 0; i <= N; i++) {
    const t = i / N,
      round = Math.min(1, Math.max(0, (t - 0.038) * 6.8))
    const halfChord = 1.59 * (1 - round) + round * (0.06 + 2.22 * (1 - t) ** 0.62)
    const twist = 0.25 * (1 - t) - 0.074
    for (let j = 0; j < M; j++) {
      const a = (2 * PI * j) / M,
        u = cos(a),
        v = sin(a)
      const chord = halfChord * (u - 0.27 * round)
      const thick =
        1.59 * v * (1 - round) + round * halfChord * (0.18 * (1 - 0.46 * u) * v + 0.071 * (1 - u * u))
      const q = i * M + j
      verts.set(
        [
          length * t,
          chord * cos(twist) - thick * sin(twist) + 0.74 * t * t,
          thick * cos(twist) + chord * sin(twist) + 1.52 * t * t * t,
        ],
        3 * q,
      )
      uv.set([t, j / M], 2 * q)
      const stripe = (i >= 74 && i <= 76) || i >= 81
      rgb.set(stripe ? [0.81, 0.038, 0.018] : [0.87, 0.899, 0.877], 3 * q)
      if (i < N) {
        const b = i * M + ((j + 1) % M)
        indices.push(q, b, q + M, b, b + M, q + M)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(verts, 3))
  geo.setAttribute('normal', new T.BufferAttribute(new Float32Array(verts.length), 3))
  geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
  geo.setAttribute('uv', new T.BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const wing = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.49, metalness: 0.035 }),
  )
  wing.castShadow = wing.receiveShadow = true
  g.add(wing)
  return g
}
function windFarm(k, root, p) {
  const { box, bar, cyl, egg } = k,
    hub = group(root, 'Locked rotor and nacelle', -10, p.hub, -p.setback)
  const shaft = new T.Mesh(
    new T.CylinderGeometry(1.82, 3.61, p.hub, 40),
    new T.MeshStandardMaterial({ color: white, roughness: 0.57 }),
  )
  shaft.position.set(-10, p.hub / 2, -p.setback - 7)
  shaft.castShadow = shaft.receiveShadow = true
  root.add(shaft)
  for (let i = 0; i < 5; i++)
    cyl(
      root,
      chrome,
      -10,
      (p.hub * (i + 0.48)) / 5,
      -p.setback - 7,
      3.61 - (1.79 * (i + 0.48)) / 5 + 0.03,
      0.111,
    )
  cyl(root, steel, -10, 0.84, -p.setback - 7, 3.7, 0.29)
  box(root, ink, -10, 2.4, -p.setback - 3.41, 1.26, 3, 0.18)
  cyl(hub, steel, 0, -1.72, -7, 2.24, 0.81)
  box(hub, white, 0, 0.32, -8, 4.86, 4.81, 10.2)
  egg(hub, white, 0, 0.32, -12.93, 4.85, 4.81, 3.2)
  box(hub, blue, 0, -1.69, -8, 4.92, 0.59, 10.27)
  box(hub, blue, 0, 2.93, -10, 3.42, 0.46, 3.84)
  for (let i = 0; i < 9; i++) box(hub, steel, 0, 3.21, -11.35 + 0.33 * i, 3.02, 0.14, 0.12)
  for (const a of sides) {
    for (let i = 0; i < 11; i++) box(hub, chrome, 2.451 * a, 0.32, -6.3 - 0.46 * i, 0.05, 2, 0.12)
    cyl(hub, ink, a, 3.72, -12, 0.054, 2.4)
    cyl(hub, red, a, 4.97, -12, 0.144, 0.22)
  }
  cyl(hub, chrome, 0, 0, -2.72, 2.5, 1.49, 'z')
  egg(hub, white, 0, 0, 0.34, 6.04, 6.35, 7.07)
  for (const a of [0, (2 * PI) / 3, (-2 * PI) / 3]) {
    const collar = group(hub, 'Pitch bearing')
    collar.rotation.z = a
    cyl(collar, white, 2.25, 0, 0, 1.92, 1.28, 'x')
    cyl(collar, steel, 2.89, 0, 0, 1.87, 0.2, 'x')
    cyl(collar, ink, 3, 0, 0, 1.57, 0.028, 'x')
    for (let j = 0; j < 36; j++)
      cyl(collar, chrome, 3, cos((PI * j) / 18) * 1.705, sin((PI * j) / 18) * 1.705, 0.063, 0.11, 'x')
    if (a !== 0) blade(collar, p.length).position.x = 3
  }
  return hub
}
export function projectWorld(m) {
  const root = group(null, m.project === 'wind' ? 'Wind farm' : 'High-rise')
  return {
    root,
    background: 0xc6ddea,
    fog: new T.FogExp2(0xc6ddea, 0.002),
    bounds: { x: 130, z: 130 },
    obstacles: [],
  }
}
export function projectSite(s) {
  const p = s.project,
    wind = p.wind,
    k = kit(),
    { box, bar, cyl } = k,
    root = group(null, 'Installation works')
  const distant = siteBase(k, root, wind)
  const indicate = windFlags(k, root, s)
  if (wind) cyl(root, stone, -10, 0.34, -p.setback - 7, 7.24, 0.68)
  const foundation = group(root, 'Turbine foundation', -10, 0, -p.setback - 7)
  const tower = group(foundation, 'Turbine shaft', 10, 0, p.setback + 7)
  const rotor = wind ? windFarm(k, tower, p) : null
  if (!wind) highRise(k, root, s)
  const blades = rotor?.children.filter((o) => o.name === 'Pitch bearing')
  const damage = group(root, 'Damaged connections')
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4
    box(
      damage,
      i % 3 ? steel : orange,
      cos(a) * (0.5 + i * 0.19),
      0.065,
      sin(a) * (0.8 + i * 0.12),
      0.19,
      0.12,
      0.08 + i * 0.023,
      0,
      a,
      0.12,
    )
  }
  const yoke = group(root, wind ? 'Hydraulic blade yoke' : 'Girder spreader')
  const part = group(root, wind ? 'Blade on saddles' : 'Steel in slings')
  const rotation = group(part, 'Pitch adjustment')
  const marker = group(root, 'Mating guides')
  set(marker, s.goal)
  let wing
  const bolts = [],
    stands = [],
    waiting = []
  if (wind) {
    const bladeModel = blade(rotation, p.length)
    bladeModel.position.x = -p.offset
    wing = bladeModel.children[0]
    // The index stripe moves with the blade. The reference on the
    // bearing remains fixed to the hub.
    box(rotation, orange, -p.offset + 1.08, 1.602, 0, 2.14, 0.084, 0.237)
    box(rotation, ink, -p.offset + 0.48, 1.604, 0.18, 0.88, 0.076, 0.086)
    for (const side of sides)
      bar(rotation, orange, [-p.offset + 0.06, 1.68, 0], [-p.offset + 0.51, 1.68, 0.28 * side], 0.095)
    box(root, yellow, -7.34, p.hub + 1.923, -p.setback, 0.73, 0.116, 0.191)
    for (const a of sides) {
      box(yoke, steel, a * 5.94, -2.83, 0, 1.53, 0.38, 2.2)
      for (let i = 0; i < 7; i++)
        box(yoke, ink, a * (1.2 + i * 0.54), -3.36, 1.286, 0.23, 0.89, 0.035, 0, 0, -0.34)
      bar(yoke, chrome, [a * 2.6, -3.99, 0], [a * 5.74, -4.26, 0], 0.174, 0.174, true)
    }
    cyl(rotation, chrome, -p.offset + 0.18, 0, 0, 1.618, 0.35, 'x')
    cyl(rotation, blue, -p.offset + 0.46, 0, 0, 1.623, 0.14, 'x')
    for (let j = 0; j < 36; j++)
      cyl(
        rotation,
        steel,
        -p.offset - 0.045,
        1.67 * cos((PI * j) / 18),
        1.67 * sin((PI * j) / 18),
        0.041,
        0.25,
        'x',
      )
    for (let i = 0; i < 4; i++) {
      const g = group(root, 'Flange fasteners · ' + (i + 1), -7, p.hub, -p.setback)
      bolts.push(g)
      for (let j = 0; j < 9; j++) {
        const a = (PI * (9 * [0, 2, 1, 3][i] + j)) / 18
        cyl(g, orange, 0.12, 1.67 * cos(a), 1.67 * sin(a), 0.104, 0.27, 'x')
      }
    }
    for (let j = 0; j < 36; j++)
      box(
        marker,
        j % 9 ? sea : yellow,
        -p.offset - 0.05,
        1.995 * cos((PI * j) / 18),
        1.995 * sin((PI * j) / 18),
        0.11,
        0.14,
        0.24,
        (PI * j) / 18,
      )
  } else {
    beam(k, rotation, 0xd96b27)
    for (let i = 0; i < 2; i++) {
      const g = group(root, 'Splice bolts · ' + i)
      bolts.push(g)
      box(g, steel, (i ? 1 : -1) * 3.68, 0.48, 0, 0.37, 0.093, 0.59)
      for (const a of sides)
        for (const b of sides) cyl(g, orange, (i ? 1 : -1) * 3.68 + a * 0.117, 0.57, b * 0.195, 0.061, 0.12)
      // Guides bracket the bearing instead of occupying the seating face.
      for (const side of sides)
        box(marker, sea, (i ? 1 : -1) * 3.79, -0.427, 0.406 * side, 0.53, 0.032, 0.062)
    }
    for (let i = 0; i < p.bays.length; i++) {
      const g = group(root, 'Delivered girder ' + i)
      beam(k, g, 0xd96b27)
      set(g, girderGoal(p.bays[i]))
      for (const a of sides) {
        box(g, steel, a * 3.68, 0.48, 0, 0.37, 0.093, 0.59)
        for (const u of sides)
          for (const b of sides) cyl(g, orange, a * 3.68 + u * 0.117, 0.57, b * 0.195, 0.061, 0.12)
      }
      stands.push(g)
      if (i > 0) {
        const spare = group(root, 'Girder on standby')
        beam(k, spare, 0xd96b27)
        set(spare, stagingPoint(s.level, i))
        spare.rotation.y = p.startYaw
        waiting.push(spare)
      }
    }
  }
  for (let i = 0; i < p.bays.length; i++) {
    const cradles = group(root, 'Transport saddles')
    const point = wind ? s.source : stagingPoint(s.level, i)
    cradles.position.set(point.x, 0, point.z)
    cradles.rotation.y = p.startYaw
    for (const a of sides) {
      const x = wind ? (a < 0 ? 3.9 - p.offset : p.length * 0.65 - p.offset) : 2.67 * a
      const h = wind ? (a < 0 ? 1.15 : 1.05) : 0.61
      box(cradles, blue, x, h * 0.5, 0, wind ? 1.53 : 0.84, h, wind ? 4.63 : 1.92)
      for (const b of sides)
        box(
          cradles,
          orange,
          x,
          h + (wind ? 0.58 : 0.11),
          b * (wind ? 1.36 : 0.51),
          wind ? 1.51 : 0.72,
          wind ? 1.35 : 0.24,
          wind ? 0.28 : 0.14,
          wind ? b * 0.47 : 0,
        )
    }
  }
  const slings = wind ? null : slingSet(k, yoke),
    jaws = [],
    bridles = []
  const spread = wind ? padStation : 2.53
  if (wind) {
    // Twin box girders, pinned crossheads, hydraulic lines and guards.
    for (const side of sides) {
      const edge = side * 1.2
      box(yoke, yellow, 0, -3.35, edge, 14.11, 1.06, 0.147)
      for (const y of [-2.82, -3.86]) box(yoke, yellow, 0, y, edge, 14.16, 0.086, 0.327)
      for (let i = -7; i <= 7; i++) {
        box(yoke, yellow, i * 0.92, -3.35, side * 1.29, 0.095, 1.02, 0.15)
        box(yoke, ink, i * 0.92, -3.35, side * 1.378, 0.097, 0.35, 0.03)
      }
      for (let j = 0; j < 3; j++)
        box(yoke, j === 2 ? chrome : ink, 0, -3.3, side * (0.52 + j * 0.116), 12.1, 0.071, 0.07)
      box(yoke, steel, 6.96 * side, -3.35, 0, 0.18, 1.12, 2.48)
      for (const x of [-5.95, -3.78, -1, 1, 3.78, 5.95]) {
        box(yoke, steel, x, -3.34, 0, 0.122, 1.01, 2.38)
        cyl(yoke, chrome, x, -3.33, side * 1.33, 0.093, 0.15, 'z')
      }
      box(yoke, steel, side * 3.23, -2.86, 0, 3.91, 0.117, 2.38)
      for (let j = 0; j < 12; j++)
        box(yoke, chrome, side * (1.96 + j * 0.221), -2.61, side * 0.862, 0.064, 0.31, 0.051)
      for (let j = 0; j < 8; j++)
        box(
          yoke,
          j % 2 ? ink : orange,
          side * (5.28 + j * 0.2),
          -3.27,
          side * 1.434,
          0.152,
          0.47,
          0.037,
          0,
          0,
          -0.35,
        )
    }
    box(yoke, steel, 0, -3.96, 0, 13.9, 0.18, 2.44)
    for (const a of sides) {
      box(yoke, ink, a * 3.26, -2.62, 0, 3.64, 0.42, 1.7)
      box(yoke, orange, a * spread, -4.13, 0, 2.01, 0.82, 4.4)
      for (const b of sides) {
        const g = group(yoke, 'Clamping jaw', a * spread, -4.43, b * 2)
        const pad = group(g, 'Compliant pad', 0, -3.37, 0)
        const piston = k.link(g, chrome, 0.27, 0.27, true)
        jaws.push([g, pad, piston, a, b])
        box(g, yellow, 0, -1.88, 0, 1.39, 3.91, 0.46)
        box(g, steel, 0, -3.36, 0, 1.57, 1.12, 0.72)
        for (const j of sides) {
          cyl(g, black, j * 0.49, -3.36, 0, 0.16, 1.16, 'z')
          cyl(pad, chrome, j * 0.49, 0, b * 0.52, 0.112, 0.91, 'z')
        }
        box(pad, black, 0, 0, 0, 1.68, 1.14, 0.21)
        box(pad, blue, 0, 0, b * 0.123, 1.74, 1.23, 0.091)
        cyl(g, steel, 0, 0, 0, 0.44, 1.66, 'x')
        cyl(g, orange, 0, 0, 0, 0.24, 1.78, 'x')
        cyl(g, chrome, 0, -1.35, 0.33 * b, 0.12, 2.6)
      }
    }
    for (const a of sides) for (const b of sides) bridles.push([k.link(root, ink, 0.089, 0.089, true), a, b])
  }
  k.finish()
  distant.traverse((o) => {
    if (o.isMesh) o.castShadow = false
  })
  let deformed = false
  const aim = new T.Mesh(
    new T.RingGeometry(0.62, 0.77, 36),
    new T.MeshBasicMaterial({ color: yellow, side: T.DoubleSide }),
  )
  aim.rotation.x = -PI / 2
  root.add(aim)
  return {
    root,
    update() {
      const d = p.failed
      damage.visible = false
      if (d) {
        const blend = 1 - Math.exp(-s.incidentTime * 4)
        if (wind) {
          // Keep the concrete footing level as the shaft folds.
          foundation.rotation.x = -d.lean
          if (d.rotor) {
            const struck = blades[d.rotor === 1 ? 1 : 2]
            struck.rotation.y = blend * d.dent * 0.42
            struck.rotation.x = blend * d.dent * 0.15
            rotor.rotation.y = blend * d.dent * 0.135
          }
        }
        if (d.split && !deformed) {
          deformed = true
          if (wing) {
            const geo = wing.geometry,
              v = geo.attributes.position
            for (let i = 0; i < v.count; i++) {
              const x = v.getX(i),
                bend = max(0, x - p.length * 0.53)
              v.setXYZ(
                i,
                x - bend * 0.185 * d.split,
                v.getY(i) + bend * 0.19 * d.split,
                v.getZ(i) + bend * 0.43 * d.split,
              )
            }
            v.needsUpdate = true
            geo.computeVertexNormals()
            geo.computeBoundingSphere()
          } else {
            // Bend each flange and web about the same neutral axis.
            const mat = new T.Matrix4(),
              turn = new T.Matrix4()
            rotation.traverse((o) => {
              if (!o.isInstancedMesh) return
              for (let i = 0; i < o.count; i++) {
                o.getMatrixAt(i, mat)
                const x = mat.elements[12]
                turn.makeRotationZ(Math.sign(x) * d.split * 0.095)
                mat.premultiply(turn)
                o.setMatrixAt(i, mat)
              }
              o.instanceMatrix.needsUpdate = true
            })
          }
        }
        if (d.split || d.frame) {
          damage.visible = true
          set(damage, p.load)
          damage.position.y = d.frame ? 72.12 : 0.1
        }
      }
      slings?.(s)
      indicate()
      set(part, p.load)
      part.rotation.set(0, p.yaw, p.list || 0, 'YXZ')
      rotation.rotation.x = p.roll
      part.visible = wind || (s.phase !== 7 && !s.done)
      waiting.forEach((g, i) => (g.visible = i >= p.index))
      set(yoke, s.hook)
      const angle = (yoke.rotation.y = rigAngle(s))
      if (wind && p.seat > 0) {
        yoke.position.x -= 1.15 * p.seat * p.seat * (3 - 2 * p.seat)
        if (p.secured) yoke.position.y = max(yoke.position.y, s.goal.y + p.rigHeight)
      }
      for (const [f, a, b] of bridles) {
        const dx = a * spread * cos(angle) + b * 0.83 * sin(angle),
          dz = b * 0.83 * cos(angle) - a * spread * sin(angle)
        f(
          [s.hook.x + a * 0.1, s.hook.y - 0.64, s.hook.z],
          [yoke.position.x + dx, yoke.position.y - 2.91, yoke.position.z + dz],
        )
      }
      for (const [jaw, pad, piston, a, side] of jaws) {
        jaw.rotation.x = -side * 0.54 * (1 - p.clamp)
        const fit = s.phase === 1 ? p.fit : p.grip
        const contact = fit && !p.failed ? min(1, (a < 0 ? fit.left : fit.right) * 3) * (1 - p.seat) : 0
        const transverse = contact ? fit.across - a * spread * sin(fit.angle) : 0
        const t = min(1, max(0, (p.offset + a * spread + (contact ? fit.along : 0)) / p.length))
        const halfChord = 0.06 + 2.22 * (1 - t) ** 0.62
        const theta = 0.25 * (1 - t) - 0.074 + p.roll
        const face = halfChord * (0.066 + 0.16 * side) + 1.52 * t * t * t
        pad.rotation.x = theta * p.clamp
        pad.position.y = -3.37 - p.clamp * ((face + 0.1 * side) * sin(theta) - 0.74 * t * t * cos(p.roll))
        pad.position.z = -side * (0.67 * (1 - p.clamp) + (2 - (side * face + 0.113) * cos(theta)) * p.clamp)
        if (contact) {
          pad.position.z -= transverse * p.clamp * contact
          pad.position.y -= fit.up * p.clamp * contact
        }
        piston([0, -3.37, 0], [0, pad.position.y, pad.position.z])
      }
      marker.visible = !s.event && s.helper && s.phase >= 2 && s.phase <= 4 && p.seat < 0.95
      set(marker, s.goal)
      bolts.forEach((g, i) => {
        if (!wind) set(g, s.goal)
        g.visible =
          (wind || s.phase === 4 || s.phase === 5 || s.phase === 6) && p.lock * bolts.length >= i + 1
      })
      stands.forEach((g, i) => (g.visible = i < p.done.length))
      aim.position.set(s.source.x, s.source.y + p.rigHeight, s.source.z)
      aim.visible = !s.event && s.helper && s.phase === 1
      aim.material.color.setHex(p.onPick ? sea : yellow)
    },
  }
}
