import * as T from 'three'
import { ink } from './kit.js'

// One draw call for all reeved falls. A loaded line is straight. For slack
// line, solve the bow in the wind plane against the available extra length.
export function hoistLines(parent, count, width, diameter) {
  const sections = 12
  const lines = new T.InstancedMesh(
    new T.CylinderGeometry(diameter / 2, diameter / 2, 1, 8, 1, true),
    new T.MeshStandardMaterial({ color: ink, roughness: 0.62, metalness: 0.25 }),
    count * sections,
  )
  lines.name = 'Hoist falls'
  lines.frustumCulled = false
  lines.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(lines)
  const from = new T.Vector3(),
    to = new T.Vector3(),
    dir = new T.Vector3()
  const mid = new T.Vector3(),
    prev = new T.Vector3(),
    breeze = new T.Vector3()
  const up = new T.Vector3(0, 1, 0),
    node = new T.Object3D()
  return (s) => {
    const h = s.head,
      b = s.hook,
      c = Math.cos(s.slew),
      a = Math.sin(s.slew)
    const length = dir.set(b.x - h.x, b.y - h.y + 1.53, b.z - h.z).length()
    const extra = Math.max(0, s.project.ropeSlack || 0)
    const n = extra > 0.002 ? sections : 1
    let bow = 0,
      index = 0
    if (n > 1) {
      dir.normalize()
      breeze.set(s.wind.x, -0.5, s.wind.z)
      breeze.addScaledVector(dir, -breeze.dot(dir)).normalize()
      let lo = 0,
        hi = Math.min(Math.sqrt(extra * (length + extra)), length * 0.36)
      for (let i = 0; i < 10; i++) {
        let arc = 0
        const sag = (lo + hi) / 2
        for (let j = 0; j < n; j++) arc += Math.hypot(length, 4 * sag * (1 - (2 * j + 1) / n)) / n
        if (arc > length + extra) hi = sag
        else lo = sag
      }
      bow = (lo + hi) / 2
    }
    for (let i = 0; i < count; i++) {
      const x = (i / (count - 1) - 0.5) * width
      from.set(h.x + x * c, h.y, h.z - x * a)
      to.set(b.x + 0.67 * x * c, b.y + 1.53, b.z - 0.67 * x * a)
      prev.copy(from)
      for (let j = 1; j <= n; j++) {
        const t = j / n
        mid.lerpVectors(from, to, t).addScaledVector(breeze, 4 * t * (1 - t) * bow)
        node.position.lerpVectors(prev, mid, 0.5)
        node.scale.y = Math.max(0.001, dir.subVectors(mid, prev).length())
        node.quaternion.setFromUnitVectors(up, dir.normalize())
        node.updateMatrix()
        lines.setMatrixAt(index++, node.matrix)
        prev.copy(mid)
      }
    }
    lines.count = index
    lines.instanceMatrix.needsUpdate = true
  }
}
