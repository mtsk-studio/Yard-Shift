import { group, kit, steel, black, ink, light, chrome, gold, orange, sides } from './kit.js'
import { vessel } from './vessel.js'
import { airCrane } from './aircrane.js'
import { label, panel, glazing, tube } from './formed.js'
import { press, switchpack, workLamp, hazard, loom } from './fabrication.js'
const { sin, cos, PI } = Math
export { specialLift } from './handling.js'
export function specialCrane(m) {
  if (m.rig === 'air') return airCrane(m)
  if (m.rig === 'float') return vessel(m)
  const root = group(null, m.name),
    k = kit(),
    { box, cyl, bar } = k,
    c = m.paint,
    h = m.pivot,
    twin = m.rig === 'tandem',
    steps = []
  for (const a of sides) {
    const x = a * 10.4
    for (let i = 0; i <= 5; i++) {
      const z = 1 - 4.37 * i
      box(root, steel, x, (h - 0.61) * 0.5, z, 0.084, h - 0.61, 0.397)
      for (const b of sides) {
        box(root, steel, x, (h - 0.61) * 0.5, z + b * 0.186, 0.4, h - 0.61, 0.043)
        bar(root, steel, [x, h - 1.944, z], [x, h - 0.61, z + b * 1.086], 0.151)
        if (i < 5 && i % 2 === 0)
          bar(root, chrome, [x, 1.366, z - 2.185 * (1 - b)], [x, h - 1.11, z - 2.185 * (1 + b)], 0.076)
        for (const t of sides) cyl(root, chrome, x + t * 0.29, 0.118, z + b * 0.274, 0.037, 0.139)
      }
      box(root, ink, x, 0.054, z, 0.698, 0.108, 0.691)
      box(root, gold, x, 0.723, z, 0.465, 1.235, 0.421)
      for (let j = 0; j < 4; j++)
        box(root, ink, x - a * 0.237, 0.297 + j * 0.272, z, 0.014, 0.123, 0.411, 0.394)
    }
    box(root, steel, x, h - 0.34, -10, 0.123, 0.564, 24)
    for (const b of sides) box(root, steel, x, h - 0.34 + b * 0.281, -10, 0.564, 0.068, 24)
    box(root, chrome, x, h + 0.021, -10, 0.142, 0.107, 25.01)
    for (let j = 0; j < 52; j++) box(root, steel, x, h - 0.34, 1.785 - j * 0.465, 0.49, 0.504, 0.024)
    for (const b of sides) {
      box(root, orange, x, h + 0.164, -10 + b * 12.48, 0.456, 0.71, 0.154)
      cyl(root, ink, x, h + 0.321, -10 + b * 12.31, 0.125, 0.253, 'z')
    }
  }
  for (const sign of twin ? sides : [0]) {
    const bridge = group(root, 'Travelling bridge'),
      trolley = group(bridge, 'Hoist trolley')
    for (const a of sides) {
      const z = 0.589 * a
      box(bridge, c, 0, 0.488, z, 20.25, 0.651, 0.296)
      for (const b of sides) box(bridge, c, 0, 0.493 + b * 0.301, z, 20.274, 0.067, 0.417)
      box(bridge, ink, 0, 0.858, z, 20.342, 0.071, 0.085)
      for (let j = -19; j <= 19; j++)
        box(bridge, 0xca6518, j * 0.513, 0.492, z + a * 0.163, 0.039, 0.588, 0.05)
      press(bridge, 'End truck', steel, a * 10.4, 0.609, 0, 0.623, 0.279, 2.348, 0.079)
      for (const b of sides) {
        const wheel = group(bridge, 'End truck wheel', a * 10.4, 0.269, 0.837 * b)
        for (const side of sides) {
          box(bridge, steel, a * 10.4 + side * 0.228, 0.391, b * 0.837, 0.06, 0.308, 0.197)
          cyl(bridge, chrome, a * 10.4 + side * 0.235, 0.269, b * 0.837, 0.068, 0.086, 'x')
        }
        cyl(wheel, ink, 0, 0, 0, 0.193, 0.25, 'x')
        cyl(wheel, chrome, -a * 0.152, 0, 0, 0.155, 0.069, 'x')
        cyl(wheel, gold, -a * 0.167, 0.049, 0, 0.047, 0.047, 'x')
        box(bridge, orange, a * 10.4, 0.466, b * 1.139, 0.419, 0.29, 0.116)
        steps.push((s) => (wheel.rotation.x = -s.extension / 0.193))
        const runner = group(trolley, 'Trolley roller', b * 0.67, 1.044, z)
        cyl(runner, black, 0, 0, 0, 0.149, 0.167, 'z')
        cyl(runner, chrome, 0, 0, 0.083 * a, 0.112, 0.044, 'z')
        cyl(runner, gold, 0.069, 0, 0.113 * a, 0.033, 0.021, 'z')
        steps.push((s) => (runner.rotation.z = -s.slide / 0.149))
      }
      box(trolley, steel, 0, 1.182, z, 1.881, 0.182, 0.428)
      cyl(trolley, steel, 0.654 * a, 1.638, 0, 0.312, 0.066, 'x')
      box(trolley, ink, a * 0.699, 1.345, 0, 0.149, 0.353, 1.427)
      cyl(trolley, ink, a * 0.41, 0.536, 0, 0.181, 0.067, 'x')
      bar(trolley, steel, [a * 0.41, 0.513, 0], [a * 0.41, 1.286, 0], 0.119)
      hazard(k, trolley, 0, 1.192, a * 0.804, 1.64, 0.127, a > 0 ? 0 : PI, 14)
    }
    const drum = group(trolley, 'Rope drum', 0, 1.638, 0)
    cyl(drum, steel, 0, 0, 0, 0.278, 1.14, 'x')
    for (let j = -16; j <= 16; j++) cyl(drum, ink, j * 0.034, 0, 0, 0.292, 0.024, 'x')
    for (const a of sides) {
      cyl(drum, c, a * 0.565, 0, 0, 0.332, 0.041, 'x')
      box(drum, orange, a * 0.582, 0.153, 0, 0.027, 0.284, 0.073)
      cyl(trolley, steel, a * 0.934, 1.504, 0, 0.186, 0.46, 'x')
      for (let i = -3; i <= 3; i++) cyl(trolley, ink, a * 0.958 + i * 0.051, 1.504, 0, 0.211, 0.032, 'x')
    }
    const walkway = group(bridge, 'Inspection walkway', 0, 0, 1.176)
    box(walkway, steel, 0, 0.149, 0, 19.839, 0.074, 0.661)
    for (let j = -10; j <= 10; j++) {
      cyl(walkway, gold, j * 0.979, 0.711, 0.274, 0.023, 1.118)
      bar(walkway, steel, [j * 0.979, 0.051, -0.336], [j * 0.979, 0.123, 0.286], 0.057)
      if (j % 3 === 0) workLamp(k, walkway, j * 0.979, 0.068, 0.288)
    }
    for (const y of [0.672, 1.256]) cyl(walkway, gold, 0, y, 0.274, 0.024, 19.622, 'x')
    label(
      walkway,
      twin ? 'UNION    ' + (sign < 0 ? 'A' : 'B') + '     /     12 t' : 'SPAN   /   20 t',
      '#fff',
      0,
      0.763,
      0.314,
      3.673,
      0.536,
      0,
      0,
      '#192533',
    )
    const lead = loom(k, bridge, 0.041, 9)
    if (sign >= 0) {
      const cab = group(bridge, 'Suspended cab', -9.083, -1.109, 1.012),
        glass = glazing()
      press(cab, 'Cab floor', c, 0, -0.586, 0, 1.513, 0.433, 1.598, 0.17)
      press(cab, 'Roof', c, 0, 0.953, 0, 1.553, 0.163, 1.611, 0.178)
      for (const a of sides) {
        panel(
          cab,
          'Full height side pane',
          glass,
          [0.673 * a, -0.392, -0.65],
          [0.673 * a, -0.392, 0.659],
          [0.718 * a, 0.93, 0.735],
          [0.718 * a, 0.93, -0.742],
        )
        panel(
          cab,
          'Observation pane',
          glass,
          [-0.67, -0.392, a * 0.66],
          [0.67, -0.392, a * 0.66],
          [0.718, 0.93, a * 0.735],
          [-0.718, 0.93, a * 0.735],
        )
        for (const b of sides)
          bar(cab, ink, [a * 0.671, -0.405, b * 0.66], [a * 0.727, 1.223, b * 0.739], 0.064)
        switchpack(k, cab, a * 0.39, 0.037, -0.408, 0.274, 0.199, gold)
        workLamp(k, cab, a * 0.471, -0.527, -0.788, -1)
      }
      press(cab, 'Swivel chair', black, 0, -0.119, 0.249, 0.55, 0.373, 0.471, 0.071)
      press(cab, 'Seat back', steel, 0, 0.181, 0.467, 0.524, 0.652, 0.131, 0.049)
      tube(k, cab, steel, 0.04, [-0.713, 0.094, -0.677], [0.702, 0.094, -0.677], [0.702, 0.094, 0.692])
    }
    steps.push((s) => {
      bridge.position.set(0, h, -s.extension + sign * 2.81)
      trolley.position.x = s.slide
      drum.rotation.x = (-(s.rope + sign * s.trim * 0.5) * s.profile.falls) / 0.278 / (twin ? 2 : 1)
      lead([-9.71, 0.54, -0.824], [s.slide - 0.69, 1.27, -0.834], 0.66)
    })
  }
  k.finish()
  return {
    root,
    update(s) {
      for (const f of steps) f(s)
    },
  }
}
