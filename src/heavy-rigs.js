export { buildCrane } from './heavy-cranes.js'
import { assembly, sides, steel } from './heavy-parts.js'
import { attachment } from './heavy-kinematics.js'
import { finalDrive, chainCase, enclosure } from './plant-detail-finish.js'
import { hardware } from './plant-detail.js'
import { tipper } from './plant-detail-tippers.js'
import { loader, excavator } from './plant-detail-dig.js'
import { grader, compactor } from './plant-detail-grade.js'

// Axle centres are in the local frame of each half of an articulated truck.
// The working linkage and the dig/unload sensors read one kinematic solution.
const chassis = {
  granite: [0.516, 0.358, [-2.44, 1.23, 2.56]],
  terra: [0.79, 0.68, [-2.83, 1.53, 3.35]],
  quarry: [0.96, 0.694, [-2.72, 2.19]],
  forge: [0.79, 0.61, [-1.65, 1.5]],
  lynx: [0.38, 0.32, [-0.72, 0.55]],
  cobalt: [0.52, 0.461, [-1.4, 1.4]],
  stride: [0.72, 0.61, [1.7]],
}
const belts = {
  ridge: [1.06, 4.1, 0.625, 1.01],
  strata: [1.14, 4.36, 0.69, 1.01],
  bobtail: [0.783, 2.23, 0.353, 0.64],
}
export function buildTruck(m, root) {
  const g = hardware(assembly(root), m),
    art = m.drive === 'articulated'
  const front = art ? g.joint(root, 'Articulated front frame') : root
  const state = attachment(m, {})
  const addCab = g.cab
  g.cab = (...args) => {
    addCab(...args)
    enclosure(g, m, ...args)
  }
  g.anim.push((s) => {
    Object.assign(state, attachment(m, s))
    if (art) front.rotation.y = state.yaw ?? (s.steer || 0) * 0.76
  })
  if (belts[m.id]) {
    const [x, l, w, h] = belts[m.id]
    for (const i of sides) {
      g.track(root, i * x, l, w, h)
      chainCase(
        g,
        m,
        root,
        root.children.findLast((o) => o.name === 'Track shoes'),
        i,
        i * x,
        l,
        w,
        h,
      )
    }
  } else {
    const [r, w, positions] = chassis[m.id]
    for (const z of positions) {
      const p = z < 0 ? front : root
      g.axleSet(p, z, r, m.width)
      for (const i of sides) {
        const x = i * (m.width * 0.483 - w * 0.5)
        const road = m.id === 'granite',
          mine = m.id === 'quarry'
        g.wheel(p, x, z, r, w, road ? steel : m.paint, z < 0 && m.drive === 'front', true, !road)
        finalDrive(g, p.children.at(-1)?.getObjectByName('Wheel'), m, i, r, w)
        if (z > 0 && (road || mine)) g.wheel(p, x - i * (w + 0.048), z, r, w, steel, false, true, !road)
        if (
          m.id === 'cobalt' ||
          (m.id === 'terra' && z < 0) ||
          m.id === 'stride' ||
          road ||
          (mine && z < 0) ||
          m.id === 'forge'
        )
          g.fender(
            p,
            x,
            z,
            r,
            w + 0.052,
            road || m.id === 'forge' ? 0x343941 : m.paint,
            z > 0 && z === positions.at(-1),
          )
      }
    }
  }
  const builders = { tipper, loader, excavator, roller: compactor, dozer: grader }
  builders[m.kind](g, m, root, front, state)
  const update = g.finish()
  update({ lift: 0, curl: 0, steer: 0, travel: 0, time: 0, slew: 0 })
  return update
}
