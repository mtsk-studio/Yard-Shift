import { Matrix4 } from 'three'

// Only the lowest vertex can lift the chassis. Reject whole parts with the
// support point of their local box, then project candidates onto world Y.
// Geometry bounds are prepared at load time and reused across moving poses.
const instance = new Matrix4(),
  world = new Matrix4()
const previous = new WeakMap()
export function prepareGround(unit) {
  unit.traverse((o) => {
    if (o.isMesh && !o.geometry.boundingBox) o.geometry.computeBoundingBox()
  })
}
export function seatRig(unit, s) {
  if (!(s.tipAngle > 0) || s.m.rig === 'float') return 0
  const cache = previous.get(unit)
  if (
    s.event &&
    s.m.heel &&
    cache?.session === s &&
    cache.locked &&
    cache.angle === s.tipAngle &&
    cache.height === s.height &&
    cache.travel === s.travel
  ) {
    unit.position.y -= cache.floor
    return -cache.floor
  }
  // Start with the last supporting vertex. The next pose usually rests on
  // the same tyre or canopy, so almost every box can be rejected immediately.
  let floor = Infinity,
    part = null,
    index = 0,
    copy = 0
  unit.updateMatrixWorld(true)
  if (cache?.part && cache.session === s && cache.part.visible) {
    const o = cache.part
    const v = o.geometry.attributes.position,
      k = cache.index
    if (k < v.count && (!o.isInstancedMesh || cache.copy < o.count)) {
      if (o.isInstancedMesh) {
        o.getMatrixAt(cache.copy, instance)
        world.multiplyMatrices(o.matrixWorld, instance)
      } else world.copy(o.matrixWorld)
      const e = world.elements
      floor = e[1] * v.getX(k) + e[5] * v.getY(k) + e[9] * v.getZ(k) + e[13]
      part = o
      index = k
      copy = cache.copy
    }
  }
  unit.traverseVisible((o) => {
    if (!o.isMesh) return
    const g = o.geometry,
      p = g.attributes.position
    if (!p) return
    if (!g.boundingBox) g.computeBoundingBox()
    const { min, max } = g.boundingBox
    const count = o.isInstancedMesh ? o.count : 1
    for (let i = 0; i < count; i++) {
      let e = o.matrixWorld.elements
      if (o.isInstancedMesh) {
        o.getMatrixAt(i, instance)
        e = world.multiplyMatrices(o.matrixWorld, instance).elements
      }
      const a = e[1],
        b = e[5],
        c = e[9],
        d = e[13]
      const bound =
        d + a * (a < 0 ? max.x : min.x) + b * (b < 0 ? max.y : min.y) + c * (c < 0 ? max.z : min.z)
      if (bound >= floor - 0.00001) continue
      const prior = floor
      if (p.itemSize === 3 && !p.isInterleavedBufferAttribute && !p.normalized) {
        const v = p.array
        for (let j = 0; j < v.length; j += 3) {
          const h = a * v[j] + b * v[j + 1] + c * v[j + 2] + d
          if (h < floor) {
            floor = h
            index = j / 3
          }
        }
      } else
        for (let j = 0; j < p.count; j++) {
          const h = a * p.getX(j) + b * p.getY(j) + c * p.getZ(j) + d
          if (h < floor) {
            floor = h
            index = j
          }
        }
      if (floor < prior) {
        part = o
        copy = i
      }
    }
  })
  if (!Number.isFinite(floor)) return 0
  previous.set(unit, {
    part,
    index,
    copy,
    session: s,
    angle: s.tipAngle,
    height: s.height,
    travel: s.travel,
    locked: !!s.event,
    floor,
  })
  unit.position.y -= floor
  return -floor
}
