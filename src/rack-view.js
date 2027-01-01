import * as T from 'three'
const { max, min, sin, cos, abs } = Math
// Move the existing batched components only on a strike. Each stocked pallet
// keeps its carton stack together and detaches after a shelf loses support.
export function updateRacks(s) {
  if (!s.racks.length) return
  const spin = new T.Matrix4(),
    offset = new T.Matrix4(),
    out = new T.Matrix4(),
    loadMat = new T.Matrix4()
  s.racks.forEach((r, i) => {
    const base = r.rest
    const [angle, age, crush] = s.rackReplay?.[i] || [r.angle, r.age, r.crush]
    if (base.stand) {
      if (base.root) {
        base.root.rotation.x = -angle
        base.root.position.y = abs(sin(angle)) * base.half
        base.root.scale.y = 1 - crush * 0.47
      }
      return
    }
    if ((base.last === angle && base.lastCrush === crush) || (!angle && !base.last)) return
    base.lastCrush = crush
    base.last = angle
    const x = base.x
    spin
      .makeRotationZ(-angle)
      .multiply(offset.makeScale(1, 1 - crush * 0.47, 1))
      .multiply(offset.makeTranslation(-x, 0, 0))
    spin.premultiply(offset.makeTranslation(x, abs(sin(angle)) * (base.half || 1.24), 0))
    let prev
    for (const slot of base.slots) {
      const { mesh, matrix, idx, load: p } = slot
      let parent = spin
      if (p && age > 0.18) {
        if (p !== prev) {
          const dt = max(0, age - 0.18 - 0.003 * (p.index % 21))
          const scatter = (p.index % 7) * 0.17 + 0.25
          const y = max(0.02 + 0.07 * (p.index % 5), p.y - 4.905 * dt * dt)
          const dir = p.x > x ? 1 : -1
          const dx = (dir * scatter + Math.sign(angle) * 0.82) * min(dt, Math.sqrt(p.y / 4.905) + 0.28)
          const rot = dir * min(dt * (0.44 + scatter), 1.47)
          loadMat.makeRotationZ(rot).multiply(offset.makeTranslation(-p.x, -p.y, -p.z))
          loadMat.premultiply(
            offset.makeTranslation(
              p.x + dx,
              y + abs(sin(rot)) * 0.56,
              p.z + sin(p.index) * min(0.32, dt * 0.45),
            ),
          )
          prev = p
        }
        parent = loadMat
      }
      mesh.setMatrixAt(idx, out.multiplyMatrices(parent, matrix))
      mesh.instanceMatrix.needsUpdate = true
      mesh.frustumCulled = false
    }
  })
}
