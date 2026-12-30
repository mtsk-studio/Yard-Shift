import { initSpecial, seaMotion } from './lift-motion.js'
import { incident } from './balance.js'
import { accessPose, initAccess } from './access.js'
const { sin, cos, abs, min, max, hypot, round, sqrt } = Math
export const locations = {
  warehouse: 'Warehouse 01',
  site: 'Civil works',
  dispatch: 'Dispatch hall → flatbed',
  freight: 'Outdoor freight depot',
  erection: 'Structure 04',
  mud: 'Clay excavation',
  port: 'East quay',
  airfield: 'Mountain supply base',
  works: 'Bridge shop',
  facade: 'Service building',
  terminal: 'Transit terminal',
}
export function siteFor(m, i) {
  if (m.access) return i === 1 ? 'terminal' : 'facade'
  if (m.rig === 'air') return 'airfield'
  if (m.rig === 'float') return 'port'
  if (m.rig) return 'works'
  if (m.heel) return i === 5 ? 'freight' : i === 6 ? 'dispatch' : 'warehouse'
  if (m.pivot && i === 4) return 'erection'
  if (i === 4 && m.kind === 'excavator') return 'mud'
  if (i === 4) return 'terminal'
  return 'site'
}
export function activities(m, base) {
  if (m.access)
    return [
      [
        'Facade inspection',
        'Position the base, raise the work platform to the marked fitting and return it to travel position.',
      ],
      ['Offset inspection', 'Reach a second inspection point at the transport terminal.'],
    ]
  if (m.rig) {
    const first = {
      air: 'External sling transfer',
      float: 'Harbour transfer',
      bridge: 'Fabrication hall',
      tandem: 'Twin-hoist girder',
    }[m.rig]
    return [
      [first, m.note],
      ['Offset transfer', 'Adjust longitudinal travel or radius to reach the second pad.'],
      ['Heavy transfer', 'An off-centre or heavy load with a restricted landing area.'],
    ]
  }
  if (m.heel)
    return [
      ...base.map((item, i) =>
        m.variant === 'jack' && i === 3 ? ['Staging lane', 'Move a low pallet to the dispatch lane.'] : item,
      ),
      ['Open freight yard', 'Transfer a pallet across the outdoor freight depot.'],
      ...(m.variant === 'jack'
        ? []
        : [
            [
              'Warehouse to flatbed',
              'Pass through the open shutter. Raise the pallet and place it on the rear of the parked lorry.',
            ],
          ]),
    ]
  if (m.pivot)
    return [
      ...base,
      ['Steel frame erection', 'Set a load on the first suspended slab of a building under construction.'],
    ]
  if (m.kind === 'excavator')
    return [
      ...base,
      [
        'Wet clay excavation',
        'Cut into the raised clay bank and deliver the material into the receiving skip.',
      ],
    ]
  return [...base, ['Terminal works', 'Work alongside the transit terminal on a separate outdoor apron.']]
}
export function prepareSite(s) {
  const m = s.m
  s.heave = s.list = s.listV = s.altitude = s.trim = s.trimV = s.joint = s.crab = 0
  s.share = 0.5
  if (m.rig) initSpecial(s)
  if (m.rig === 'float') s.berths = [{ ...s.source }, { ...s.goal }]
  if (m.access) initAccess(s)
  if (s.place === 'dispatch') {
    s.shelf = 1.18
    s.goal.y = s.shelf
    s.goal.z = -11.25
    s.radius = 0.3
    s.steps[2] = 'Load the flatbed outside'
  }
  if (s.place === 'erection') {
    s.deck = m.id === 'mantis' ? 2.65 : 3.62
    s.goal.y = s.deck
    s.steps[2] = 'Lift onto the first floor'
  }
  if (s.place === 'mud') {
    s.clay = makeClay(s)
    s.hopper = true
    s.goal.y = 0.77
    s.radius = 1.33
    s.steps = [
      'Cut into the wet clay bank',
      'Lift the filled bucket',
      'Slew over the skip',
      'Tip into the skip',
    ]
  }
  if (m.rig === 'tandem') s.goal.x = 2.85
}
export function siteObstacles(s) {
  const add = (x, z, w, d, h, tag) => s.solids.push({ x, z, w, d, h, tag })
  if (s.place === 'airfield') {
    add(-34, -22, 14.4, 19.3, 9.24, 'Hangar')
    add(29.68, -16.9, 8.46, 11.25, 3.35, 'Fuel storage')
    for (const x of [-25.88, 25.88]) add(x, -9.5, 0.18, 45.18, 0.944, 'Apron posts')
    add(-12.6, -14.3, 0.64, 0.64, 5.34, 'Windsock mast')
  }
  if (s.shelf && s.place !== 'dispatch') {
    const z = s.goal.z
    for (const x of [-1.45, 1.45])
      for (const d of [-0.51, 0.51]) add(x, z + d, 0.144, 0.177, 3.31, 'Shelf upright')
    s.solids.push({
      x: 0,
      z,
      w: 2.89,
      d: 1.14,
      h: s.shelf - 0.003,
      bottom: s.shelf - 0.11,
      tag: 'Shelf deck',
    })
    for (const d of [-0.51, 0.51])
      s.solids.push({ x: 0, z: z + d, w: 2.87, d: 0.091, h: 3.13, bottom: 2.99, tag: 'Shelf beam' })
  }
  if (s.place === 'dispatch') {
    s.solids.push({ x: 0, z: -14.42, w: 2.53, d: 7.9, h: 1.176, bottom: 0.288, tag: 'Flatbed' })
    for (const side of [-1, 1])
      for (const dz of [1.454, 2.76]) add(side * 1.027, -14.42 + dz, 0.43, 0.916, 0.92, 'Lorry tyre')
    add(0, -19.5, 2.58, 2.43, 3.53, 'Lorry cab')
    for (const k of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        add(k * 8.85, 1 + i * 6.5, 2.62, 6.12, 2.65, 'Container')
        add(k * 11, -9 - i * 6.5, 2.62, 6.12, 2.65, 'Container')
      }
      add(k * 8, -4, 8, 0.27, 7, 'Dispatch wall')
      add(k * 12, 9, 0.28, 26, 7, 'Dispatch wall')
    }
  }
  if (s.place === 'erection') {
    const x = s.goal.x,
      z = s.goal.z
    for (const k of [-1, 1])
      for (const j of [-1, 1])
        add(x + k * 2.65, z + j * 2.6, 0.31, 0.31, s.deck + (Math.sign(x) === k ? 2.9 : 0.25), 'Steel column')
    add(x, z, 5.45, 5.35, s.deck - 0.03, 'Building slab')
  }
  if (s.m.access) {
    const z = min(s.goal.z - 1.44, -2.5)
    add(0, z - 0.4, 24, 0.8, 21, 'Facade')
  }
  if (s.place === 'terminal' || s.place === 'facade') {
    if (!s.m.access) add(0, -21.6, 24, 0.84, 9, 'Terminal')
    for (const k of [-1, 1])
      for (let i = 0; i < 5; i++) add(k * 18, 15 - i * 6.478, 2.62, 6.12, 2.65, 'Container')
  }
  if (s.place === 'works') {
    for (const k of [-1, 1]) {
      for (let i = 0; i < 6; i++) add(k * 10.4, 1 - 4.37 * i, 0.475, 0.452, 12, 'Runway pillar')
      add(k * 12.85, -9, 0.68, 38, 14, 'Shop wall')
      add(k * 11, -8.59, 1.61, 30, 1.3, 'Steel stock')
    }
    add(0, -28, 26, 0.6, 14, 'Shop wall')
  }
  if (s.place === 'freight') add(0, -25.2, 38, 0.65, 10, 'Depot wall')
  if (s.place === 'freight')
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++) add(side * 8, -10 + i * 8.1, 2.6, 6.1, 2.65 * ((i % 2) + 1), 'Container')
}
function makeClay(s) {
  const n = 39,
    step = 0.16,
    soil = { x: s.source.x, z: s.source.z, n, step, heights: [], version: 0, volume: 0 }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const d = hypot(i - 19, j - 19)
      soil.heights.push(0.012 + max(0, 1 - (d * d) / 345) * (0.91 + 0.057 * sin(i * 0.9) * cos(j * 0.66)))
    }
  return soil
}
export function digClay(s, dt, dir) {
  const b = s.clay
  if (!b || s.loaded) return false
  const x = (s.tool.x - b.x) / b.step + 19,
    z = (s.tool.z - b.z) / b.step + 19
  const volume = s.mass / 1750
  if ((dir < 0 || s.stickV < -0.02 || s.curlV > 0.02) && s.tool.y < 1.1) {
    let cut = 0
    for (let i = max(0, round(x) - 5); i < min(b.n, round(x) + 6); i++)
      for (let j = max(0, round(z) - 5); j < min(b.n, round(z) + 6); j++) {
        const index = j * b.n + i
        const h = b.heights[index],
          blade = s.tool.y + 0.012 + 0.009 * ((x - i) ** 2 + (z - j) ** 2)
        const remove = min(
          max(0, h - blade),
          dt * (0.37 + abs(s.stickV) * 0.33),
          max(0, (volume - b.volume - cut) / b.step ** 2),
        )
        b.heights[index] -= remove
        cut += remove * b.step ** 2
      }
    if (cut > 0) {
      b.version++
      b.volume += cut
      s.fill = min(1, b.volume / volume)
    }
  }
  if (s.fill >= 0.97 || (s.fill > 0.15 && dir > 0)) {
    s.loaded = true
    s.phase = 1
  }
  return true
}
export function specialMotion(s, dt, axis) {
  const m = s.m
  if (m.rig === 'tandem') {
    const cmd = axis('KeyU', 'KeyI')
    s.trimV += (cmd * 0.58 * s.flow - s.trimV) * (1 - Math.exp(-dt * 5))
    s.trim = max(-1.85, min(1.85, s.trim + dt * s.trimV))
    if (Math.abs(s.trim) === 1.85 && s.trimV * s.trim > 0) s.trimV = 0
    const shift = (s.level === 2 ? 0.135 : 0) + 0.27 * s.bias
    // Rigid girder with a displaced load centre. Resolve moments about the
    // midpoint, including the angular acceleration from unequal winch speeds.
    const angular = (s.trimV - (s.previousTrimV || 0)) / (dt * 5.62)
    s.previousTrimV = s.trimV
    const theta = Math.atan2(s.trim, 5.62)
    const arm = 5.62 * cos(theta)
    const massOffset = shift * 5.62 * cos(theta) + 0.97 * sin(theta)
    const inertia = 7.94 ** 2 / 12 + (shift * 5.62) ** 2
    s.share = max(0.05, min(0.95, 0.5 + massOffset / arm + (angular * inertia) / (9.81 * arm)))
    if (s.loaded && abs(s.trim) > 1.26 && !s.helper)
      incident(s, 'Unequal hoists', 'The girder tilted beyond the simulated rigging limit.')
    if (s.helper) s.trim = max(-0.54, min(0.54, s.trim))
  }
  if (m.rig === 'float') seaMotion(s, dt)
}
export function supportMonitor(s, dt) {
  if (s.m.rig === 'tandem') {
    s.usage *= 2 * max(s.share, 1 - s.share)
    s.peakUsage = max(s.usage, s.peakUsage)
  }
  if (s.m.rig === 'air') {
    s.stability = 1 - s.airPower
    if (s.airPower > 1 && s.altitudeRate < -0.4) s.warn('Power limit · Losing height')
  }
  if (s.m.kind === 'mixer' && !s.helper && s.mixLoss > 0.16)
    incident(s, 'Missed pour', 'Material was discharged outside the form.')
  if (!s.helper && s.worker && s.started) {
    const w = s.worker
    const d = hypot(s.x - w.x, s.z - w.z)
    if (
      (!s.m.pivot && d < s.m.width * 0.53 + 0.29) ||
      (hypot(s.origin.x - w.x, s.origin.z - w.z) < 0.84 && s.origin.y < 2.55)
    )
      incident(
        s,
        'Exclusion zone breached',
        'The moving equipment entered the occupied zone. The exercise has stopped.',
      )
  }
}
