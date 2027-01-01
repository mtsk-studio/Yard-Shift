import * as T from 'three'
import { stoneBatch, beam, tube, panel, label, lantern } from './formed.js'
import { group, ink, steel, light, chrome, gold, black, sides } from './kit.js'
const { cos, sin, PI, floor, abs, hypot, min, max } = Math
import { noise, ramp, hash, mountain, forestLayout, seedRandom, clearPad } from './alpine-ground.js'
export { mountain, seedRandom }
function tile(size, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  paint(canvas.getContext('2d'), size)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
function mountainRange(root) {
  const size = 254,
    mesh = new T.PlaneGeometry(390, 390, size, size).rotateX(-PI / 2)
  const pos = mesh.attributes.position,
    arr = [],
    colour = new T.Color()
  for (let i = 0; i < pos.count; i++) pos.setY(i, mountain(pos.getX(i), pos.getZ(i)))
  mesh.computeVertexNormals()
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      h = pos.getY(i),
      z = pos.getZ(i),
      s = mesh.attributes.normal.getY(i)
    const n = noise(x * 0.082, z * 0.082),
      g = hash(i, 34)
    colour.setHex(h < 2 ? 0x778052 : 0x465c39)
    colour.lerp(new T.Color(0x555152), ramp(h + 19 * (1 - s) + 10 * n, 14, 36))
    colour.lerp(new T.Color(0xb2a697), ramp(s + n * 0.41, 0.61, 1.4) * ramp(h, 8, 25))
    colour.lerp(new T.Color(0xf0f7ff), ramp(h + 17 * s + 14 * n + 7 * g, 44, 53))
    colour.multiplyScalar(0.49 + 0.65 * g + 0.16 * n)
    arr.push(...colour.toArray())
  }
  mesh.setAttribute('color', new T.Float32BufferAttribute(arr, 3))
  const tex = tile(512, (ctx, w) => {
    const img = ctx.createImageData(w, w)
    for (let i = 0; i < w * w; i++) {
      const x = i % w,
        y = floor(i / w)
      const v = 158 + hash(i, 92) * 57 + noise(x * 0.09, y * 0.073) * 30 + noise(x * 0.23, y * 0.17) * 16
      img.data.set([v, v, v, 255], i * 4)
    }
    ctx.putImageData(img, 0, 0)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(27, 27)
  const rock = new T.Mesh(
    mesh,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.99, map: tex, flatShading: true }),
  )
  rock.name = 'Granite mountain range'
  rock.receiveShadow = true
  root.add(rock)
}
// Crossed whorls with a transparent needle canopy. Each seed generates a distinct pine.
export function canopy(seed) {
  const rand = seedRandom(seed)
  return tile(512, (c, w) => {
    const stroke = (x, y, u, v, t, col) => {
      c.strokeStyle = col
      c.lineWidth = t
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(u, v)
      c.stroke()
    }
    stroke(256, 512, 256, 39, 11, '#524834')
    for (let l = 0; l < 67; l++) {
      const h = 453 - l * 6.58,
        r = (h / 453) ** 0.79 * (144 + rand() * 98) + 4
      for (const a of sides) {
        const d = r * (0.55 + 0.46 * rand()),
          dy = 12 + d * (0.17 + 0.21 * rand())
        stroke(256, h - 5, 256 + a * d, h + dy, 4, '#2b3825')
        for (let j = 0; j < 56; j++) {
          const q = j / 56,
            x = 256 + a * d * q,
            y = h + dy * q + sin(q * PI) * 7
          const len = (1 - q * 0.83) * (12 + d * 0.22) * (0.64 + 0.73 * rand())
          const light = rand(),
            col = light < 0.26 ? '#465337' : light < 0.55 ? '#344b31' : light < 0.9 ? '#638350' : '#759053'
          stroke(x, y, x + a * len, y + len * (rand() - 0.68), 4.4, col)
          stroke(x, y + 2, x + a * len * 0.52, y + len * 0.4, 4.2, '#34432d')
        }
      }
    }
    stroke(256, 74, 256, 2, 3, '#4a6939')
  })
}
function forest(g, rand, s) {
  const trees = [[], [], []]
  forestLayout(rand, (j, n, x, y, z, h, angle, hue, sat, v) => {
    if (!clearPad(s, x, z)) trees[j].push({ x, y, z, h, angle, hue, sat, v })
  })
  const canopyGeo = new T.BufferGeometry(),
    positions = [],
    uv = [],
    colors = []
  for (let i = 0; i < 3; i++) {
    const w = cos((i * PI) / 3) * 0.289,
      d = sin((i * PI) / 3) * 0.289
    for (const [x, y] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 0],
      [1, 1],
      [-1, 1],
    ]) {
      positions.push(w * x, y, d * x)
      uv.push((x + 1) * 0.5, y)
      colors.push(0.59 + 0.6 * y, 0.65 + 0.58 * y, 0.64 + 0.6 * y)
    }
  }
  canopyGeo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  canopyGeo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  canopyGeo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  canopyGeo.computeVertexNormals()
  for (let j = 0; j < 3; j++) {
    const pine = new T.InstancedMesh(
      canopyGeo,
      new T.MeshLambertMaterial({
        map: canopy(703 + j * 179),
        alphaTest: 0.46,
        side: T.DoubleSide,
        vertexColors: true,
      }),
      780,
    )
    const mat = new T.Object3D()
    let n = 0
    for (const { x, y, z, h, angle, hue, sat, v } of trees[j]) {
      mat.position.set(x, y - 0.505, z)
      mat.rotation.y = angle
      mat.scale.set(h, h, h)
      mat.updateMatrix()
      pine.setMatrixAt(n, mat.matrix)
      pine.setColorAt(n, new T.Color().setHSL(hue, sat, v))
      n++
    }
    pine.count = n
    pine.name = 'Pine canopy'
    pine.castShadow = true
    g.add(pine)
  }
}
function apron(g, k, rand) {
  const map = tile(1536, (c, w) => {
    c.fillStyle = '#7a7f7e'
    c.fillRect(0, 0, w, w)
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 12; j++) {
        c.fillStyle = 'rgba(20,27,35,' + (0.015 + rand() * 0.117) + ')'
        c.fillRect(i * 128, j * 128, 128, 128)
        c.strokeStyle = 'rgba(20,23,27,.24)'
        c.lineWidth = 1.3
        c.strokeRect(i * 128, j * 128, 128, 128)
      }
    c.save()
    c.translate(w / 2, w / 2)
    for (const r of [311, 454, 489]) {
      c.beginPath()
      c.arc(0, 0, r, 0, PI * 2)
      c.lineWidth = r === 454 ? 10 : 5
      c.strokeStyle = r === 454 ? '#eeb53e' : '#d6d4bc'
      c.stroke()
    }
    for (let j = 0; j < 80; j++) {
      c.rotate(PI / 40)
      c.fillStyle = j % 5 ? '#ebe6c7' : '#e7ac2b'
      c.fillRect(-3, -446, 6, j % 5 ? 13 : 29)
    }
    c.fillStyle = '#eee7ce'
    for (const x of [-68, 68]) c.fillRect(x - 15, -106, 30, 212)
    c.fillRect(-68, -15, 136, 30)
    c.restore()
    c.fillStyle = '#ddd8c2'
    c.font = 'bold 54px Arial'
    c.textAlign = 'center'
    c.fillText('07     /     CARGO', 768, 211)
    c.strokeStyle = '#edb03e'
    c.lineWidth = 6
    c.strokeRect(68, 68, w - 136, w - 136)
    for (let j = 0; j < 63; j++) {
      c.fillStyle = '#d69529'
      c.fillRect(74 + j * 22, 69, 9, 18)
      c.fillStyle = 'rgba(54,51,49,.084)'
      c.fillRect(102 + rand() * 1214, rand() * 1400, rand() * 16, rand() * 270)
    }
    for (let j = 0; j < 75; j++) {
      c.strokeStyle = 'rgba(37,38,29,.075)'
      c.lineWidth = rand() * 6
      c.beginPath()
      c.arc(705 + rand() * 190, 705 + rand() * 190, rand() * 545, rand() * 6, rand() * 6)
      c.stroke()
    }
    const image = c.getImageData(0, 0, w, w)
    for (let i = 0; i < image.data.length; i += 4) {
      const shade = (rand() - 0.55) * 25
      for (let c = 0; c < 3; c++) image.data[i + c] += shade
    }
    c.putImageData(image, 0, 0)
  })
  const p = new T.Mesh(
    new T.PlaneGeometry(48, 48).rotateX(-PI / 2),
    new T.MeshStandardMaterial({ map, roughness: 0.898 }),
  )
  p.position.set(0, -0.008, -9.3)
  p.receiveShadow = true
  p.name = 'Helipad 07'
  g.add(p)
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8,
      x = 15.66 * sin(a),
      z = 15.66 * cos(a) - 9.3
    k.cyl(g, ink, x, 0.016, z, 0.109, 0.044)
    k.cyl(g, 0x84debe, x, 0.052, z, 0.076, 0.042)
  }
}
// The narrow bearing strips are the only full-length support. Keep the
// sightline down the middle open for the sling camera.
function trestle(g, k, s) {
  const p = group(g, 'Remote landing trestle'),
    { x, y, z } = s.goal
  const { box, cyl, bar } = k
  for (const a of s.platform.parts)
    box(p, a.colour, a.x, (a.h + a.bottom) * 0.5, a.z, a.w, a.h - a.bottom, a.d)
  const { sill, rise, bays, braces } = s.platform
  for (const stay of braces) bar(p, stay.colour, stay.a, stay.b, stay.width)
  for (const f of s.platform.feet) {
    const u = x + f.x,
      v = z + f.z
    box(p, steel, u, f.y + 0.38, v, 0.39, 0.06, 0.39)
    for (const dx of sides)
      for (const dz of sides) cyl(p, chrome, u + 0.145 * dx, f.y + 0.42, v + 0.145 * dz, 0.026, 0.065)
    for (let i = 0; i < bays; i++) {
      const lo = sill + i * rise
      box(p, ink, u, lo, v, 0.217, 0.18, 0.217)
      cyl(p, chrome, u, lo, v, 0.041, 0.24, 'z')
    }
    box(p, chrome, u, y - 0.414, v, 0.356, 0.044, 0.318)
    for (const d of [-1, 0, 1]) cyl(p, light, u + d * 0.092, y - 0.283, v, 0.026, 0.146, 'z')
  }
  const half = 1.155 + s.radius
  for (const i of sides) {
    const v = z + 0.682 * i
    box(p, ink, x, y + 0.001, v, half * 2 - 0.06, 0.005, 0.026)
    for (const dir of sides) {
      for (let j = 0; j < 4; j++)
        box(
          p,
          black,
          x + dir * (half - 0.069 - j * 0.119),
          y - 0.082,
          v,
          0.062,
          0.161,
          s.radius * 1.61,
          0,
          0,
          -0.32,
        )
      box(p, light, x + dir * 1.135, y + 0.001, v, 0.036, 0.006, s.radius * 1.46)
      box(p, 0xff4428, x + dir * half, y - 0.08, v, 0.019, 0.114, s.radius * 1.18)
    }
    box(p, light, x, y + 0.003, v, 0.042, 0.008, s.radius * 1.47)
    const v2 = z + i * 0.797
    box(p, ink, x, y - 0.627, v2, 1.48, 0.39, 0.044)
    label(
      p,
      'B   /   RIDGE  ' + String(s.job.task.index + 1).padStart(2, '0'),
      '#ffcc50',
      x,
      y - 0.627,
      v2 + i * 0.025,
      1.31,
      0.246,
      i > 0 ? 0 : PI,
    )
  }
}
export function alpine(g, k, s) {
  if (s.platform) trestle(g, k, s)
  const rand = seedRandom(8261),
    { box, cyl, bar } = k
  mountainRange(g)
  forest(g, rand, s)
  apron(g, k, rand)
  // Corrugated barrel-vault shelter on the west apron.
  const shed = group(g, 'Mountain operations hangar', -34, 0, -22)
  shed.rotation.y = PI / 2
  const point = (a, z, r = 9.5) => [r * cos(a), 2.1 + sin(a) * r * 0.74, z]
  for (let j = 0; j < 24; j++) {
    const a = (j * PI) / 24,
      b = ((j + 1) * PI) / 24
    panel(
      shed,
      'Arched roof',
      j % 2 ? 0x66737b : 0x798993,
      point(a, -7),
      point(a, 7),
      point(b, 7),
      point(b, -7),
    )
    for (let n = -7; n <= 7; n += 1) beam(k, shed, light, point(a, n, 9.55), point(b, n, 9.55), 0.069)
  }
  for (const a of sides) {
    box(shed, 0x5c696d, a * 9.49, 1.05, 0, 0.155, 2.16, 14)
    box(shed, steel, a * 7.54, 2.01, 6.953, 3.81, 4.05, 0.15)
    for (let n = 0; n < 18; n++) box(shed, chrome, a * (5.8 + 0.201 * n), 2.07, 7.056, 0.053, 4.125, 0.078)
  }
  for (let i = -18; i <= 18; i++) {
    const x = i * 0.5,
      t = 2.1 + 7 * sqrtSafe(1 - (x / 9.5) ** 2)
    box(shed, steel, x, t * 0.5, -7, 0.501, t, 0.153)
    if (t > 4) box(shed, chrome, x, 2 + t * 0.5, 6.915, 0.51, t - 4, 0.135)
  }
  box(shed, ink, 0, 6.13, 7.104, 9.19, 1.42, 0.14)
  label(shed, 'RIDGE   •   07', '#fff6c9', 0, 6.13, 7.19, 8, 1)
  for (let j = 0; j < 3; j++) {
    const x = 29.3,
      z = -21 + j * 4.11
    cyl(g, light, x, 1.52, z, 1.405, 6.77, 'x')
    for (const side of sides) {
      k.egg(g, light, x + side * 3.38, 1.52, z, 0.74, 2.82, 2.82)
      cyl(g, 0xbf4926, x + side * 2.57, 1.52, z, 1.42, 0.227, 'x')
      box(g, steel, x + side * 2.16, 0.41, z, 0.295, 0.876, 2.71)
    }
    cyl(g, ink, x, 3, z, 0.371, 0.181)
    tube(k, g, 0xd6782b, 0.114, [x, 3.07, z], [x + 4, 3.07, z], [x + 4, 0.45, z])
  }
  for (const i of sides)
    for (let j = 0; j < 27; j++) {
      const x = i * 25.88,
        z = -32 + j * 1.73
      cyl(g, j % 2 ? 0xd47423 : light, x, 0.433, z, 0.092, 0.947)
    }
  stoneBatch(g, 512, rand, (i) => {
    const a = (i % 22) * 0.289 + rand() * 0.14,
      d = 38 + 9 * rand(),
      x = d * cos(a),
      z = d * sin(a) - 9
    if (x < -25 && z < -6) return
    const r = 0.18 + rand() ** 3 * 1.48
    return [x, mountain(x, z) + 0.15, z, r * 1.2, r * 0.86, r]
  })
  const blades = new T.ConeGeometry(0.043, 0.52, 3)
  const grass = new T.InstancedMesh(blades, new T.MeshLambertMaterial({ flatShading: true }), 9200)
  let count = 0
  for (let i = 0; i < 1760; i++) {
    const a = rand() * PI * 2,
      d = 26 + 23 * rand(),
      x = cos(a) * d,
      z = sin(a) * d - 9
    if ((Math.abs(x) < 24.5 && Math.abs(z + 9.3) < 24.5) || (x < -23 && z < -6) || (x > 24 && z < -9))
      continue
    const h = 0.23 + rand() * 0.44
    const item = new T.Object3D()
    const color = new T.Color().setHSL(0.17 + rand() * 0.094, 0.37, 0.095 + rand() * 0.127)
    for (let j = 0; j < 5; j++) {
      item.position.set(x + rand() * 0.34, mountain(x, z) + h * 0.36, z + rand() * 0.35)
      item.scale.set(1, h * 2.16, 1)
      item.rotation.set(rand() - 0.5, rand() * 6, rand() - 0.5)
      item.updateMatrix()
      grass.setMatrixAt(count, item.matrix)
      grass.setColorAt(count++, color)
    }
  }
  grass.count = count
  g.add(grass)
  const wash = new T.BufferGeometry(),
    arr = new Float32Array(3 * 108)
  const data = new T.BufferAttribute(arr, 3)
  wash.setAttribute('position', data)
  const dust = new T.Points(
    wash,
    new T.PointsMaterial({
      color: 0xe1d6ac,
      transparent: true,
      opacity: 0.29,
      size: 0.075,
      depthWrite: false,
    }),
  )
  dust.frustumCulled = false
  g.add(dust)
  return () => {
    const t = s.time
    for (let i = 0; i < 108; i++) {
      const a = i * 2.4 + t * 0.095,
        f = (i * 0.319 + t * 0.35) % 1,
        r = 2.1 + f * 11.5
      data.setXYZ(
        i,
        s.head.x + r * cos(a),
        0.06 + sin(PI * f) * (0.28 + 0.48 * abs(sin(i))),
        s.head.z + r * sin(a),
      )
    }
    dust.material.opacity = 0.33 * (1 - ramp(s.head.y, 7, 23))
    data.needsUpdate = true
  }
}
const sqrtSafe = (x) => Math.sqrt(max(0, x))
