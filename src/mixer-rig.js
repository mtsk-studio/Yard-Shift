import * as T from 'three'
import { assembly, steel, bright, black, white, red, gold, charcoal, sides } from './heavy-parts.js'
import { finishRig } from './finish.js'
import { chutePose } from './mix.js'
const orange = 0xf35e19
// Shared geometry for passing traffic and the operable eight-wheel mixer.
export function mixer(spec) {
  const root = new T.Group()
  const m = spec || {
    id: 'mixer',
    name: 'Transit 8×4',
    kind: 'tipper',
    paint: 0xececdf,
    cab: [-0.54, 2.53, -3.15],
    wheelbase: 4.7,
  }
  root.userData.unit = m
  const { box, round, drum, axle, line, joint, wheel, cab, ladder, bars, decal, vents, anim, finish } =
    assembly(root)
  const p = root
  box(p, black, 0, 0.87, 0, 1.52, 0.42, 8.61)
  cab(p, [0, 2.53, -3.15], 2.4, 1.95, 1.92, white)
  round(p, white, 0, 1.15, -3.21, 2.43, 0.92, 1.94, 0.082)
  round(p, black, 0, 0.686, -4.112, 2.49, 0.423, 0.391, 0.043)
  box(p, black, 0, 1.248, -4.185, 1.59, 0.714, 0.066)
  for (let i = 0; i < 7; i++) box(p, steel, 0, 0.931 + 0.103 * i, -4.225, 1.46, 0.036, 0.026)
  decal(p, 'YM • 084', 0, 0.692, -4.326, 0.582, 0.142, Math.PI)
  for (const i of sides) {
    box(p, bright, i * 1.01, 0.721, -4.32, 0.325, 0.138, 0.031, [], 4)
    box(p, orange, i * 1.01, 0.984, -4.199, 0.322, 0.081, 0.029)
    round(p, steel, i * 0.927, 0.765, -0.682, 0.496, 0.706, 1.18, 0.089)
    box(p, black, i * 0.92, 1.103, -0.65, 0.53, 0.025, 0.187)
    round(p, black, i * 0.952, 1.107, 2.24, 0.671, 0.118, 2.62, 0.036)
    box(p, orange, i * 0.87, 1.195, 0.47, 0.201, 0.195, 5.86)
    for (const z of [-3.05, -1.78, 1.61, 2.96]) {
      wheel(p, i * 1.004, z, 0.549, 0.392, steel, z < 0 ? (z < -2 ? 1 : 0.79) : false, true, false)
      if (z > 0) wheel(p, i * 0.613, z, 0.549, 0.37, steel, false, true, false)
      axle(p, black, 0, 0.554, z, 0.127, 1.88)
    }
    for (let j = 0; j < 2; j++) box(p, steel, i * 1.174, 0.491 + 0.148 * j, -3.86, 0.192, 0.048, 0.52)
    for (const z of [-1.66, 2.77])
      line(p, orange, [i * 0.73, 1.24, z + 0.22], [i * 0.39, z < 0 ? 2.17 : 2.52, z], 0.157, 0.23)
    line(p, bright, [i * 1.137, 1.34, 2.98], [i * 1.137, 3.74, 2.98], 0.025)
    line(p, bright, [i * 1.137, 3.74, 2.98], [i * 0.59, 3.74, 3.62], 0.025)
    vents(p, i, 1.224, 1.44, -3.91, 0.294, 0.32, 4)
    decal(p, 'CIVIL   /   08', i * 1.226, 1.375, -3, 0.891, 0.224, (i * Math.PI) / 2)
  }
  round(p, orange, 0, 2.095, -1.806, 1.286, 1.53, 0.536, 0.086)
  const cradle = joint(p, 'Inclined mixing drum', 0, 2.65, 0.598)
  cradle.rotation.x = -0.168
  const rotor = joint(cradle, 'Drum rotor')
  const section = [
    [0.57, -2.159],
    [0.89, -1.868],
    [1.164, -1.141],
    [1.164, 0.564],
    [1.03, 1.097],
    [0.616, 2.041],
    [0.544, 2.22],
  ]
  const path = section.map(([r, z]) => new T.Vector2(r, z))
  const geom = new T.LatheGeometry(path, 42)
  geom.rotateX(Math.PI / 2)
  const barrel = new T.Mesh(
    geom,
    new T.MeshStandardMaterial({ color: 0xe8e8dc, side: T.DoubleSide, roughness: 0.48, metalness: 0.23 }),
  )
  rotor.add(barrel)
  barrel.castShadow = barrel.receiveShadow = true
  for (let j = 1; j < 6; j++) {
    const [r, z] = section[j]
    drum(rotor, j === 1 || j === 5 ? steel : orange, 0, 0, z, r + 0.019, 0.097, [Math.PI / 2, 0, 0], 0, 36)
  }
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 38; j++) {
      const a = (i * Math.PI) / 2 + j * 0.0278
      box(rotor, orange, 1.159 * Math.sin(a), 1.159 * Math.cos(a), -1.05 + 0.042 * j, 0.429, 0.023, 0.049, [
        0,
        0,
        -a,
      ])
    }
  ladder(p, 1.047, 0.507, 3.618, 2.846, 0.358)
  box(p, steel, 0, 2.85, 3.359, 2.396, 0.101, 0.847)
  round(p, orange, 0, 3.41, 3.308, 1.33, 0.65, 0.711, 0.061)
  installChute(p, { box, round, line, drum, joint, bars, anim, decal })
  box(p, black, 0, 0.78, 3.75, 2.44, 0.39, 0.32)
  bars(p, 0, 0.822, 3.938, 2.275, 0.197)
  anim.push((s) => {
    rotor.rotation.z = s.drumAngle ?? s.time * 0.677
  })
  return finishRig(m, { root, update: finish() })
}

function installChute(p, { box, round, line, drum, joint, bars, anim, decal }) {
  const steelBlue = 0x485660
  const metal = 0xb1b5b0
  // Fixed collection hopper, twin trunnions, water reservoir and access station.
  for (const side of sides) {
    const x = side * 0.49
    line(p, orange, [x, 1.06, 3.54], [x, 2.91, 3.74], 0.097)
    line(p, bright, [side * 0.94, 2.82, 3.63], [side * 0.94, 3.76, 3.63], 0.026)
    line(p, bright, [side * 0.94, 3.76, 3.63], [side * 0.45, 3.76, 3.63], 0.028)
    box(p, steelBlue, x * 0.89, 3.052, 3.64, 0.085, 0.673, 0.691, [-0.18, 0, 0])
    box(p, black, side * 0.91, 1.04, 3.918, 0.43, 0.286, 0.13)
    for (let i = 0; i < 3; i++)
      box(p, [red, orange, white][i], side * (0.77 + i * 0.14), 1.055, 3.993, 0.122, 0.182, 0.051)
    for (const z of [-3.05, -1.78, 1.61, 2.96]) {
      const d = joint(p, 'Fasteners', 1.205 * side, 0.549, z)
      for (let j = 0; j < 10; j++) {
        const a = (2 * Math.PI * j) / 10
        drum(d, metal, 0, 0.184 * Math.cos(a), 0.184 * Math.sin(a), 0.02, 0.033, [0, 0, Math.PI / 2], 0, 6)
      }
    }
    for (let i = 0; i < 7; i++) box(p, metal, side * 1.183, 1.354, 1.3 + 0.37 * i, 0.07, 0.084, 0.26)
  }
  drum(p, steelBlue, 0, 2.41, -1.602, 0.34, 2.27, [0, 0, Math.PI / 2])
  for (let i = 0; i < 4; i++) drum(p, bright, -0.94 + 0.62 * i, 2.41, -1.6, 0.357, 0.055, [0, 0, Math.PI / 2])
  round(p, white, 0.91, 1.54, 3.69, 0.48, 0.725, 0.46, 0.045)
  for (let i = 0; i < 3; i++)
    drum(p, [red, gold, black][i], 0.77 + i * 0.14, 1.61, 3.943, 0.042, 0.08, [Math.PI / 2, 0, 0])
  decal(p, 'MX 8', -0.819, 1.45, 3.795, 0.48, 0.21)
  box(p, orange, -0.8, 1.45, 3.723, 0.57, 0.32, 0.126)
  line(p, steelBlue, [0, 3.27, 3.34], [0, 2.726, 3.87], 0.312, 0.193)
  const base = joint(p, 'Chute pivot', 0, 2.46, 4.02)
  drum(base, orange, 0, -0.13, 0, 0.38, 0.13)
  const hinge = joint(base, 'Chute knuckle')
  const end = joint(hinge, 'Discharge lip')
  for (let i = 0; i < 3; i++) {
    const seg = joint(hinge, 'Telescoping trough ' + i)
    const w = 0.548 - i * 0.095
    box(seg, i === 0 ? orange : metal, 0, -0.034, 0.52, w, 0.022, 1.04)
    for (const side of sides) {
      box(seg, i === 0 ? orange : steel, side * w * 0.5, 0.098, 0.52, 0.019, 0.204, 1.04, [
        0,
        0,
        -side * 0.33,
      ])
      box(seg, bright, side * w * 0.564, 0.199, 0.52, 0.028, 0.029, 1.04)
    }
    anim.push((s) => {
      seg.position.y = i * 0.026
      seg.position.z = (i * (chutePose(s).span - 1.04)) / 2
    })
  }
  for (const i of sides) drum(hinge, metal, 0.333 * i, 0, 0, 0.082, 0.092, [0, 0, Math.PI / 2])
  box(end, black, 0, -0.056, 0, 0.46, 0.054, 0.07)
  const mix = new T.MeshStandardMaterial({ color: 0x857d6f, roughness: 0.69 })
  const flow = new T.Mesh(new T.BoxGeometry(0.33, 0.105, 1), mix)
  hinge.add(flow)
  anim.push((s) => {
    const pose = chutePose(s)
    base.rotation.y = pose.yaw
    hinge.rotation.x = pose.angle
    end.position.z = pose.span
    flow.visible = !!s.spill
    flow.position.set(0, 0.063, pose.span / 2)
    flow.scale.z = pose.span
  })
}
