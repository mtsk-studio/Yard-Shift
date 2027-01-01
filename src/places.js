import { quarry } from './terrain.js'
import { district } from './industrial.js'
import { alpine } from './alpine.js'
import { harbour } from './harbour.js'
import * as T from 'three'
import { kit, group, black, steel, chrome, glass, light, ink, orange, gold, sides } from './kit.js'
const { sin, cos, max, min, PI } = Math
export function buildPlace(root, s) {
  const area = s.place

  const k = kit(),
    { box, cyl, cab, bar, wheel, rail, egg } = k
  const g = group(root, 'Work area · ' + s.zone)
  const c = 0x26608b,
    dark = 0x26394b
  const changes = []
  if (!['airfield', 'port'].includes(area)) district(g, s, k, changes)
  function marking(x, z, w, d, color = gold) {
    box(g, color, x, 0.013, z, w, 0.017, d)
  }
  function sign(text, x, y, z, w, h, color = '#182b39', yaw = 0) {
    const cv = document.createElement('canvas')
    cv.width = 768
    cv.height = 156
    const ctx = cv.getContext('2d')
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 768, 156)
    ctx.fillStyle = '#ffbb18'
    ctx.fillRect(0, 0, 22, 156)
    ctx.fillStyle = 'white'
    ctx.font = '900 86px Arial'
    ctx.textAlign = 'center'
    ctx.fillText(text, 390, 110, 702)
    const map = new T.CanvasTexture(cv)
    map.colorSpace = T.SRGBColorSpace
    const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, side: T.DoubleSide }))
    g.add(o)
    o.position.set(x, y, z)
    o.rotation.y = yaw
  }
  function fencing(x, z, count) {
    for (let j = 0; j < count; j++) {
      const u = x + j * 2.1
      box(g, j % 2 ? light : orange, u, 0.38, z, 2, 0.71, 0.547)
      box(g, chrome, u, 0.129, z, 2.05, 0.258, 0.728)
      for (let a = -2; a <= 2; a++)
        box(g, j % 2 ? orange : light, u + a * 0.34, 0.502, z + 0.281, 0.133, 0.336, 0.02, 0, 0, -0.37)
    }
  }
  function frame(x, z, w, h, facade = false) {
    box(g, 0xb5c2c6, x, h / 2, z - 0.25, w, h, 0.51)
    for (let j = -w / 2 + 0.2; j < w / 2; j += 0.375)
      box(g, 0x8c9ba5, x + j, h * 0.5, z + 0.043, 0.046, h, 0.094)
    for (let j = -w / 2; j <= w / 2; j += 4) box(g, dark, x + j, h * 0.5, z + 0.127, 0.2, h, 0.31)
    box(g, c, x, h - 0.24, z + 0.15, w, 0.467, 0.37)
    for (let i = 3; i < h; i += 3.32) {
      box(g, chrome, x, i, z + 0.21, w, 0.16, 0.36)
      for (let j = -w / 2 + 1; j < w / 2; j += 2) {
        box(g, glass, x + j, i - 1.03, z + 0.173, 1.85, 1.31, 0.082)
        box(g, 0x608298, x + j, i - 0.589, z + 0.224, 1.78, 0.299, 0.027)
      }
    }
    if (facade) {
      for (let a of sides)
        for (let j = 0; j < 11; j++)
          box(g, j % 2 ? gold : ink, x + a * 11.61, j * 0.212, z + 0.285, 0.244, 0.211, 0.297)
      for (let a of sides) cyl(g, orange, x + a * 7.64, h / 2, z + 0.359, 0.076, h)
    }
  }
  function freight(x, z, level, color) {
    const y = level * 2.65 + 1.325
    box(g, color, x, y, z, 2.52, 2.61, 6.03)
    for (const a of sides) {
      for (let j = 0; j < 23; j++) box(g, color, x + 1.262 * a, y, z - 2.81 + j * 0.254, 0.09, 2.37, 0.137)
      for (let i of sides) box(g, steel, x + 1.202 * a, y, z + 2.961 * i, 0.141, 2.65, 0.137)
      for (const i of sides) box(g, chrome, x + a * 0.554 + i * 0.39, y, z + 3.05, 0.045, 2.35, 0.069)
    }
    sign('YARD  /  0' + (level + 1), x, y + 0.16, z + 3.093, 1.61, 0.428)
  }
  function flatbed() {
    const v = group(g, 'Receiving lorry', 0, 0, -14.42)
    cab(v, 0x166498, 0, 0.79, -5.323, 2.437, 2.11, 2.31)
    box(v, ink, 0, 0.722, -0.647, 2.1, 0.375, 8.642)
    box(v, steel, 0, 1.038, 0, 2.54, 0.196, 7.9)
    for (let j = -7; j <= 7; j++) box(v, 0x916c4a, j * 0.165, 1.15, 0, 0.16, 0.059, 7.87)
    for (let a of sides) {
      for (const z of [-5.211, -2.854, 1.454, 2.76]) wheel(v, a * 1.027, 0.459, z, 0.426, chrome, false)
      for (let j = 0; j < 18; j++)
        box(v, j % 2 ? orange : light, 1.274 * a, 1.052, j * 0.429 - 3.68, 0.021, 0.093, 0.337)
      box(v, black, 0.816 * a, 0.616, 3.863, 0.687, 0.208, 0.113)
      for (let j = -1; j < 2; j++)
        box(v, j ? 0xc52616 : orange, 0.815 * a + j * 0.173, 0.648, 3.927, 0.142, 0.098, 0.046)
      box(v, light, a * 0.913, 0.423, 3.977, 0.489, 0.042, 0.035)
      box(v, steel, a * 1.106, 1.764, -3.824, 0.085, 1.312, 0.102)
    }
    box(v, steel, 0, 0.398, 3.91, 2.49, 0.137, 0.165)
    for (let j = 0; j < 6; j++) box(v, chrome, 0, 1.252 + j * 0.21, -3.84, 2.161, 0.087, 0.094)
    sign('YS  704', 0, 0.621, -10.462, 0.78, 0.176)
  }
  if (s.job) {
    if (s.flatbed) flatbed()
    const colors = [0x874332, 0x315b71, 0xb45c30, 0x185d61]
    s.job.blocks.forEach(({ x, z, tag }, i) => {
      if (tag === 'Freight container') freight(x, z, 0, colors[(i + s.job.i) % 4])
      else {
        for (const a of sides) box(g, 0x765337, x + a * 0.81, 0.09, z, 0.18, 0.18, 1.42)
        for (let j = 0; j < 4; j++) {
          box(g, j % 2 ? steel : 0x475e69, x, 0.28 + 0.22 * j, z, 2.42, 0.2, 1.36)
          for (const side of sides) box(g, gold, x + side * 0.94, 0.28 + 0.22 * j, z, 0.064, 0.22, 1.39)
        }
      }
    })
    if (area === 'transfer' || area === 'roadbed' || area === 'rigging') {
      frame(0, -41.5, 45, 8)
      sign(
        area === 'transfer'
          ? 'FREIGHT   /   SOUTH'
          : area === 'roadbed'
            ? 'HIGHWAY   /   WORKS'
            : 'ASSEMBLY   /   02',
        0,
        5.84,
        -41.02,
        12,
        1.93,
      )
      for (const side of sides) {
        for (let q = -3; q <= 3; q++) {
          const x = side * 31.9,
            z = q * 11.4
          cyl(g, steel, x, 4.4, z, 0.117, 8.8)
          box(g, ink, x, 8.73, z, 0.52, 0.52, 1.54, 0.2)
          box(g, light, x - side * 0.26, 8.69, z, 0.06, 0.35, 1.44, 0.2)
          box(g, 0x516878, x, 1.15, z, 0.14, 2.3, 11.39)
          box(g, orange, x, 2.37, z, 0.21, 0.12, 11.39)
        }
      }
      if (area === 'transfer') {
        for (const a of s.job.gates) {
          if (!a.action) continue
          const bay = group(g, 'Checkpoint ' + a.action, a.x, 0.017, a.z)
          bay.rotation.y = a.yaw
          if (a.action === 'stop') {
            box(bay, 0x596169, 0, 0, 0, 5.28, 0.016, 6.3)
            for (const side of sides) box(bay, gold, 2.48 * side, 0.012, 0, 0.178, 0.008, 6.29)
            for (let t = -4; t <= 4; t++) box(bay, steel, 0, 0.012, t * 0.69, 4.78, 0.008, 0.04)
          } else for (const side of sides) box(bay, light, 0, 0.01, side * 2.62, 5.87, 0.012, 0.21)
        }
      }
    }
  }
  if (area === 'dispatch') {
    for (const a of sides) {
      frame(a * 8, -4, 8, 7.4)
      box(g, steel, 12 * a, 3.7, 9, 0.29, 7.4, 26)
      for (let i = 0; i < 8; i++) {
        box(g, dark, a * 11.81, 3.69, -3.8 + 3.45 * i, 0.385, 7.38, 0.289)
        box(g, glass, a * 11.81, 4.62, -2.4 + 3.45 * i, 0.362, 1.08, 2.22)
      }
      for (let j = 0; j < 10; j++)
        box(g, j % 2 ? gold : ink, 3.914 * a, 0.2 + j * 0.4, -3.814, 0.248, 0.39, 0.367)
      for (let j = 0; j < 3; j++) freight(a * 8.85, 1 + j * 6.5, 0, j % 2 ? c : 0x9c4835)
      marking(a * 3.94, 3, 0.088, 29)
    }
    for (let j = 0; j < 7; j++) {
      box(g, dark, 0, 7.251, -3.703 + j * 4, 24, 0.317, 0.167)
      for (const a of sides) {
        box(g, light, a * 4.86, 7.49, -1.82 + j * 4, 9.674, 0.194, 3.91)
        box(g, 0xf7ffff, a * 4.263, 6.98, -3.69 + j * 4, 3.679, 0.088, 0.238)
      }
    }
    box(g, steel, 0, 6.669, -4, 8.45, 1.35, 0.32)
    sign('DISPATCH     /     04', 0, 6.65, -3.802, 6.46, 1.014)
    flatbed()
    fencing(-16, -25, 16)
    for (const a of sides) for (let j = 0; j < 3; j++) freight(a * 11, -9 - 6.5 * j, 0, j % 2 ? 0x885433 : c)
  }
  if (area === 'freight') {
    for (const a of sides)
      for (let j = 0; j < 3; j++)
        for (let t = 0; t < (j % 2) + 1; t++)
          freight(a * 8, -10 + j * 8.1, t, [0x22747b, 0xb94d30, 0x193d62, 0xd19837][j + t])
    frame(0, -25, 38, 10)
    sign('FREIGHT    /    BAY 12', 0, 6, -24.52, 9, 1.43)
    for (const a of sides) marking(a * 5.3, 0, 0.12, 35)
  }
  if (area === 'erection') {
    const { x, z } = s.goal
    for (const a of sides)
      for (const b of sides) {
        const X = x + 2.65 * a,
          Z = z + 2.6 * b,
          top = s.deck + (Math.sign(x) === a ? 2.9 : 0.25)
        box(g, 0xa4a2a0, X, 0.151, Z, 0.87, 0.302, 0.87)
        box(g, dark, X, top * 0.5, Z, 0.305, top, 0.303)
        for (const j of sides) box(g, chrome, X, top * 0.5, Z + j * 0.178, 0.396, s.deck + 2.9, 0.059)
        for (let j = 0; j < 4; j++)
          cyl(
            g,
            0x78634e,
            X + 0.105 * (j % 2 ? 1 : -1),
            top + 0.41,
            Z + 0.105 * (j < 2 ? 1 : -1),
            0.014,
            0.898,
          )
      }
    box(g, 0xb6b2a9, x, s.deck - 0.16, z, 5.582, 0.298, 5.512)
    for (const a of sides) {
      box(g, orange, x + 2.68 * a, s.deck - 0.338, z, 0.21, 0.31, 5.48)
      box(g, orange, x, s.deck - 0.338, z + 2.66 * a, 5.46, 0.31, 0.214)
    }
    sign('LEVEL    01', x, s.deck - 0.345, z + 2.813, 2.14, 0.375)
    for (let i = 0; i < 7; i++)
      for (let l = 0; l < 5; l++) {
        box(g, 0x9d9c94, 19 + i * 3, l * 3.361 + 1.675, -19, 0.382, 3.352, 0.393)
        box(g, chrome, 19 + i * 3, l * 3.36 + 3.256, -19, 3.24, 0.25, 8.92)
        box(g, orange, 19 + i * 3, l * 3.36 + 3.47, -14.51, 3.028, 0.285, 0.1)
      }
    fencing(-23, -25, 14)
  }
  if (s.clay) changes.push(quarry(g, s))
  if (area === 'mud') {
    for (let i = -4; i < 24; i++)
      for (let a of sides)
        box(
          g,
          s.clay.sand ? 0x917252 : 0x39281d,
          1.175 * a,
          0.013,
          i * 0.396 + 3.9,
          0.612,
          0.008,
          0.145,
          0,
          0.113,
        )
    fencing(-9, -10, 10)
    sign(s.clay.sand ? 'DRAINAGE    /    02' : 'EXCAVATION', -5, 1.85, -10, 3, 0.64)
    box(g, steel, -5, 0.977, -10.08, 0.103, 1.964, 0.093)
  }
  if (area === 'works') {
    for (const a of sides) {
      const wall = group(g, 'Bridge wall ' + a)
      box(wall, dark, a * 13, 7, -9, 0.387, 14, 38)
      for (let i = 0; i < 10; i++) {
        box(wall, 0x7f9ba2, a * 12.78, 8, 7 - i * 3.77, 0.081, 2.02, 2.471)
        box(wall, steel, a * 12.6, 6.7, 8 - i * 3.77, 0.343, 13.4, 0.38)
        for (let j = 0; j < 4; j++)
          box(g, 0x838f91, a * 11, 0.136 + j * 0.336, 5 - i * 3.02, 1.61, 0.223, 2.68)
      }
      marking(a * 8.73, -10, 0.091, 30)
    }
    frame(0, -28, 26, 14)
    sign('STEELWORKS    /    2', 0, 8.24, -27.571, 8, 1.5)
    const truss = group(g, 'Bridge roof')
    for (let i = 0; i < 8; i++) box(truss, steel, 0, 14.68, -26 + 5.31 * i, 26.21, 0.461, 0.214)
  }
  if (area === 'airfield') changes.push(alpine(g, k, s))
  if (area === 'port') changes.push(harbour(g, k, s))
  if (matching(area, 'facade', 'terminal')) {
    const z = s.m.access ? (s.job?.wall ?? min(s.goal.z - 1.44, -2.5)) : -21
    frame(0, z - 0.375, 24, s.m.access ? 20 : 9, true)
    sign(area === 'facade' ? 'MAINTENANCE' : 'TERMINAL   3', -6, 2.65, z - 0.028, 6.22, 1.168)
    for (const a of sides) {
      marking(a * 4.61, 6, 0.1, 26)
      for (let i = 0; i < 5; i++) freight(a * 18, 15 - i * 6.478, 0, i % 2 ? 0x317a80 : 0xa7513a)
    }
    if (s.m.access)
      for (const [index, { goal: t }] of (s.job?.stations || [{ goal: s.goal }]).entries()) {
        const target = group(g, 'Inspection light', t.x, t.y + 1.22, z + 0.19)
        const lamp = new T.Mesh(
          new T.TorusGeometry(0.515, 0.021, 12, 64),
          new T.MeshBasicMaterial({ color: gold }),
        )
        target.add(lamp)
        bar(g, steel, [t.x, t.y + 1.22, z - 0.24], [t.x, t.y + 1.22, z + 0.113], 0.12)
        box(target, dark, 0, 0, -0.2, 0.644, 0.651, 0.21)
        box(target, chrome, 0, 0, -0.083, 0.612, 0.607, 0.036)
        box(target, ink, 0, 0, -0.061, 0.576, 0.566, 0.012)
        for (const a of sides)
          for (const b of sides) {
            cyl(target, steel, a * 0.261, b * 0.256, -0.046, 0.021, 0.039, 'z')
            box(target, chrome, a * 0.261, b * 0.256, -0.024, 0.024, 0.004, 0.007, 0, 0, b * 0.53)
          }
        if (s.m.scissor) {
          for (let j = -3; j <= 3; j++) {
            const y = j * 0.061
            box(target, steel, 0, y, -0.027, 0.424, 0.027, 0.072, 0.47)
            box(target, light, 0, y - 0.014, 0.008, 0.429, 0.011, 0.013)
          }
          box(target, gold, 0, 0.241, -0.037, 0.36, 0.028, 0.011)
        } else if (s.m.boom) {
          cyl(target, black, 0, 0, -0.047, 0.243, 0.024, 'z')
          const rotor = group(target, 'Extract fan', 0, 0, -0.014)
          for (let i = 0; i < 7; i++) {
            const blade = group(rotor, 'Impeller')
            blade.rotation.z = (2 * PI * i) / 7
            egg(blade, chrome, 0.116, 0.021, 0, 0.221, 0.092, 0.026)
          }
          cyl(target, gold, 0, 0, 0.001, 0.061, 0.049, 'z')
          for (let j = -3; j <= 3; j++) box(target, steel, 0, j * 0.066, 0.039, 0.49, 0.012, 0.014)
          changes.push(() => (rotor.rotation.z = -s.time * 4.37))
        } else {
          box(target, steel, 0, 0, -0.029, 0.472, 0.452, 0.053)
          for (let j = -2; j <= 2; j++)
            cyl(
              target,
              [0x43b384, gold, light, orange, black][j + 2],
              0.072 * j,
              0.143,
              0.013,
              0.024,
              0.047,
              'z',
            )
          cyl(target, ink, 0, -0.042, 0.013, 0.131, 0.053, 'z')
          cyl(target, gold, 0, -0.042, 0.044, 0.109, 0.029, 'z')
          box(target, 0xad3217, 0, -0.046, 0.084, 0.063, 0.167, 0.066, 0, 0, 0.56)
        }
        changes.push(() => {
          const current = s.job?.round || 0
          lamp.material.color.setHex(
            index < current || (index === current && s.inspected)
              ? 0x59e4ae
              : index === current
                ? gold
                : 0x60727e,
          )
        })
      }
  }
  k.finish()
  return () => {
    for (const f of changes) f()
  }
}
const matching = (v, ...values) => values.includes(v)
