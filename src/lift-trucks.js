import { counterEquipment } from './lift-detail-body.js'
import { novaAccessories, reachAccessories, scoutControls } from './lift-detail-reach.js'
import { orionEquipment } from './lift-detail-orion.js'
import * as T from 'three'
import { cabEquipment } from './lift-detail-cab.js'
import { display } from './lift-titan.js'
import { mast, boom } from './lift-masts.js'
import {
  Parts,
  pivot,
  decalFactory,
  wheel,
  dark,
  black,
  metal,
  bright,
  rubber,
  red,
  amber,
  white,
  pair,
} from './lift-parts.js'

const { PI, sin, cos, max, min, tan } = Math

function driverStation(root, spec, frame, standing, closed) {
  const [cx, eye, cz] = spec.cab
  const rear = min(spec.length - spec.heel - 0.052, cz + 0.397)
  const recess = { 'flt-metro': 0.338, 'flt-vector': 0.533, 'flt-extend': 0.627 }[spec.id] || 0
  const front = max(-spec.heel + 0.515, cz - 0.878) + recess
  const span = rear - front,
    mid = (rear + front) * 0.5
  const w = min(cx ? 0.84 : 1.107, spec.width - 0.136)
  const roof = eye + 0.302
  const floor = standing ? 0.185 : eye - 1.337
  const paint = spec.color
  const q = new Parts(frame)
  for (const side of pair) {
    const x = cx + side * w * 0.5
    q.box(dark, x, roof, mid, 0.094, 0.123, span + 0.126, 0.016)
    q.box(black, x, (roof + floor) / 2, rear, 0.074, roof - floor, 0.092, 0.012)
    q.box(dark, x, (roof + floor) / 2, front - 0.027, 0.073, roof - floor, 0.078, 0.011, 0.049)
    q.box(paint, x + 0.049 * side, roof, mid, 0.007, 0.031, span * 0.54)
    q.box(black, x, roof - 0.087, front - 0.079, 0.164, 0.126, 0.098, 0.016)
    q.box(white, x, roof - 0.087, front - 0.13, 0.124, 0.082, 0.009, 0.004)
    const mirror = spec.id === 'flt-orion' && side > 0 ? -1 : side
    q.rod(metal, [x, roof - 0.114, front + 0.052], [x + 0.144 * mirror, roof - 0.193, front + 0.052], 0.018)
    q.box(black, x + 0.124 * mirror, roof - 0.244, front + 0.042, 0.13, 0.194, 0.071, 0.012, 0, -side * 0.33)
    q.box(metal, x + 0.114 * mirror, roof - 0.244, front + 0.083, 0.112, 0.173, 0.009, 0.004, 0, -side * 0.33)
    q.rod(dark, [x, eye - 0.292, front + 0.022], [x, eye - 0.392, front + 0.148], 0.017)
    q.rod(dark, [x, eye - 0.392, front + 0.148], [x, eye - 0.703, front + 0.148], 0.017)
    q.rod(dark, [x, eye - 0.703, front + 0.148], [x, eye - 0.793, front + 0.022], 0.017)
    if (closed) {
      q.box(dark, x, floor + 0.383, mid, 0.064, 0.766, span, 0.01)
      q.box(paint, x + 0.036 * side, floor + 0.367, mid, 0.016, 0.543, span - 0.087, 0.007)
      q.box(black, x + 0.057 * side, floor + 0.564, rear - 0.17, 0.036, 0.071, 0.182, 0.01)
      q.box(black, x, eye - 0.437, mid, 0.049, 0.038, span, 0.009)
      const pane = new T.Mesh(
        new T.BoxGeometry(0.012, roof - floor - 0.77, span - 0.073),
        new T.MeshStandardMaterial({
          color: 0x90b1c6,
          roughness: 0.16,
          metalness: 0.1,
          transparent: true,
          opacity: 0.18,
          depthWrite: false,
        }),
      )
      pane.position.set(x, floor + 0.755 + (roof - floor - 0.77) / 2, mid)
      pane.name = 'Glazed door'
      frame.add(pane)
    }
  }
  q.box(dark, cx, roof, front, w, 0.094, 0.113, 0.017)
  q.box(dark, cx, roof, rear, w, 0.094, 0.113, 0.017)
  for (let i = -3; i <= 3; i++) q.box(dark, cx + i * 0.124 * w, roof + 0.027, mid, 0.052, 0.038, span)
  if (closed) q.box(paint, cx, roof + 0.076, mid, w + 0.13, 0.086, span + 0.152, 0.027)
  q.cylinder(black, cx + 0.31 * w, roof + 0.115, rear - 0.156, 0.083, 0.083)
  q.cylinder(amber, cx + 0.31 * w, roof + 0.2, rear - 0.156, 0.065, 0.102)
  q.cylinder(black, cx + 0.31 * w, roof + 0.257, rear - 0.156, 0.067, 0.013)
  q.box(black, cx, floor, mid, w, 0.093, span, 0.01)
  for (let i = -3; i <= 3; i++) q.box(metal, cx + i * w * 0.1, floor + 0.048, mid, 0.027, 0.005, span * 0.85)

  if (standing) {
    q.box(black, cx, eye - 0.715, rear, 0.503, 0.531, 0.132, 0.049)
    q.box(rubber, cx, eye - 0.712, rear - 0.074, 0.468, 0.459, 0.087, 0.035)
    q.box(paint, cx, eye - 1.184, rear, 0.651, 0.473, 0.152, 0.021)
    for (const s of pair) {
      q.box(black, cx + s * w * 0.44, eye - 0.567, mid, 0.113, 0.113, span - 0.077, 0.035)
      q.box(paint, cx + s * w * 0.44, eye - 1.034, mid, 0.084, 0.891, span - 0.129, 0.016)
    }
  } else {
    q.box(dark, cx, eye - 1.091, cz, 0.433, 0.382, 0.49, 0.018)
    q.box(black, cx, eye - 0.839, cz, 0.511, 0.15, 0.503, 0.045)
    q.box(rubber, cx, eye - 0.502, cz + 0.233, 0.49, 0.623, 0.15, 0.057, 0.125)
    for (let i = 0; i < 4; i++)
      q.box(0x333638, cx, eye - 0.635 + i * 0.087, cz + 0.149 + i * 0.009, 0.39, 0.063, 0.04, 0.016, 0.125)
    for (const s of pair) {
      q.box(dark, cx + s * 0.261, eye - 0.692, cz + 0.074, 0.031, 0.27, 0.062, 0.008)
      q.box(black, cx + s * 0.263, eye - 0.539, cz, 0.074, 0.061, 0.338, 0.019)
    }
    q.box(red, cx - 0.251, eye - 0.732, cz + 0.012, 0.035, 0.057, 0.076, 0.008)
  }
  const consoleZ = cz - 0.484,
    consoleY = eye - 0.634
  q.rod(dark, [cx, floor, front + 0.145], [cx, consoleY, consoleZ], 0.058)
  q.box(dark, cx, consoleY - 0.043, consoleZ - 0.11, 0.39, 0.201, 0.208, 0.03, -0.34)
  q.box(black, cx + 0.31, consoleY - 0.086, consoleZ + 0.083, 0.162, 0.145, 0.332, 0.019)
  const equipment = cabEquipment(q, frame, spec, {
    front,
    rear,
    mid,
    span,
    floor,
    w,
    roof,
    standing,
    closed,
    consoleY,
    consoleZ,
  })
  q.finish('Cab frame, controls and suspension seat')
  const post = pivot(frame, 'Steering column', cx, consoleY + 0.073, consoleZ)
  post.rotation.x = 0.61
  const steering = pivot(post, 'Steering wheel')
  const rim = new Parts(steering)
  rim.ring(black, 0, 0, 0, 0.141, 0.019, 'y')
  rim.cylinder(black, 0, -0.008, 0, 0.061, 0.061)
  rim.cylinder(paint, 0, 0.026, 0, 0.04, 0.013)
  for (let i = 0; i < 3; i++)
    rim.rod(dark, [0, 0, 0], [0.137 * sin((i * PI * 2) / 3), 0, 0.137 * cos((i * PI * 2) / 3)], 0.014)
  rim.cylinder(black, 0.141, 0.027, 0, 0.021, 0.059)
  rim.cylinder(dark, 0, 0.033, 0, 0.031, 0.007)
  rim.cylinder(bright, 0, 0.038, 0, 0.013, 0.004, 'y', 6)
  for (let i = 0; i < 3; i++) {
    const a = (2 * i * PI) / 3 + PI / 3
    rim.cylinder(metal, 0.045 * cos(a), 0.024, 0.045 * sin(a), 0.006, 0.011, 'y', 6)
  }
  rim.cylinder(metal, 0.141, 0.067, 0, 0.021, 0.013)
  rim.cylinder(black, 0.141, 0.081, 0, 0.032, 0.041)
  rim.cylinder(paint, 0.141, 0.103, 0, 0.019, 0.006)
  rim.finish('Three-spoke wheel', 0.12, 0.66)
  const screen = display(
    frame,
    cx - 0.224,
    consoleY + 0.167,
    consoleZ - 0.138,
    0.27,
    -0.47,
    'TRAVEL',
    'speed',
  )
  return (state) => {
    steering.rotation.y = state.steer * 6
    screen(state)
    equipment(state)
  }
}

function tail(p, w, back, y, paint) {
  p.box(paint, 0, y, back - 0.153, w, 0.406, 0.306, 0.065)
  p.box(dark, 0, y - 0.213, back - 0.102, w * 0.932, 0.101, 0.206, 0.036)
  for (const side of pair) {
    const x = side * w * 0.368
    p.box(black, x, y + 0.035, back, 0.142, 0.174, 0.047, 0.012)
    p.box(red, x, y + 0.014, back + 0.026, 0.122, 0.083, 0.011, 0.005)
    p.box(amber, x, y + 0.077, back + 0.026, 0.122, 0.037, 0.011, 0.005)
  }
  p.box(black, 0, y + 0.016, back, 0.521, 0.211, 0.041, 0.009)
  for (let i = -2; i <= 2; i++) p.box(dark, 0, y + 0.016 + 0.038 * i, back + 0.023, 0.484, 0.016, 0.018)
  p.box(black, 0, y - 0.248, back + 0.017, 0.153, 0.162, 0.07, 0.019)
  p.cylinder(metal, 0, y - 0.245, back + 0.057, 0.039, 0.106)
}

function counterbalance(frame, spec, p, wheels, decal, mode) {
  const { width: w, heel, length, wheelbase: wb, color: c, cab } = spec
  const back = length - heel
  const three = mode === 'metro',
    rough = mode === 'terra',
    twin = mode === 'atlas'
  const heavy = rough || twin,
    standing = mode === 'nova'
  const frontR = heavy ? 0.504 : three ? 0.276 : 0.331
  const rearR = heavy ? 0.4 : three ? 0.219 : 0.249
  const fw = rough ? 0.388 : twin ? 0.265 : 0.211
  const rw = heavy ? 0.338 : 0.19
  const frontZ = -(wb * 0.5 - 0.035) + (three || spec.id === 'flt-nova' ? 0.111 : 0)
  const rearZ = frontZ + wb
  const edge = w * 0.495
  const deck = standing ? 0.255 : cab[1] - 1.161
  const hullWidth = w - (twin ? 1.13 : fw * 2) - 0.095
  p.box(dark, 0, frontR * 0.94, 0.051, hullWidth, frontR * 1.053, length - 0.677, 0.054)
  p.box(black, 0, frontR * 0.89, 0.045, hullWidth + 0.074, 0.137, length - 0.839, 0.023)
  p.cylinder(black, 0, frontR, frontZ, 0.131, w * 0.82, 'x')
  p.cylinder(black, 0, rearR, rearZ, 0.095, w * 0.81, 'x')
  for (const side of pair) {
    const fwheel = wheel(frame, side, (side * (w - fw - 0.031)) / 2, frontR, frontZ, fw, c, rough, twin)
    wheels.push({ ...fwheel, rear: false })
    if (!three)
      wheels.push({
        ...wheel(frame, side, (side * (w - rw - 0.051)) / 2, rearR, rearZ, rw, dark, rough),
        rear: true,
      })
    const fender = fw * (twin ? 2.2 : 1.18)
    const x = side * (edge - fender * 0.5 + (three ? 0.027 : 0))
    p.box(c, x, 2 * frontR + 0.063, frontZ, fender, 0.111, frontR * 1.157, 0.019)
    for (const t of pair) {
      p.box(
        c,
        x,
        1.815 * frontR + 0.039,
        frontZ + t * 0.806 * frontR,
        fender,
        0.104,
        frontR * 0.746,
        0.017,
        t * 0.684,
      )
    }
    const stepDepth = wb - frontR - rearR - 0.122
    const stepZ = frontZ + frontR + 0.061 + stepDepth / 2
    p.box(c, side * (edge - 0.121), frontR * 0.75, stepZ, 0.244, 0.17, stepDepth, 0.023)
    p.box(black, side * (edge - 0.121), frontR * 0.75 + 0.088, stepZ, 0.193, 0.018, stepDepth * 0.89)
    for (let i = -2; i <= 2; i++)
      p.box(black, side * (edge + 0.002), frontR * 0.75, stepZ + i * 0.075, 0.005, 0.1, 0.033, 0, 0.58)
    if (heavy) {
      p.box(dark, side * (edge - 0.184), frontR * 1.343, stepZ, 0.313, 0.085, stepDepth - 0.115, 0.009)
      p.box(bright, side * (edge - 0.184), frontR * 1.438, stepZ, 0.289, 0.006, stepDepth - 0.172)
    }
  }
  if (three) {
    const pivotSet = pivot(frame, 'Twin steering castor', 0, 0, rearZ)
    for (const k of pair) {
      const unit = wheel(pivotSet, k, k * 0.093, rearR, 0, 0.174, dark)
      wheels.push({ ...unit, axle: pivotSet, x: 0, rear: true })
    }
  }
  if (standing) {
    p.box(c, 0, 0.783, -0.393, w * 0.916, 0.436, 0.718, 0.091)
    p.box(black, 0, 0.993, -0.393, w * 0.921, 0.116, 0.715, 0.043)
    p.box(c, 0, 0.383, 0.55, w * 0.569, 0.17, 1.01, 0.044)
    p.box(c, 0, 0.735, back - 0.21, w, 0.458, 0.364, 0.061)
    tail(p, w, back, 0.75, c)
    decal(frame, 0, 0.738, back + 0.044, 0, 0.45)
    for (const side of pair) decal(frame, side * (w * 0.458 + 0.002), 0.694, -0.371, (side * PI) / 2, 0.521)
    return novaAccessories(frame, p, spec)
  }
  const bottom = 2 * rearR + 0.034
  const start = max(-0.06, cab[2] - 0.328)
  const bodyH = max(0.32, deck + 0.169 - bottom)
  const bodyW = w * 0.938
  p.box(c, 0, bottom + bodyH / 2, (start + back - 0.12) / 2, bodyW, bodyH, back - 0.12 - start, 0.066)
  p.box(
    dark,
    0,
    bottom + bodyH + 0.002,
    (start + back - 0.223) / 2,
    bodyW * 0.978,
    0.044,
    back - 0.223 - start,
    0.018,
  )
  p.box(c, 0, bottom + bodyH + 0.039, cab[2], 0.691, 0.073, 0.662, 0.024)
  p.box(c, 0, bottom * 0.573, back - 0.194, bodyW * (three ? 0.938 : 0.615), bottom * 0.933, 0.382, 0.061)
  tail(p, bodyW, back, bottom + bodyH - 0.19, c)
  decal(frame, 0, bottom + bodyH - 0.181, back + 0.044, 0, 0.462)
  for (const side of pair) {
    const z = (start + back - 0.177) / 2
    p.box(dark, side * bodyW * 0.5, bottom + bodyH * 0.525, z, 0.036, 0.261, back - 0.255 - start, 0.012)
    decal(
      frame,
      side * (bodyW * 0.5 + 0.019),
      bottom + bodyH * 0.526,
      z + 0.074,
      (side * PI) / 2,
      min(0.87, (back - 0.3 - start) * 0.778),
    )
    for (let i = 0; i < 4; i++)
      p.box(
        black,
        side * (bodyW * 0.5 + 0.02),
        bottom + bodyH * 0.525,
        start + 0.081 + i * 0.031,
        0.01,
        0.188,
        0.019,
      )
    if (heavy) {
      p.box(c, side * (edge - rw * 0.52), rearR * 2 + 0.08, rearZ, rw * 1.25, 0.102, 0.879, 0.018)
      p.box(dark, side * (edge - 0.208), bottom + bodyH + 0.059, back - 0.498, 0.26, 0.137, 0.51, 0.028)
      for (let i = 0; i < 6; i++)
        p.box(
          black,
          side * (edge - 0.208),
          bottom + bodyH + 0.128,
          back - 0.701 + i * 0.08,
          0.213,
          0.012,
          0.035,
        )
    }
  }
  if (heavy) {
    const x = 0.662,
      z = cab[2] + 0.606
    p.cylinder(black, x, 1.579, z, 0.062, 1.668)
    p.cylinder(metal, x, 1.787, z, 0.095, 0.657)
    p.rod(black, [x, 2.365, z], [x, 2.476, z + 0.115], 0.065)
    for (let i = 0; i < 8; i++) p.cylinder(dark, x, 1.48 + 0.088 * i, z, 0.098, 0.034)
  }
  return counterEquipment(frame, p, spec, mode, {
    frontR,
    frontZ,
    rearZ,
    bodyW,
    bottom,
    top: bottom + bodyH,
    edge,
    fw,
    heavy,
  })
}

function narrow(frame, spec, p, wheels, decal, walk) {
  const { heel, length, wheelbase: wb, width: w, color: c } = spec
  const back = length - heel
  const rearZ = back - (walk ? 0.159 : 0.213)
  const frontZ = rearZ - wb
  const x = w / 2 - 0.092
  const frontR = walk ? 0.089 : 0.117
  const batteryZ = walk ? 0.203 : -heel + (spec.id === 'flt-extend' ? 1.101 : 1.025)
  for (const side of pair) {
    const armX = x * side
    const d = 0.278 - frontZ
    p.box(c, armX, frontR + 0.092, 0.278 - d / 2, 0.18, 0.139, d + 0.243, 0.027)
    p.box(black, armX, 0.099, 0.282 - (d - 0.461) / 2, 0.142, 0.105, max(0.124, d - 0.164), 0.018)
    p.box(amber, armX, frontR + 0.163, frontZ + 0.063, 0.14, 0.011, 0.201)
    p.box(dark, armX, frontR + 0.169, frontZ + 0.048, 0.143, 0.006, 0.052)
    p.rod(dark, [armX, 0.21, 0.231], [side * 0.527, 0.43, 0.109], 0.087)
    wheels.push({ ...wheel(frame, side, armX, frontR, frontZ, 0.154, metal), rear: false })
  }
  p.box(dark, 0, 0.24, batteryZ + 0.082, 1.153, 0.276, 0.572, 0.033)
  p.box(c, 0, 0.642, batteryZ, 1.082, 0.786, 0.509, 0.077)
  p.box(dark, 0, 1.035, batteryZ, 1.082, 0.112, 0.528, 0.037)
  for (const k of pair) {
    decal(frame, (walk ? 0.573 : 0.544) * k, 0.746, batteryZ, (k * PI) / 2, 0.399)
    for (let j = 0; j < 6; j++)
      p.box(black, 0.542 * k, 0.466, batteryZ - 0.141 + j * 0.052, 0.007, 0.117, 0.024)
  }
  const details = reachAccessories(frame, p, spec, wheels, { rearZ, frontZ, x, frontR, batteryZ, walk, back })
  if (walk) {
    wheels.push({ ...wheel(frame, 1, 0, 0.131, rearZ, 0.194, metal), rear: true })
    const handle = pivot(frame, 'Tiller yoke', 0, 0.364, rearZ)
    const lever = new Parts(handle)
    lever.rod(black, [0, 0, 0], [0, 0.806, 0.593], 0.052)
    lever.rod(metal, [0, 0.138, 0.098], [0, 0.516, 0.377], 0.062)
    lever.box(black, 0, 0.837, 0.609, 0.24, 0.172, 0.149, 0.049)
    lever.box(red, 0, 0.847, 0.687, 0.144, 0.122, 0.059, 0.027)
    for (const k of pair) {
      lever.cylinder(black, k * 0.186, 0.839, 0.612, 0.032, 0.215, 'x')
      lever.rod(dark, [k * 0.275, 0.839, 0.61], [k * 0.022, 0.671, 0.493], 0.025)
      lever.cylinder(amber, k * 0.136, 0.834, 0.606, 0.041, 0.049, 'x')
    }
    const stick = scoutControls(frame, p, handle, lever, spec, wheels, rearZ, batteryZ)
    lever.finish('Articulated tiller')
    decal(frame, 0, 0.818, batteryZ + 0.258, 0, 0.72)
    return stick
  }
  p.box(c, 0, 0.373, 0.468, 1.245, 0.172, back - 0.074, 0.052)
  p.box(c, 0, 0.74, back - 0.178, 1.192, 0.719, 0.34, 0.057)
  p.box(dark, 0, 1.13, back - 0.172, 1.213, 0.135, 0.346, 0.036)
  for (const side of pair) {
    const r = side === 1 ? 0.16 : 0.117
    wheels.push({ ...wheel(frame, side, 0.429 * side, r, rearZ, 0.16, metal), rear: true })
    p.box(c, side * 0.558, 0.613, 0.306, 0.126, 0.798, 0.691, 0.049)
    p.box(black, side * 0.568, 1.002, 0.306, 0.133, 0.085, 0.69, 0.026)
    p.box(amber, side * 0.491, 0.78, back + 0.004, 0.092, 0.13, 0.02, 0.006)
  }
  decal(frame, 0, 0.708, back + 0.004, 0, 0.811)
  return details
}

function handler(frame, spec, p, wheels, decal) {
  const { color: c, width, heel, wheelbase } = spec
  const back = spec.length - heel
  const r = 0.528
  p.box(dark, 0, 0.619, 0.08, 1.35, 0.56, 4.184, 0.055)
  p.box(c, 0, 0.39, 0.188, 1.374, 0.281, 3.529, 0.046)
  for (const end of pair) {
    p.cylinder(black, 0, r, end * wheelbase * 0.5, 0.173, 1.893, 'x')
    for (const side of pair) {
      const x = side * (width * 0.5 - 0.233),
        z = end * wheelbase * 0.5
      wheels.push({ ...wheel(frame, side, x, r, z, 0.432, dark, true), rear: end > 0 })
      p.box(dark, x, r * 2 + 0.067, z, 0.467, 0.086, 0.652, 0.021)
      for (const k of pair) p.box(dark, x, r * 1.834, z + 0.507 * k, 0.46, 0.076, 0.508, 0.011, k * 0.702)
    }
  }
  p.box(c, 0.714, 0.987, -0.018, 0.731, 0.686, 1.404, 0.116)
  p.box(dark, 0.713, 1.306, -0.011, 0.672, 0.107, 1.158, 0.045)
  p.box(black, 1.081, 1.036, 0, 0.031, 0.379, 1.098, 0.014)
  for (let i = 0; i < 11; i++) p.box(metal, 1.102, 1.035, -0.474 + i * 0.046, 0.016, 0.313, 0.018, 0, 0.161)
  decal(frame, 1.103, 1.049, 0.254, PI / 2, 0.481)
  for (const k of pair) {
    p.box(c, k * 0.469, 1.048, 1.414, 0.39, 0.667, 1.328, 0.066)
    p.rod(dark, [0.086 + 0.315 * k, 0.82, 0.841], [0.086 + 0.315 * k, 1.713, 1.621], 0.094)
    p.rod(c, [0.086 + 0.315 * k, 0.82, 2.087], [0.086 + 0.315 * k, 1.713, 1.621], 0.101)
  }
  p.box(c, 0, 0.704, 2.063, 1.332, 0.565, 0.535, 0.088)
  tail(p, 1.344, back, 1.046, c)
  decal(frame, 0, 1.052, back + 0.043, 0, 0.488)
  p.box(dark, -0.884, 0.464, -0.014, 0.353, 0.109, 1.143, 0.012)
  p.box(bright, -0.89, 0.52, -0.014, 0.302, 0.009, 0.967)
  p.cylinder(black, 0.644, 1.642, 0.558, 0.065, 0.806)
  p.cylinder(metal, 0.644, 1.539, 0.558, 0.076, 0.481)
  return orionEquipment(frame, p, spec)
}

export function buildTruck(spec) {
  const mode = spec.id.replace(/^flt-/, '')
  const root = new T.Group()
  root.name = spec.name
  const frame = pivot(root, 'Undercarriage')
  const p = new Parts(frame),
    wheels = [],
    decal = decalFactory(spec)
  const walk = mode === 'scout'
  const standing = mode === 'nova' || mode === 'vector' || mode === 'extend'
  const closed = ['atlas', 'terra', 'orion'].includes(mode)
  const telescopic = mode === 'orion'
  let cockpit = () => {},
    equipment = () => {}
  if (telescopic) equipment = handler(frame, spec, p, wheels, decal)
  else if (walk || mode === 'vector' || mode === 'extend')
    equipment = narrow(frame, spec, p, wheels, decal, walk)
  else equipment = counterbalance(frame, spec, p, wheels, decal, mode)
  p.finish('Painted chassis, power unit and suspension')
  if (!walk) cockpit = driverStation(root, spec, frame, standing, closed)
  const updateLift = telescopic ? boom(root, spec, decal) : mast(root, spec)

  let previousTravel = 0
  function update(s) {
    // The front axle is the driving datum. During a turn each contact patch
    // follows its own arc, including the longer path of the rear steer axle.
    const travelled = s.travel - previousTravel
    previousTravel = s.travel
    const curvature =
      Math.abs(s.speed) > 0.001 && Number.isFinite(s.turn) ? s.turn / s.speed : tan(s.steer) / spec.wheelbase
    const yawRate = tan(s.steer)
    for (const { hub, axle, r, rear, x } of wheels) {
      const along = 1 + x * curvature
      const factor = rear ? Math.hypot(along, curvature * spec.wheelbase) : along
      hub.rotation.x -= (travelled * factor) / r
      if (rear) axle.rotation.y = Math.atan2(-yawRate, 1 + (x * yawRate) / spec.wheelbase)
    }
    cockpit(s)
    equipment(s)
    updateLift(s)
  }
  return { root, update }
}
