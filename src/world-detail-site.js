import { LatheGeometry, Vector2 } from 'three'
// Static service quarter. Dimensions in metres, y up, theatre centre at (0, 0).
const sides = [-1, 1]
const ink = 0x20313b,
  zinc = 0x859097,
  gold = 0xe69c24,
  chalk = 0xe3e2d9
const PI = Math.PI

// Cache a low-resolution lighting and road plan beyond the playable apron.
// Vertical screen direction is +z on a ground-facing plane.
function streetPlan({ graphic, ground, seeded }) {
  let plan
  const key = graphic('Access roads', 1536, 1536, (c, w) => {
    plan = c
    const random = seeded(9148)
    c.fillStyle = '#797670'
    c.fillRect(0, 0, w, w)
    c.translate(w / 2, w / 2)
    c.scale(6, 6)
    const ring = (offset, width, tone) => {
      c.strokeStyle = tone
      c.lineWidth = width
      c.beginPath()
      c.roundRect(-36 - offset, -44 - offset, 72 + 2 * offset, 88 + 2 * offset, 5 + offset)
      c.stroke()
    }
    ring(0, 9, '#a9a499')
    ring(0, 7.3, '#545556')
    ring(3.2, 0.12, '#e3dabb')
    ring(-3.2, 0.12, '#c4bfb4')
    c.setLineDash([2.4, 2.9])
    ring(0, 0.14, '#dedac9')
    c.setLineDash([])
    for (let i = 0; i < 9500; i++) {
      c.fillStyle = i % 2 ? '#dadcd514' : '#1c18141a'
      c.fillRect(random() * 160 - 80, random() * 160 - 80, random() * 0.61, random() * 0.7)
    }
  })
  ground(key, 0, -0.045, 0, 256, 256)
  return function footprint(x, z, w, d, h) {
    if (!plan) return
    const c = plan
    c.save()
    c.translate(x, z)
    // Soft contact plus a low contrast cast shadow from the SW key.
    c.shadowBlur = 10
    c.shadowColor = '#141923ae'
    c.fillStyle = '#1b202497'
    c.fillRect(-w / 2, -d / 2, w, d)
    c.shadowBlur = 0
    c.fillStyle = '#1c25303f'
    const a = h * 0.47,
      b = h * 0.28
    c.beginPath()
    c.moveTo(-w / 2, d / 2)
    c.lineTo(-w / 2 + a, d / 2 + b)
    c.lineTo(w / 2 + a, d / 2 + b)
    c.lineTo(w / 2 + a, -d / 2 + b)
    c.lineTo(w / 2, -d / 2)
    c.lineTo(w / 2, d / 2)
    c.fill()
    c.restore()
  }
}

export function district(ctx) {
  const footprint = streetPlan(ctx)
  towers(ctx, footprint)
  serviceSheds(ctx, footprint)
  silos(ctx, footprint)
  offices(ctx, footprint)
  freight(ctx, footprint)
  return footprint
}

// One printed module spans three floors. Align the mullions with the
// slab pitch rather than stretching one texture over differently sized towers.
function towers({ graphic, panel, box, seeded }, footprint) {
  const layer = 'Commercial district'
  for (let type = 0; type < 3; type++) {
    const rng = seeded(13940 + type)
    graphic('office' + type, 512, 384, (c, w, h) => {
      c.fillStyle = ['#363f46', '#bfbbb1', '#7c5445'][type]
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < 8; i++) {
        const x = i * 64
        const reflection = Math.floor(75 + rng() * 29)
        for (let j = 0; j < 3; j++) {
          const y = j * 128
          const recess = [2, 5, 11][type],
            height = [107, 88, 79][type]
          const pane = 64 - recess * 2
          c.fillStyle = '#233342'
          c.fillRect(x + recess - 2, y + 6, pane + 4, height + 8)
          const glass = c.createLinearGradient(0, y, 0, y + height)
          glass.addColorStop(0, '#203341')
          glass.addColorStop(
            0.18,
            'rgb(' + reflection + ', ' + (reflection + 22) + ', ' + (reflection + 38) + ')',
          )
          glass.addColorStop(1, '#89abb8')
          c.fillStyle = glass
          c.fillRect(x + recess, y + 11, pane, height)
          c.fillStyle = rng() < 0.5 ? '#23303e47' : '#bdd4d926'
          c.fillRect(x + recess, y + 11, pane, height)
          if (rng() < 0.28) {
            c.fillStyle = rng() > 0.1 ? '#d9d7c96c' : '#fff4c68c'
            c.fillRect(x + recess, y + 11, pane, 17 + Math.floor(rng() * 66))
          }
          c.fillStyle = '#20334096'
          c.fillRect(x + recess, y + height - 14, pane, 3)
          c.fillStyle = '#efefdf6a'
          c.fillRect(x + recess - 1, y + height + 15, pane + 3, 3)
          if (type === 1 && i % 2 === 0) {
            c.fillStyle = '#3434344c'
            c.fillRect(x - 4, y, 2, 128)
          }
        }
      }
    })
  }
  // The outer street grid has measured setbacks on all four sides.
  function block(x, z, outer) {
    const r = seeded(3479173 + 113 * x + 9271 * z)
    if (r() < (outer ? 0.14 : 0.22)) return
    const w = 13 + r() * 5,
      d = 12 + r() * 6
    const count = (outer ? 3 : 1) + Math.floor(r() * 3)
    const pitch = 9.45 + r() * 0.85
    const height = 3.4 + count * pitch
    const type = Math.floor(r() * 3)
    const tint = [0x55636e, 0xbaafa0, 0x845c4a][type]
    const mass = (dx, y, dz, a, b, c, color) =>
      box(x + dx, y, z + dz, a, b, c, color, 'paint', false, 0, layer)
    footprint(x, z, w, d, height)
    mass(0, height / 2 - 0.04, 0, w, height + 0.08, d, tint)
    mass(0, 1.5, 0, w + 0.22, 3.15, d + 0.22, ink)
    mass(0, 3.16, 0, w + 0.59, 0.5, d + 0.59, zinc)
    const face = (dx, dz, width, rot) => {
      for (let i = 0; i < count; i++) {
        const shade = [0x98948f, 0xd9d6cf, 0xffffff][Math.min(i, 2)]
        panel(
          'office' + type,
          x + dx,
          3.4 + pitch * (i + 0.5),
          z + dz,
          width - 0.31,
          pitch,
          rot,
          shade,
          layer,
        )
      }
    }
    for (const s of sides) {
      // Skip walls guaranteed to face away from every working camera.
      if (z * s < 36) face(0, s * (d / 2 + 0.026), w, s > 0 ? 0 : PI)
      if (x * s < 36) face(s * (w / 2 + 0.026), 0, d, (s * PI) / 2)
    }
    if (type === 1) {
      for (const sign of sides) mass(sign * w * 0.28, height / 2, 0, 0.63, height, d + 0.53, 0xbebeb5)
    } else if (type === 0) {
      for (let j = 1; j < count; j++) mass(0, j * pitch + 3.4, 0, w + 0.27, 0.21, d + 0.27, 0x98a0a1)
    }
    mass(0, height + 0.17, 0, w + 0.38, 0.39, d + 0.38, 0xc1c5c4)
    const service = 1.6 + r() * 3.1
    mass(1.3, height + 0.35 + service / 2, -1, w * 0.52, service, d * 0.63, 0x767f83)
    mass(1.3, height + 0.42 + service, -1, w * 0.54, 0.18, d * 0.65, 0xb2b6b3)
    if (r() < 0.47) {
      mass(-w * 0.32, height + 1.13, d * 0.25, 2.4, 1.65, 3.5, zinc)
      mass(-w * 0.32, height + 4, d * 0.25, 0.12, 4.4, 0.12, ink)
    }
  }
  for (const sign of sides)
    for (const outer of [false, true]) {
      const ring = outer ? 100 : 80
      for (let i = -ring + 20; i < ring; i += 20) block(i, sign * ring, outer)
      for (let i = -ring + 20; i < ring; i += 20) block(sign * (ring - 9), i, outer)
    }
}

// Positions are in a building's frontage frame, positive local z outwards.
function frontage(ctx, layer, x, z, angle) {
  const c = Math.round(Math.cos(angle)),
    s = Math.round(Math.sin(angle))
  function at(u, y, v) {
    return [x + u * c + v * s, y, z - u * s + v * c]
  }
  return {
    at,
    unit: (u, y, v, w, h, d, color) => ctx.box(...at(u, y, v), w, h, d, color, 'paint', false, angle, layer),
    sign: (key, u, y, v, w, h) => ctx.panel(key, ...at(u, y, v), w, h, angle, 0xffffff, layer),
    link: (a, b, diameter, color, pipe = false) => ctx.beam(at(...a), at(...b), diameter, color, pipe, layer),
  }
}

function offices(ctx, footprint) {
  const layer = 'Site offices'
  const glazing = ctx.graphic('Site blinds', 256, 128, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 128)
    g.addColorStop(0, '#263948')
    g.addColorStop(0.29, '#7597aa')
    g.addColorStop(1, '#293c45')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 128)
    c.fillStyle = '#b7bab5a8'
    for (let j = 0; j < 15; j++) c.fillRect(0, j * 6, 128, 4)
    c.fillStyle = '#ddd8cc'
    c.fillRect(126, 0, 7, 128)
  })
  const board = (title) =>
    ctx.graphic(title, 512, 104, (c) => {
      c.fillStyle = '#11334c'
      c.fillRect(0, 0, 512, 104)
      c.fillStyle = '#eaa321'
      c.fillRect(0, 0, 14, 104)
      ctx.label(c, title, 257, 56, 73, '#e2eae6', 452)
    })
  for (const [x, z, a] of [
    [-47, -5, PI / 2],
    [51, 39, -PI / 2],
    [4, -54, 0],
  ]) {
    const { unit, sign, link } = frontage(ctx, layer, x, z, a)
    footprint(x, z, a ? 7 : 21, a ? 21 : 7, 6.6)
    for (const floor of [0, 3.1]) {
      unit(0, floor + 1.5, 0, 17.98, 3.12, 5.8, 0xced2cc)
      for (const y of [0.11, 3]) unit(0, floor + y, 0, 18.13, 0.25, 5.96, 0x235270)
      for (let j = -3; j <= 3; j++) unit(j * 3, floor + 1.5, 2.93, 0.11, 2.86, 0.13, zinc)
      for (let j = -3; j < 3; j++) {
        const u = 1.5 + 3 * j
        if (j === -3 || j === 1) {
          unit(u, floor + 1.26, 2.99, 1.18, 2.24, 0.13, ink)
          unit(u, floor + 1.26, 3.07, 1.08, 2.13, 0.06, 0x2a6181)
          unit(u, floor + 1.85, 3.11, 0.64, 0.63, 0.04, 0x83a7b7)
        } else {
          unit(u, floor + 1.64, 2.99, 2.29, 1.41, 0.12, ink)
          sign(glazing, u, floor + 1.64, 3.06, 2.15, 1.25)
          unit(u, floor + 2.42, 3.16, 2.51, 0.12, 0.57, 0xf3f1ea)
        }
      }
    }
    unit(-0.3, 3.2, 3.69, 17.51, 0.18, 1.51, zinc)
    for (let j = -8; j <= 8; j += 2) {
      unit(j - 0.3, 3.81, 4.37, 0.07, 1.04, 0.07, gold)
      if ((j + 8) % 4 === 0) unit(j - 0.3, 1.56, 4.25, 0.15, 3.24, 0.15, ink)
    }
    for (const y of [3.82, 4.35]) unit(-0.3, y, 4.37, 16.1, 0.065, 0.065, gold)
    for (let j = 0; j < 18; j++) unit(8.26 - 0.29 * j, 3.16 - 0.18 * j, 5.04, 0.33, 0.13, 1.25, zinc)
    for (const v of [4.5, 5.58]) {
      link([8.47, 3.11, v], [3.22, -0.03, v], 0.14, ink)
      link([8.47, 4.36, v], [3.22, 1.05, v], 0.07, gold)
      for (let j = 0; j <= 3; j++) unit(8.4 - j * 1.72, 3.68 - 1.06 * j, v, 0.065, 1.23, 0.065, gold)
    }
    unit(-4.2, 6.12, 3.1, 5.8, 1.18, 0.16, ink)
    sign(board(x < 0 ? 'SITE  OFFICE' : z < 0 ? 'DISPATCH' : 'WORKS  TEAM'), -4.2, 6.12, 3.19, 5.75, 1.13)
    for (const u of [0, 5]) {
      unit(u, 6.62, 1, 2.2, 0.97, 1.48, 0xb3b3a8)
      unit(u, 6.62, 1.75, 1.9, 0.73, 0.035, 0x4c5050)
    }
  }
}

function serviceSheds(ctx, footprint) {
  const layer = 'Fabrication sheds'
  const wall = ctx.graphic('Shed cladding', 512, 512, (c) => {
    c.fillStyle = '#bcc5c3'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 512; i += 13) {
      c.fillStyle = '#6e858e'
      c.fillRect(i, 0, 3, 512)
      c.fillStyle = '#e0e4da'
      c.fillRect(i + 3, 0, 2, 512)
    }
    for (let j = 0; j < 512; j += 94) {
      c.fillStyle = '#465969'
      c.fillRect(0, j, 512, 2)
    }
    const shadow = c.createLinearGradient(0, 0, 0, 512)
    shadow.addColorStop(0, '#1a293ea0')
    shadow.addColorStop(0.28, '#1a293e00')
    shadow.addColorStop(0.69, '#1a293e18')
    shadow.addColorStop(1, '#1a293e85')
    c.fillStyle = shadow
    c.fillRect(0, 0, 512, 512)
  })
  const shutter = ctx.graphic('Shed docks', 256, 256, (c) => {
    c.fillStyle = '#5d727b'
    c.fillRect(0, 0, 256, 256)
    for (let j = 0; j < 256; j += 12) {
      c.fillStyle = '#3b4348'
      c.fillRect(0, j, 256, 3)
      c.fillStyle = '#8c9395'
      c.fillRect(0, j + 4, 256, 2)
    }
    for (let j = 0; j < 4; j++) {
      c.fillStyle = '#1c262f'
      c.fillRect(j * 59 + 14, 97, 51, 29)
      c.fillStyle = '#a2bcc5'
      c.fillRect(j * 59 + 17, 100, 45, 21)
    }
  })
  for (const [x, z, a, bays, trim] of [
    [49, -25, -PI / 2, 5, 0xa4492a],
    [-30, 57, PI, 4, 0x2d5a76],
    [-54, 56, PI / 2, 3, 0x356c72],
  ]) {
    const { unit, sign, link } = frontage(ctx, layer, x, z, a)
    const span = bays * 7.2
    footprint(x, z, a === PI ? span : 12, a === PI ? 12 : span, 10)
    unit(0, 4.67, 0, span, 9.47, 12, 0x82929a)
    unit(0, 9.33, 0, span + 0.55, 0.4, 12.6, trim)
    unit(0, 9.57, 0, span, 0.17, 11.87, zinc)
    unit(0, 5.58, 6.83, span + 0.24, 0.25, 1.95, trim)
    for (let i = 0; i < bays; i++) {
      const u = (i - (bays - 1) / 2) * 7.2
      sign(wall, u, 4.57, 6.025, 7.19, 9.1)
      unit(u, 7.37, 6.13, 6.43, 1.53, 0.12, ink)
      for (let k = -2; k <= 2; k++) unit(u + 1.256 * k, 7.37, 6.21, 1.15, 1.33, 0.08, 0x7593a2)
      unit(u, 2.43, 6.17, 4.96, 4.86, 0.26, ink)
      sign(shutter, u, 2.29, 6.312, 4.48, 4.58)
      for (const s of sides) {
        unit(u + 2.63 * s, 0.54, 6.59, 0.15, 1.08, 0.15, gold)
        link([u + 3.36 * s, 5.62, 7.65], [u + 3.36 * s, 6.47, 6], 0.09, ink)
      }
      unit(u, 9.76, -1, 2.61, 0.23, 6.25, 0xb0c3c7)
    }
    for (let i = 0; i <= bays; i++) unit(-span / 2 + i * 7.2, 4.67, 6.08, 0.24, 9.35, 0.2, 0x344a56)
  }
}

// Batch plant in the residual space between two non-intersecting streets.
function silos(ctx, footprint) {
  const layer = 'Batch plant'
  for (const [x, z, angle, units] of [
    [-48, -31, PI / 2, 3],
    [43, 58, PI, 2],
  ]) {
    const { unit, link } = frontage(ctx, layer, x, z, angle)
    const w = units * 5.4
    footprint(x, z, angle === PI ? w : 6, angle === PI ? 6 : w, 18)
    for (let i = 0; i < units; i++) {
      const u = (i - (units - 1) / 2) * 5.4
      for (const a of sides)
        for (const b of sides) {
          unit(u + a * 1.46, 2.7, b * 1.46, 0.23, 5.54, 0.23, ink)
          link([u - a * 1.46, 0.14, b * 1.46], [u + a * 1.46, 4.92, b * 1.46], 0.13, zinc)
        }
      const barrel = (y1, y2, d, tint) => link([u, y1, 0], [u, y2, 0], d, tint, true)
      barrel(4.85, 17.7, 4.5, chalk)
      barrel(2.5, 3.55, 1.17, ink)
      barrel(3.46, 4.11, 2.36, zinc)
      barrel(4.1, 4.9, 3.54, zinc)
      barrel(14, 16, 4.53, i === 1 ? 0xb74f31 : 0x226180)
      for (const h of [4.87, 8.1, 11.1, 17.71]) barrel(h - 0.06, h + 0.067, 4.56, zinc)
      barrel(17.72, 18.81, 1.03, ink)
      for (const s of sides) {
        link([u + s * 1.85, 1.38, 1.47], [u + s * 1.85, 18.62, 1.47], 0.13, zinc, true)
        link([u + s * 1.85, 18.58, 1.47], [u, 18.58, 0.14], 0.13, zinc, true)
      }
      unit(u, 17.82, 1.84, 5.41, 0.19, 1.18, ink)
    }
    for (const y of [18.37, 18.93]) unit(0, y, 2.36, w, 0.064, 0.066, gold)
    for (let j = 0; j <= units * 2; j++) unit(-w / 2 + 2.7 * j, 18.38, 2.36, 0.08, 1.2, 0.08, gold)
    // An enclosed screw conveyor to the low mixing head.
    unit(-w / 2 - 2.4, 3.08, 0, 4.07, 6.32, 4.07, 0x406678)
    link([-w / 2 - 2.4, 6.2, 0], [-w / 2, 17.9, 0], 0.77, zinc, true)
    link([-w / 2, 17.9, 0], [-w / 2 + 2.7, 17.9, 0], 0.64, zinc, true)
    for (const y of [4, 5, 6]) unit(-w / 2 - 2.4, y, 2.06, 4.17, 0.14, 0.21, ink)
  }
}

function freight(ctx, footprint) {
  const layer = 'Parked trailers'
  const trailer = ctx.graphic('Curtain side', 1024, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#374850')
    g.addColorStop(0.07, '#2f6781')
    g.addColorStop(0.63, '#184563')
    g.addColorStop(1, '#122c41')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < w; i += 51) {
      c.fillStyle = '#f9f8e312'
      c.fillRect(i, 0, 3, h)
      c.fillStyle = '#1c242d44'
      c.fillRect(i + 2, 0, 2, h)
      c.fillStyle = '#182027'
      c.fillRect(i + 21, h - 30, 9, 30)
      c.fillStyle = '#a3a8a3'
      c.fillRect(i + 21, h - 22, 9, 11)
    }
    for (let i = 0; i < 3; i++) {
      c.fillStyle = ['#d19732', '#d68927', '#ce6725'][i]
      c.beginPath()
      c.moveTo(120 + i * 40, 76)
      c.lineTo(151 + i * 40, 76)
      c.lineTo(107 + i * 40, 169)
      c.lineTo(76 + i * 40, 169)
      c.fill()
    }
    ctx.label(c, 'SOUTH  FREIGHT', 604, 128, 96, '#e5e6df', 714)
  })
  for (const [x, z, a, tint] of [
    [-38, -7, PI / 2, 0xe3e0d5],
    [38, 9, -PI / 2, 0xb75135],
    [6, 46, PI, 0xe6e1d5],
  ]) {
    const { unit, sign, link } = frontage(ctx, layer, x, z, a)
    footprint(x, z, a === PI ? 16 : 2.5, a === PI ? 2.5 : 16, 4)
    unit(0, 0.89, 0, 15.86, 0.37, 1.36, ink)
    unit(1.52, 2.58, 0, 12.86, 2.72, 2.42, 0x254b5e)
    unit(1.52, 3.95, 0, 12.93, 0.11, 2.48, 0xc2c6c1)
    unit(1.52, 1.14, 0, 12.96, 0.17, 2.46, zinc)
    sign(trailer, 1.52, 2.58, 1.217, 12.77, 2.61)
    unit(-6.65, 1.49, 0, 2.76, 1.33, 2.39, tint)
    unit(-6.56, 2.67, 0, 2.66, 1.28, 2.38, 0x213746)
    unit(-6.48, 3.31, 0, 2.6, 0.22, 2.41, tint)
    unit(-6.27, 3.58, 0, 2.12, 0.44, 2.36, tint)
    unit(-7.99, 0.71, 0, 0.27, 0.49, 2.45, tint)
    unit(-8.045, 1.41, 0, 0.09, 1.09, 1.87, ink)
    for (let j = 0; j < 4; j++) unit(-8.103, 1.05 + j * 0.23, 0, 0.052, 0.055, 1.69, zinc)
    for (const s of sides) {
      unit(-5.72, 2.62, s * 1.16, 0.96, 1.44, 0.12, tint)
      unit(-7.85, 2.63, s * 1.17, 0.12, 1.45, 0.12, tint)
      unit(-7.6, 2.79, s * 1.36, 0.12, 0.12, 0.42, ink)
      unit(-7.6, 2.59, s * 1.54, 0.22, 0.47, 0.15, ink)
      unit(-8.14, 0.79, s * 0.9, 0.04, 0.2, 0.43, chalk)
      unit(-4.82, 0.81, s * 0.93, 1.2, 0.75, 0.57, zinc)
      unit(0.34, 0.85, s * 1.13, 4.68, 0.35, 0.13, zinc)
      unit(7.96, 2.54, s * 1.16, 0.08, 2.78, 0.13, zinc)
      for (const u of [-6.69, -3.45, -2.24, 4.36, 5.58, 6.8]) {
        const axle = (r1, r2, d, color) => link([u, 0.49, s * r1], [u, 0.49, s * r2], d, color, true)
        axle(0.74, 1.22, 1.08, 0x151a1f)
        axle(1.22, 1.234, 0.61, zinc)
        axle(1.234, 1.25, 0.33, ink)
      }
    }
  }
}

export function fenceDetails(ctx) {
  const { graphic, seeded, label } = ctx
  const profile = graphic('Galvanised sheets', 512, 384, (c, w, h) => {
    const random = seeded(84063)
    c.fillStyle = '#3a5965'
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 512; j += 32) {
      c.fillStyle = '#263e4b'
      c.fillRect(j, 0, 6, h)
      c.fillStyle = '#466372'
      c.fillRect(j + 6, 0, 15, h)
      c.fillStyle = '#5c7680'
      c.fillRect(j + 21, 0, 6, h)
      for (const y of [38, 197, 350]) {
        c.fillStyle = '#233742'
        c.fillRect(j + 11, y, 5, 6)
        c.fillStyle = '#a8b4ac'
        c.fillRect(j + 11, y, 4, 4)
      }
      for (let k = 0; k < 20; k++) {
        c.fillStyle = '#ad9d833d'
        c.fillRect(j + random() * 32, h, random() * 7, -random() * random() * 140)
      }
    }
    const fade = c.createLinearGradient(0, 0, 0, h)
    fade.addColorStop(0, '#17233599')
    fade.addColorStop(0.21, '#17233500')
    fade.addColorStop(0.69, '#1723350e')
    fade.addColorStop(1, '#1e201ecc')
    c.fillStyle = fade
    c.fillRect(0, 0, w, h)
  })
  const notice = graphic('PPE', 512, 256, (c, w, h) => {
    c.fillStyle = '#e3e5e1'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#bd3f23'
    c.fillRect(0, 0, w, 78)
    label(c, 'RESTRICTED  AREA', 256, 44, 47, '#ffffff', 464)
    label(c, 'AUTHORISED PERSONNEL ONLY', 256, 117, 35, '#25363d', 470)
    c.fillStyle = '#20517b'
    c.fillRect(11, 158, 490, 84)
    label(c, 'HARD  HATS  REQUIRED', 256, 205, 37, '#ffffff', 466)
  })
  for (const s of sides)
    for (const cross of [false, true]) {
      const x = cross ? 0 : s * 31.7,
        z = cross ? s * 40.72 : 0
      const { unit, sign } = frontage(ctx, 'Hoarding', x, z, cross ? (s > 0 ? PI : 0) : (-s * PI) / 2)
      const count = cross ? 10 : 13
      for (let j = -count; j < count; j++) {
        const u = j * 3 + 1.5
        sign(profile, u, 1.14, 0.103, 2.98, 2.21)
        unit(u, 0.094, 0.139, 2.96, 0.188, 0.205, 0x767875)
        if (j % 4 === 0) unit(u, 2.19, 0.24, 0.43, 0.108, 0.025, gold)
        if (Math.abs(j) === 8) sign(notice, u, 1.4, 0.119, 1.68, 0.84)
      }
      // A framed gate, flush with the hoarding collision plane.
      if (!cross) {
        for (const dir of sides) {
          unit(dir * 1.51, 1.18, 0.256, 2.89, 2.21, 0.058, 0x394852)
          unit(dir * 2.89, 1.21, 0.29, 0.12, 2.38, 0.13, gold)
          unit(dir * 0.12, 1.21, 0.29, 0.12, 2.38, 0.13, zinc)
          for (const h of [0.22, 1, 2.15]) unit(dir * 1.51, h, 0.297, 2.81, 0.092, 0.096, zinc)
          sign(notice, dir * 1.5, 1.52, 0.316, 1.61, 0.81)
        }
      }
    }
}

// The bell, barrel, open bore and exit are a single revolved profile.
// Darkening towards the centre keeps hollow stacks readable in fill light.
export function precast(ctx) {
  const rings = [
    [0.61, -4, '#bdbab0'],
    [0.63, -3.65, '#979386'],
    [0.63, -3.49, '#c3bdb3'],
    [0.61, -3.46, '#a7a39a'],
    [0.61, 3.46, '#b4b1aa'],
    [0.63, 3.49, '#a3a198'],
    [0.63, 3.65, '#c3bdb3'],
    [0.61, 4, '#bdbab0'],
    [0.493, 4, '#b4ae9e'],
    [0.475, 3.94, '#4d4c46'],
    [0.475, 3.31, '#23231f'],
    [0.475, -3.31, '#23231f'],
    [0.475, -3.94, '#4d4c46'],
    [0.493, -4, '#b4ae9e'],
    [0.61, -4, '#bdbab0'],
  ]
  const surface = ctx.graphic('Precast', 128, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, h, 0, 0)
    rings.forEach((entry, i) => g.addColorStop(i / (rings.length - 1), entry[2]))
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    const rng = ctx.seeded(58492)
    for (let j = 0; j < 1500; j++) {
      c.fillStyle = j % 2 ? '#2927221a' : '#cfccbf23'
      c.fillRect(rng() * w, rng() * h, 1, 1)
    }
  })
  const shape = () =>
    new LatheGeometry(
      rings.map(([r, y]) => new Vector2(r, y)),
      16,
    )
  return (x, y, z) => ctx.part('Laydown areas', 'Conduit', shape, surface, x, y, z, 0xffffff, PI / 2)
}

export function freightDetails(ctx) {
  const { graphic, box, panel, ground, label } = ctx
  const layer = 'Shipping containers'
  const transparent = { params: { transparent: true, depthWrite: false, alphaTest: 0.4 } }
  const brand = graphic(
    'freight',
    768,
    192,
    (c) => {
      label(c, 'YARD  //  06', 382, 101, 119, '#ebeae2', 731)
    },
    transparent,
  )
  const stencil = graphic('Stencil', 512, 256, (c, w, h) => {
    c.fillStyle = '#1e2a31'
    c.fillRect(0, 0, w, h)
    label(c, 'YSFX  443200  8', 252, 53, 52, '#d6d9cf', 446)
    label(c, 'MAX  GROSS     30  480  KG', 254, 133, 33, '#e8e5d8', 454)
    label(c, 'TARE                     3  950  KG', 254, 199, 33, '#e8e5d8', 454)
  })
  const roof = graphic('Roof seams', 1024, 192, (c, w, h) => {
    c.fillStyle = '#eceae7'
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < w; j += 28) {
      c.fillStyle = '#bfbeba'
      c.fillRect(j, 11, 6, h - 22)
      c.fillStyle = '#f8f7f0'
      c.fillRect(j + 6, 11, 6, h - 22)
    }
    const rng = ctx.seeded(4196)
    for (let i = 0; i < 850; i++) {
      c.fillStyle = i % 2 ? '#49321f36' : '#26242222'
      c.fillRect(rng() * w, i % 2 ? 0 : h, 1 + rng() * 7, (i % 2 ? 1 : -1) * rng() * rng() * 54)
    }
  })
  const cargo = graphic(
    'Transit',
    768,
    192,
    (c) => {
      label(c, 'TRANSIT', 388, 96, 154, '#edece5', 713)
    },
    transparent,
  )
  return function finish(x, y, z, tint, side, variant, top) {
    if (top) ground(roof, x, y + 1.28, z, 12.06, 2.31, layer, tint)
    const light = tint === 0xe1d9b9
    const rot = side < 0 ? 0 : PI,
      face = z - side * 1.24
    panel(
      variant % 2 ? brand : cargo,
      x + side * 1.18,
      y,
      face,
      4.1,
      1.03,
      rot,
      light ? ink : 0xffffff,
      layer,
    )
    panel(stencil, x - side * 4.8, y + 0.69, face, 1.25, 0.63, rot, 0xffffff, layer)
    for (const s of sides) {
      const end = x + s * 6.06
      panel(stencil, end + s * 0.014, y + 0.72, z + s * 0.55, 0.623, 0.33, (s * PI) / 2, 0xffffff, layer)
      for (const p of sides) {
        box(end + s * 0.05, y - 0.38, z + p * 0.55, 0.05, 0.076, 0.42, chalk, 'metal', false, 0, layer)
        if (p === s)
          box(end + s * 0.057, y + 0.7, z - p * 0.55, 0.028, 0.205, 0.242, gold, 'paint', false, 0, layer)
        for (const k of sides)
          box(x + s * 5.92, y + k * 1.19, z + p * 1.206, 0.27, 0.216, 0.136, zinc, 'metal', false, 0, layer)
      }
    }
  }
}

// Scaffold screens cover only the working lift. The exposed concrete shell,
// edge protection and rebar on the next lift remain readable through them.
export function fitOut(ctx, x, z, w, d, levels) {
  const northSouth = d < w
  const angle = northSouth ? (z < 0 ? 0 : PI) : x < 0 ? PI / 2 : -PI / 2
  const { unit, link, sign } = frontage(ctx, 'Concrete frames', x, z, angle)
  const span = northSouth ? w : d
  const edge = (northSouth ? d : w) * 0.5
  const height = levels * 3.7
  const screen = ctx.graphic(
    'Fall screens',
    256,
    256,
    (c, w, h) => {
      const rng = ctx.seeded(4611)
      const g = c.createLinearGradient(0, 0, w, 0)
      g.addColorStop(0, '#1f4256')
      g.addColorStop(0.19, '#467991')
      g.addColorStop(0.53, '#376979')
      g.addColorStop(0.9, '#457386')
      g.addColorStop(1, '#253e4c')
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
      for (let j = 0; j < 256; j += 2) {
        c.fillStyle = rng() < 0.6 ? '#13253020' : '#8dbaad1f'
        c.fillRect(j, 0, 1, h)
      }
      c.fillStyle = '#366073'
      for (let j = 0; j < h; j += 128) c.fillRect(0, j, w, 5)
      c.fillStyle = '#bcc4bc'
      c.fillRect(0, 0, 3, h)
    },
    { params: { transparent: true, opacity: 0.72, depthWrite: false } },
  )
  const tier = levels % 2 === 0 ? 2 : 1
  const end = span / 2
  const bottom = height - tier * 3.7 - 0.28
  for (let u = -end; u < end; u += 6.25) {
    if (u < -end + 6 && levels > 4) continue
    sign(screen, u + 3.125, bottom + tier * 1.85 + 0.29, edge + 0.63, 6.25, tier * 3.7 + 0.53)
    unit(u, bottom + tier * 1.85 + 0.29, edge + 0.67, 0.102, tier * 3.7 + 0.53, 0.11, zinc)
    if (tier === 2) link([u, bottom, edge + 0.66], [u + 6.25, bottom + 7.5, edge + 0.66], 0.094, zinc)
    // Shadowed temporary infill at the rear of the working decks.
    unit(u + 3.125, 1.68, -edge + 0.49, 6.2, 3.39, 0.32, 0x595954)
  }
  unit(end, bottom + tier * 1.85 + 0.29, edge + 0.67, 0.102, tier * 3.7 + 0.53, 0.11, zinc)
  if (levels < 5) return
  const u = -end + 3.1
  for (const s of sides) unit(u + s * 0.39, height * 0.5 + 1, edge + 1.03, 0.15, height + 2, 0.15, ink)
  for (let j = 0; j < levels * 2; j++) {
    const y = j * 1.85
    link([u - 0.39, y, edge + 1.03], [u + 0.39, y + 1.85, edge + 1.03], 0.083, zinc)
    unit(u, y, edge + 0.75, 1.15, 0.135, 1.1, zinc)
  }
  const y = (levels - 3) * 3.7 + 1.37
  unit(u, y, edge + 1.92, 3.29, 2.34, 1.63, 0xc86425)
  unit(u, y + 0.22, edge + 2.75, 2.96, 1.32, 0.05, 0x38464b)
  for (let i = -4; i <= 4; i++) unit(u + i * 0.347, y + 0.22, edge + 2.79, 0.04, 1.38, 0.045, 0x9a9e90)
  unit(u, y + 1.21, edge + 1.93, 3.46, 0.13, 1.83, ink)
}
