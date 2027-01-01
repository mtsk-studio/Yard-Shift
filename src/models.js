import { giantCrane } from './project-cranes.js'
import { createLift } from './lifts.js'
import { createHeavy } from './heavy.js'
import { accessRig } from './access-model.js'
import { specialLift, specialCrane } from './special-models.js'
import { surfaceFinish } from './finish.js'
import { equipment } from './equipment.js'
const build = (m) =>
  m.access
    ? accessRig(m)
    : m.variant
      ? specialLift(m)
      : m.rig
        ? specialCrane(m)
        : m.heel
          ? createLift(m)
          : createHeavy(m)

export const modelFor = async (m) => {
  if (m.project) return giantCrane(m)
  const r = equipment(m, await build(m))
  return m.access || m.variant || ['bridge', 'tandem'].includes(m.rig) ? surfaceFinish(m, r) : r
}
