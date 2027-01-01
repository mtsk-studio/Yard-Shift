import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const { abs, atan, atan2, sin, cos, tan, PI, max, min, hypot } = Math

// Live instruments, visible through the driver's station without separate render targets.
export function display(parent, x, y, z, yaw, pitch, label, metric) {
  if (typeof document === 'undefined') return () => {}
  const canvas = document.createElement('canvas')
  canvas.width = 320
  canvas.height = 168
  const ctx = canvas.getContext('2d')
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.generateMipmaps = true
  texture.minFilter = T.LinearMipmapLinearFilter
  const pod = new T.Group()
  pod.position.set(x, y, z)
  pod.rotation.set(pitch, yaw, 0, 'YXZ')
  parent.add(pod)
  const backing = new T.Mesh(
    new RoundedBoxGeometry(0.246, 0.144, 0.047, 2, 0.01),
    new T.MeshStandardMaterial({ color: 0x19232b, roughness: 0.6, metalness: 0.2 }),
  )
  backing.position.z = -0.024
  const panel = new T.Mesh(
    new T.PlaneGeometry(0.219, 0.115),
    new T.MeshBasicMaterial({ map: texture, toneMapped: false }),
  )
  panel.position.z = 0.001
  pod.add(backing, panel)
  let previous,
    paintTime = -1
  return (state) => {
    if (
      state.time > paintTime &&
      state.time - paintTime < 1 / 20 &&
      !state.done &&
      (state.speed || state.liftV)
    )
      return
    const speed = abs(state.speed) * 3.6
    const value = metric === 'speed' ? speed.toFixed(1) : state.height.toFixed(2)
    const secondary =
      metric === 'speed'
        ? speed < 0.09
          ? 'N'
          : state.speed > 0
            ? 'F'
            : 'R'
        : Math.round((state.tilt * 180) / PI) + '°'
    if (previous === value + secondary) return
    previous = value + secondary
    paintTime = state.time
    ctx.fillStyle = '#09151d'
    ctx.fillRect(0, 0, 320, 168)
    ctx.fillStyle = '#ffba28'
    ctx.fillRect(0, 0, 320, 5)
    ctx.font = '800 26px Arial'
    ctx.fillText(label, 14, 39)
    ctx.fillStyle = '#e0f5ff'
    ctx.font = 'bold 72px Arial'
    ctx.fillText(value, 12, 115)
    ctx.fillStyle = '#a6becd'
    ctx.font = 'bold 22px Arial'
    ctx.fillText(metric === 'speed' ? 'km/h' : 'METRES', 15, 150)
    ctx.fillStyle = '#65edbc'
    ctx.font = 'bold 49px Arial'
    ctx.fillText(secondary, 220, 115)
    texture.needsUpdate = true
  }
}

export async function buildTitan(spec) {
  const root = new T.Group()
  root.name = spec.name
  const source = globalThis.YARDSHIFT_TITAN || './lifts/titan.glb'
  let model
  try {
    model = (await new GLTFLoader().loadAsync(source)).scene
  } catch (error) {
    throw new Error('Could not load lifts/titan.glb', { cause: error })
  }
  root.add(model)
  model.rotation.y = PI / 2
  const refs = new Map()
  model.traverse((o) => {
    if (o.name) refs.set(o.name, o)
    if (o.isMesh) {
      o.castShadow = o.receiveShadow = true
      if (o.material.name === 'Amber') {
        o.material.emissive.setHex(0xff7305)
        o.material.emissiveIntensity = 0.55
      }
    }
  })
  const part = (name) => refs.get(name)
  const mast = part('Mast'),
    inner = part('Inner_stage'),
    carriage = part('Carriage')
  const rig = [-1, 1].map((side) => {
    const code = side < 0 ? 'L' : 'R'
    return {
      side,
      ram: part('Tilt_ram_' + code),
      piston: part('Tilt_piston_' + code),
      sheave: part('Sheave_' + code),
      front: part('Front_' + code + '_Wheel'),
      rear: part('Rear_' + code + '_Wheel'),
      knuckle: part('Rear_' + code + '_Knuckle'),
    }
  })

  // Seat the tread at the axle datum without changing the original GLB.
  root.updateMatrixWorld(true)
  for (const { front, rear } of rig) {
    for (const wheel of [front, rear]) {
      const bounds = new T.Box3().setFromObject(wheel, true)
      wheel.position.y -= bounds.min.y
    }
  }
  // Separate the valve handles along the lever bank so adjacent knobs clear at both detents.
  for (const i of [0, 2]) {
    const handle = part('Lever_' + i)
    handle.position.x += Math.sign(handle.position.x - part('Lever_1').position.x) * 0.04
  }
  for (const leg of rig) {
    leg.ram.position.z -= leg.side * 0.042
    leg.sheave.position.x -= 0.019
    leg.sheave.position.y += 0.102
    leg.sheave.scale.set(1.019, 1.019, 1)
  }
  // Recess the two outer follower bosses to clear the fixed guide caps.
  // These coordinates are in the T30 carriage frame, with X along the forks.
  const followers = part('Carriage_1')
  const pos = followers.geometry.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = abs(pos.getZ(i))
    if (x < -0.088 && z > 0.281 && z < 0.365) pos.setX(i, -0.088 + (x + 0.088) * 0.48)
  }
  pos.needsUpdate = true
  followers.geometry.computeBoundingBox()
  followers.geometry.computeBoundingSphere()
  // Offset the top cross-tie aft of the return strand with a web at
  // each end of the beam. Leave the vertical slide guides in place.
  const tie = part('Mast_1').geometry
  const vertices = tie.attributes.position
  for (let i = 0; i < vertices.count; i++) {
    if (vertices.getY(i) > 1.67 && abs(vertices.getZ(i)) > 0.456) vertices.setX(i, vertices.getX(i) - 0.13)
  }
  vertices.needsUpdate = true
  for (const side of [-1, 1]) {
    const web = new T.Mesh(new T.BoxGeometry(0.151, 0.082, 0.04), part('Mast_1').material)
    web.name = 'Tie mounting gusset'
    web.position.set(-0.058, 1.703, side * 0.445)
    mast.add(web)
  }
  tie.computeBoundingBox()
  tie.computeBoundingSphere()
  // Batch 84 paired links into one dynamic instance buffer, retaining the original chain profile.
  const count = mast.userData.links
  const template = part('Chain_0')
  const chain = new T.InstancedMesh(template.geometry, template.material, count)
  chain.name = 'T30 roller chain'
  chain.frustumCulled = false
  chain.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mast.add(chain)
  for (let i = 0; i < count; i++) {
    const link = part('Chain_' + i)
    link.removeFromParent()
    if (link.geometry !== template.geometry) link.geometry.dispose()
    refs.delete('Chain_' + i)
  }
  const transform = new T.Matrix4()
  const speed = display(root, -0.315, 1.457, -0.353, 0.41, -0.39, 'TITAN    /    T30', 'speed')
  const height = display(root, 0.315, 1.451, -0.368, -0.41, -0.4, 'FORK   HEIGHT', 'height')
  let lastH, lastT
  function update(s, dt = 0) {
    const a = s.tilt,
      b = -s.steer
    const h = s.height - 0.067,
      mid = h * 0.5
    mast.rotation.z = a
    inner.position.y = mid
    carriage.position.y = mid - 0.31
    if (h !== lastH) {
      const R = 0.093
      const path = 2.978 + PI * R
      for (let i = 0; i < count; i++) {
        const u = ((i + 0.5) * path) / count - 1.505 - mid
        const t = max(0, min(PI, u / R))
        transform
          .makeRotationZ(-t)
          .setPosition(0.061 - R * cos(t), 1.672 + mid + min(0, u) + R * sin(t) - max(0, u - PI * R), 0)
        chain.setMatrixAt(i, transform)
      }
      chain.instanceMatrix.needsUpdate = true
    }
    for (const leg of rig) {
      leg.sheave.rotation.z = -mid / 0.093
      const dx = 0.619 - 0.094 * cos(a) - 0.592 * sin(a),
        dy = -0.579 - 0.094 * sin(a) + 0.592 * cos(a)
      leg.ram.rotation.z = atan2(-dx, dy)
      leg.piston.position.y = hypot(dx, dy)
      leg.piston.getObjectByName(leg.piston.name + '_1').scale.y = (leg.piston.position.y - 0.288) / 0.391
      leg.knuckle.rotation.y = atan(tan(b) / (1 - (leg.side * 0.457 * tan(b)) / 1.64))
      leg.rear.rotation.z = -(s.travel + leg.side * 0.457 * s.yaw) / 0.298
      leg.front.rotation.z = -(s.travel + leg.side * 0.552 * s.yaw) / 0.376
    }
    part('Steering').rotation.y = -b * 8
    part('Beacon').rotation.y = s.time * 9
    part('Lever_0').rotation.z = dt && lastH !== undefined ? max(-0.103, min(0.103, (h - lastH) / dt)) : 0
    part('Lever_1').rotation.z =
      dt && lastT !== undefined ? max(-0.103, min(0.103, (2 * (a - lastT)) / dt)) : 0
    part('Pedal_0').rotation.z = 0.23 * abs(s.throttle || 0)
    if (part('Pedal_1')) part('Pedal_1').rotation.z = s.braking ? 0.22 : 0
    speed(s)
    height(s)
    lastH = h
    lastT = a
  }
  return { root, update }
}
