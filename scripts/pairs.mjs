import { fleet } from '../src/fleet.js'
import { modelFor } from '../src/models.js'
import { Session } from '../src/sim.js'
import { world, site } from '../tests/control-drills.js'
import { cycle, lab, trials } from './cycles.js'
import { rigScan } from './rig-scan.js'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { Box3, Matrix4, Vector3, Quaternion } from 'three'
import { seatRig } from '../src/ground-contact.js'
mkdirSync('work', { recursive: true })
globalThis.YARDSHIFT_TITAN =
  'data:model/gltf-binary;base64,' + readFileSync('public/lifts/titan.glb').toString('base64')
globalThis.ProgressEvent ||= class {}
globalThis.self = globalThis
globalThis.createImageBitmap = async () => ({ width: 1, height: 1, close() {} })
import { MeshBVH } from 'three-mesh-bvh'
const reports = []
for (const m of fleet) {
  if (process.argv.length > 2 && !process.argv.includes(m.id)) continue

  const model = await modelFor(m),
    root = model.root
  const s = new Session(m, m.heel ? world : site, 0, null, false)
  let nodes = [],
    poses = 0,
    bounds = 0,
    checks = 0
  const seen = new Set(),
    initial = new Set(),
    hits = new Map(),
    paths = new Map()
  const local = new Matrix4(),
    mat = new Matrix4(),
    rel = new Matrix4(),
    before = new Matrix4()
  const name = (o) => {
    while (o && o !== root && (!o.name || o.name === 'Mesh')) o = o.parent
    return o?.name || 'Frame'
  }
  const sample = (tag) => {
    if (Math.round(s.time * 120) % 48 === 0 && Math.round(s.time * 120) % 144 !== 0) return
    model.update(s, 0)
    root.updateMatrixWorld(true)
    if (!poses) {
      root.traverse((o) => {
        if (!o.isMesh || !o.geometry?.attributes.position) return
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
        const count = o.isInstancedMesh ? o.count : 1
        for (let i = 0; i < count; i++) {
          const n = {
            o,
            i,
            id: nodes.length,
            g: o.geometry,
            name: name(o.parent),
            box: new Box3(),
            world: new Matrix4(),
            inv: new Matrix4(),
          }
          nodes.push(n)
        }
      })
    }
    poses++
    for (const n of nodes) {
      const { o, i } = n
      n.world.copy(o.matrixWorld)
      if (o.isInstancedMesh) {
        o.getMatrixAt(i, local)
        n.world.multiply(local)
      }
      n.inv.copy(n.world).invert()
      if (!n.old) {
        n.old = n.world.clone()
        n.was = n.inv.clone()
      }
      n.box.copy(n.g.boundingBox).applyMatrix4(n.world)
    }
    const shown = nodes
      .filter((n) => {
        for (let o = n.o; o; o = o.parent) if (!o.visible) return false
        return true
      })
      .sort((a, b) => a.box.min.z - b.box.min.z)
    for (let i = 0; i < shown.length; i++) {
      const a = shown[i],
        p = a.box
      for (let j = i + 1; j < shown.length; j++) {
        const b = shown[j],
          q = b.box
        if (q.min.z >= p.max.z - 0.002) break
        if (
          a.o === b.o ||
          (a.o.parent === b.o.parent &&
            !a.o.isInstancedMesh &&
            !b.o.isInstancedMesh &&
            a.o.matrix.equals(b.o.matrix))
        )
          continue
        if (
          q.min.y >= p.max.y - 0.002 ||
          q.max.y <= p.min.y + 0.002 ||
          q.min.x >= p.max.x - 0.002 ||
          q.max.x <= p.min.x + 0.002
        )
          continue
        const id = Math.min(a.id, b.id) * nodes.length + Math.max(a.id, b.id)
        if (seen.has(id)) continue
        bounds++
        rel.multiplyMatrices(a.inv, b.world)
        before.multiplyMatrices(a.was, b.old)
        if (!rel.elements.some((v, k) => Math.abs(v - before.elements[k]) > 1e-5)) continue
        for (const n of [a, b])
          if (!n.g.boundsTree) n.g.boundsTree = new MeshBVH(n.g, { indirect: true, verbose: false })
        checks++
        if (!a.g.boundsTree.intersectsGeometry(b.g, rel)) continue
        seen.add(id)
        const pair = [a.name, b.name].sort().join(' ↔ ')
        const existed = a.g.boundsTree.intersectsGeometry(b.g, before)
        if (existed) initial.add(pair)
        else if (!hits.has(pair)) hits.set(pair, s.time.toFixed(2) + ' ' + tag)
      }
    }
  }
  cycle(s, 'travel', { sample })
  reports.push({
    id: m.id,
    poses,
    meshes: nodes.length,
    bounds,
    checks,
    initial: [...initial],
    new: [...hits],
  })
  console.log(
    m.id,
    poses,
    nodes.length,
    checks,
    initial.size,
    hits.size,
    [...hits]
      .map(([k, v]) => k + ' ' + v)
      .join(' | ')
      .slice(0, 390),
  )
  writeFileSync('work/v9-pairs-' + (process.argv[2] || 'fleet') + '.json', JSON.stringify(reports, null, 1))
}
