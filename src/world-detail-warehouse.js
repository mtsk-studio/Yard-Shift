import { CylinderGeometry } from 'three'
// Fixed detail for the metre-scale warehouse. Shelf fittings stay within
// the existing pallet and upright envelopes used by collision detection.
const sides = [-1, 1]
const ink = 0x203344,
  silver = 0x90a1a8,
  yellow = 0xe5a823

export function rackHardware(ctx) {
  const { box, panel, graphic, label, seeded } = ctx
  const layer = 'Racking · primary'
  const upright = graphic('Punched steel', 48, 1024, (c, w, h) => {
    c.fillStyle = '#254969'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#537692'
    c.fillRect(1, 0, 5, h)
    c.fillStyle = '#102a42'
    c.fillRect(42, 0, 6, h)
    for (let j = 0; j < h; j += 48) {
      c.fillStyle = '#7792a7'
      c.fillRect(18, j + 9, 12, 23)
      c.fillStyle = '#102435'
      c.fillRect(17, j + 7, 14, 21)
      c.fillRect(15, j + 4, 18, 11)
    }
    for (const y of [98, 905]) {
      c.fillStyle = '#0c1c30'
      c.fillRect(13, y, 25, 26)
      c.fillStyle = '#8b9493'
      c.fillRect(11, y - 2, 25, 26)
      c.fillStyle = '#bac7cf'
      c.fillRect(12, y - 2, 24, 7)
    }
  })
  const manifest = graphic('Receiving docket', 256, 344, (c, w, h) => {
    c.fillStyle = '#2a3c47'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#d39a2a'
    c.fillRect(9, 10, w - 18, 64)
    label(c, 'BAY RECORD', 128, 45, 31, '#111922', 209)
    c.fillStyle = '#e8e4da'
    c.fillRect(12, 82, w - 24, 246)
    c.fillStyle = '#26374a'
    for (let k = 0; k < 36; k++) c.fillRect(23 + k * 3, 94, k % 3 ? 1 : 2, 32)
    label(c, '07-28', 186, 114, 22, '#25303c', 69)
    for (let j = 0; j < 6; j++) {
      c.fillStyle = '#8599a3'
      c.fillRect(24, 138 + j * 29, 206, 2)
      c.fillStyle = '#26374a'
      c.fillRect(27, 148 + j * 29, j % 2 ? 76 : 53, 6)
      c.fillRect(119, 148 + j * 29, j % 3 ? 25 : 38, 6)
      c.fillStyle = j < 4 ? '#337765' : '#ac5728'
      c.fillRect(198, 145 + j * 29, 23, 14)
    }
  })
  const crate = graphic('Export crate', 512, 512, (c, w, h) => {
    const rng = seeded(59818)
    c.fillStyle = '#b38a5e'
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 8; j++) {
      c.fillStyle = j % 2 ? '#b98c5a' : '#cca178'
      c.fillRect(0, j * 64, w, 59)
      c.fillStyle = '#523922'
      c.fillRect(0, j * 64 + 59, w, 5)
    }
    for (let j = 0; j < 1200; j++) {
      c.fillStyle = j % 2 ? '#49280517' : '#f1c59324'
      c.fillRect(rng() * w, rng() * h, 65 + rng() * 89, 1 + rng() * 3)
    }
    c.fillStyle = '#674023'
    c.beginPath()
    c.moveTo(46, 448)
    c.lineTo(400, 53)
    c.lineTo(470, 53)
    c.lineTo(112, 452)
    c.fill()
    c.fillStyle = '#d1ac7a'
    c.beginPath()
    c.moveTo(49, 439)
    c.lineTo(396, 50)
    c.lineTo(466, 50)
    c.lineTo(102, 449)
    c.fill()
    label(c, '↑  ↑', 137, 128, 72, '#3a2c21', 109)
    label(c, 'YS / 18', 360, 370, 45, '#433527', 137)
    for (const t of [0, 449]) {
      c.fillStyle = '#593e284d'
      c.fillRect(t, 0, 68, h)
      c.fillStyle = '#d1af82'
      c.fillRect(t, 0, 62, h)
      c.fillRect(0, t, w, 62)
      for (let j = 0; j < 9; j++) {
        c.fillStyle = '#543f2d'
        c.fillRect(t + 30, 18 + 58 * j, 7, 7)
        c.fillRect(18 + 58 * j, t + 33, 7, 7)
      }
    }
  })
  function post(x, z, side, end) {
    const rot = (-side * Math.PI) / 2
    for (let j = 0; j < 4; j++) {
      const y = 0.13 + j * 1.89
      const low = j === 0 ? 0.82 : y + 0.115,
        high = y + 1.77
      panel(upright, x - side * 0.056, (low + high) / 2, z, 0.105, high - low, rot, 0xffffff, layer)
      if (end)
        panel(
          upright,
          x,
          (low + high) / 2,
          z + end * 0.06,
          0.101,
          high - low,
          end > 0 ? 0 : Math.PI,
          0xffffff,
          layer,
        )
      box(x - side * 0.064, y, z, 0.026, 0.22, 0.147, 0xce541d, 'paint', false, 0, layer)
      box(x - side * 0.081, y + 0.016, z, 0.018, 0.081, 0.046, 0x9fa4a5, 'metal', false, 0, layer)
    }
    if (!end) return
    const u = x + side * 0.245
    box(u, 1.43, z + end * 0.096, 0.335, 0.451, 0.038, ink, 'metal', false, 0, layer)
    box(x + side * 0.07, 1.43, z + end * 0.056, 0.18, 0.11, 0.088, ink, 'metal', false, 0, layer)
    panel(manifest, u, 1.43, z + end * 0.12, 0.328, 0.443, end > 0 ? 0 : Math.PI, 0xffffff, layer)
  }
  // Painted seams save five cylinders per drum at forklift viewing distances.
  const drumFinish = graphic(
    'Lubricant',
    384,
    256,
    (c, w, h) => {
      c.fillStyle = '#194663'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#e2e5db'
      c.fillRect(0, 96, w, 64)
      for (const y of [0, 76, 172, 248]) {
        c.fillStyle = '#0d283d'
        c.fillRect(0, y, w, 8)
        c.fillStyle = '#66889a'
        c.fillRect(0, y + 1, w, 2)
      }
      for (const x of [96, 288]) {
        label(c, 'HYDRAULIC', x, 118, 18, '#142c3b', 132)
        label(c, 'OIL   46', x, 141, 18, '#142c3b', 100)
      }
    },
    { params: { metalness: 0.31, roughness: 0.46 } },
  )
  function drumShape() {
    const geo = new CylinderGeometry(0.27, 0.27, 0.86, 14)
    const { uv, normal } = geo.attributes
    // Solid top and bottom with unstretched branding around the barrel.
    for (let i = 0; i < uv.count; i++) if (normal.getY(i) !== 0) uv.setXY(i, 0.7, 0.89)
    return geo
  }
  function specialLoad(x, y, z, side, end, variant, h) {
    if (variant === 3) {
      // Timber export case on a standard pallet.
      box(x, y + h * 0.5, z, 1.12, h, 1.29, 0xbc976d, 'paint', true, 0, layer)
      panel(crate, x - side * 0.564, y + h * 0.5, z, 1.29, h, (-side * Math.PI) / 2, 0xffffff, layer)
      if (end) panel(crate, x, y + h * 0.5, z + end * 0.649, 1.12, h, end > 0 ? 0 : Math.PI, 0xffffff, layer)
      return true
    }
    if (variant !== 4) return false
    for (const a of sides)
      for (const b of sides) {
        const u = x + a * 0.278,
          v = z + b * 0.302
        ctx.part(layer, 'Drum', drumShape, drumFinish, u, y + 0.43, v, 0xffffff)
        box(u + 0.135, y + 0.868, v, 0.063, 0.023, 0.063, silver, 'metal', false, 0, layer)
      }
    return true
  }
  return { post, specialLoad }
}

export function dockEquipment(ctx) {
  const { box, beam, panel, graphic, label } = ctx
  const patch = graphic('Fan grille', 256, 256, (c, w, h) => {
    c.fillStyle = '#324452'
    c.fillRect(0, 0, w, h)
    c.save()
    c.translate(128, 128)
    c.fillStyle = '#202a31'
    c.beginPath()
    c.arc(0, 0, 114, 0, Math.PI * 2)
    c.fill()
    for (let i = 0; i < 6; i++) {
      c.fillStyle = '#697982'
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(71, -68)
      c.lineTo(101, -28)
      c.lineTo(42, 7)
      c.fill()
      c.rotate(Math.PI / 3)
    }
    for (let j = 20; j < 114; j += 9) {
      c.strokeStyle = '#98a4a6'
      c.lineWidth = 1.9
      c.beginPath()
      c.arc(0, 0, j, 0, Math.PI * 2)
      c.stroke()
    }
    c.fillStyle = '#76858b'
    c.fillRect(-112, -2, 224, 4)
    c.fillRect(-2, -112, 4, 224)
    c.fillStyle = '#394750'
    c.beginPath()
    c.arc(0, 0, 18, 0, Math.PI * 2)
    c.fill()
    c.restore()
  })
  const hydrant = graphic('Fire hose', 128, 96, (c, w, h) => {
    c.fillStyle = '#bc311e'
    c.fillRect(0, 0, w, h)
    label(c, 'FIRE', 64, 28, 41, '#f8efe7', 99)
    label(c, 'HOSE', 64, 69, 41, '#f8efe7', 99)
  })
  const roller = graphic('Shutter finish', 512, 512, (c, w, h) => {
    const rng = ctx.seeded(93714)
    const g = c.createLinearGradient(0, 0, w, 0)
    g.addColorStop(0, '#47545e')
    g.addColorStop(0.09, '#8f9ca4')
    g.addColorStop(0.54, '#abb5b9')
    g.addColorStop(0.93, '#8d9aa1')
    g.addColorStop(1, '#5a6a72')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 23; i++) {
      const y = (i * h) / 23
      c.fillStyle = i % 2 ? '#3445530a' : '#c2d8e118'
      c.fillRect(0, y, w, 22)
      c.fillStyle = '#4e5e69'
      c.fillRect(0, y, w, 2.4)
      c.fillStyle = '#d3dad9'
      c.fillRect(0, y + 3, w, 1.5)
      for (const x of [19, 492]) {
        c.fillStyle = '#687981'
        c.fillRect(x, y + 9, 5, 6)
        c.fillStyle = '#c7cdcd'
        c.fillRect(x, y + 9, 4, 2)
      }
    }
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = i % 3 ? '#34393421' : '#e4dfd22a'
      c.fillRect(rng() * w, h - rng() * rng() * 155, rng() * 11, rng() * 2.4)
    }
    const shade = c.createLinearGradient(0, 0, 0, h)
    shade.addColorStop(0, '#1f292ebb')
    shade.addColorStop(0.14, '#19293600')
    shade.addColorStop(0.77, '#23364400')
    shade.addColorStop(1, '#2021249a')
    c.fillStyle = shade
    c.fillRect(0, 0, w, h)
  })
  const skirting = graphic('Concrete skirt', 512, 160, (c, w, h) => {
    const rng = ctx.seeded(8201)
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#56616a')
    g.addColorStop(0.09, '#8a969b')
    g.addColorStop(0.55, '#818e96')
    g.addColorStop(0.87, '#717d85')
    g.addColorStop(1, '#30393c')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 2200; i++) {
      c.fillStyle = i % 3 ? '#22252815' : '#d1d7da16'
      c.fillRect(rng() * w, rng() * h, 1 + rng() * 5, 1 + rng() * 1.7)
    }
    for (let j = 0; j <= 512; j += 128) {
      c.fillStyle = '#46535c'
      c.fillRect(j, 0, 1.6, h)
      c.fillStyle = '#aeb2b2'
      c.fillRect(j + 1.6, 0, 1, h)
      for (const y of [19, 131]) {
        c.fillStyle = '#4b5257'
        c.fillRect(j + 9, y, 3, 3)
        c.fillRect(j + 117, y, 3, 3)
      }
    }
    c.fillStyle = '#26323b'
    c.fillRect(0, 145, w, 13)
    c.fillStyle = '#9faaa8'
    c.fillRect(0, 145, w, 2.2)
  })
  const layer = 'Services'
  for (const s of sides) {
    const rot = s < 0 ? 0 : Math.PI
    for (let j = 0; j < 5; j++)
      panel(skirting, s * 20.306, 1.21, (j - 2) * 9.74, 9.74, 2.42, (-s * Math.PI) / 2, 0xffffff, layer)
    for (let j = 0; j < 4; j++)
      panel(skirting, (j - 1.5) * 10.16, 1.21, s * 24.306, 10.16, 2.42, rot, 0xffffff, layer)
    const unit = (x, y, d, w, h, depth, color) =>
      box(x, y, s * (24 - d), w, h, depth, color, 'metal', false, 0, layer)
    const pipe = (x, h1, h2, offset, w, color) =>
      beam([x, h1, s * (24 - offset)], [x, h2, s * (24 - offset)], w, color, true, layer)
    for (const p of sides) {
      const x = p * 5.63
      for (const i of sides) {
        unit(x + i * 0.74, 5.95, -0.12, 1.45, 1.43, 0.49, silver)
        panel(patch, x + i * 0.74, 5.95, s * 23.864, 1.33, 1.32, rot, 0xffffff, layer)
      }
      unit(x, 5.19, -0.13, 3.12, 0.097, 0.67, ink)
      pipe(x, 2.55, 5.15, -0.195, 0.081, 0xa3aaab)
      unit(x, 2.11, -0.195, 0.77, 0.96, 0.24, 0x73838b)
      unit(x, 2.12, -0.065, 0.69, 0.89, 0.04, 0xadb8b9)
      unit(x + 0.21, 2.12, -0.037, 0.028, 0.12, 0.023, ink)
      unit(x - 0.16, 2.39, -0.037, 0.21, 0.083, 0.023, yellow)
      panel(hydrant, 16.89 * p + 1.48, 1.38, s * 23.849, 0.4, 0.3, rot, 0xffffff, layer)
    }
    for (const x of [-11.25, 0, 11.25]) {
      // Shutter motor, guard, photocell, controls and recessed guide rails.
      panel(roller, x, 2.29, s * 23.819, 4.73, 4.57, rot, 0xffffff, layer)
      unit(x, 5.07, 0.16, 5.66, 0.087, 0.57, ink)
      unit(x, 4.78, 0.411, 5.2, 0.063, 0.029, silver)
      unit(x + 2.92, 4.78, 0.117, 0.46, 0.49, 0.49, 0x233b51)
      pipe(x + 3.08, 2.03, 4.56, 0.127, 0.047, silver)
      unit(x + 3.08, 2.42, 0.142, 0.235, 0.5, 0.17, ink)
      for (const d of sides) {
        box(x + d * 2.62, 0.041, s * 23.15, 0.3, 0.082, 0.31, ink, 'metal', false, 0, 'Protection')
        unit(x + 2.39 * d, 2.28, 0.271, 0.075, 4.54, 0.1, ink)
        unit(x + d * 2.36, 0.24, 0.336, 0.113, 0.123, 0.101, 0xe59f23)
        unit(x + d * 2.61, 4.41, 0.407, 0.227, 0.17, 0.058, 0x87929a)
        for (const y of [0.87, 3.54]) unit(x + d * 2.62, y, 0.405, 0.116, 0.097, 0.044, silver)
      }
      unit(x, 0.091, 0.263, 4.71, 0.179, 0.071, 0x242e36)
      unit(x, 1.06, 0.235, 0.76, 0.059, 0.082, ink)
      for (const d of sides) {
        const y = 2.42 + d * 0.116
        unit(x + 3.08, y, 0.244, 0.141, 0.144, 0.059, d === 1 ? 0x9d2a15 : 0x18372e)
        box(
          x + 3.08,
          y,
          s * 23.72,
          0.098,
          0.101,
          0.022,
          d === 1 ? 0xff6032 : 0x206353,
          'flat',
          false,
          0,
          layer,
        )
      }
    }
  }
}
