import * as T from 'three'
import { display } from './lift-titan.js'
import { Parts, pivot, dark, metal, bright, black, white, rubber, amber, red, pair } from './lift-parts.js'

const { sin, cos, PI } = Math
const green = 0x47d39c
const limit = (x) => T.MathUtils.clamp(x || 0, -1, 1)

export function lightBank(parts, name, color) {
  const lamp = parts.finish(name, 0.11, 0.22)
  lamp.material.emissive.setHex(color)
  lamp.material.emissiveIntensity = 0
  return (strength) => {
    lamp.material.emissiveIntensity = strength
  }
}

function glass(frame, cx, y, z, w, h, angle) {
  const window = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshStandardMaterial({
      color: 0x9cbdce,
      roughness: 0.13,
      metalness: 0.12,
      transparent: true,
      opacity: 0.13,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  window.name = 'Laminated safety glass'
  window.position.set(cx, y, z)
  window.rotation.x = angle
  frame.add(window)
}

function hydraulicControl(frame, base, x, y, z, label, paint, joystick = false) {
  const handle = pivot(frame, label, x, y, z),
    h = new Parts(handle)
  const r = joystick ? 0.044 : 0.031
  base.cylinder(black, x, y - 0.008, z, r + 0.006, 0.022, 'y', 16)
  for (let i = 0; i < 4; i++)
    base.cylinder(i % 2 ? rubber : dark, x, y + 0.001 + i * 0.011, z, r - i * 0.004, 0.011, 'y', 16)
  const top = joystick ? 0.169 : 0.137
  h.cylinder(metal, 0, 0.066, 0, 0.011, 0.126, 'y', 12)
  h.cylinder(black, 0, top - 0.029, 0, r * 0.66, 0.051)
  h.box(black, 0, top, 0, r * 1.62, joystick ? 0.119 : 0.068, r * 1.58, 0.018, -0.13)
  h.box(paint, 0, top + (joystick ? 0.045 : 0.025), 0.002, r * 1.55, 0.022, r * 1.58, 0.008, -0.13)
  if (joystick) {
    h.cylinder(red, -0.012, top + 0.02, 0.031, 0.01, 0.018, 'z', 12)
    h.cylinder(green, 0.012, top + 0.02, 0.031, 0.01, 0.018, 'z', 12)
    h.box(amber, 0, top, -0.036, 0.033, 0.049, 0.009, 0.003)
    for (let j = 0; j < 4; j++) h.box(dark, 0, top - 0.043 + j * 0.013, 0.032, 0.051, 0.004, 0.011)
  } else h.box(white, 0, top + 0.037, 0, 0.024, 0.003, 0.007)
  h.finish(label + ' grip', 0.17, 0.54)
  return handle
}

function extinguisher(q, x, y, z) {
  q.cylinder(red, x, y, z, 0.065, 0.331, 'y', 24)
  q.cylinder(dark, x, y - 0.158, z, 0.068, 0.022)
  q.cylinder(red, x, y + 0.168, z, 0.053, 0.048)
  q.cylinder(metal, x, y + 0.206, z, 0.024, 0.043)
  q.box(black, x + 0.026, y + 0.237, z, 0.135, 0.017, 0.026, 0.006, 0, 0, 0.11)
  q.box(bright, x + 0.026, y + 0.217, z, 0.123, 0.012, 0.021, 0.004)
  q.cylinder(white, x, y + 0.026, z, 0.066, 0.095, 'y', 24)
  for (const d of pair) q.cylinder(black, x, y + d * 0.103, z, 0.069, 0.029)
  q.hose(
    black,
    [
      [x - 0.016, y + 0.208, z],
      [x - 0.092, y + 0.201, z],
      [x - 0.095, y + 0.112, z],
      [x - 0.083, y - 0.078, z],
    ],
    0.012,
  )
}

export function cabEquipment(q, frame, spec, ctx) {
  const { front, rear, mid, span, floor, w, roof, standing, closed, consoleY: y, consoleZ: z } = ctx
  const [cx, eye, cz] = spec.cab
  const paint = spec.color,
    mode = spec.id.slice(4)
  const electric = ['metro', 'axis'].includes(mode)
  const multi = standing || mode === 'orion'
  const head = new Parts(frame),
    beacon = new Parts(frame)
  const bx = cx + 0.31 * w,
    bz = rear - 0.156
  q.box(black, bx, roof + 0.062, bz, 0.18, 0.027, 0.341, 0.006)
  beacon.cylinder(amber, bx, roof + 0.202, bz, 0.067, 0.094, 'y', 24)
  for (const k of pair) {
    q.cylinder(0xbf6817, bx, roof + 0.2 + k * 0.037, bz, 0.069, 0.008, 'y', 24)
    const x = cx + k * w * 0.5
    const ly = roof - 0.087
    for (const a of pair) {
      for (let j = -1; j <= 1; j++) {
        head.cylinder(white, x + j * 0.036, ly + a * 0.018, front - 0.139, 0.013, 0.011, 'z', 10)
      }
      q.cylinder(bright, x + a * 0.069, ly, front - 0.131, 0.006, 0.014, 'z', 6)
      for (const end of [front, rear]) {
        q.cylinder(metal, x + k * 0.051, roof + a * 0.029, end, 0.011, 0.013, 'x', 6)
        q.box(black, x, roof - 0.149, end, 0.088, 0.039, 0.113, 0.007)
      }
      q.cylinder(bright, x + k * 0.049, eye - 0.376 + a * 0.056, front + 0.012, 0.01, 0.016, 'x', 6)
    }
    q.box(dark, x, roof - 0.056, rear + 0.068, 0.171, 0.117, 0.082, 0.011)
    q.box(black, x, roof - 0.057, rear + 0.108, 0.153, 0.096, 0.014, 0.005)
    for (let j = -1; j <= 1; j++)
      head.cylinder(white, x + j * 0.039, roof - 0.057, rear + 0.119, 0.017, 0.017, 'z', 12)
    q.box(amber, x + k * 0.051, roof - 0.056, rear + 0.051, 0.028, 0.038, 0.054, 0.004)
    q.hose(
      black,
      [
        [x, roof - 0.087, front - 0.082],
        [x - 0.063 * k, roof - 0.089, front - 0.078],
        [x - 0.074 * k, roof - 0.055, front + 0.026],
        [x - 0.021 * k, roof + 0.036, front + 0.137],
      ],
      0.009,
    )
    // Entry handle joints, chassis mounting plates and an emergency exit latch.
    for (const a of pair) {
      q.cylinder(dark, x, eye - 0.547 + a * 0.155, front + 0.144, 0.02, 0.034, 'x')
      q.box(black, x, eye - 0.54 + a * 0.25, front + 0.021, 0.087, 0.067, 0.067, 0.005)
      q.cylinder(metal, x, eye - 0.54 + a * 0.25, front + 0.059, 0.012, 0.019, 'z', 6)
      q.box(dark, x, floor + 0.084, rear, 0.114, 0.169, 0.115, 0.012)
      q.cylinder(metal, x, floor + 0.087, rear + a * 0.026, 0.013, 0.129, 'x', 6)
    }
    if (closed) {
      for (const h of [0.177, 0.563]) {
        q.box(metal, x + k * 0.046, floor + h, front + 0.091, 0.021, 0.079, 0.164, 0.007)
        q.cylinder(black, x + k * 0.067, floor + h, front + 0.056, 0.021, 0.098)
        for (const d of pair)
          q.cylinder(bright, x + k * 0.059, floor + h + d * 0.02, front + 0.127, 0.009, 0.015, 'x', 6)
      }
      q.box(dark, x, eye - 0.076, mid + 0.127, 0.03, 0.645, 0.029, 0.007)
      q.box(black, x, eye + 0.17, mid, 0.054, 0.1, span, 0.005)
      q.cylinder(metal, x + k * 0.08, floor + 0.561, rear - 0.189, 0.014, 0.021, 'x', 10)
      q.box(black, x + k * 0.044, floor + 0.143, mid, 0.009, 0.065, span - 0.189)
      for (let j = 0; j < 5; j++)
        q.box(paint, x + k * 0.05, floor + 0.143, mid - 0.235 + j * 0.049, 0.01, 0.063, 0.019, 0, 0.49)
    }
  }
  if (closed) {
    glass(frame, cx, eye - 0.14, front - 0.009, w, 0.828, 0.049)
    glass(frame, cx, eye - 0.14, rear, w, 0.828, 0)
    q.box(dark, cx, eye - 0.566, front - 0.029, w, 0.059, 0.057, 0.009)
    q.box(dark, cx, eye - 0.561, rear, w, 0.056, 0.057, 0.009)
    // Resting wiper linkage and cowl.
    q.cylinder(black, cx + w * 0.339, eye - 0.533, front - 0.056, 0.028, 0.065, 'z')
    q.rod(
      black,
      [cx + w * 0.339, eye - 0.533, front - 0.076],
      [cx + w * 0.318, eye - 0.016, front - 0.055],
      0.009,
    )
    q.rod(
      dark,
      [cx + w * 0.315, eye - 0.304, front - 0.066],
      [cx + w * 0.315, eye + 0.144, front - 0.046],
      0.012,
    )
    for (let i = -2; i <= 2; i++)
      q.box(paint, cx + i * w * 0.129, roof + 0.119, mid, 0.047, 0.029, span * 0.839, 0.011)
    q.box(black, cx, roof + 0.126, rear - 0.163, w * 0.36, 0.039, 0.26, 0.013)
    for (let i = -2; i <= 2; i++)
      q.box(dark, cx, roof + 0.151, rear - 0.163 + 0.035 * i, w * 0.3, 0.012, 0.016)
  }
  // Secure a bottle behind the cab upright, clear of the seated view.
  q.box(black, cx - 0.392 * w, eye - 0.613, rear + 0.052, 0.141, 0.284, 0.119, 0.012)
  extinguisher(q, cx - 0.392 * w, eye - 0.605, rear + 0.125)

  const lift = display(frame, cx + 0.224, y + 0.167, z - 0.138, -0.27, -0.47, 'LIFT / TILT', 'height')
  for (const k of pair) {
    q.rod(black, [cx + k * 0.116, y - 0.02, z - 0.149], [cx + k * 0.224, y + 0.159, z - 0.179], 0.017)
    q.hose(
      rubber,
      [
        [cx + k * 0.223, y + 0.176, z - 0.176],
        [cx + k * 0.249, y + 0.075, z - 0.196],
        [cx + k * 0.139, y - 0.02, z - 0.184],
      ],
      0.007,
    )
    q.cylinder(metal, cx + k * 0.22, y + 0.131, z - 0.164, 0.024, 0.062, 'x')
  }
  // Tilt-adjustable column with direction selector and instrument lamps.
  q.rod(metal, [cx, y - 0.033, z - 0.044], [cx, y + 0.08, z], 0.039)
  q.rod(black, [cx - 0.018, y + 0.009, z - 0.055], [cx - 0.149, y + 0.024, z + 0.002], 0.009)
  q.box(black, cx - 0.175, y + 0.027, z + 0.016, 0.078, 0.031, 0.032, 0.011)
  for (let i = -2; i <= 2; i++) {
    q.box(black, cx + i * 0.027, y + 0.047, z - 0.051, 0.024, 0.016, 0.015, 0.003, -0.3)
    q.box(
      [green, white, paint, amber, red][i + 2],
      cx + i * 0.027,
      y + 0.05,
      z - 0.041,
      0.015,
      0.008,
      0.006,
      0,
      -0.3,
    )
  }
  q.rod(dark, [cx + 0.265, floor + 0.056, z + 0.082], [cx + 0.289, y - 0.083, z + 0.085], 0.046)
  q.box(dark, cx + 0.248, y - 0.086, z, 0.208, 0.055, 0.124, 0.012)
  const levers = []
  if (multi) {
    levers.push(
      hydraulicControl(frame, q, cx + 0.31, y - 0.015, z + 0.072, 'Hydraulic joystick', paint, true),
    )
    levers.push(hydraulicControl(frame, q, cx + 0.31, y - 0.015, z + 0.195, 'Auxiliary spool', amber))
  } else {
    for (let j = 0; j < 3; j++)
      levers.push(
        hydraulicControl(
          frame,
          q,
          cx + 0.31,
          y - 0.015,
          z + 0.178 - 0.096 * j,
          ['Lift', 'Tilt', 'Side shift'][j],
          [amber, paint, metal][j],
        ),
      )
  }
  const knobX = cx + 0.309
  q.cylinder(amber, knobX, y - 0.01, z - 0.047, 0.029, 0.016)
  q.cylinder(red, knobX, y + 0.011, z - 0.047, 0.023, 0.034)
  if (!standing) {
    for (const k of pair) {
      const x = cx + 0.104 * k
      q.rod(metal, [x, floor + 0.04, front + 0.199], [x, floor + 0.154, front + 0.316], 0.013)
      q.box(black, x, floor + 0.155, front + 0.335, k < 0 ? 0.136 : 0.082, 0.123, 0.024, 0.007, -0.61)
      for (let j = -2; j <= 2; j++)
        q.box(
          metal,
          x,
          floor + 0.164 + j * 0.016,
          front + 0.346 - j * 0.011,
          k < 0 ? 0.107 : 0.063,
          0.006,
          0.008,
          0,
          -0.61,
        )
      q.box(black, cx + k * 0.217, eye - 0.804, cz, 0.081, 0.116, 0.426, 0.031)
      q.cylinder(metal, cx + k * 0.265, eye - 0.739, cz + 0.114, 0.032, 0.036, 'x')
      q.cylinder(black, cx + k * 0.288, eye - 0.739, cz + 0.114, 0.023, 0.017, 'x', 8)
    }
    q.box(black, cx, eye - 0.435, cz + 0.312, 0.371, 0.345, 0.068, 0.021, 0.125)
    for (let j = -2; j <= 2; j++)
      q.box(dark, cx, eye - 0.432 + j * 0.051, cz + 0.348 + j * 0.006, 0.268, 0.017, 0.012, 0.005, 0.125)
  } else {
    q.box(black, cx - 0.127, floor + 0.088, cz - 0.034, 0.214, 0.045, 0.232, 0.01)
    for (let i = -3; i <= 3; i++)
      q.box(rubber, cx - 0.127 + i * 0.023, floor + 0.113, cz - 0.034, 0.01, 0.008, 0.192)
    q.rod(black, [cx - 0.3, eye - 0.627, front + 0.165], [cx - 0.3, eye - 0.514, front + 0.26], 0.02)
    q.box(dark, cx - 0.3, eye - 0.513, front + 0.275, 0.081, 0.057, 0.227, 0.021)
  }
  const lights = lightBank(head, 'Front and rear work lamps', 0xf2f9ff)
  const amberLamp = lightBank(beacon, 'Flashing amber beacon', 0xff7a09)
  return (s) => {
    lift(s)
    lights(s.lights ? 2.4 : 0.02)
    amberLamp((s.time || 0) % 1 < 0.18 ? 1.95 : 0.11)
    const raise = limit(s.liftV / spec.liftRate)
    const tilt = limit(s.tiltV / 0.16)
    const shift = limit((s.shiftV || 0) / 0.119)
    const spread = limit((s.spacingV || 0) / 0.14)
    const reach = limit((s.reachV || 0) / 0.45)
    levers[0].rotation.x = raise * (electric ? 0.137 : 0.18)
    if (multi) {
      levers[0].rotation.z = -tilt * 0.24
      levers[1].rotation.x = (reach || spread) * 0.19
      levers[1].rotation.z = -shift * 0.19
    } else {
      levers[1].rotation.x = tilt * 0.158
      levers[2].rotation.x = shift * 0.17
      levers[2].rotation.z = spread * 0.18
    }
  }
}
