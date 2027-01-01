import * as T from 'three'
import { poleLocations } from './project-clearance.js'
import { group, sides, steel, chrome, black, ink, orange } from './kit.js'
const { PI, sin, cos, max, min, hypot } = Math
const brass = 0xfdb428,
  polished = 0xa6b5ba
function tube(parent, pts, r, color, segments = 18) {
  const curve = new T.CatmullRomCurve3(pts.map((a) => new T.Vector3(...a)))
  const geo = new T.TubeGeometry(curve, segments, r, 10, false)
  const part = new T.Mesh(geo, new T.MeshStandardMaterial({ color, metalness: 0.63, roughness: 0.34 }))
  part.castShadow = part.receiveShadow = true
  parent.add(part)
  return part
}
const link = (k, g, c, r) => k.link(g, c, r, r, true)
export function blockAndHook(k, block, w) {
  const { box, cyl } = k
  // A swivel below the block allows the master link to turn independently.
  cyl(block, ink, 0, 1.06, 0, 0.515, w * 0.9, 'x')
  for (const a of sides) {
    const x = w * 0.47 * a
    cyl(block, brass, x, 1.05, 0, 0.575, 0.113, 'x')
    box(block, brass, x, 0.738, 0, 0.117, 0.59, 0.92)
    cyl(block, steel, x + a * 0.088, 1.05, 0, 0.208, 0.075, 'x')
    cyl(block, chrome, x + a * 0.14, 1.05, 0, 0.125, 0.081, 'x')
    for (let i = 0; i < 8; i++)
      cyl(
        block,
        black,
        x + a * 0.073,
        1.05 + 0.39 * cos((i * PI) / 4),
        0.39 * sin((i * PI) / 4),
        0.034,
        0.05,
        'x',
      )
    for (const b of sides) {
      box(block, ink, x * 0.44, 0.722, b * 0.486, w * 0.46, 0.42, 0.069)
      for (let i = -1; i <= 1; i++)
        box(block, brass, x * 0.44 + w * i * 0.14, 0.722, b * 0.526, w * 0.068, 0.395, 0.017, 0, 0, -0.36)
    }
  }
  for (let i = -2; i <= 2; i++) cyl(block, chrome, i * w * 0.168, 1.055, 0, 0.547, 0.052, 'x')
  cyl(block, steel, 0, 0.466, 0, 0.334, 0.27)
  cyl(block, polished, 0, 0.287, 0, 0.214, 0.18)
  cyl(block, ink, 0, 0.196, 0, 0.257, 0.094)
  const swivel = group(block, 'Forged hook and spring latch')
  tube(
    swivel,
    [
      [0, 0.22, 0],
      [0, 0.084, 0],
      [-0.126, -0.012, 0],
      [-0.169, -0.174, 0],
      [-0.106, -0.306, 0],
      [0.053, -0.354, 0],
      [0.202, -0.291, 0],
      [0.251, -0.143, 0],
      [0.242, -0.072, 0],
    ],
    0.071,
    steel,
    36,
  )
  cyl(swivel, orange, 0.024, 0.054, 0, 0.055, 0.179, 'z')
  k.bar(swivel, brass, [0.035, 0.053, 0], [0.246, -0.125, 0], 0.031, 0.048)
  cyl(swivel, chrome, 0, 0.127, 0, 0.113, 0.11)
  tube(
    swivel,
    [
      [0, -0.54, 0],
      [0, -0.49, -0.108],
      [0, -0.34, -0.105],
      [0, -0.264, 0],
      [0, -0.34, 0.105],
      [0, -0.49, 0.108],
      [0, -0.54, 0],
    ],
    0.041,
    orange,
  )
  cyl(swivel, steel, 0, -0.585, 0, 0.123, 0.125)
  cyl(swivel, brass, 0, -0.658, 0, 0.148, 0.04)
  return swivel
}
export function liftEyes(k, g) {
  for (const side of sides) {
    const x = side * 2.53
    k.box(g, steel, x, 0.46, 0, 0.45, 0.038, 0.48)
    k.box(g, orange, x, 0.541, 0, 0.264, 0.134, 0.094)
    tube(
      g,
      [
        [x - 0.098, 0.57, 0],
        [x - 0.092, 0.72, 0],
        [x, 0.782, 0],
        [x + 0.09, 0.72, 0],
        [x + 0.098, 0.57, 0],
      ],
      0.042,
      orange,
    )
    for (const a of sides)
      for (const b of sides) k.cyl(g, black, x + 0.155 * a, 0.502, b * 0.154, 0.031, 0.047)
  }
}
export function slingSet(k, yoke) {
  const g = group(yoke, 'Spreader beam · twin pinned clevises')
  const { box, cyl, bar } = k
  for (const a of sides) {
    box(g, brass, 0, -1.88 + 0.158 * a, 0, 5.68, 0.082, 0.436)
    box(g, steel, 2.788 * a, -1.88, 0, 0.087, 0.421, 0.44)
    for (let i = -2; i < 3; i++) box(g, brass, a * (1.39 + i * 0.533), -1.88, 0, 0.053, 0.307, 0.432)
  }
  box(g, 0xd9911a, 0, -1.88, 0, 5.56, 0.276, 0.099)
  for (const side of sides) box(g, ink, 0, -1.88, side * 0.067, 1.17, 0.213, 0.025)
  const fittings = []
  for (const a of sides) {
    const x = 2.53 * a
    for (const b of sides) {
      box(g, steel, x, -1.604, b * 0.117, 0.19, 0.205, 0.065)
      box(g, steel, x, -2.167, b * 0.102, 0.192, 0.218, 0.053)
      bar(g, steel, [a * 0.077, -0.62, b * 0.052], [x, -1.56, b * 0.085], 0.041, 0.041, true)
      for (let j = 0; j < 2; j++) {
        const u = 0.77 + j * 0.09
        bar(
          g,
          polished,
          [x * u, -0.62 - 0.94 * u, b * 0.085],
          [x * (u + 0.055), -0.62 - 0.94 * (u + 0.055), b * 0.085],
          0.071,
          0.071,
          true,
        )
      }
    }
    for (const y of [-1.56, -2.2]) cyl(g, orange, x, y, 0, 0.061, 0.372, 'z')
    const shoe = group(g, 'Shackle ' + (a < 0 ? 'L' : 'R'), x, -3.977, 0)
    tube(
      shoe,
      [
        [0, 0, -0.115],
        [0, 0.18, -0.117],
        [0, 0.253, 0],
        [0, 0.18, 0.117],
        [0, 0, 0.115],
      ],
      0.045,
      polished,
    )
    for (const b of sides) cyl(shoe, steel, 0, 0, b * 0.116, 0.07, 0.063, 'z')
    const pin = group(shoe, 'Locking pin')
    cyl(pin, orange, 0, 0, 0, 0.039, 0.377, 'z')
    cyl(pin, brass, 0, 0, 0.19, 0.072, 0.052, 'z')
    const eye = group(shoe, 'Thimble')
    tube(
      eye,
      [
        [-0.013, 0.338, 0],
        [-0.067, 0.267, 0],
        [0, 0.199, 0],
        [0.067, 0.265, 0],
        [0.013, 0.338, 0],
      ],
      0.026,
      ink,
    )
    cyl(eye, chrome, 0, 0.368, 0, 0.044, 0.113)
    fittings.push({ x, shoe, pin, top: link(k, g, steel, 0.048), tail: link(k, g, steel, 0.048) })
  }
  return (s) => {
    const p = s.project
    for (const { x, shoe, pin, top, tail } of fittings) {
      const onDeck = p.clamp > 0 || (s.phase === 7 && p.hookError < 0.7)
      const free = -3.977
      const y = onDeck ? max(free, p.load.y + 0.673 - s.hook.y) : free
      const lift = Math.max(0, y - free)
      const tip = lift > 0.0001 ? Math.sqrt(lift * max(0, 1.42 - lift)) * 0.73 : 0
      const gap = 0.29 * (1 - min(1, max(0, 2 * p.clamp - (x < 0 ? 0 : 1))))
      shoe.position.set(x, y, 0)
      pin.position.z = gap
      const bend = [x + Math.sign(x) * tip, (-2.2 + y + 0.42) * 0.5, tip * 0.38]
      top([x, -2.2, 0], bend)
      tail(bend, [x, y + 0.42, 0])
    }
  }
}
export function windFlags(k, root, s) {
  const p = s.project,
    flags = []
  const stripe = new T.CylinderGeometry(0.85, 1, 0.73, 12, 1, true).rotateZ(-PI / 2)
  const locations = poleLocations(p.wind)
  const masts = []
  for (const [x, y, z] of locations) {
    const foot = y > 70 ? 68.4 : 0
    const mast = group(root, 'Windsock mast', x, foot, z)
    masts.push(mast)
    k.cyl(mast, chrome, 0, (y - foot) / 2, 0, 0.077, y - foot)
    k.cyl(mast, orange, 0, y - foot + 0.12, 0, 0.128, 0.21)
    const sock = group(mast, 'Wind direction indicator', 0, y - foot - 0.18, 0)
    for (let i = 0; i < 5; i++) {
      const radius = 0.44 * 0.85 ** i
      k.box(sock, i % 2 ? 0xeae7db : 0xea481c, 0.73 * i + 0.365, 0, 0, 1, radius, radius, 0, 0, 0, stripe)
    }
    flags.push(sock)
  }
  return () => {
    const speed = p.windNow,
      heading = Math.atan2(-s.wind.z, s.wind.x)
    for (let i = 0; i < flags.length; i++) {
      const wag = sin(s.time * (2 + speed * 0.6) + i)
      const fallen = p.failed?.bent?.[locations[i][0]]
      if (fallen != null) masts[i].rotation.x = 1.53 * (1 - Math.exp(-6 * (s.incidentTime - fallen)))
      flags[i].rotation.set(
        0,
        heading + 0.036 * wag,
        -1.24 * max(0.035, 1 - speed / 8.5) + wag * 0.048,
        'YXZ',
      )
    }
  }
}
