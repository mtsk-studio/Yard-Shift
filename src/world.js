import * as T from 'three'
import { rackHardware, dockEquipment } from './world-detail-warehouse.js'
import { district, fenceDetails, freightDetails, precast, fitOut } from './world-detail-site.js'

const PI = Math.PI,
  steel = 0x223744,
  navy = 0x194264,
  rail = 0xf66f20,
  yellow = 0xffbd17
const faces = [-1, 1],
  up = new T.Vector3(0, 1, 0)
function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
function canvas(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  return c
}
function map(canvas, repeat = 1) {
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  if (repeat !== 1) {
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.repeat.setScalar(repeat)
  }
  return t
}
function label(c, txt, x, y, size, color, width) {
  c.fillStyle = color
  c.font = '900 ' + size + 'px "Arial Black",Arial,sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(txt, x, y, width)
}
function soft(c, x, y, w, h, color, angle = 0) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(w, h)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, color)
  g.addColorStop(1, 'rgba(0,0,0,0)')
  c.fillStyle = g
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}
function concrete(site) {
  const r = seeded(484103)
  const noise = canvas(256, 256, (c) => {
    const raw = c.createImageData(256, 256),
      d = raw.data
    for (let i = 0; i < d.length; i += 4) {
      d[i] = d[i + 1] = d[i + 2] = r() * 255
      d[i + 3] = 255
    }
    c.putImageData(raw, 0, 0)
  })
  const tile = canvas(1024, 1024, (c) => {
    c.fillStyle = site ? '#938876' : '#92989a'
    c.fillRect(0, 0, 1024, 1024)
    // Toroidal noise octaves keep the repeating surface seamless.
    for (const [n, a] of [
      [8, 0.07],
      [4, 0.07],
      [2, 0.065],
      [1, 0.12],
      [0.5, 0.075],
    ]) {
      c.globalAlpha = a
      for (let x = -128 * n; x < 1024; x += 256 * n)
        for (let y = -128 * n; y < 1024; y += 256 * n) c.drawImage(noise, x, y, 256 * n, 256 * n)
    }
    c.globalAlpha = 1
    for (let i = 0; i < 75; i++)
      soft(
        c,
        r() * 1024,
        r() * 1024,
        r() * 128 + 5,
        r() * 65 + 2,
        r() < 0.6 ? '#20202020' : '#ebe8d917',
        r() * PI,
      )
    for (let i = 0; i < 2700; i++) {
      const x = r() * 1024,
        y = r() * 1024
      c.fillStyle = r() < 0.65 ? '#4037284a' : '#eee9de40'
      c.fillRect(x, y, 0.6 + r() * 1.7, 0.5 + r() * 1.6)
      if (i < 190) {
        c.strokeStyle = '#282a2a38'
        c.lineWidth = 0.45 + r() * 0.6
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x + 40 * r() - 20, y + 60 * r() - 30)
        c.stroke()
      }
    }
    for (let k = 0; k < 2; k++) {
      c.translate(1024, 0)
      c.rotate(PI / 2)
      for (const i of [1, 513]) {
        c.fillStyle = '#2c2d2e6a'
        c.fillRect(i, 0, 1.5, 1024)
        c.fillStyle = '#ffffff50'
        c.fillRect(i + 1.5, 0, 0.8, 1024)
        for (let j = 0; j < 150; j++) {
          c.fillStyle = '#2c292732'
          c.fillRect(i - r() * 2, r() * 1024, r() * 6, 1 + r() * 3)
        }
      }
    }
    if (site)
      for (let j = 0; j < 6; j++) {
        let x = r() * 1000,
          y = r() * 900
        c.beginPath()
        c.moveTo(x, y)
        c.strokeStyle = '#3839317a'
        c.lineWidth = 0.85
        for (let k = 0; k < 18; k++) {
          x += r() * 18 - 6
          y += r() * 12
          c.lineTo(x, y)
        }
        c.stroke()
      }
  })
  return tile
}

// The large map uses metres directly, including floor paint and localized wear.
function floor(ctx, site) {
  const { root, bounds, obstacles } = ctx,
    w = bounds.x * 2 + 2,
    d = bounds.z * 2 + 2,
    r = seeded(88941)
  const tile = concrete(site)
  const surf = canvas(2048, 2048, (c, W, H) => {
    const count = site ? 6 : 4
    for (let i = 0; i < count; i++)
      for (let j = 0; j < count; j++)
        c.drawImage(tile, (W / count) * i, (H / count) * j, W / count + 1, H / count + 1)
    c.translate(W / 2, H / 2)
    c.scale(W / w, H / d)
    const stripe = (x, z, sx, sz, col = '#ffc434') => {
      c.fillStyle = col
      c.fillRect(x - sx / 2, z - sz / 2, sx, sz)
    }
    function hatch(x, z, sx, sz, sign = 1) {
      c.save()
      c.translate(x, z)
      c.scale(sign, 1)
      c.beginPath()
      c.rect(-sx / 2, -sz / 2, sx, sz)
      c.clip()
      stripe(0, 0, sx, sz, '#3334329e')
      for (let i = -sz / 2 - sx; i < sz / 2 + sx; i += 0.66) {
        c.save()
        c.translate(0, i)
        c.rotate(-PI / 4)
        stripe(0, 0, sx * 2, 0.19, '#f8be37')
        c.restore()
      }
      c.restore()
    }
    // Diffuse skylight reflected in sealed concrete and soft wall/shelf occlusion.
    for (const s of faces) {
      for (let i = 0; i < 4; i++) {
        const a = 0.22 / (1 + i)
        stripe(s * (bounds.x + 0.5), 0, 2 + i * 1.6, d, 'rgba(12,19,24,' + a + ')')
        stripe(0, s * (bounds.z + 0.5), w, 2 + i * 1.6, 'rgba(12,19,24,' + a + ')')
      }
    }
    for (const b of obstacles) {
      soft(c, b.x, b.z, b.w * 0.91 + 0.8, b.d * 0.91 + 0.8, '#121b23d8')
      c.save()
      c.shadowBlur = 14
      c.shadowColor = '#0c1319ca'
      stripe(b.x, b.z, b.w, b.d, '#18212a95')
      c.restore()
    }
    if (!site) {
      for (const s of faces) {
        for (let z = -24; z <= 24; z += 4) {
          soft(c, 2.65 * s, z, 2.3, 4.2, '#d1ebff51', -0.15)
          soft(c, 2.9 * s, z, 0.65, 2.9, '#fffdf93c', -0.18)
        }
        for (const p of faces) {
          // Forklift lanes have uninterrupted solid edges outside the junction.
          for (const x of [3.55, 9.2, 13.45]) {
            stripe(s * x, p * 9.12, 0.13, 13.76)
            stripe(s * (x + 0.12), p * 9.12, 0.033, 13.76, '#f1edd9cd')
          }
          stripe(s * 6.38, p * 2.27, 5.8, 0.12)
          stripe(s * 6.38, p * 16, 5.8, 0.12)
          for (const z of [3.12, 15.1]) hatch(4.67 * s, p * z, 1.75, 1.44, s * p)
          for (const x of [10.9, 1.9]) {
            c.save()
            c.translate(x * s, 20.45 * p)
            if (p === -1) c.rotate(PI)
            label(c, 'STOP', 0, 0, 1.15, '#ebeadaab', 2.7)
            c.restore()
          }
          stripe(s * 7.3, p * 20.97, 13.75, 0.13, '#f5f0d7')
          for (let i = 0; i < 5; i++) stripe(s * (13 + i * 0.86), p * 18.45, 0.48, 3, '#f5f2d7d9')
        }
        for (let j = -14; j < 15; j += 1.5) stripe(s * 4.95, j, 0.14, 0.68, '#f3f2dac8')
        for (let j = -12; j <= 12; j += 6) {
          c.save()
          c.translate(4.4 * s, j)
          c.rotate(s === 1 ? 0 : PI)
          c.fillStyle = '#fffbe8b5'
          c.beginPath()
          c.moveTo(0, -0.67)
          c.lineTo(0.35, -0.15)
          c.lineTo(-0.35, -0.15)
          c.fill()
          stripe(0, 0.12, 0.16, 0.7, '#fffbe8b5')
          c.restore()
        }
      }
      for (let z = -24; z < 24; z += 5.6) {
        c.save()
        c.translate(0, z)
        c.rotate(0.23)
        for (const s of faces) soft(c, 2.4 * s, 0, 5, 0.7, '#fff2c83a')
        c.restore()
      }
    } else {
      for (const s of faces) {
        for (let j = -38; j < 40; j += 4.5) {
          stripe(s * 4.5, j, 0.17, 2.4, '#f0e8c8d0')
          stripe(s * 15, j, 0.17, 2.4, '#f0e8c8d0')
        }
        for (const p of faces) {
          stripe(9.8 * s, 25 * p, 14.5, 0.19)
          hatch(19.85 * s, 26.25 * p, 4.1, 1.8, p * s)
          label(c, p * s > 0 ? '03' : '02', 18.8 * s, 22 * p, 2.3, '#fff9e68e', 3.3)
        }
        for (const x of [17, 26]) stripe(x * s, 0, 0.16, 49)
      }
      c.setLineDash([0.9, 0.7])
      c.lineWidth = 0.15
      c.strokeStyle = '#f9c749bc'
      c.beginPath()
      c.arc(0, 0, 13, 0, 2 * PI)
      c.stroke()
      c.setLineDash([])
    }
    // Layered scuff marks from long approaches and rear-steered turns.
    for (let i = 0; i < 48; i++) {
      c.save()
      c.translate((r() - 0.5) * (site ? 31 : 8.4), (r() - 0.5) * d)
      c.rotate((r() - 0.5) * 0.32)
      const rr = 1.6 + r() * 3.3,
        a = r() * PI * 2,
        b = a + r() * 1.55
      for (let j = 0; j < 7; j++) {
        c.strokeStyle = 'rgba(33,31,23,' + (0.019 + r() * 0.025) + ')'
        c.lineWidth = 0.018 + r() * 0.045
        c.beginPath()
        if (i < 28) {
          c.moveTo(j * 0.021, 0)
          c.lineTo(j * 0.021, 1 + r() * 6)
        } else c.arc(0, 0, rr + j * 0.022, a, b)
        c.stroke()
      }
      c.restore()
    }
    for (let i = 0; i < 4300; i++) {
      const x = (r() - 0.5) * w,
        z = (r() - 0.5) * d
      stripe(x, z, r() * 0.075, r() * 0.14, r() < 0.8 ? '#352f293b' : '#eaddca40')
    }
  })
  const m = map(tile, site ? 6 : 4)
  m.colorSpace = T.NoColorSpace
  const mat = new T.MeshStandardMaterial({
    map: map(surf),
    bumpMap: m,
    bumpScale: site ? 0.026 : 0.014,
    roughness: site ? 0.89 : 0.56,
    metalness: site ? 0 : 0.09,
  })
  const g = new T.Mesh(new T.PlaneGeometry(w, d), mat)
  g.rotation.x = -PI / 2
  g.name = site ? 'Yard · poured apron' : 'Warehouse · sealed concrete'
  g.receiveShadow = true
  root.add(g)
}

function buildContext(site) {
  const root = new T.Group(),
    obstacles = [],
    bounds = site ? { x: 31, z: 40 } : { x: 20, z: 24 }
  const shapes = {
    box: new T.BoxGeometry(),
    pipe: new T.CylinderGeometry(0.5, 0.5, 1, 10),
    panel: new T.PlaneGeometry(),
  }
  if (!site) {
    // Cargo atlases store the lid below the main pack shot. All four
    // sides get proper returns even through a gap in the next rack.
    const geometry = (shapes.carton = new T.BoxGeometry())
    const { uv, normal } = geometry.attributes
    for (let i = 0; i < uv.count; i++) {
      const side = normal.getY(i) === 0
      uv.setY(i, (side ? 1 + uv.getY(i) * 2 : uv.getY(i)) / 3)
    }
  }
  const finishes = {
    paint: new T.MeshStandardMaterial({ roughness: 0.69, metalness: 0.06 }),
    metal: new T.MeshStandardMaterial({ roughness: 0.52, metalness: 0.41 }),
    flat: new T.MeshBasicMaterial(),
  }
  const stock = { rack: null, load: null }
  const batches = new Map(),
    assets = new Map()
  const o = new T.Object3D(),
    axis = new T.Vector3()
  function add(layer, geo, finish, tint, shade) {
    const id = [layer, geo, finish, shade].join('|')
    if (!batches.has(id)) batches.set(id, { layer, geo, finish, shade, items: [] })
    o.updateMatrix()
    batches.get(id).items.push([o.matrix.clone(), tint, stock.rack, stock.load])
  }
  function box(x, y, z, w, h, d, tint, finish = 'paint', shade = false, rot = 0, layer = 'Structure') {
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.rotation.set(0, rot, 0)
    add(layer, finish.startsWith('cargo') ? 'carton' : 'box', finish, tint, shade)
  }
  function beam(a, b, thickness, tint, round = false, layer = 'Structure', shade = false) {
    axis.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    o.position.set(...a).addScaledVector(axis, 0.5)
    o.scale.set(thickness, axis.length(), thickness)
    o.quaternion.setFromUnitVectors(up, axis.normalize())
    add(layer, round ? 'pipe' : 'box', 'metal', tint, shade)
  }
  function graphic(key, width, height, draw, flags = {}) {
    if (!assets.has(key)) {
      const tex = map(canvas(width, height, draw))
      assets.set(
        key,
        flags.unlit
          ? new T.MeshBasicMaterial({ map: tex, ...flags.params })
          : new T.MeshStandardMaterial({ map: tex, roughness: 0.74, ...flags.params }),
      )
    }
    return key
  }
  function panel(key, x, y, z, w, h, rot = 0, tint = 0xffffff, layer = 'Graphics') {
    o.position.set(x, y, z)
    o.scale.set(w, h, 1)
    o.rotation.set(0, rot, 0)
    add(layer, 'panel', key, tint, false)
  }
  function part(layer, shape, geometry, finish, x, y, z, tint, rotX = 0) {
    shapes[shape] ??= geometry()
    o.position.set(x, y, z)
    o.scale.setScalar(1)
    o.rotation.set(rotX, 0, 0)
    add(layer, shape, finish, tint, true)
  }
  function ground(key, x, y, z, w, d, layer = 'Terrain', tint = 0xffffff) {
    o.position.set(x, y, z)
    o.scale.set(w, d, 1)
    o.rotation.set(-PI / 2, 0, 0)
    add(layer, 'panel', key, tint, false)
  }
  function finish() {
    const groups = new Map()
    for (const { layer, geo, finish, shade, items } of batches.values()) {
      if (!groups.has(layer)) {
        const group = new T.Group()
        group.name = layer
        groups.set(layer, group)
        root.add(group)
      }
      const mesh = new T.InstancedMesh(shapes[geo], finishes[finish] || assets.get(finish), items.length)
      const color = new T.Color()
      items.forEach(([matrix, tint, rack, load], idx) => {
        if (rack) rack.slots.push({ matrix, mesh, idx, load })
        mesh.setMatrixAt(idx, matrix)
        mesh.setColorAt(idx, color.setHex(tint))
      })
      mesh.name = layer + ' · ' + finish + ' ' + geo
      mesh.castShadow = shade
      mesh.receiveShadow = finish !== 'flat'
      mesh.computeBoundingBox()
      mesh.computeBoundingSphere()
      groups.get(layer).add(mesh)
    }
  }
  return { root, obstacles, bounds, box, beam, graphic, panel, ground, part, seeded, label, finish, stock }
}

function numberPlate(ctx, id, txt, sub, accent = '#ffbe17') {
  return ctx.graphic(
    id,
    512,
    256,
    (c) => {
      c.fillStyle = '#132334'
      c.fillRect(0, 0, 512, 256)
      c.fillStyle = accent
      c.fillRect(0, 0, 512, 13)
      label(c, sub, 256, 57, 39, accent, 425)
      label(c, txt, 256, 159, 155, '#f5f8ef', 436)
      c.fillStyle = accent
      for (let j = 0; j < 6; j++) {
        c.fillRect(15 + j * 15, 230, 8, 9)
        c.fillRect(488 - j * 15, 230, 8, 9)
      }
    },
    { unlit: true },
  )
}
function cargoGraphics(ctx) {
  const { graphic } = ctx
  for (let variant = 0; variant < 6; variant++) {
    const random = seeded(50472 + variant)
    graphic('cargo' + variant, 512, 768, (c) => {
      const paper = variant === 2 ? '#f8faf7' : '#d4a775'
      c.fillStyle = paper
      c.fillRect(0, 0, 512, 512)
      if (variant < 4) {
        const nx = [2, 1, 2, 3][variant],
          ny = [2, 1, 3, 3][variant],
          cw = 512 / nx,
          ch = 512 / ny
        for (let i = 0; i < nx; i++)
          for (let j = 0; j < ny; j++) {
            c.save()
            c.translate(i * cw, j * ch)
            c.scale(cw / 256, ch / 256)
            c.fillStyle = random() > 0.3 ? 'rgba(45,26,8,' + random() * 0.15 + ')' : '#fffcf433'
            c.fillRect(0, 0, 256, 256)
            c.strokeStyle = '#4a3323a4'
            c.lineWidth = 5
            c.strokeRect(0, 0, 256, 256)
            c.strokeStyle = '#21190530'
            c.lineWidth = 3
            c.strokeRect(5, 5, 246, 246)
            c.fillStyle = '#fcfbeb5c'
            c.fillRect(104, 3, 43, 45)
            c.fillRect(104, 211, 43, 41)
            c.fillStyle = '#35251c40'
            c.fillRect(124, 3, 2, 45)
            c.fillRect(124, 211, 2, 41)
            c.fillStyle = '#fbfcf3'
            c.fillRect(25, 58, 85, 59)
            label(c, 'YDS / 04', 66, 74, 13, '#1b272d', 66)
            for (let b = 0; b < 22; b++) c.fillRect(32 + b * 3, 85, random() > 0.45 ? 2 : 1, 18)
            label(c, '↑↑', 210, 205, 43, '#33291e', 48)
            label(c, '640 × 510', 55, 215, 11, '#33291e', 77)
            if (variant === 2) {
              c.fillStyle = '#244357'
              c.fillRect(144, 56, 105, 33)
              label(c, 'FREIGHT', 197, 76, 18, '#fffdf5', 89)
            }
            c.restore()
          }
      } else {
        const blue = variant === 4
        c.fillStyle = blue ? '#2c729f' : '#d7dde1'
        c.fillRect(0, 0, 512, 512)
        for (let j = 0; j < 240; j++) {
          c.strokeStyle = random() > 0.4 ? '#ffffff27' : '#162d3a2b'
          c.lineWidth = random() * 3
          const y = random() * 512
          c.beginPath()
          c.moveTo(0, y)
          c.bezierCurveTo(120, y + random() * 10, 320, y + random() * 10, 512, y + random() * 34 - 17)
          c.stroke()
        }
        for (const x of [70, 426]) {
          c.fillStyle = blue ? '#ffffffb3' : '#294453cc'
          c.fillRect(x, 0, 12, 512)
          c.fillStyle = '#16233344'
          c.fillRect(x + 12, 0, 4, 512)
        }
        c.fillStyle = '#f5f6ec'
        c.fillRect(100, 265, 150, 108)
        label(c, 'YARD  /  2', 175, 295, 21, '#1c2b37', 117)
        for (let b = 0; b < 43; b++) c.fillRect(116 + b * 2.6, 316, random() * 2 + 1, 39)
      }
      const grad = c.createLinearGradient(0, 0, 0, 512)
      grad.addColorStop(0, '#ffffff0f')
      grad.addColorStop(0.75, '#1c222500')
      grad.addColorStop(1, '#1c222538')
      c.fillStyle = grad
      c.fillRect(0, 0, 512, 512)
      c.fillStyle = variant < 4 ? paper : variant === 4 ? '#245677' : '#b8c1c5'
      c.fillRect(0, 512, 512, 256)
      const count = [2, 1, 2, 3, 1, 1][variant]
      const swatch = 512 / count
      for (let i = 0; i < count; i++) {
        const x = swatch * i
        c.fillStyle = '#21180f75'
        c.fillRect(x, 512, 5, 256)
        c.fillStyle = '#fffdf341'
        c.fillRect(x + swatch / 2 - 15, 512, 30, 256)
        c.fillStyle = '#251e1b80'
        c.fillRect(x + swatch / 2 - 1, 512, 3, 256)
      }
      if (count > 1) {
        c.fillStyle = '#21180f75'
        c.fillRect(0, 638, 512, 4)
      }
    })
  }
  graphic('barcode', 256, 64, (c) => {
    c.fillStyle = '#f1f0ed'
    c.fillRect(0, 0, 256, 64)
    c.fillStyle = '#192b39'
    for (let i = 0; i < 32; i++) c.fillRect(12 + i * 3, 10, 1 + (i % 3 === 0), 42)
    label(c, '07-28', 175, 35, 34, '#192b39', 116)
  })
  graphic('hazard', 256, 128, (c) => {
    c.fillStyle = '#ffc524'
    c.fillRect(0, 0, 256, 128)
    c.fillStyle = '#1c252b'
    c.transform(1, 0, -0.5, 1, 0, 0)
    for (let i = 0; i <= 5; i++) c.fillRect(i * 64, 0, 32, 128)
  })
}

function racks(ctx) {
  const { box, beam, obstacles, panel } = ctx
  cargoGraphics(ctx)
  const fittings = rackHardware(ctx)
  function post(x, z, h = 0.93) {
    beam([x, 0, z], [x, h, z], 0.17, yellow, true, 'Protection', true)
    beam([x, h * 0.62, z], [x, h * 0.83, z], 0.174, 0x161d24, true, 'Protection')
    box(x, 0.047, z, 0.3, 0.094, 0.3, steel, 'metal', true, 0, 'Protection')
  }
  function member(tag, x, y, z, w, h, d, pry = false) {
    ctx.stock.rack.members.push({ tag, x, z, w, d, bottom: y - h / 2, h: y + h / 2, pry })
  }
  function pallet(x, y, z, side, r, end, close) {
    ctx.stock.load = { x, y, z, index: ctx.stock.rack.count++ }
    const w = 1.29,
      h = 0.72 + r() * 0.65,
      d = 1.12,
      xface = x - (side * d) / 2
    const p = close ? 'Racking · primary' : 'Racking · peripheral'
    member('Stored pallet', x, y + 0.075, z, d, 0.15, w)
    member('Stored carton', x, y + 0.151 + h / 2, z, d, h, w)
    const variant = r() < 0.51 ? 0 : 1 + Math.floor(r() * 5)

    const tint = [0xffffff, 0xf2e6da, 0xbcb7ad, 0xe5e0d4, 0xd6cec4][Math.floor(r() * 5)]
    // Peripheral bays use one recessed stringer to limit subpixel geometry.
    box(x, y + 0.128, z, d, 0.046, w, 0xb78256, 'paint', false, 0, p)
    box(x, y + 0.022, z, d, 0.044, w, 0x946944, 'paint', false, 0, p)
    if (close) {
      for (const k of [-0.56, 0, 0.56])
        box(x, y + 0.075, z + k, d, 0.061, 0.135, 0xa77851, 'paint', false, 0, p)
    } else box(x, y + 0.075, z, d - 0.021, 0.061, w - 0.021, 0x523b27, 'paint', false, 0, p)
    if (close && fittings.specialLoad(x, y + 0.151, z, side, end, variant, h)) return
    const cy = y + 0.151 + h * 0.5
    box(x, cy, z, d, h, w, tint, 'cargo' + variant, true, 0, p)
    if (close && (variant === 1 || variant === 5)) {
      for (const j of faces) {
        box(x, cy + h / 2 + 0.005, z + j * 0.45, d, 0.012, 0.025, steel, 'paint', false, 0, p)
        if (variant === 1)
          box(xface - side * 0.008, cy, z + j * 0.45, 0.017, h, 0.025, steel, 'paint', false, 0, p)
      }
    }
  }
  for (const side of faces)
    for (const section of faces)
      for (const inner of [true, false]) {
        const x = side * (inner ? 7.23 : 15.8),
          zc = section * 8.85,
          width = 2.53,
          step = 3.1
        const p = inner ? 'Racking · primary' : 'Racking · peripheral'
        const front = x - (side * width) / 2,
          other = x + (side * width) / 2
        const random = seeded(45627 + side * 422 + section * 2703 + (inner ? 0 : 50))
        ctx.stock.rack = {
          x,
          z: zc,
          w: width + 0.42,
          d: step * 4 + 0.47,
          h: 7.75,
          tag: 'Racking',
          count: 0,
          slots: [],
          members: [],
          half: width * 0.5,
        }
        obstacles.push(ctx.stock.rack)
        for (let i = 0; i <= 4; i++) {
          const z = zc + (i - 2) * step
          for (const a of [front, other]) {
            member('Rack upright', a, 3.93, z, 0.12, 7.86, 0.128)
            member('Post guard', a, 0.43, z, 0.132, 0.76, 0.165)
            member('Anchor plate', a, 0.072, z, 0.24, 0.144, 0.24)
            box(a, 3.93, z, 0.108, 7.86, 0.114, navy, 'metal', true, 0, p)
            box(a, 0.072, z, 0.24, 0.144, 0.24, steel, 'metal', false, 0, p)
            box(a, 0.43, z, 0.132, 0.76, 0.165, yellow, 'metal', false, 0, p)
            if (inner)
              box(a - side * 0.045, 4.22, z - 0.05, 0.043, 6.82, 0.033, 0x376795, 'metal', false, 0, p)
          }
          if (inner) fittings.post(front, z, side, i === 0 ? -1 : i === 4 ? 1 : 0)
          if (i === 0 || i === 4 || inner) {
            for (let h = 0; h < 4; h++) {
              const ay = 0.26 + h * 1.87,
                by = ay + 1.87
              // Slice the inclined cross braces into short spans at their true elevations.
              for (const sign of faces)
                for (let j = 0; j < 12; j++) {
                  const u = (j + 0.5) / 12
                  member(
                    'Rack brace',
                    front + (other - front) * u,
                    ay + (by - ay) * (sign === 1 ? u : 1 - u),
                    z,
                    width / 12 + 0.05,
                    (by - ay) / 12 + 0.05,
                    0.056,
                  )
                }
              beam([front, ay, z], [other, by, z], 0.05, 0x91a7af, false, p)
              beam([front, by, z], [other, ay, z], 0.05, 0x91a7af, false, p)
            }
          }
          if (i === 0 || i === 4) {
            const dir = i === 0 ? -1 : 1
            for (const px of [front - side * 0.165, other + side * 0.165])
              member('Guard post', px, 0.47, z + dir * 0.175, 0.185, 0.94, 0.185)
            for (const y of [0.36, 0.74])
              member('End rail', x, y, z + dir * 0.175, width + 0.32, 0.132, 0.113, true)
            member('Aisle sign', x, 5.42, z + dir * 0.123, 1.84, 0.96, 0.07)
            member('Aisle sign', front - side * 0.58, 6.78, z, 1.37, 0.78, 0.08)
            post(front - side * 0.165, z + dir * 0.175)
            post(other + side * 0.165, z + dir * 0.175)
            for (const y of [0.36, 0.74])
              box(x, y, z + dir * 0.175, width + 0.32, 0.132, 0.113, yellow, 'metal', true, 0, 'Protection')
            panel('hazard', x, 0.71, z + dir * 0.24, 1.6, 0.178, dir === 1 ? 0 : PI)
            const aisle = inner ? 'A' : 'B',
              id = aisle + (side < 0 ? '0' : '1') + (section < 0 ? '2' : '1')
            numberPlate(ctx, id, id, 'AISLE')
            box(x, 5.42, z + dir * 0.123, 1.84, 0.96, 0.07, steel, 'metal', false, 0, p)
            panel(id, x, 5.42, z + dir * 0.163, 1.84, 0.96, dir > 0 ? 0 : PI)
            // A blade sign facing approaching vehicles, high above the clear zone.
            const u = front - side * 0.58
            box(u, 6.78, z, 1.37, 0.78, 0.08, steel, 'metal', false, 0, p)
            for (const s of faces) panel(id, u, 6.78, z + s * 0.046, 1.37, 0.78, s > 0 ? 0 : PI)
          }
        }
        for (let k = 0; k < 4; k++) {
          // Clearance below the first beam for the tips of lowered forks.
          const y = (k === 0 ? 0.204 : 0.13) + k * 1.89
          member('Shelf deck', x, y + 0.055, zc, width - 0.085, 0.047, step * 4, true)
          for (const a of [front, other]) {
            member('Shelf beam', a, y + 0.003, zc, 0.125, 0.166, step * 4, true)
            box(a, y, zc, 0.105, 0.16, step * 4, rail, 'paint', true, 0, p)
            box(a, y + 0.075, zc, 0.125, 0.021, step * 4, 0xff934a, 'paint', false, 0, p)
          }
          box(x, y + 0.055, zc, width - 0.085, 0.047, step * 4, 0x62707a, 'metal', false, 0, p)
          for (let i = 0; i < 8; i++) {
            const z = zc + (i - 3.5) * (step / 2),
              end = i === 0 ? -1 : i === 7 ? 1 : 0
            if (inner) panel('barcode', front - side * 0.058, y, z, 0.38, 0.092, (-side * PI) / 2)
            const chance = random()
            if (chance > 0.1 || end) pallet(x - side * 0.65, y + 0.108, z, side, random, end, inner)
            if (chance < 0.91 || end) pallet(x + side * 0.65, y + 0.108, z, -side, random, end, false)
            ctx.stock.load = null
          }
        }
        ctx.stock.rack = null
      }
}

function warehouse(ctx) {
  const { box, beam, graphic, panel, obstacles, root } = ctx
  racks(ctx)
  dockEquipment(ctx)
  const wall = 0xaab3b9,
    rib = 0x85939e,
    roof = 0x667584,
    pipeRed = 0xc63318,
    midsteel = 0x3a5361
  const skylight = graphic(
    'glazing',
    256,
    256,
    (c) => {
      const grad = c.createLinearGradient(0, 0, 0, 256)
      grad.addColorStop(0, '#b9e4ff')
      grad.addColorStop(0.7, '#fffefa')
      grad.addColorStop(1, '#f4efe1')
      c.fillStyle = grad
      c.fillRect(0, 0, 256, 256)
      c.fillStyle = '#a6c1d65c'
      c.fillRect(4, 4, 4, 246)
      c.fillRect(4, 4, 246, 7)
    },
    { unlit: true, params: { toneMapped: false } },
  )
  const glow = graphic('halo', 128, 128, (c) => soft(c, 64, 64, 63, 63, '#edfcffcc'), {
    unlit: true,
    params: {
      depthWrite: false,
      transparent: true,
      opacity: 0.47,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      toneMapped: false,
    },
  })
  const warn = graphic('warn', 256, 256, (c) => {
    c.fillStyle = '#f8f7ef'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#c2341b'
    c.fillRect(0, 0, 256, 57)
    label(c, 'CAUTION', 128, 33, 43, '#fff', 235)
    label(c, 'LIFT TRUCKS', 128, 213, 28, '#1c303e', 235)
    c.fillStyle = '#f3bd0a'
    c.beginPath()
    c.moveTo(126, 65)
    c.lineTo(201, 186)
    c.lineTo(50, 186)
    c.fill()
    c.strokeStyle = '#29363c'
    c.lineWidth = 6
    c.closePath()
    c.stroke()
    label(c, '!', 127, 148, 78, '#202729', 48)
  })
  // Precast skirting, corrugated steel panels and clerestory glazing.
  for (const s of faces) {
    const x = s * 20.5,
      z = s * 24.5
    box(x, 6, 0, 0.24, 12, 49, wall)
    box(0, 6, z, 41, 12, 0.24, wall)
    box(x - s * 0.11, 1.22, 0, 0.14, 2.44, 49, rib)
    box(0, 1.22, z - s * 0.11, 41, 2.44, 0.14, rib)
    box(x - s * 0.179, 2.55, 0, 0.056, 0.23, 49, navy)
    box(0, 2.55, z - s * 0.179, 41, 0.23, 0.056, navy)
    for (let i = -61; i <= 61; i++) box(x - s * 0.13, 5.3, i * 0.4, 0.047, 5.28, 0.062, 0x8f9da5)
    for (let i = -50; i <= 50; i++) box(i * 0.4, 5.3, z - s * 0.13, 0.062, 5.28, 0.047, 0x8f9da5)
    for (let i = -8; i < 8; i++) {
      const a = 1.5 + i * 3
      panel(skylight, x - s * 0.16, 9.4, a, 2.93, 2.53, (-s * PI) / 2)
      box(x - s * 0.184, 9.4, a, 0.11, 2.58, 0.055, midsteel, 'metal')
      if (i % 2 === 0) box(x - s * 0.19, 6, a - 1.5, 0.25, 12, 0.28, steel, 'metal')
    }
    for (let i = -7; i < 7; i++) {
      const a = 1.44 + i * 2.88
      panel(skylight, a, 9.4, z - s * 0.16, 2.83, 2.53, s < 0 ? 0 : PI)
      box(a, 9.4, z - s * 0.184, 0.055, 2.58, 0.11, midsteel, 'metal')
      if (i % 2 === 0) box(a - 1.44, 6, z - s * 0.19, 0.28, 12, 0.25, steel, 'metal')
    }
    for (const y of [8.075, 9.4, 10.73]) {
      box(x - s * 0.19, y, 0, 0.13, 0.098, 49, midsteel, 'metal')
      box(0, y, z - s * 0.19, 41, 0.098, 0.13, midsteel, 'metal')
    }
    for (const y of [7.6, 7.35]) {
      beam([x - s * 0.4, y, -24], [x - s * 0.4, y, 24], 0.092, pipeRed, true, 'Services')
      beam([-20, y, z - s * 0.4], [20, y, z - s * 0.4], 0.092, pipeRed, true, 'Services')
    }
    // Recessed bay surrounds, roller shutters, rubber bumpers and personnel exits.
    for (let i = -1; i <= 1; i++) {
      const a = i * 11.25,
        b = s * 24.01,
        id = '0' + ((s < 0 ? 2 : 5) + i)
      const rot = s < 0 ? 0 : PI
      box(a, 2.54, b, 5.47, 5.08, 0.31, steel)
      box(a, 2.29, b - s * 0.153, 4.74, 4.58, 0.048, 0x9facb3, 'metal')

      for (let k = -2; k <= 2; k++) {
        box(a + k * 0.87, 2.27, b - s * 0.203, 0.74, 0.47, 0.072, 0x294254, 'metal')
        box(a + k * 0.87, 2.28, b - s * 0.244, 0.62, 0.34, 0.024, 0x87b1c4, 'flat')
      }
      box(a, 4.8, b - s * 0.21, 5.52, 0.41, 0.38, 0x425d70, 'metal')
      for (const side of faces) {
        const px = a + side * 2.62
        box(px, 2.46, b - s * 0.207, 0.29, 4.87, 0.38, 0x283940, 'paint', true)
        box(px, 0.31, b - s * 0.485, 0.43, 0.62, 0.21, 0x171e22)
        panel('hazard', px, 1.52, b - s * 0.403, 0.28, 0.77, rot)
        beam([px, 0, b - s * 0.86], [px, 1.11, b - s * 0.86], 0.19, yellow, true, 'Protection', true)
        beam([px, 0.66, b - s * 0.86], [px, 0.9, b - s * 0.86], 0.197, steel, true, 'Protection')
      }
      box(a + 3.08, 1.83, b - 0.17 * s, 0.21, 0.47, 0.2, 0x2d454f)
      box(a + 3.08, 1.95, b - 0.291 * s, 0.113, 0.115, 0.067, 0xef5c30, 'flat')
      panel(
        numberPlate(ctx, 'dock' + id, id, s < 0 ? 'DISPATCH' : 'RECEIVING'),
        a,
        5.98,
        b - s * 0.29,
        2.63,
        1.52,
        rot,
      )
      panel(warn, a - 3.61, 2.14, b - s * 0.056, 0.84, 0.84, rot)
      obstacles.push({ x: a, z: s * 23.58, w: 5.77, d: 1.18, h: 5.12, tag: 'Dock' })
    }
    for (const side of faces) {
      const a = 16.89 * side
      box(a, 1.32, z - s * 0.305, 1.48, 2.64, 0.19, steel, 'metal')
      box(a, 1.28, z - s * 0.41, 1.29, 2.56, 0.055, 0x167364)
      box(a, 1.8, z - s * 0.45, 0.56, 0.62, 0.05, 0x94b6c5, 'flat')
      box(a, 1.04, z - s * 0.48, 1.1, 0.067, 0.065, 0xc2ccd1, 'metal')
      const exit = graphic(
        'exit',
        256,
        96,
        (c) => {
          c.fillStyle = '#12814b'
          c.fillRect(0, 0, 256, 96)
          label(c, 'EXIT   →', 128, 51, 56, '#f3fff6', 231)
        },
        { unlit: true },
      )
      panel(exit, a, 2.97, z - s * 0.42, 1.03, 0.37, s < 0 ? 0 : PI)
      box(a + 1.48, 1.29, z - s * 0.46, 0.64, 1, 0.23, 0xaf2d17, 'paint')
      box(a + 1.48, 1.29, z - s * 0.601, 0.46, 0.85, 0.07, 0xd64422, 'paint')
    }
  }

  // Open web trusses put a clear underside at 10.25 metres.
  box(0, 12.09, 0, 41.4, 0.19, 49.6, roof)
  for (let i = -40; i <= 40; i++) box(i * 0.5, 11.92, 0, 0.09, 0.16, 49, 0x536473, 'metal')
  for (let j = -4; j <= 4; j++) {
    const z = j * 6
    for (const y of [10.44, 11.78]) {
      box(0, y, z, 40.8, 0.22, 0.12, steel, 'metal')
      box(0, y - 0.11, z, 40.8, 0.048, 0.25, midsteel, 'metal')
    }
    for (let i = -10; i < 10; i++) {
      beam([i * 2, i % 2 ? 11.75 : 10.54, z], [(i + 1) * 2, i % 2 ? 10.54 : 11.75, z], 0.12, 0x435663)
      if (i % 2 === 0) box(i * 2, 11.08, z, 0.092, 1.4, 0.097, steel, 'metal')
    }
    if (j === 4) continue
    for (const x of [-15, -4, 4, 15]) {
      box(x, 11.81, z + 3, 2.68, 0.07, 5.66, 0xcce9f6, 'flat')
      for (const k of [1.6, 3, 4.4]) box(x, 11.745, z + k, 2.72, 0.085, 0.059, midsteel, 'metal')
      for (const k of faces) box(x + k * 1.32, 11.72, z + 3, 0.072, 0.13, 5.68, steel, 'metal')
    }
    for (const x of [-10, 0, 10]) {
      for (const side of faces)
        beam([x + side * 0.85, 11.9, z + 3], [x + side * 0.85, 9.56, z + 3], 0.022, steel)
      box(x, 9.58, z + 3, 2.53, 0.16, 0.52, midsteel, 'metal')
      box(x, 9.46, z + 3, 2.37, 0.075, 0.46, 0xfffef7, 'flat')
      panel(glow, x, 9.34, z + 3, 4, 1.36, 0, 0xffffff, 'Lighting')
    }
  }
  for (const x of [-6.3, 6.3]) {
    beam([x, 10.03, -24], [x, 10.03, 24], 0.102, pipeRed, true, 'Services')
    for (let j = -8; j <= 8; j++) {
      box(x, 10.19, j * 3, 0.053, 0.36, 0.085, midsteel, 'metal')
      box(x, 9.91, j * 3, 0.065, 0.16, 0.065, 0xc8ac81, 'metal')
    }
  }
  // Subtle additive scattering along the direction of the roof windows.
  const shaftTex = map(
    canvas(256, 256, (c) => {
      const fade = c.createLinearGradient(0, 0, 256, 0)
      for (const [t, a] of [
        [0, 0],
        [0.17, 0.16],
        [0.29, 0.83],
        [0.47, 0.92],
        [0.51, 0.62],
        [0.56, 0.77],
        [0.78, 0.7],
        [0.95, 0.1],
        [1, 0],
      ])
        fade.addColorStop(t, 'rgba(255,247,212,' + a + ')')
      c.fillStyle = fade
      c.fillRect(0, 0, 256, 256)
      c.globalCompositeOperation = 'destination-in'
      const g = c.createLinearGradient(0, 0, 0, 256)
      g.addColorStop(0, 'white')
      g.addColorStop(0.77, '#ffffff47')
      g.addColorStop(1, '#ffffff00')
      c.fillStyle = g
      c.fillRect(0, 0, 256, 256)
    }),
  )
  const material = new T.MeshBasicMaterial({
    map: shaftTex,
    transparent: true,
    opacity: 0.076,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const geo = new T.PlaneGeometry(4.85, 12.95)
  const shafts = new T.InstancedMesh(geo, material, 8)
  shafts.name = 'Clerestory · scattering'
  const m = new T.Object3D()
  for (let j = 0; j < 8; j++) {
    m.position.set(-1.9, 5.92, j * 6 - 19)
    m.rotation.set(-0.23, 0.29, 0.41)
    m.updateMatrix()
    shafts.setMatrixAt(j, m.matrix)
  }
  root.add(shafts)
}
function sky(ctx) {
  const cloudRandom = seeded(185677)
  const texture = map(
    canvas(2048, 1024, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h * 0.56)
      for (const [k, color] of [
        [0, '#3777af'],
        [0.47, '#5b99ca'],
        [0.68, '#7bb5da'],
        [0.82, '#a0c9e4'],
        [0.91, '#dbe5e6'],
        [1, '#e6e1d8'],
      ])
        g.addColorStop(k, color)
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < 33; i++) {
        const x = cloudRandom() * w,
          y = 275 + cloudRandom() * 193,
          scale = 0.42 + cloudRandom() * 0.77
        for (let k = 0; k < 32; k++) {
          const a = x + (cloudRandom() - 0.5) * 180 * scale,
            b = y - (cloudRandom() - 0.35) * 25 * scale
          const rx = (12 + cloudRandom() * 49) * scale,
            ry = (7 + cloudRandom() * 16) * scale
          for (const off of [-w, 0, w])
            if (a + off + rx >= 0 && a + off - rx < w)
              soft(c, a + off, b, rx, ry, k < 5 ? '#d6e2e72a' : '#fffdf437')
        }
      }
      soft(c, 827, 244, 346, 196, '#fff6ca7c')
    }),
  )
  const skyGeo = new T.SphereGeometry(135, 48, 24)
  const skyMat = new T.MeshBasicMaterial({
    map: texture,
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  })
  // Clamp the sky to the far plane so near-field cameras can keep a short clip range.
  skyMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      'gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * transformed, 1.0); gl_Position.z = gl_Position.w * 0.999999;',
    )
  }
  const dome = new T.Mesh(skyGeo, skyMat)
  dome.name = 'Mid-morning · sky'
  dome.renderOrder = -100
  dome.frustumCulled = false
  ctx.root.add(dome)
}

function skyline(ctx) {
  const { box, beam } = ctx
  const r = seeded(3479173)
  const shell = 'Concrete frames',
    crane = 'Distant derricks'
  const footprint = district(ctx)
  for (const [x, z, levels, span, depth] of [
    [-21, -57.5, 5, 4, 2],
    [32, -56, 7, 3, 2],
    [50, 10, 4, 2, 5],
    [-50, 25, 6, 2, 4],
    [7, 58, 4, 6, 3],
  ]) {
    const pitch = 6.25,
      w = span * pitch,
      d = depth * pitch
    const height = levels * 3.7
    footprint(x, z, w + 1, d + 1, height)
    fitOut(ctx, x, z, w, d, levels)
    box(x - w * 0.21, height * 0.5 + 1.7, z, 5.55, height + 3.4, 6.15, 0x8e8981, 'paint', false, 0, shell)
    for (let i = 0; i <= span; i++)
      for (let j = 0; j <= depth; j++) {
        const a = x - w / 2 + i * pitch,
          b = z - d / 2 + j * pitch
        box(a, (height + 1.6) * 0.5, b, 0.48, height + 1.6, 0.48, 0x93918c, 'paint', false, 0, shell)
        for (const s of faces)
          beam(
            [a + s * 0.12, height + 1.6, b],
            [a + s * 0.12, height + 2.54 + r() * 0.34, b],
            0.047,
            0x8a5537,
            false,
            shell,
          )
      }
    for (let j = 1; j <= levels; j++) {
      const y = j * 3.7
      box(x, y, z, w + 1, 0.43, d + 1, 0xaba69b, 'paint', false, 0, shell)
      if (j >= levels - 1) box(x, y + 0.16, z, w + 1.14, 0.16, d + 1.14, rail, 'paint', false, 0, shell)
      for (const s of faces) {
        const a = x + s * (w / 2 + 0.35),
          b = z + s * (d / 2 + 0.35)
        for (const k of [0.79, 1.4]) {
          box(x, y + k, b, w + 0.7, 0.07, 0.07, yellow, 'paint', false, 0, shell)
          box(a, y + k, z, 0.07, 0.07, d + 0.7, yellow, 'paint', false, 0, shell)
        }
        for (let i = 0; i <= span * 2; i++)
          box(x - w / 2 + i * pitch * 0.5, y + 0.79, b, 0.063, 1.23, 0.063, rail, 'paint', false, 0, shell)
        for (let i = 0; i <= depth * 2; i++)
          box(a, y + 0.79, z - d / 2 + i * pitch * 0.5, 0.063, 1.23, 0.063, rail, 'paint', false, 0, shell)
      }
    }
  }
  for (const [x, z, height, direction] of [
    [-39, -44, 27, 1],
    [42.5, 41, 32, -1],
  ]) {
    const yellowSteel = 0xd6902b
    for (const a of faces)
      for (const b of faces)
        box(
          x + a * 0.76,
          height * 0.5,
          z + b * 0.76,
          0.17,
          height,
          0.17,
          yellowSteel,
          'metal',
          false,
          0,
          crane,
        )
    for (let i = 0; i < 18; i++) {
      const y = (i * height) / 18
      for (const s of faces) {
        beam(
          [x - 0.76, y, z + s * 0.76],
          [x + 0.76, y + height / 18, z + s * 0.76],
          0.11,
          yellowSteel,
          false,
          crane,
        )
        beam(
          [x + s * 0.76, y, z - 0.76],
          [x + s * 0.76, y + height / 18, z + 0.76],
          0.11,
          yellowSteel,
          false,
          crane,
        )
        box(x, y, z + s * 0.76, 1.54, 0.11, 0.11, yellowSteel, 'metal', false, 0, crane)
      }
    }
    const px = x + direction * 8
    for (const s of faces)
      box(px, height, z + s * 0.74, 32, 0.17, 0.17, yellowSteel, 'metal', false, 0, crane)
    box(px, height + 1.5, z, 32, 0.17, 0.17, yellowSteel, 'metal', false, 0, crane)
    for (let i = -8; i < 8; i++) {
      const a = px + i * 2
      for (const s of faces) {
        beam([a, height, z + s * 0.74], [a + 1, height + 1.5, z], 0.087, yellowSteel, false, crane)
        beam([a + 2, height, z + s * 0.74], [a + 1, height + 1.5, z], 0.087, yellowSteel, false, crane)
      }
    }
    box(x, height + 2.8, z, 0.34, 5.6, 0.35, yellowSteel, 'metal', false, 0, crane)
    for (const d of [-7, 8, 21])
      beam([x, height + 5.4, z], [x + direction * d, height + 1.5, z], 0.051, steel, false, crane)
    box(x - direction * 6.7, height - 0.33, z, 2.24, 2, 2.4, 0x797c77, 'paint', false, 0, crane)
    box(x + direction * 1.42, height - 0.73, z, 1.47, 1.76, 1.47, 0xf2eee6, 'paint', false, 0, crane)
    box(x + direction * 1.42, height - 0.65, z, 1.51, 1.17, 1.51, 0x273f49, 'paint', false, 0, crane)
    beam([x + direction * 18, height, z], [x + direction * 18, height - 9, z], 0.056, steel, true, crane)
    box(x + direction * 18, height - 9, z, 0.47, 0.64, 0.42, rail, 'metal', false, 0, crane)
  }
}

function site(ctx) {
  const { box, beam, panel, obstacles } = ctx
  sky(ctx)
  skyline(ctx)
  const fence = 'Hoarding',
    containers = 'Shipping containers',
    stores = 'Laydown areas'
  const slate = 0x4b6671,
    white = 0xe5e6df
  fenceDetails(ctx)
  for (const s of faces) {
    box(31.7 * s, 1.08, 0, 0.18, 2.42, 81.4, slate, 'paint', false, 0, fence)
    box(0, 1.08, 40.72 * s, 63.4, 2.42, 0.16, slate, 'paint', false, 0, fence)
    for (const y of [0.19, 2.18]) {
      box(31.56 * s, y, 0, 0.1, 0.124, 81.4, 0x869496, 'metal', false, 0, fence)
      box(0, y, 40.56 * s, 63.5, 0.124, 0.1, 0x869496, 'metal', false, 0, fence)
    }
    for (let j = -13; j <= 13; j++)
      box(31.5 * s, 1.08, j * 3, 0.16, 2.72, 0.16, 0x66777c, 'metal', false, 0, fence)
    for (let j = -10; j <= 10; j++)
      box(j * 3, 1.08, 40.5 * s, 0.16, 2.72, 0.16, 0x66777c, 'metal', false, 0, fence)
    for (const p of faces) {
      const x = s * 29.38,
        z = p * 36.65
      beam([x, 0, z], [x, 12, z], 0.24, 0x686f72, true, fence, true)
      box(x, 12, z, 3.47, 0.23, 0.35, steel, 'metal', false, 0, fence)
      for (let i = -2; i <= 2; i++) {
        box(x + i * 0.72, 12.4, z, 0.65, 0.54, 0.34, steel, 'metal', false, 0, fence)
        box(x + i * 0.72, 12.4, z - p * 0.18, 0.57, 0.45, 0.046, 0xe6e6d7, 'flat', false, 0, fence)
      }
      obstacles.push({ x, z, w: 0.4, d: 0.4, h: 12.6, tag: 'Light mast' })
    }
  }
  const finishContainer = freightDetails(ctx)
  const colours = [0x175b78, 0xaa4130, 0xe1d9b9, 0x1a6d6c, 0x8d4333, 0x255584]
  for (const [x, z, levels, start] of [
    [-23, -30, 2, 0],
    [-10, -34, 2, 3],
    [15, -32, 1, 1],
    [22, 32, 3, 4],
    [-17, 30, 1, 2],
    [8, 36, 1, 3],
  ]) {
    const side = Math.sign(z)
    obstacles.push({ x, z, w: 12.22, d: 2.55, h: levels * 2.62, tag: 'Container' })
    for (let j = 0; j < levels; j++) {
      const col = colours[(start + j * 2) % colours.length],
        y = j * 2.62 + 1.31
      const recess = new T.Color(col).multiplyScalar(0.69).getHex()
      box(x, y, z, 12.08, 2.55, 2.34, recess, 'paint', true, 0, containers)
      for (const s of faces) {
        for (let b = -16; b <= 16; b++)
          box(x + b * 0.353, y, z + s * 1.19, 0.19, 2.38, 0.081, col, 'paint', false, 0, containers)
        for (const k of faces)
          box(x, y + k * 1.23, z + s * 1.2, 12.18, 0.151, 0.14, col, 'metal', false, 0, containers)
        for (const k of faces)
          box(x + s * 6.065, y, z + k * 1.17, 0.118, 2.6, 0.156, col, 'metal', false, 0, containers)
        for (const k of [-0.91, -0.21, 0.21, 0.91])
          box(x + s * 6.101, y, z + k, 0.063, 2.36, 0.062, 0x9dacae, 'metal', false, 0, containers)
        for (const k of faces)
          box(x + s * 6.123, y + k * 0.4, z, 0.046, 0.072, 2.24, 0x93a4a5, 'metal', false, 0, containers)
      }
      finishContainer(x, y, z, col, side, start + j, j === levels - 1)
    }
  }
  const conduit = precast(ctx)
  for (const s of faces) {
    const x = 21 * s,
      z = 14 * s
    obstacles.push({ x, z, w: 5.7, d: 8.12, h: 2.28, tag: 'Stacked steel' })
    for (const p of faces) {
      box(x + s * 0.22, 0.11, z + p * 2.7, 5.18, 0.22, 0.28, 0x8c613f, 'paint', true, 0, stores)
      for (const k of faces)
        box(x + s * 0.22 + k * 2.49, 0.24, z + p * 2.7, 0.2, 0.48, 0.31, 0x9a6e44, 'paint', true, 0, stores)
    }
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 4 - j; i++) {
        const px = x + s * 0.22 + (i - (3 - j) * 0.5) * 1.26,
          y = 0.83 + j * 1.1
        conduit(px, y, z)
      }
    const a = 23 * s,
      b = -13 * s
    obstacles.push({ x: a, z: b, w: 6, d: 11.6, h: 2.86, tag: 'Stored pipes' })
    for (let j = 0; j < 5; j++) {
      for (const p of faces)
        box(a, 0.11 + j * 0.45, b + p * 3.8, 5.7, 0.19, 0.23, 0x9f7452, 'paint', true, 0, stores)
      for (let k = -6; k <= 6; k++) {
        const px = a + k * 0.43,
          y = 0.32 + j * 0.45
        box(px, y, b, 0.067, 0.29, 11.48, 0x7e4841, 'metal', false, 0, stores)
        for (const p of faces)
          box(px, y + p * 0.13, b, 0.38, 0.031, 11.48, 0x925343, 'metal', j === 4, 0, stores)
      }
    }
    for (const p of faces) {
      // Colour alternating barriers define the site traffic circuit.
      for (let j = 0; j < 4; j++) {
        const px = s * 18.28,
          pz = p * (21.4 - j * 2.52)
        const col = j % 2 ? 0xe94a18 : white
        box(px, 0.143, pz, 0.65, 0.286, 2.48, col, 'paint', true, 0, stores)
        box(px, 0.54, pz, 0.29, 0.52, 2.48, col, 'paint', true, 0, stores)
        box(px, 0.335, pz, 0.46, 0.197, 2.48, col, 'paint', false, 0, stores)
        for (const k of faces)
          box(px, 0.58, pz + k * 0.71, 0.294, 0.064, 0.51, 0xe6d5a8, 'paint', false, 0, stores)
      }
      obstacles.push({ x: s * 18.28, z: p * 17.62, w: 0.68, d: 10.08, h: 1.04, tag: 'Barrier' })
    }
    const sign = numberPlate(ctx, 'zone' + s, s > 0 ? '03' : '02', 'YARD')
    for (const p of faces) {
      box(s * 31.38, 3.09, p * 6, 0.27, 2, 4, steel, 'metal', false, 0, stores)
      panel(sign, s * 31.22, 3.09, p * 6, 4, 2, (-s * PI) / 2)
      for (const k of faces)
        box(s * 31.4, 1.4, p * 6 + k * 1.4, 0.18, 2.8, 0.18, steel, 'metal', false, 0, stores)
    }
  }
}

export function createWorld(kind) {
  const outside = kind !== 'warehouse',
    ctx = buildContext(outside)
  ctx.root.name = outside ? 'Civil works · Campus South' : 'Warehouse 01'
  if (outside && kind !== 'site') {
    sky(ctx)
    if (!['port', 'airfield', 'mud'].includes(kind)) skyline(ctx)
  } else if (outside) site(ctx)
  else warehouse(ctx)
  floor(ctx, outside)
  ctx.finish()
  if (kind === 'port' || kind === 'airfield') ctx.root.getObjectByName('Yard · poured apron').visible = false
  const { root, bounds, obstacles } = ctx
  const background = outside ? 0xd8e3e9 : 0xb2c3cf
  const fog = outside ? new T.Fog(background, 36, 167) : new T.Fog(background, 12, 71)
  return { root, bounds, obstacles, background, fog }
}
