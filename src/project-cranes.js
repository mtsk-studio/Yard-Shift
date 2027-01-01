import { blockAndHook } from './crane-rigging.js'
import * as T from 'three'
import { group, kit, ink, steel, light, chrome, black, orange, sides } from './kit.js'
import { climbLift, insertFraction, sectionTravel } from './installation.js'
const { PI, cos, sin } = Math
const red = 0xd43b26,
  white = 0xf0f2ed,
  yellow = 0xffbd1c,
  blue = 0x136e94
import { fabrication, lattice, mast, panels, reevingCar, climbingGear, towerHead } from './crane-steel.js'
import { machineryDeck, trackGear } from './crane-carrier.js'
import { craneCab } from './crane-cab.js'

function winch(k, g, x, y, z, r, w) {
  const reel = group(g, 'Hoist drum', x, y, z)
  k.cyl(reel, ink, 0, 0, 0, r, w, 'x')
  for (let i = -8; i <= 8; i++) k.cyl(reel, chrome, (i * w) / 18, 0, 0, r * 1.02, w / 26, 'x')
  for (const a of sides) {
    k.cyl(reel, steel, (w * a) / 2, 0, 0, r * 1.24, 0.14, 'x')
    k.cyl(reel, orange, (w / 2 + 0.08) * a, 0, 0, r * 0.37, 0.16, 'x')
    k.flange(reel, a * (w / 2 + 0.162), 0, 0, r * 0.32, a)
    for (let i = 0; i < 8; i++) {
      const u = (i * PI) / 4
      k.box(reel, ink, (w / 2 + 0.071) * a, r * 0.84 * cos(u), r * 0.84 * sin(u), 0.047, 0.51 * r, 0.077, u)
    }
    k.box(reel, yellow, (w / 2 + 0.081) * a, 0, r * 0.68, 0.09, 0.1, r * 0.72)
  }
  return reel
}
function crawler(k, root, m) {
  const { box, cyl, link } = k
  const paint = m.paint,
    track = group(root, 'Twin crawler frames', 0, 0.11, 0)
  trackGear(k, track, paint)
  cyl(track, steel, 0, 2.85, 0, 4.1, 1.5)
  for (let i = 0; i < 68; i++)
    box(track, chrome, 3.95 * cos((i * PI) / 34), 3.58, 3.95 * sin((i * PI) / 34), 0.32, 0.22, 0.3)
  const deck = group(root, 'Slew ring and machinery deck')
  cyl(deck, ink, 0, 3.89, 0, 4.12, 0.65)
  machineryDeck(k, deck, paint)
  const animateCab = craneCab(k, deck, paint, true)
  const drum = winch(k, deck, 0, 6.82, 4.1, 1.25, 3.21)
  const boom = group(deck, '132 m pinned lattice boom', 0, 5.5, -2.5)
  lattice(k, boom, 132, 3.2, 3.35, 33, paint, true)
  for (const a of sides) {
    cyl(boom, steel, a * 1.69, 0, 0, 0.68, 0.49, 'x')
    for (const t of [0, 1]) {
      const off = a * (1.132 + t * 0.252)
      k.tube(boom, ink, [off, 0.31, -0.281], [off, 1.784, -8.176], 0.055)
      k.tube(boom, ink, [off, 1.784, -8.176], [off, 1.784, -126.99], 0.055)
      k.tube(boom, ink, [off, 1.784, -126.99], [a * (0.45 + t * 0.42), 1.09, -132], 0.055)
      cyl(boom, steel, a * (0.45 + t * 0.42), 0, -132, 1.18, 0.31, 'x')
    }
    for (let j = 1; j < 16; j++) box(boom, steel, a * 1.274, 1.73, -j * 8, 0.593, 0.133, 0.086)
    const tip = panels(boom, 'Boom point cheek')
    tip.stamp(
      red,
      a * 1.327,
      0.176,
      [
        [-130.13, -0.974],
        [-132.281, -1.136],
        [-133.111, -0.513],
        [-133.111, 0.569],
        [-132.52, 1.112],
        [-130.13, 1.04],
      ],
      0.042,
    )
    tip.finish()
    k.flange(boom, a * 1.455, 0, -132, 0.667, a)
    box(boom, white, a * 1.435, 0, -130.775, 0.042, 1.98, 0.265)
    cyl(deck, ink, a * 1.61, 21, 7.7, 0.69, 0.53, 'x')
  }
  const stays = sides.map((a) => link(deck, ink, 0.143, 0.143, true))
  const fall = link(deck, chrome, 0.085)
  return (s) => {
    animateCab(s)
    deck.rotation.y = s.slew
    boom.rotation.x = s.boom - (s.project.failed?.broken ? s.project.failed.angle : 0)
    drum.rotation.x = (-s.rope * 6) / 1.25
    const y = 5.5 + 132 * sin(boom.rotation.x),
      z = -2.5 - 132 * cos(boom.rotation.x)
    stays.forEach((f, i) => f([sides[i] * 1.61, 21, 7.7], [sides[i] * 1.45, y, z]))
    fall([0, 6.82, 4.1], [0, 21, 7.7])
  }
}
function tower(k, root, m) {
  const { box, cyl, bar } = k,
    c = m.paint
  const base = group(root, '76 m tied tower')
  mast(k, base, 76, 24, c)
  box(base, 0x99a3a8, 0, 0.6, 0, 9, 1.2, 9)
  for (const y of [18, 39.6, 61.2]) {
    box(base, steel, 0, y, 0, 3.64, 0.49, 3.64)
    for (const a of sides) {
      bar(base, blue, [1.46, y, 1.5 * a], [7, y, -4 + 4 * a], 0.35)
      bar(base, blue, [1.46, y, 1.5 * a], [7, y, -4 - 4 * a], 0.185)
      box(base, blue, 7, y, -4 + 4 * a, 0.45, 1.35, 0.82)
    }
  }
  const moving = group(root, 'Hydraulic climbing collar')
  const insert = group(root, 'Incoming mast · 6 m')
  const pins = sides.map((a) => group(base, a < 0 ? 'Mast pins left' : 'Mast pins right'))
  const tray = group(base, 'Retracting section rails', -1.6, 0, 0)
  mast(k, insert, 6, 2, 0xffbc21)
  for (const a of sides) {
    box(tray, ink, -4.275, 75.807, 1.35 * a, 8.75, 0.24, 0.23)
    bar(tray, steel, [0, 71, 1.35 * a], [-8.17, 75.76, 1.35 * a], 0.21)
    for (const side of sides) {
      cyl(pins[a < 0 ? 0 : 1], blue, 1.51 * a, 76, 1.51 * side, 0.25, 0.37)
      cyl(pins[a < 0 ? 0 : 1], red, 1.51 * a, 76, 1.51 * side, 0.104, 0.66, 'z')
    }
    box(moving, blue, 0, 68, 2 * a, 4.4, 0.28, 0.26)
    box(moving, blue, 0, 75.8, 2 * a, 4.4, 0.28, 0.26)

    for (const b of sides) {
      box(moving, blue, a * 2, 72, b * 2, 0.23, 8.32, 0.23)
      if (a === 1) box(moving, blue, 0, 72, b * 2, 4.14, 0.21, 0.23)
      bar(moving, blue, [a * 2, 68, b * 2], [-a * 2, 72, b * 2], 0.17)
      bar(moving, blue, [-a * 2, 72, b * 2], [a * 2, 76, b * 2], 0.17)
    }
  }
  const extendRams = climbingGear(k, base, moving, tray, pins, blue, c)
  cyl(moving, steel, 0, 76.63, 0, 2.77, 1.22)
  cyl(moving, black, 0, 77.32, 0, 2.81, 0.22)
  const top = group(moving, 'Slewing platform', 0, 80, 0)
  // Thrust ring, service access and the welded turntable frame.
  cyl(moving, chrome, 0, 77.06, 0, 2.83, 0.12)
  cyl(moving, blue, 0, 76.25, 0, 2.85, 0.19)
  for (let i = 0; i < 48; i++) {
    const a = (i * PI) / 24
    box(moving, steel, 2.783 * cos(a), 76.66, 2.783 * sin(a), 0.085, 0.46, 0.113, 0, -a)
    cyl(moving, chrome, 2.852 * cos(a), 76.27, 2.852 * sin(a), 0.044, 0.167)
  }
  box(top, steel, 0, -1.9, 0.32, 5.8, 1.25, 7.13)
  for (const side of sides) {
    box(top, c, 0, -1.84 + side * 0.66, 0.32, 6.1, 0.178, 7.45)
    box(top, c, side * 2.94, -1.84, 0.32, 0.125, 1.19, 7.22)
    box(top, c, 0, -1.84, 0.32 + side * 3.59, 5.98, 1.19, 0.127)
    for (let i = -3; i <= 3; i++) {
      box(top, c, side * 3.006, -1.84, 0.32 + i * 1.13, 0.13, 1.19, 0.113)
      box(top, steel, i * 0.86, -1.84, 0.32 + side * 3.676, 0.106, 1.14, 0.118)
      for (const y of [-2.27, -1.43]) cyl(top, chrome, i * 0.86, y, 0.32 + side * 3.75, 0.053, 0.056, 'z')
    }
    for (let i = -2; i <= 2; i++) box(top, ink, i * 0.86 + 0.44, -1.81, 0.32 + side * 3.66, 0.55, 0.39, 0.039)
    for (const x of [-2.65, 2.65]) {
      box(top, ink, x, -1.02, 0.32 + side * 3.57, 0.43, 0.28, 0.19)
      box(top, white, x, -1.02, 0.32 + side * 3.68, 0.34, 0.19, 0.048)
    }
    for (let i = -2; i <= 2; i++) box(top, ink, side * 3.013, -1.86, 0.93 + i * 1.13, 0.036, 0.33, 0.66)
  }
  k.walk(top, 2.54, -1.052, -3.4, 3.93, 1.01, 1, c)
  for (const x of [-1.94, 1.94]) {
    cyl(top, blue, x, -0.63, 1.78, 0.384, 0.97)
    cyl(top, steel, x, -0.03, 1.78, 0.296, 0.38)
    for (let j = 0; j < 5; j++) cyl(top, ink, x, -0.77 + j * 0.095, 1.78, 0.396, 0.032)
  }
  // Cab cantilever stops at the start of the glazed floor.
  box(top, steel, -2.858, -1.151, -2.18, 1.69, 0.202, 3.656)
  for (const x of [-3.47, -1.913]) {
    box(top, steel, x, -1.148, -4.423, 0.138, 0.183, 1.314)
    bar(top, c, [x, -1.23, -4.96], [-2.941, -2.34, -3.187], 0.092)
  }
  for (let i = 0; i < 4; i++) box(top, chrome, -4.262, -1.23 - i * 0.265, -1.27, 0.068, 0.073, 0.74)
  for (const z of [-1.63, -0.91]) box(top, steel, -4.244, -1.68, z, 0.063, 1.19, 0.068)
  // Guarded landing with a clear step-off behind the floor-view cab.
  k.walk(top, -3.613, -1.043, -2.13, 3.918, 1.168, -1, c)
  for (const z of [-2.04, -0.42, 1.634, 3.797]) {
    k.tube(top, steel, [-2.929, -2.328, z], [-4.063, -1.162, z], 0.112)
    k.box(top, blue, -4.164, -1.139, z, 0.109, 0.224, 0.391)
    for (const off of [-0.112, 0.112]) k.nut(top, -4.221, -1.139, z + off, 'x', -1, 0.067)
  }
  for (const z of [-3.807, -3.19, -2.573]) {
    box(top, blue, -3.722, -1.148, z, 0.069, 0.209, 0.421)
    for (const off of [-0.131, 0.131]) k.nut(top, -3.764, -1.148, z + off, 'x', -1, 0.065)
  }
  for (const side of sides) {
    const x = side < 0 ? -4.154 : 3.011
    for (const y of [-0.51, 0.047]) k.tube(top, c, [x, y, 3.918], [side * 2.568, y, 3.918], 0.05)
    k.tube(top, c, [side * 2.568, -1.02, 3.918], [side * 2.568, 0.047, 3.918], 0.05)
  }
  const animateCab = craneCab(k, top, c, false)
  const jib = group(top, 'Working jib', 0, 1.52, 0)
  lattice(k, jib, 65, 2.26, 2.76, 26, c, true)
  const rear = group(top, 'Counter-jib', 0, 0.17, 0)
  rear.rotation.y = PI
  lattice(k, rear, 19.64, 3.15, 1.17, 8, c)
  for (const a of sides) {
    k.walk(top, 2.12 * a, 0.825, 2.46, 14.01, 1, a, c)
    for (const b of sides) k.tube(top, c, [a * 1.51, -1, 2.29 * b], [a * 0.54, 13, 0.4], 0.298)
    for (const z of [17.8, -23, -57])
      k.tube(top, ink, [a * 0.54, 13, 0.4], [a * 1.1, z > 0 ? 2.39 : 2.9, z], 0.089)
  }
  towerHead(k, top, c)
  box(top, c, 0, 13, 0.36, 1.48, 0.63, 1.7)
  cyl(top, red, 0, 13.6, 0, 0.22, 0.43)
  const drum = winch(k, top, 0, 2.214, 9.78, 1.08, 2.45)
  const trolley = group(top, 'Twin rail trolley')
  const rollTrolley = reevingCar(k, top, trolley, c)
  return (s) => {
    const p = s.project
    animateCab(s)
    moving.position.y = climbLift(p)
    insert.position.set(-sectionTravel * (1 - insertFraction(p)), 76.02, 0)
    tray.scale.x = 1 - 0.88 * p.rails
    pins.forEach((g, i) => {
      g.visible = p.stage >= 3
      g.position.y = 0.48 * (1 - p.pins[i])
    })
    extendRams(moving.position.y)
    top.rotation.y = s.slew
    trolley.position.z = -s.extension
    rollTrolley(s)
    drum.rotation.x = (-s.rope * 4) / 1.08
  }
}
export function giantCrane(m) {
  const root = group(null, m.name),
    k = fabrication(kit())
  const chassis = group(root, 'Track support and superstructure')
  const axis = new T.Vector3(),
    edge = new T.Vector3()
  const update = m.project === 'wind' ? crawler(k, chassis, m) : tower(k, chassis, m)
  const block = group(root, 'Reeved hook block')
  const wind = m.project === 'wind',
    w = wind ? 1.46 : 0.95
  const ropes = Array.from({ length: m.hoist.falls }, () => k.link(root, ink, wind ? 0.057 : 0.043))
  const swivel = blockAndHook(k, block, w)
  k.finish()
  return {
    root,
    update(s) {
      update(s)
      const co = cos(s.slew),
        si = sin(s.slew),
        p = s.project
      const d = p.failed
      if (d?.topple) {
        axis.set(d.tipAxis.x, 0, d.tipAxis.z)
        chassis.quaternion.setFromAxisAngle(axis, d.angle)
        edge.set(-7.1 * si, 0.12, -7.1 * co)
        chassis.position.copy(edge).applyQuaternion(chassis.quaternion).negate().add(edge)
      } else {
        chassis.position.set(0, 0, 0)
        chassis.quaternion.identity()
      }
      block.position.set(s.hook.x, s.hook.y, s.hook.z)
      block.rotation.y = s.slew
      swivel.rotation.y = p.yaw - s.slew
      ropes.forEach((f, i) => {
        const x = (i / (ropes.length - 1) - 0.5) * w
        f(
          [s.head.x + x * co, s.head.y, s.head.z - x * si],
          [s.hook.x + 0.67 * x * co, s.hook.y + 1.53, s.hook.z - 0.67 * x * si],
        )
      })
    },
  }
}
