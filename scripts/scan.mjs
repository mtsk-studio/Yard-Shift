import { fleet } from '../src/fleet.js'
import { modelFor } from '../src/models.js'
import { Session } from '../src/sim.js'
import { world, site } from '../tests/control-drills.js'
import { cycle, lab, trials } from './cycles.js'
import { rigScan } from './rig-scan.js'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { Vector3, Quaternion } from 'three'
import { seatRig } from '../src/ground-contact.js'
mkdirSync('work', { recursive: true })
globalThis.YARDSHIFT_TITAN =
  'data:model/gltf-binary;base64,' + readFileSync('public/lifts/titan.glb').toString('base64')
globalThis.ProgressEvent ||= class {}
globalThis.self = globalThis
globalThis.createImageBitmap = async () => ({ width: 1, height: 1, close() {} })
const reports = []
for (const m of fleet) {
  if (process.argv.length > 2 && !process.argv.includes(m.id)) continue
  let model
  try {
    model = await modelFor(m)
  } catch (e) {
    console.log(m.id, e.message)
    continue
  }
  const unit = model.root,
    probe = rigScan(unit)
  for (const type of trials(m)) {
    const s = new Session(m, m.heel ? world : site, 0, lab(m, type), false)
    let wall
    const r = cycle(s, type, {
      fixture(f) {
        wall = f
      },
      sample(tag) {
        unit.position.set(s.x, 0, s.z)
        unit.rotation.set(0, s.yaw, 0, 'YXZ')
        if (s.tipAngle > 0) {
          const [x, z] = s.tipDir,
            pivot = new Vector3(x * s.pivotDistance, 0, z * s.pivotDistance)
          const rot = new Quaternion().setFromAxisAngle(new Vector3(z, 0, -x), s.tipAngle)
          unit.rotation.set(0, s.yaw, 0)
          unit.position
            .set(s.x, 0, s.z)
            .add(pivot.clone().sub(pivot.clone().applyQuaternion(rot)).applyQuaternion(unit.quaternion))
          unit.quaternion.multiply(rot)
        }
        model.update(s, 0)
        seatRig(unit, s)
        probe.scan(s, type + ' ' + s.time.toFixed(2) + ' ' + tag, wall)
      },
    })
  }
  const a = probe.finish()
  reports.push({ id: m.id, ...a })
  console.log(
    m.id,
    a.poses,
    a.moving,
    'floor',
    Math.round(a.min * 1000),
    a.member.slice(-39),
    a.at,
    'wall',
    Math.round(a.front * 1000),
    a.frontPart?.slice(-31),
  )
}
writeFileSync('work/scan-' + (process.argv[2] || 'fleet') + '.json', JSON.stringify(reports, null, 1))
