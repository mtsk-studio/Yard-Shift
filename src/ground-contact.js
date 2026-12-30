import { Matrix4 } from 'three'
// Project the rig's actual vertices on the fall plane when wheel lift starts.
// Retain only the bottom and outside support per 1 cm interval, then reuse
// that profile for the fall and replay. An instanced tread counts individually.
const profiles = new WeakMap()
const { sin, cos, max, min, round } = Math
export function seatRig(unit, s) {
  if (!(s.tipAngle > 0) || s.m.rig === 'float') return 0
  const [x, z] = s.tipDir
  const pose = [
    x,
    z,
    s.height,
    s.reach,
    s.tilt,
    s.lift,
    s.slew,
    s.extension,
    s.elbow,
    s.curl,
    s.stick,
    s.joint,
    s.leg,
    s.jack,
    s.sideShift,
    s.forkSpacing,
    s.pivotDistance,
    s.steer,
    s.chuteYaw,
    s.boom,
  ]
    .map((a) => round((a || 0) * 160))
    .join('/')
  let data = profiles.get(unit)
  if (!data || data.pose !== pose) {
    const hull = new Map(),
      inv = new Matrix4(),
      part = new Matrix4(),
      m = new Matrix4(),
      extra = new Matrix4()
    unit.updateMatrixWorld(true)
    inv.copy(unit.matrixWorld).invert()
    unit.traverseVisible((o) => {
      if (!o.isMesh) return
      const v = o.geometry.attributes.position
      part.multiplyMatrices(inv, o.matrixWorld)
      for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) {
        if (o.isInstancedMesh) {
          o.getMatrixAt(i, extra)
          m.multiplyMatrices(part, extra)
        } else m.copy(part)
        const e = m.elements
        const u = x * e[0] + z * e[2],
          v1 = x * e[4] + z * e[6],
          w = x * e[8] + z * e[10],
          origin = x * e[12] + z * e[14]
        for (let j = 0; j < v.count; j++) {
          const px = v.getX(j),
            py = v.getY(j),
            pz = v.getZ(j)
          const d = u * px + v1 * py + w * pz + origin
          const h = e[1] * px + e[5] * py + e[9] * pz + e[13]
          const k = round(d * 100)
          let p = hull.get(k)
          if (!p) hull.set(k, { d, h, top: h })
          else {
            p.h = min(h, p.h)
            p.top = max(h, p.top)
            p.d = max(d, p.d)
          }
        }
      }
    })
    data = { pose, points: [...hull.values()] }
    profiles.set(unit, data)
  }
  const c = cos(s.tipAngle),
    a = sin(s.tipAngle)
  let rise = 0
  for (const { d, h, top } of data.points) rise = max(rise, (d - s.pivotDistance) * a - (c < 0 ? top : h) * c)
  unit.position.y += rise
  return rise
}
