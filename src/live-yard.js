import * as T from 'three'
import { assembly, steel, bright, black, white, red, gold, charcoal, sides } from './heavy-parts.js'
import { lifts } from './lifts.js'
import { buildTruck } from './lift-trucks.js'
import { Session } from './sim.js'
import { finishRig } from './finish.js'

import { mixer } from './mixer-rig.js'
const orange = 0xf35e19
function driver(root, eye) {
  const [x, y, z] = eye
  const { round, drum, line, finish } = assembly(root)
  round(root, 0xf8741d, x, y - 0.363, z + 0.032, 0.389, 0.462, 0.232, 0.089)
  for (const side of sides) {
    line(
      root,
      0xedebc1,
      [x + side * 0.114, y - 0.184, z - 0.092],
      [x + side * 0.114, y - 0.567, z - 0.092],
      0.049,
      0.011,
    )
    line(
      root,
      0x324052,
      [x + side * 0.196, y - 0.211, z + 0.029],
      [x + side * 0.238, y - 0.496, z - 0.112],
      0.057,
    )
    line(
      root,
      0xf6791e,
      [x + side * 0.238, y - 0.496, z - 0.112],
      [x + side * 0.161, y - 0.384, z - 0.337],
      0.051,
    )
    round(root, 0x253039, x + side * 0.161, y - 0.388, z - 0.362, 0.092, 0.092, 0.11, 0.024)
  }
  round(root, 0x976043, x, y - 0.022, z, 0.182, 0.251, 0.21, 0.073)
  round(root, 0x19252b, x, y, z - 0.087, 0.197, 0.071, 0.05, 0.022)
  drum(root, gold, x, y + 0.086, z - 0.027, 0.139, 0.033)
  round(root, gold, x, y + 0.127, z, 0.231, 0.118, 0.257, 0.057)
  finish()
}
function traffic(s, parent, g, blob) {
  const a = s.traffic,
    m = s.m
  const rig = m.heel ? finishRig(lifts[1], buildTruck(lifts[1])) : mixer()
  const unit = m.heel
    ? new Session(lifts[1], s.world)
    : { yaw: 0, steer: 0, lift: 0, tilt: 0, loaded: false, fill: 0, braking: false }
  driver(rig.root, m.heel ? lifts[1].cab : rig.root.userData.unit.cab)
  rig.root.rotation.y = -Math.PI / 2
  rig.root.name = 'Cross traffic'
  parent.add(rig.root)
  const shade = blob(parent, m.heel ? 2.3 : 8.3, m.heel ? 1.12 : 2.49, 0.61)
  const { box, drum, round, decal, joint } = g
  const cut = a.z + 3.19,
    w = m.heel ? 8.4 : 11
  for (const i of sides) {
    const x = (w / 2 - 0.42) * i
    drum(parent, black, x, 0.069, cut, 0.268, 0.133)
    drum(parent, steel, x, 1.03, cut, 0.054, 2.03)
    round(parent, charcoal, x, 1.965, cut, 0.486, 1.24, 0.286, 0.057)
    for (let n = 0; n < 3; n++) {
      const y = 2.345 - 0.377 * n
      drum(parent, black, x, y, cut + 0.153, 0.177, 0.089, [Math.PI / 2, 0, 0])
      const bright = joint(parent, 'Signal lamp', x, y, cut + 0.215)
      drum(bright, [0xf23f2a, gold, 0x3bd875][n], 0, 0, 0, 0.148, 0.049, [Math.PI / 2, 0, 0])
      const dot = new T.Mesh(
        new T.CircleGeometry(0.137, 20),
        new T.MeshBasicMaterial({ color: [0xff3522, 0xffb10b, 0x57f992][n], toneMapped: false }),
      )
      dot.position.z = 0.027
      bright.add(dot)
      g.anim.push(() => {
        bright.visible = (a.ok ? 2 : a.clear ? 1 : 0) === n
      })
    }
    box(parent, white, x, 0.986, cut, 0.984, 0.342, 0.059)
    decal(parent, 'STOP', x, 0.986, cut + 0.032, 0.955, 0.315, 0, '#fff', '#b22e21')
  }
  box(parent, white, 0, 0.009, cut, w, 0.01, 0.185)
  for (let j = -5; j <= 5; j++) box(parent, white, (j * w) / 11, 0.009, a.z, w / 19, 0.01, 2.53)
  return () => {
    unit.travel = a.travel
    unit.speed = a.speed
    unit.lights = true
    unit.time = s.time
    unit.height = 0.175
    const pose = s.crash?.other
    rig.root.position.set(a.x, pose?.y || 0, a.z)
    if (pose) rig.root.quaternion.copy(pose.q)
    else rig.root.rotation.set(0, -Math.PI / 2, 0)
    shade.position.x = a.x
    shade.position.z = a.z
    rig.update(unit, 1 / 60)
  }
}

function windIndicator(parent, g, s) {
  const x = -12.6,
    z = -14.3
  g.drum(parent, steel, x, 2.56, z, 0.058, 5.12)
  g.drum(parent, charcoal, x, 0.114, z, 0.391, 0.228)
  const sock = g.joint(parent, 'Pivoting windsock', x, 5.08, z)
  for (let i = 0; i < 10; i++)
    g.drum(sock, i % 2 ? white : orange, 0, -0.1 - i * 0.196, 0, 0.292 - i * 0.018, 0.2)
  return () => {
    const { x, z } = s.wind
    sock.rotation.set(
      0,
      Math.atan2(-z, x),
      Math.min(1.484, Math.hypot(x, z) * 0.24) + 0.024 * Math.sin(s.time * 4),
      'YXZ',
    )
  }
}
function target(parent, g, s) {
  const { x, z } = s.goal
  if (s.deck && s.place !== 'erection') {
    for (const i of sides) {
      for (const k of sides) g.box(parent, charcoal, x + i * 1.842, 0.334, z + k * 1.655, 0.234, 0.647, 0.234)
      for (const j of [-1, 0, 1]) g.box(parent, gold, x + j * 1.87, 0.577, z, 0.153, 0.358, 3.663)
      g.box(parent, gold, x, 0.5, z + i * 1.742, 4.063, 0.351, 0.165)
      g.bars(parent, x, 0.5, z + i * 1.846, 4.01, 0.246, 19)
    }
    g.box(parent, 0x58636a, x, 0.784, z, 4.07, 0.152, 3.71)
    for (let i = -10; i <= 10; i++) g.box(parent, 0x657078, x + i * 0.19, 0.861, z, 0.171, 0.002, 3.68)
  }
  if (s.hopper) {
    g.box(parent, 0x3a4248, x, 0.05, z, 3.58, 0.084, 3.58)
    for (const k of sides) {
      g.box(parent, 0x246883, x + k * 1.733, 0.409, z, 0.076, 0.72, 3.541)
      g.box(parent, 0x246883, x, 0.409, z + k * 1.733, 3.541, 0.72, 0.076)
      g.box(parent, gold, x + k * 1.735, 0.787, z, 0.105, 0.064, 3.574)
      g.box(parent, gold, x, 0.787, z + k * 1.735, 3.574, 0.064, 0.105)
      for (let j = -2; j <= 2; j++) {
        g.box(parent, steel, x + 1.8 * k, 0.41, z + 0.738 * j, 0.068, 0.81, 0.101)
        g.box(parent, steel, x + 0.738 * j, 0.41, z + 1.8 * k, 0.101, 0.81, 0.068)
      }
      g.decal(parent, 'B   /   FILL', x, 0.398, z + k * 1.864, 1.343, 0.311, k < 0 ? Math.PI : 0)
    }
  }
}
export function liveYard(parent, s, blob) {
  const g = assembly(parent)
  const road = s.traffic ? traffic(s, parent, g, blob) : null
  const sock =
    s.job?.park || s.m.heel || s.place === 'port' || s.m.access ? null : windIndicator(parent, g, s)
  target(parent, g, s)
  if (s.testBlock) {
    const { x, z, w, d, h } = s.testBlock
    for (let layer = 0; layer < Math.round(h / 1.12); layer++) {
      const y = layer * 1.12 + 0.56
      g.round(parent, 0x795033, x, y, z, w, 1.09, d, 0.029)
      for (const sign of sides) {
        for (let i = 0; i < 8; i++) {
          g.box(
            parent,
            i % 2 ? 0xbd8d52 : 0xcb995c,
            x + (sign * w) / 2,
            y,
            z + ((i - 3.5) * d) / 8,
            0.036,
            0.959,
            d / 8 - 0.009,
          )
          g.box(
            parent,
            i % 2 ? 0xd9af71 : 0xd4a462,
            x + ((i - 3.5) * w) / 8,
            y,
            z + (sign * d) / 2,
            w / 8 - 0.008,
            0.959,
            0.036,
          )
        }
        for (const t of sides) {
          g.box(parent, black, x + t * 0.555, y, z + sign * (d / 2 + 0.027), 0.058, 1.093, 0.024)
          g.box(parent, black, x + sign * (w / 2 + 0.029), y, z + t * 0.486, 0.026, 1.093, 0.061)
        }
        g.decal(
          parent,
          'CAUTION',
          x,
          y + 0.138,
          z + sign * (d / 2 + 0.023),
          0.788,
          0.199,
          sign < 0 ? Math.PI : 0,
          '#181b20',
          '#ffbd27',
        )
      }
      for (const t of sides) g.box(parent, black, x + t * 0.555, y + 0.55, z, 0.058, 0.018, d)
    }
  }
  for (const { z, width: w, depth: d } of s.strips) {
    g.box(parent, 0x484e52, 0, 0.002, z, w, 0.005, d)
    for (let i = 0; i < w * 8; i++)
      g.box(parent, steel, (i + 0.5) / 8 - w / 2, 0.006, z, 0.083, 0.004, d - 0.069)
    for (const k of sides) g.box(parent, 0x78808a, 0, 0.006, z + k * (d / 2 - 0.026), w, 0.007, 0.038)
  }
  for (const a of s.cones) {
    const p = g.joint(parent, 'Lane cone', a.x, 0, a.z)
    g.round(p, black, 0, 0.036, 0, 0.41, 0.065, 0.41, 0.027)
    for (let j = 0; j < 7; j++)
      g.drum(p, j === 3 || j === 5 ? white : orange, 0, 0.104 + j * 0.084, 0, 0.163 - j * 0.02, 0.086)
    g.drum(p, black, 0, 0.654, 0, 0.03, 0.003)
    g.anim.push(() => {
      p.position.set(a.x, Math.sin(a.tilt) * 0.196, a.z)
      p.rotation.set(a.tilt, a.yaw, 0, 'YXZ')
    })
  }
  const update = g.finish()
  return () => {
    road?.()
    sock?.()
    update(s)
  }
}
