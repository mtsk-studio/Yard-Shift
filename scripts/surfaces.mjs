import { fleet } from '../src/fleet.js'
import { modelFor } from '../src/models.js'
import { Session } from '../src/sim.js'
import { exercise } from './stroke.js'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { DynamicDrawUsage, Box3, Line3, Matrix4, Vector3 } from 'three'
mkdirSync('work', { recursive: true })
globalThis.YARDSHIFT_TITAN =
  'data:model/gltf-binary;base64,' + readFileSync('public/lifts/titan.glb').toString('base64')
globalThis.ProgressEvent ||= class {}
globalThis.self = globalThis
globalThis.createImageBitmap = async () => ({ width: 1, height: 1, close() {} })
import { MeshBVH } from 'three-mesh-bvh'
import { cycle } from './cycles.js'
const coupled = process.env.COUPLED === '1'
const reports = []
for (const m of fleet) {
  if (process.argv.length > 2 && !process.argv.includes(m.id)) continue

  for (const percent of coupled ? [24, 78, 165] : [m.kind === 'mixer' ? 100 : 12]) {
    const model = await modelFor(m),
      root = model.root
    const s = new Session(m, { bounds: { x: 150, z: 150 }, obstacles: [] }, 0, { percent }, false)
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
      model.update(s, 1 / 120)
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
              version: o.geometry.attributes.position.version,
              rest:
                o.geometry.attributes.position.usage === DynamicDrawUsage ? o.geometry.clone() : o.geometry,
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
        if (n.version !== n.g.attributes.position.version) {
          n.g.computeBoundingBox()
          n.g.boundsTree?.refit()
          n.version = n.g.attributes.position.version
        }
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
          for (const n of [a, b])
            if (!n.rest.boundsTree)
              n.rest.boundsTree = new MeshBVH(n.rest, { indirect: true, verbose: false })
          const existed = a.rest.boundsTree.intersectsGeometry(b.rest, before)
          const key = (existed ? 'initial ' : 'new ') + pair
          if (!paths.has(key)) {
            const at = new Vector3(),
              line = new Line3()
            a.g.boundsTree.bvhcast(b.g.boundsTree, rel, {
              intersectsTriangles(aa, bb) {
                if (!aa.intersectsTriangle(bb, line, true)) return false
                line.getCenter(at).applyMatrix4(a.world)
                return true
              },
            })
            paths.set(key, [
              tag,
              a.o.name,
              b.o.name,
              at.toArray().map((v) => +v.toFixed(3)),
              a.id,
              b.id,
              a.o.material?.color?.getHexString(),
              b.o.material?.color?.getHexString(),
              ...[a, b].map((n) =>
                at
                  .clone()
                  .applyMatrix4(n.inv)
                  .toArray()
                  .map((x) => +x.toFixed(3)),
              ),
            ])
          }
          if (existed) initial.add(pair)
          else if (!hits.has(pair)) hits.set(pair, s.time.toFixed(2) + ' ' + tag)
        }
      }
    }
    const run = coupled ? cycle(s, 'coupled', { sample }) : exercise(s, { sample })
    reports.push({
      id: m.id,
      percent,
      helper: s.helper,
      run,
      poses,
      locations: [...paths],
      meshes: nodes.length,
      bounds,
      checks,
      initial: [...initial],
      new: [...hits],
    })
    console.log(
      m.id,
      percent,
      coupled ? [run.attached, run.kg, run.event || 'ok'].join('/') : '',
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
    writeFileSync(
      'work/' +
        (process.env.AUDIT || (coupled ? 'v11-coupled' : 'v11-pairs')) +
        '-' +
        (process.argv[2] || 'fleet') +
        '.json',
      JSON.stringify(reports, null, 1),
    )
  }
}
