import * as T from 'three'
import { profiles } from './dynamics.js'

// Cab parts are baked into the parent except for controls on physical pivots.
// The telemetry screen is redrawn only for a changed value, at most 8 times/s.
export function operatorStation(g, m, p, eye, w, h, d, panoramic) {
  const { round, box, joint, drum, line, anim } = g
  const [cx, y, z] = eye
  const black = 0x151d21,
    trim = 0x3a4246,
    rubber = 0x22272b,
    metal = 0x838c94
  const amber = 0xffaa19,
    red = 0xea4521
  const floor = y - h * 0.75,
    front = z - d * 0.54,
    x = w > 2 ? cx - 0.54 : cx
  const road = m.kind === 'mixer' || m.kind === 'tipper' || m.drive === 'articulated'
  const carrier = m.pivot && Math.abs(z - m.cab[2]) > 1.2 && m.kind !== 'gantry'
  const steering = road || carrier
  const profile = profiles[m.id],
    lowdeck = floor + h * 0.33
  const pad = Math.min(0.31, w * 0.306)
  const side = panoramic ? Math.min(w * 0.305, 0.39) : steering ? Math.min(w * 0.246, 0.374) : 0.02
  const py = panoramic ? y - 0.383 : y - 0.384
  const px = x + side,
    pz = front + Math.min(0.315, d * 0.268)
  // Seat suspension, woven centre strips, belt clips and headrest posts.
  for (const k of [-1, 1]) {
    line(
      p,
      metal,
      [x + k * 0.091, floor + h * 0.617, z + 0.284],
      [x + k * 0.091, floor + h * 0.762, z + 0.32],
      0.011,
      0,
      1,
    )
    round(p, trim, x + k * 0.178, floor + h * 0.515, z + 0.196, 0.101, h * 0.277, 0.095, 0.038, [0.11, 0, 0])
    box(
      p,
      k === 1 ? red : black,
      x + k * 0.214,
      floor + h * 0.406,
      z + 0.133,
      0.034,
      0.092,
      0.046,
      [0.12, 0, 0.035],
    )
    line(p, metal, [x + k * 0.18, lowdeck, z - 0.084], [x + k * 0.18, lowdeck, z + 0.223], 0.018, 0.021, 1)
  }
  for (let i = 0; i < 11; i++)
    box(
      p,
      trim,
      x,
      floor + h * (0.405 + i * 0.02),
      z + 0.155 + h * 0.0021 * i,
      0.259,
      0.009,
      0.029,
      [0.11, 0, 0],
    )
  // Pedal return hinges, cleats and rubber bellows.
  for (const k of [-1, 1]) {
    const pedal = joint(
      p,
      k < 0 ? 'Left pedal' : 'Right pedal',
      x + k * 0.116,
      lowdeck + 0.034,
      z -
        (m.id === 'forge'
          ? 0.192
          : m.id === 'terra'
            ? 0.244
            : m.id === 'ridge' || m.id === 'kestrel'
              ? 0.265
              : 0.32) *
          d,
    )
    line(pedal, metal, [0, 0, 0], [0, 0.099, -0.043], 0.011, 0, 1)
    box(pedal, black, 0, 0.113, -0.046, 0.101, 0.139, 0.019, [-0.24, 0, 0])
    for (let j = -3; j <= 3; j++)
      box(pedal, trim, 0, 0.113 + j * 0.016, -0.033 - j * 0.004, 0.088, 0.005, 0.006, [-0.24, 0, 0])
    anim.push((s) => {
      pedal.rotation.x =
        -0.26 * (k < 0 ? Number(!!s.braking) : Math.min(1, Math.abs(s.throttle || s.lineV || 0)))
    })
  }
  for (const k of [-1, 1]) {
    const a = x + k * pad,
      b = floor + 0.421 * h
    round(p, trim, a, b, z, 0.121, 0.131, 0.351, 0.021)
    round(p, rubber, a, b + 0.066, z + 0.059, 0.13, 0.039, 0.228, 0.015)
    if (!steering || (k > 0 && !carrier)) {
      for (let j = 0; j < 4; j++)
        drum(p, black, a, b + 0.071 + j * 0.009, z - 0.103, 0.051 - j * 0.004, 0.008)
      const lever = joint(
        p,
        k < 0 ? 'Left multi-axis controller' : 'Right multi-axis controller',
        a,
        b + 0.096,
        z - 0.103,
      )
      drum(lever, metal, 0, 0.05, 0, 0.011, 0.11, [], 1)
      round(lever, rubber, 0, 0.119, -0.012, 0.057, 0.116, 0.073, 0.024, [-0.19, 0, 0])
      round(lever, trim, 0, 0.173, -0.019, 0.066, 0.034, 0.078, 0.015)
      drum(lever, k < 0 ? amber : red, 0, 0.19, -0.013, 0.014, 0.009)
      box(lever, black, 0, 0.158, -0.057, 0.045, 0.033, 0.02)
      anim.push((s) => {
        const a = k < 0 ? s.slewV || s.slideV || s.steer || 0 : s.curlV || s.extV || 0
        const b = k < 0 ? s.stickV || s.boomV || s.throttle || 0 : s.liftV || s.lineV || 0
        lever.rotation.set(-0.15 + Math.tanh(b * 2.71) * 0.25, 0, Math.tanh(a * 3.13) * 0.29)
      })
    }
  }
  // Sloped housings, rocker banks and physical emergency stop.
  const sx = panoramic ? px : cx
  const casing = panoramic ? w * 0.366 : w * 0.881
  round(p, trim, sx, py - 0.169, front + 0.14, casing, 0.218, 0.235, 0.032)
  round(p, black, px, py, pz, 0.308, 0.193, 0.064, 0.023, [-0.34, 0, 0])
  box(p, trim, px, py + 0.087, pz - 0.023, 0.322, 0.018, 0.137, [-0.34, 0, 0])
  line(p, black, [px, py - 0.136, front + 0.122], [px, py - 0.037, pz], 0.027)
  for (let j = 0; j < 6; j++) {
    const x1 = px + (j - 2.5) * 0.039
    box(p, black, x1, py - 0.127, pz - 0.034, 0.033, 0.035, 0.037, [-0.34, 0, 0])
    box(
      p,
      [0x58bb84, metal, metal, amber, metal, red][j],
      x1,
      py - 0.113,
      pz - 0.014,
      0.021,
      0.006,
      0.006,
      [-0.34, 0, 0],
    )
  }
  if (!panoramic) {
    const ex = px > 0.19 ? x - 0.304 : x + Math.min(0.342, w * 0.35)
    drum(p, amber, ex, py - 0.055, front + 0.205, 0.051, 0.025)
    drum(p, red, ex, py - 0.031, front + 0.205, 0.033, 0.03)
    drum(p, red, ex, py - 0.009, front + 0.205, 0.045, 0.02)
    for (let i = 0; i < 5; i++)
      box(p, black, ex, py - 0.124 - i * 0.021, front + 0.261, 0.124, 0.012, 0.009, [-0.35, 0, 0])
  }
  if (steering) {
    // Tilted column, wheel, seams and spinner knob.
    const a = y - 0.383,
      b = z - 0.41
    line(p, black, [x, lowdeck, z - 0.53], [x, a, b], 0.033)
    const column = joint(p, 'Tilt steering column', x, a, b)
    column.rotation.x = -0.62
    const wheel = joint(column, 'Steering wheel')
    for (let i = 0; i < 38; i++) {
      const r = 0.184,
        pt = (j) => [Math.sin((j * Math.PI) / 19) * r, Math.cos((j * Math.PI) / 19) * r, 0]
      line(wheel, i === 0 || i === 37 ? amber : rubber, pt(i), pt(i + 1), 0.0155)
    }
    for (let i = 0; i < 3; i++) {
      const t = (i * 2 * Math.PI) / 3
      line(wheel, trim, [0, 0, 0], [Math.sin(t) * 0.174, -Math.cos(t) * 0.174, 0], 0.036, 0.019)
    }
    drum(wheel, rubber, 0, 0, 0.005, 0.061, 0.065, [Math.PI / 2, 0, 0])
    box(wheel, metal, 0, 0, 0.039, 0.051, 0.012, 0.003)
    if (m.drive === 'articulated') drum(wheel, black, 0.13, 0.13, 0.044, 0.023, 0.068, [Math.PI / 2, 0, 0])
    anim.push((s) => (wheel.rotation.z = (s.steer || 0) * 6.45))
  }
  if (typeof document === 'undefined' || carrier) return
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 192
  const c = canvas.getContext('2d'),
    tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  const screen = new T.Mesh(
    new T.PlaneGeometry(0.266, 0.133),
    new T.MeshBasicMaterial({ map: tex, toneMapped: false }),
  )
  screen.position.set(px, py + 0.011, pz + 0.031)
  screen.rotation.x = -0.34
  screen.name = 'Operator display · ' + m.name
  p.add(screen)
  let last = -1
  anim.push((s) => {
    if (s.time > last && s.time - last < 0.125) return
    last = s.time || 0
    c.fillStyle = '#101d22'
    c.fillRect(0, 0, 384, 192)
    c.fillStyle = '#ffd058'
    c.font = 'bold 23px Arial'
    c.fillText(m.name.toUpperCase(), 15, 31)
    c.fillStyle = '#78dcb1'
    c.fillText(s.parked ? 'P' : s.braking ? 'HOLD' : s.lights ? 'LAMP' : 'RUN', 302, 31)
    const read = m.pivot ? s.hook?.y || 0 : Math.abs(s.speed || 0) * 3.6
    c.fillStyle = '#f4ffff'
    c.font = 'bold 68px Arial'
    c.fillText(read.toFixed(1), 13, 102)
    c.font = 'bold 23px Arial'
    c.fillText(m.pivot ? 'm' : 'km/h', 168, 100)
    c.fillStyle = '#87c9d5'
    c.fillText(
      m.pivot
        ? Math.round((s.swing || 0) * 10) / 10 + '°'
        : m.kind === 'roller'
          ? s.vibrate
            ? 'VIB'
            : 'OFF'
          : Math.round((s.lift || 0) * 100) + '%',
      284,
      96,
    )
    const ratio = m.pivot ? s.loadRatio || 0 : m.kind === 'roller' ? s.vibration || 0 : s.fill || 0
    c.font = 'bold 18px Arial'
    c.fillText(
      m.pivot
        ? 'LINE × ' + profile.falls + '      ' + (s.tension || 0).toFixed(1) + ' kN'
        : s.loaded
          ? Math.round((s.mass || 0) * ratio) + ' KG'
          : 'YARD SHIFT',
      14,
      139,
    )
    for (let i = 0; i < 28; i++) {
      c.fillStyle = i < ratio * 28 ? (i < 24 ? '#51deb3' : '#ffb951') : '#30434c'
      c.fillRect(13 + i * 13, 154, 9, 21)
    }
    tex.needsUpdate = true
  })
}
