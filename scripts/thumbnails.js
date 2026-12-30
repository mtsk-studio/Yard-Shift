import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { fleet } from '../src/fleet.js'
import { modelFor } from '../src/models.js'
import { Session } from '../src/sim.js'
import { lifts, createLift } from '../src/lifts.js'
import { cranes, trucks, createHeavy } from '../src/heavy.js'
import { createProps } from '../src/props.js'
const r = new T.WebGLRenderer({ antialias: true, alpha: true })
r.setSize(540, 320)
r.toneMapping = T.ACESFilmicToneMapping
r.toneMappingExposure = 1.17
const env = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture
window.bake = async (n) => {
  const m = fleet[n]
  const model = await modelFor(m),
    s = new Session(m, {})
  const scene = new T.Scene()
  scene.add(model.root)
  scene.environment = env
  scene.environmentIntensity = 0.66
  if (!m.heel && !m.pivot) s.lift = m.kind === 'tipper' ? 0.29 : 0.43
  if (m.kind === 'boom') s.boom = 0.43
  if (m.access) {
    s.extension = 0.32
    s.elbow = 0.7
    s.lift = 0.42
    s.leg = m.legs ? 1 : 0
  }
  model.update(s, 0)
  model.root.updateMatrixWorld()
  const key = new T.DirectionalLight(0xffedd3, 3.1)
  key.position.set(-4, 7, -6)
  scene.add(key, new T.HemisphereLight(0xfff7ee, 0x8c97aa, 1.54))
  const camera = new T.PerspectiveCamera(20, 540 / 320, 0.05, 500)
  const bounds = new T.Box3().setFromObject(model.root, true),
    ctr = bounds.getCenter(new T.Vector3())
  const ray = new T.Vector3(-0.92, 0.46, -0.59).normalize()
  camera.position.copy(ctr).addScaledVector(ray, 50)
  camera.lookAt(ctr)
  camera.updateMatrixWorld()
  const v = new T.Vector3()
  let a = 1e6,
    b = -1e6,
    u = a,
    d = b
  model.root.traverse((o) => {
    if (!o.isMesh) return
    if (o.isInstancedMesh) {
      o.computeBoundingBox()
    } else if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
    const { min, max } = o.isInstancedMesh ? o.boundingBox : o.geometry.boundingBox
    for (let i = 0; i < 8; i++) {
      v.set(i & 1 ? min.x : max.x, i & 2 ? min.y : max.y, i & 4 ? min.z : max.z)
        .applyMatrix4(o.matrixWorld)
        .applyMatrix4(camera.matrixWorldInverse)
      a = Math.min(a, v.x)
      b = Math.max(b, v.x)
      u = Math.min(u, v.y)
      d = Math.max(d, v.y)
    }
  })
  const size = Math.max(((b - a) * 320) / 540, d - u) * 1.05
  const ortho = new T.OrthographicCamera(
    (a + b - (size * 540) / 320) / 2,
    (a + b + (size * 540) / 320) / 2,
    (d + u + size) / 2,
    (d + u - size) / 2,
    0.01,
    180,
  )
  ortho.position.copy(camera.position)
  ortho.quaternion.copy(camera.quaternion)
  r.render(scene, ortho)
  const url = r.domElement.toDataURL('image/webp', 0.91)
  return { url, id: m.id, count: r.info.render.calls, tri: r.info.render.triangles }
}
