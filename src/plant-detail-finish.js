import * as T from 'three'
import { sides, half, black, charcoal, tire, steel, bright, gold, white, red } from './heavy-parts.js'
import { arc, carbon, edge, bronze } from './plant-detail.js'

// All hub details are batched in the rolling wheel frame, including the
// tyre bead and the reducer. No second per-wheel animation is needed.
export function finalDrive(g, rim, m, i, r, w) {
  if (!rim) return
  const { axle, hex, box, line } = g
  const road = m.id === 'granite',
    tyreX = w * 0.5
  const hubX = tyreX + 0.107
  const paint = road ? steel : m.id === 'lynx' ? 0xbc4324 : m.paint
  const section = (x, radius, depth, c, key, n = 28) => axle(rim, c, i * x, 0, 0, radius * r, depth, key, n)
  section(tyreX - 0.008, 0.817, 0.021, 0x222426, 2, 36)
  section(tyreX - 0.005, 0.769, 0.022, tire, 2, 36)
  section(tyreX + 0.005, 0.643, 0.017, 0x242527, 2, 36)
  section(tyreX + 0.016, 0.608, 0.018, 0x121416, 2, 36)
  section(tyreX + 0.025, 0.565, 0.022, road ? bright : paint, 1, 36)
  section(tyreX + 0.033, 0.533, 0.021, steel, 1, 36)
  section(tyreX + 0.038, 0.492, 0.026, charcoal, 1, 32)
  section(hubX - 0.004, 0.228, 0.028, charcoal, 1, 32)
  section(hubX + 0.009, 0.196, 0.03, paint, 1)
  section(hubX + 0.023, 0.142, 0.023, carbon, 1)
  section(hubX + 0.034, 0.111, 0.015, paint, 1)
  hex(rim, i * (hubX + 0.045), 0, 0, 0.037 * r, steel)
  for (let k = 0; k < 8; k++) {
    const [y, z] = arc(r * 0.166, k, 8)
    hex(rim, i * (hubX + 0.028), y, z, r * 0.018)
    const [dy, dz] = arc(r * 0.383, k + 0.5, 8)
    axle(rim, road ? tire : carbon, i * (tyreX + 0.072), dy, dz, r * 0.041, 0.013, 1, 10)
  }
  const n = road ? 31 : 22
  for (let k = 0; k < n; k++) {
    const a = (k * 2 * Math.PI) / n
    const [y, z] = arc(0.898 * r, k, n)
    // Shoulder lugs wrap around from the crown onto the sidewall.
    box(
      rim,
      0x24272a,
      i * (tyreX - 0.027),
      y,
      z,
      0.061,
      0.141 * r,
      r * (road ? 0.079 : 0.137),
      [half - a, k % 2 ? -0.082 : 0.082, 0],
      2,
    )
    const [dy, dz] = arc(0.827 * r, k, n)
    box(
      rim,
      0x232527,
      i * (tyreX - 0.011),
      dy,
      dz,
      0.038,
      0.061 * r,
      r * (road ? 0.064 : 0.089),
      [half - a],
      2,
    )
  }
  line(rim, steel, [i * (tyreX + 0.03), r * 0.41, 0], [i * (tyreX + 0.069), r * 0.463, 0], 0.012, 0, 1)
  axle(rim, tire, i * (tyreX + 0.075), r * 0.463, 0, 0.013, 0.031, 2, 8)
}

export function chainCase(g, m, p, shoes, i, x, len, w, h) {
  const { round, axle, panel, hex, line, pipe, joint, box, anim } = g
  const ct = m.id === 'bobtail',
    L = len - h,
    n = Math.ceil(L / (0.67 * h))
  // Reuse the live belt matrix buffer so grousers and shoes stay in phase.
  if (shoes?.isInstancedMesh) {
    const pitch = (2 * L + Math.PI * h) / shoes.count
    const geo = new T.BoxGeometry(w * 0.908, h * 0.035, pitch * (ct ? 0.445 : 0.22))
    geo.translate(0, -h * 0.0138, 0)
    const grouser = new T.InstancedMesh(
      geo,
      new T.MeshStandardMaterial({
        color: ct ? 0x23272a : 0x555b5c,
        roughness: 0.627,
        metalness: ct ? 0.13 : 0.53,
      }),
      shoes.count,
    )
    grouser.name = 'Track grousers'
    grouser.instanceMatrix = shoes.instanceMatrix
    grouser.castShadow = grouser.receiveShadow = true
    p.add(grouser)
  }
  const xx = x + i * (w * 0.5 + 0.013)
  // Fixed roller frame, inspection plate, tread adjuster and grease ports.
  const lo = L * -0.34,
    hi = L * 0.34
  panel(p, carbon, xx, 0.048, [
    [h * 0.51, lo],
    [h * 0.74, lo - 0.074],
    [h * 0.818, lo + 0.048],
    [h * 0.82, hi - 0.044],
    [h * 0.704, hi + 0.113],
    [h * 0.552, hi],
  ])
  round(p, black, xx + i * 0.027, 0.75 * h, 0, 0.045, h * 0.133, L * 0.574, 0.021)
  for (let k = 0; k < 5; k++) {
    const z = L * (-0.244 + 0.122 * k)
    hex(p, xx + i * 0.057, h * 0.764, z, 0.018 * h, steel)
    box(p, carbon, xx + i * 0.04, 0.664 * h, z, 0.042, 0.12 * h, 0.047)
  }
  round(p, edge, xx + i * 0.056, 0.757 * h, -L * 0.165, 0.029, 0.102 * h, L * 0.157, 0.013)
  for (const j of sides) hex(p, xx + i * 0.076, 0.757 * h, -L * (0.165 + j * 0.054), 0.015)
  for (let k = 0; k <= n; k++) {
    const end = k === 0 || k === n
    const r = h * (end ? 0.374 : 0.2735),
      y = h * (end ? 0.5 : 0.36),
      z = L * (k / n - 0.5)
    const hub = joint(
      p,
      end ? (k === 0 ? 'Tension idler' : 'Final drive') : 'Lower running roller',
      xx + i * 0.057,
      y,
      z,
    )
    const cap = end ? carbon : charcoal
    axle(hub, cap, 0, 0, 0, r * 0.609, 0.048, 1, 22)
    axle(hub, black, i * 0.019, 0, 0, r * 0.472, 0.041, 1, 20)
    axle(hub, end ? edge : carbon, i * 0.032, 0, 0, r * 0.331, 0.045, 1, 18)
    axle(hub, steel, i * 0.054, 0, 0, r * 0.211, 0.021, 1, 14)
    hex(hub, i * 0.073, 0, 0, r * 0.082, black)
    const N = end ? 10 : 6
    for (let j = 0; j < N; j++) {
      const [dy, dz] = arc(r * 0.527, j, N)
      hex(hub, i * 0.029, dy, dz, r * 0.047, steel)
      if (end) {
        const [oy, oz] = arc(r * 0.741, j, N)
        axle(hub, black, i * -0.036, oy, oz, r * 0.094, 0.051, 1, 10)
      }
    }
    anim.push((s) => {
      hub.rotation.x = -((s.travel || 0) + x * (s.yaw || 0)) / r
    })
  }
}

// Distinct outer pressings, latches, seals, rain channels, wiper linkages,
// rear-facing lighting and access details for each operator enclosure.
export function enclosure(g, m, p, eye, w, h, d, paint, protect) {
  const { box, round, line, drum, axle, pipe, tube, panel, hex, lamp, decal, service } = g
  const [x, y, z] = eye,
    floor = y - 0.75 * h,
    roof = floor + h,
    front = z - 0.54 * d,
    rear = z + 0.46 * d
  const road = m.id === 'granite',
    ct = m.id === 'lynx' || m.id === 'bobtail',
    ex = m.kind === 'excavator'
  const trim = road ? paint : charcoal,
    top = roof + 0.072
  const angle = road ? 0.091 : 0.152
  const strike = floor + h * 0.322
  for (const i of sides) {
    const side = x + i * w * 0.5
    const skin = side + i * 0.014
    // An inner gasket protects the sliding window, with a shallow pressed
    // waist, a contrasting sill and two pivot hinges on the outer skin.
    const back = z + d * 0.187
    panel(p, black, skin, 0.023, [
      [floor + 0.038, front + 0.077],
      [floor + 0.024, back],
      [strike - 0.018, back],
      [strike - 0.023, front + 0.062],
    ])
    panel(p, paint, skin + i * 0.012, 0.014, [
      [floor + 0.064, front + 0.097],
      [floor + 0.05, back - 0.018],
      [strike - 0.041, back - 0.018],
      [strike - 0.046, front + 0.083],
    ])
    round(p, black, skin, floor + 0.07, z - 0.141 * d, 0.047, 0.049, 0.647 * d, 0.016)
    round(p, charcoal, skin, floor + 0.304 * h, z - 0.022 * d, 0.047, 0.068, 0.939 * d, 0.021)
    round(p, road ? paint : black, skin, roof - 0.018, z - 0.046 * d, 0.071, 0.057, d + 0.062, 0.019)
    for (const edgeZ of [front + 0.056, back]) {
      round(p, trim, skin, floor + 0.644 * h, edgeZ, 0.041, 0.691 * h, 0.072, 0.014)
      box(p, black, side, floor + 0.657 * h, edgeZ + 0.039, 0.041, 0.649 * h, 0.018)
    }
    // Quarter-light rubber strip and latch.
    if (!protect) {
      box(p, black, side, roof - 0.193 * h, z + d * 0.33, 0.032, 0.024, 0.234 * d)
      round(p, black, skin, strike + 0.073, z + 0.091 * d, 0.038, 0.084, 0.186, 0.021)
      round(p, steel, skin + i * 0.023, strike + 0.085, z + 0.094 * d, 0.027, 0.031, 0.134, 0.013)
      hex(p, skin + i * 0.036, strike + 0.053, z + 0.032 * d, 0.013)
      for (const v of [0.211, 0.744]) {
        const yy = floor + h * v
        round(p, trim, skin + i * 0.027, yy, front + 0.072, 0.053, 0.159, 0.081, 0.021)
        drum(p, steel, skin + i * 0.05, yy, front + 0.049, 0.019, 0.133, [], 1, 10)
        for (const j of sides) hex(p, skin + i * 0.059, yy + j * 0.049, front + 0.083, 0.009)
      }
      // Two-sided mirror stay with a smaller convex blind spot mirror.
      const tip = side + i * (0.242 - Math.min(0.07, w * 0.055) * 0.5)
      const a = [side, roof - 0.495, front + 0.063],
        b = [tip, roof - 0.371, front - 0.068]
      tube(p, black, 0.017, [a, [tip - i * 0.052, a[1], b[2]], b])
      round(p, black, tip, roof - 0.446, front - 0.065, 0.136, 0.102, 0.061, 0.025)
      round(p, steel, tip, roof - 0.446, front - 0.032, 0.11, 0.078, 0.01, 0.004, [], 1)
    }
    round(p, black, skin, roof - 0.095, z - 0.019 * d, 0.037, 0.041, 0.927 * d, 0.017)
    if (!ct) {
      const lower = floor + 0.169 * h
      box(p, carbon, skin + i * 0.024, lower, z - 0.21 * d, 0.027, 0.066, 0.436 * d)
      box(p, road ? steel : gold, skin + i * 0.039, lower + 0.063, z - 0.204 * d, 0.011, 0.027, 0.413 * d)
      if (road)
        decal(
          p,
          '18',
          skin + i * 0.042,
          lower + 0.076,
          z - 0.367 * d,
          0.219,
          0.106,
          i * half,
          '#e8edf2',
          '#26323a',
        )
      else
        for (let l = 0; l < 4; l++)
          box(
            p,
            steel,
            skin + i * 0.047,
            lower,
            z - d * (0.096 + l * 0.069),
            0.008,
            0.036,
            0.043,
            [-0.36, 0, 0],
          )
      if (!ex || i < 0) lamp(p, x + i * w * 0.377, roof - 0.071, rear, 0.162, true)
    }
    const xx = x + i * (0.5 * w - 0.028)
    round(p, black, xx, floor + h * 0.65, front - 0.011, 0.068, h * 0.666, 0.043, 0.014)
    round(p, trim, xx, floor + h * 0.68, front - 0.023, 0.052, h * 0.595, 0.04, 0.012)
  }
  // Broad visor on the lorry, shorter rain lip on earthmoving cabs.
  round(
    p,
    road ? black : paint,
    x,
    roof - 0.051,
    front - 0.067,
    w + 0.027,
    0.091,
    road ? 0.204 : 0.114,
    0.031,
    [angle, 0, 0],
  )
  box(p, black, x, roof - 0.139, front - 0.008, w * 0.964, 0.042, 0.043)
  round(p, black, x, strike + 0.024, front - 0.038, w * 0.899, 0.047, 0.067, 0.016)
  // Parked arm, tension link and wiper blade. Industry cabs have a single
  // centre drive, the wide road cab uses a tandem drive.
  for (const a of road ? [-0.244, 0.211] : [0]) {
    const hub = x + w * a
    const pivot = [hub - 0.122 * w, strike + 0.023, front - 0.067]
    const mid = [hub + 0.084 * w, strike + 0.125 * h, front - 0.061]
    drum(p, black, ...pivot, 0.034, 0.045, [half, 0, 0])
    drum(p, steel, pivot[0], pivot[1], pivot[2] - 0.019, 0.019, 0.024, [half, 0, 0], 1, 6)
    line(p, black, pivot, mid, 0.014)
    line(p, black, [pivot[0] + 0.029, pivot[1], pivot[2]], mid, 0.008)
    line(
      p,
      tire,
      [mid[0] + w * 0.064, mid[1] + 0.161 * h, mid[2] + 0.015],
      [mid[0] - w * 0.033, mid[1] - 0.113 * h, mid[2] + 0.015],
      0.011,
    )
  }
  if (!ct && m.id !== 'ridge') {
    const hatch = road ? 0.881 : w * 0.572
    round(p, black, x, top + 0.023, z - 0.111 * d, hatch, 0.048, d * 0.461, 0.021)
    round(p, road ? paint : charcoal, x, top + 0.051, z - 0.111 * d, hatch - 0.044, 0.046, d * 0.441, 0.02)
    for (const i of sides) {
      box(p, steel, x + i * hatch * 0.339, top + 0.071, z + 0.106 * d, 0.071, 0.038, 0.091)
      drum(p, black, x + i * (w * 0.5 - 0.107), top + 0.002, z + 0.279 * d, 0.037, 0.044)
    }
    // Remote GNSS puck and short radio whip.
    const xx = x - w * 0.314
    drum(p, charcoal, xx, top + 0.017, z + 0.282 * d, 0.062, 0.092)
    line(
      p,
      tire,
      [xx, top + 0.031, z + 0.282 * d],
      [xx, top + (m.id === 'quarry' ? 0.267 : 0.369), z + 0.344 * d],
      0.008,
    )
    for (let j = 0; j < 5; j++)
      drum(p, steel, xx, top + 0.072 + j * 0.011, z + 0.285 * d, 0.016, 0.006, [], 1, 10)
    if (ex || m.id === 'forge') {
      round(p, black, x, top + 0.012, z + 0.248 * d, w * 0.419, 0.062, 0.183, 0.027)
      round(p, white, x, top + 0.051, z + 0.248 * d, w * 0.397, 0.042, 0.169, 0.018)
    }
  }
}
