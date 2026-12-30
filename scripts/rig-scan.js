import { Matrix4, Vector3, Box3 } from 'three'
const { abs, min, max } = Math
const near = (v, w) => v.some((x, i) => abs(x - w[i]) > 0.00001)
const cache = new WeakMap()
// Every indexed submesh and every instance is scanned, including small fittings.
// Store actual minima and the member supporting each measured envelope.
function vertices(g) {
  let p = cache.get(g)
  if (p) return p
  const a = g.attributes.position,
    points = []
  const seen = new Set()
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      y = a.getY(i),
      z = a.getZ(i),
      key = [x, y, z].join(',')
    if (!seen.has(key)) {
      points.push(x, y, z)
      seen.add(key)
    }
  }
  p = new Float32Array(points)
  cache.set(g, p)
  return p
}
function detail(o) {
  const names = []
  for (let q = o; q && names.length < 3; q = q.parent) if (q.name) names.push(q.name)
  return names.reverse().join(' / ')
}
export function rigScan(root) {
  const original = new Map(),
    changed = new Set(),
    moving = new Map(),
    byId = new Map()
  const local = new Matrix4(),
    instance = new Matrix4(),
    mat = new Matrix4(),
    world = new Matrix4(),
    inv = new Matrix4()
  const out = {
    poses: 0,
    transforms: 0,
    min: 100,
    maxY: 0,
    overlap: -100,
    front: -100,
    under: [],
    warnings: [],
    parts: [],
  }
  const low = new Map()
  let tag = ''
  function record(o, key, e) {
    if (!e.every(Number.isFinite)) throw Error('Nonfinite ' + detail(o) + ' ' + tag)
    if (!original.has(key)) original.set(key, [...e])
    if (!changed.has(key) && near(original.get(key), e)) {
      changed.add(key)
      let name = detail(o)
      moving.set(name, (moving.get(name) || 0) + 1)
    }
  }
  function scan(s, label, barrier) {
    const m = s.m
    tag = label
    root.updateMatrixWorld(true)
    out.poses++
    inv.copy(root.matrixWorld).invert()
    let floor = 999,
      part = '',
      front = 0,
      frontPart = ''
    root.traverse((o) => {
      if (o !== root) record(o, o, o.matrix.elements)
      if (!o.isMesh) return
      const v = vertices(o.geometry)
      const count = o.isInstancedMesh ? o.count : 1
      for (let i = 0; i < count; i++) {
        if (o.isInstancedMesh) {
          o.getMatrixAt(i, instance)
          record(o, o.id + '#' + i, instance.elements)
          world.multiplyMatrices(o.matrixWorld, instance)
        } else world.copy(o.matrixWorld)
        const e = world.elements
        if (!e.every(Number.isFinite)) throw Error('Nonfinite ' + detail(o))
        out.transforms++
        if (!o.visible) continue
        let y = 1e4,
          maxY = -1e4,
          f = -1e4
        for (let j = 0; j < v.length; j += 3) {
          const u = v[j],
            w = v[j + 1],
            r = v[j + 2]
          const ht = e[1] * u + e[5] * w + e[9] * r + e[13]
          if (ht < y) y = ht
          if (ht > maxY) maxY = ht
          if (
            barrier &&
            !m.pivot &&
            ht >= 0 &&
            ht <= barrier.h &&
            abs(e[0] * u + e[4] * w + e[8] * r + e[12] - barrier.x) < barrier.w * 0.5
          ) {
            f = max(f, barrier.z + barrier.d / 2 - (e[2] * u + e[6] * w + e[10] * r + e[14]))
          }
        }
        if (f > front) {
          front = f
          frontPart = detail(o)
        }
        if (y < floor) {
          floor = y
          part = detail(o)
        }
        if (y < -0.0005 && m.rig !== 'float') {
          const name = detail(o)
          if ((low.get(name)?.y ?? 0) > y) low.set(name, { name, y, pose: tag })
        }
        out.maxY = max(out.maxY, maxY)
      }
    })
    if (floor < out.min) {
      out.min = floor
      out.at = label
      out.member = part
    }
    if (barrier && front > out.front) {
      out.front = front
      out.frontPart = frontPart
    }
  }
  function finish() {
    out.nodes = original.size
    out.moving = changed.size
    out.under = [...low.values()].sort((a, b) => a.y - b.y)
    out.parts = [...moving.entries()]
    delete out.overlap
    delete out.warnings
    return out
  }
  return { scan, finish }
}
