import { cartons } from './impact-world.js'
import { courseMarkers } from './course-markers.js'
import { cargoRig } from './industrial.js'
import { buildPlace } from './places.js'
import { soilStream } from './bucket-soil.js'
import { heap } from './aggregate.js'
import { liveYard } from './live-yard.js'
import * as T from 'three'
import { walker } from './crossing.js'
import { moduleLoad } from './special-cargo.js'
import { craneHeight, clamp, dist } from './sim.js'

const white = 0xf2eee6,
  ink = 0x182128,
  amber = 0xffbc15
function plane(canvas, parent, w, d, x, z, y = 0.025, opacity = 1) {
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const p = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, opacity }),
  )
  p.rotation.x = -Math.PI / 2
  p.position.set(x, y, z)
  parent.add(p)
  return p
}
function canvas(draw) {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  draw(c.getContext('2d'))
  return c
}
function pad(parent, p, size, label) {
  return plane(
    canvas((c) => {
      c.fillStyle = label ? '#ffbd1e28' : '#ffba141d'
      c.fillRect(12, 12, 488, 488)
      c.lineWidth = 5
      c.strokeStyle = '#ffc328'
      c.setLineDash([22, 12])
      c.strokeRect(12, 12, 488, 488)
      c.setLineDash([])
      c.lineWidth = 17
      for (let i = 0; i < 4; i++) {
        c.beginPath()
        c.moveTo(110, 12)
        c.lineTo(12, 12)
        c.lineTo(12, 110)
        c.stroke()
        c.translate(512, 0)
        c.rotate(Math.PI / 2)
      }
      if (label) {
        c.font = '900 205px Arial'
        c.fillStyle = '#ffc632bd'
        c.textAlign = 'center'
        c.fillText(label, 256, 330)
      }
    }),
    parent,
    size,
    size,
    p.x,
    p.z,
  )
}
function blob(parent, w, d, alpha) {
  return plane(
    canvas((c) => {
      c.filter = 'blur(36px)'
      c.fillStyle = '#120f0d'
      c.fillRect(81, 81, 350, 350)
    }),
    parent,
    w * 1.45,
    d * 1.45,
    0,
    0,
    0.033,
    alpha,
  )
}

function makeBox(parent, w, h, d, x, y, z, mat, shadows = true) {
  const b = new T.Mesh(new T.BoxGeometry(w, h, d), mat)
  b.position.set(x, y, z)
  b.castShadow = b.receiveShadow = shadows
  parent.add(b)
  return b
}
function tether(parent, mat, r = 0.016) {
  const l = new T.Mesh(new T.CylinderGeometry(r, r, 1, 8), mat)
  const up = new T.Vector3(0, 1, 0),
    p = new T.Vector3(),
    q = new T.Vector3()
  parent.add(l)
  return (a, b) => {
    p.copy(a)
    q.copy(b)
    l.position.lerpVectors(p, q, 0.5)
    q.sub(p)
    l.scale.y = q.length()
    l.quaternion.setFromUnitVectors(up, q.normalize())
  }
}
function hoistLine(parent, material, r) {
  const a = tether(parent, material, r),
    b = tether(parent, material, r)
  const mid = new T.Vector3()
  return (p, q, extra = 0) => {
    const length = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z)
    const bow = 0.5 * Math.sqrt(Math.max(0, extra * (2 * length + extra)))
    mid.set((p.x + q.x) * 0.5 + bow, (p.y + q.y) * 0.5, (p.z + q.z) * 0.5)
    a(p, mid)
    b(mid, q)
  }
}
function packageMap() {
  const map = new T.CanvasTexture(
    canvas((c) => {
      c.fillStyle = '#c89259'
      c.fillRect(0, 0, 512, 512)
      for (let i = 0; i < 512; i += 5) {
        c.fillStyle = '#6443310a'
        c.fillRect(i, 0, 2, 512)
      }
      c.fillStyle = '#b57b42'
      c.fillRect(211, 0, 90, 120)
      c.strokeStyle = '#5a3822'
      c.lineWidth = 5
      c.strokeRect(0, 0, 512, 512)
      c.fillStyle = '#fbf7e7'
      c.fillRect(65, 182, 205, 145)
      c.fillStyle = '#242023'
      c.font = 'bold 25px Arial'
      c.fillText('YS  /  024-B', 82, 217)
      for (let a = 0; a < 165; a += 7) c.fillRect(a + 82, 233, 2 + Math.sin(a) * 2, 60)
      c.font = 'bold 16px Arial'
      c.fillText('L O G I S T I C S', 82, 314)
      c.font = '900 61px Arial'
      c.fillText('↑↑', 350, 420)
      c.fillRect(347, 436, 85, 6)
    }),
  )
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
export function createProps(s) {
  const root = new T.Group(),
    cargo = new T.Group(),
    m = s.m
  root.add(cargo)
  const decor = buildPlace(root, s)
  const yard = liveYard(root, s, blob)
  const course = s.job ? courseMarkers(root, s, plane, canvas) : null
  const walk = !s.job && s.level === 2 ? walker(root) : null
  const paint = (color) => new T.MeshStandardMaterial({ color, roughness: 0.64, metalness: 0.13 })
  const dark = paint(ink),
    steel = paint(0x58616a),
    yellow = paint(amber)
  const block = (...args) => makeBox(cargo, ...args)
  const lane = m.kind === 'dozer' || m.kind === 'roller'
  const pickup = pad(root, s.source, m.heel ? 2.16 : m.pivot ? 3.5 : 3.1, '')
  const landing = pad(root, s.goal, m.heel ? 2.7 : m.pivot ? 3.6 : 4.6, 'B')
  if (m.access) {
    const base = pad(root, s.source, 3.64, 'A')
    return {
      root,
      update() {
        decor()
        yard()
        landing.visible = false
        pickup.visible = false
        course?.()
        base.position.x = s.source.x
        base.visible = (s.helper || !!s.job) && !s.inspected
      },
    }
  }
  if (s.platform) {
    landing.position.y = s.goal.y + 0.014
    landing.scale.set(0.83, 0.55, 1)
    landing.material.opacity = 0.29
  }
  if (s.deck) landing.position.y = s.deck + 0.011
  if (s.hopper) {
    landing.position.y = 0.101
    landing.scale.set(0.69, 0.69, 1)
  }
  if (s.flatbed) {
    landing.position.y = s.shelf + 0.015
    landing.scale.set(0.79, 0.48, 1)
  } else if (s.shelf) {
    const shelf = s.displayShelf
    const colours = {
      frame: paint(0x174369),
      beam: paint(0xff7416),
      steel,
      yellow,
      wood: paint(0xab7952),
      carton: new T.MeshStandardMaterial({ map: packageMap(), roughness: 0.88 }),
    }
    const bay = (shelf.root = new T.Group())
    root.add(bay)
    bay.position.set(shelf.x, 0, shelf.z)
    bay.rotation.order = 'YXZ'
    bay.rotation.y = shelf.yawAxis
    const c = Math.cos(shelf.yawAxis),
      sn = Math.sin(shelf.yawAxis)
    for (const o of shelf.members) {
      const dx = o.x - shelf.x,
        dz = o.z - shelf.z,
        x = dx * c - dz * sn,
        z = dx * sn + dz * c
      makeBox(bay, o.w, o.h - o.bottom, o.d, x, (o.h + o.bottom) / 2, z, colours[o.finish])
      if (o.tag === 'Shelf upright') {
        for (let j = 0; j < 9; j++) makeBox(bay, 0.057, 0.052, 0.112, x, 0.54 + j * 0.31, z, dark, false)
        for (const y of [s.shelf - 0.11, 3.035]) makeBox(bay, 0.126, 0.205, 0.132, x, y, z, colours.beam)
      }
      if (o.tag === 'Shelf beam' && z > 0 && o.bottom < 2) {
        makeBox(bay, 0.364, 0.096, 0.014, x, s.shelf - 0.093, z + 0.05, yellow)
        for (const side of [-1, 1])
          makeBox(bay, 0.05, 0.084, 0.017, x + side * 0.116, s.shelf - 0.093, z + 0.051, dark)
      }
    }
    if (s.pickStop) {
      const o = s.pickStop
      makeBox(root, o.w, o.h, o.d, o.x, o.h * 0.5, o.z, colours.frame)
      for (let i = -5; i <= 5; i++)
        makeBox(root, 0.19, 0.24, 0.022, i * 0.348, 1.13, o.z + 0.265, yellow).rotation.z = -0.33
    }
    landing.rotation.order = 'YXZ'
    landing.rotation.y = shelf.yawAxis
    landing.scale.set(s.bay ? 0.5 : 0.73, 0.423, 1)
    landing.position.y = s.shelf + 0.009
  }
  const shadow = blob(root, m.width * (m.pivot ? 0.67 : 0.99), m.length * (m.pivot ? 0.67 : 0.91), 0.54)
  if (m.kind === 'gantry' || m.rig === 'float') shadow.visible = false
  const contact = blob(root, m.heel ? 1.27 : 2.1, m.heel ? 1.22 : 1.45, 0.47)
  let cable, hook, progress, falls, sheaves, gravel, extraHook
  const tandem = m.rig === 'tandem'
  const parcels = [],
    bands = [],
    shades = []
  if (m.heel) {
    const wood = paint(0xca8c4e),
      box = new T.MeshStandardMaterial({ map: packageMap(), roughness: 0.87 })
    for (let i = -1; i <= 1; i++) {
      block(0.132, 0.13, 1.17, i * 0.516, 0.065, 0, wood)
      block(0.185, 0.024, 1.17, i * 0.493, 0.012, 0, wood)
    }
    for (let i = 0; i < 8; i++) block(1.2, 0.035, 0.13, 0, 0.148, -0.523 + i * 0.15, wood)
    for (const { x, y, z } of cartons) {
      parcels.push(block(0.561, 0.425, 0.561, x, y, z, box))
      const shade = contact.clone()
      shade.scale.set(0.49, 0.49, 1)
      shade.material = contact.material.clone()
      shade.visible = false
      root.add(shade)
      shades.push(shade)
    }
    for (let i of [-1, 1]) {
      bands.push(block(0.028, 0.877, 1.144, i * 0.316, 0.603, 0, dark))
      bands.push(block(1.142, 0.88, 0.024, 0, 0.603, i * 0.316, dark))
    }
  } else if (m.pivot) {
    const blue = paint(0x36607a)
    if (m.rig === 'air' || m.rig === 'float') moduleLoad(cargo, m.rig === 'air')
    else if (tandem) {
      for (const side of [-1, 1]) {
        block(1.14, 0.115, 7.94, 0, 0.54 + side * 0.439, 0, steel)
        block(0.13, 0.854, 7.9, 0.32 * side, 0.54, 0, blue)
        for (let i = -4; i <= 4; i++) block(0.229, 0.822, 0.052, side * 0.438, 0.54, i * 0.88, yellow)
        for (let a of [-1, 1])
          tether(
            cargo,
            dark,
            0.032,
          )({ x: 0.52 * a, y: 1, z: 2.81 * side }, { x: 0, y: craneHeight, z: 2.81 * side })
      }
    } else {
      cargoRig(cargo, s)
    }
    hook = new T.Group()
    root.add(hook)
    hook.name = 'Lower block and swivel'
    const side = paint(0xeab123),
      metal = paint(0x8b969c)
    const path = new T.CatmullRomCurve3(
      [
        [0, 0.287, 0],
        [0, 0.187, 0],
        [-0.074, 0.127, 0],
        [-0.091, 0.04, 0],
        [-0.02, -0.008, 0],
        [0.061, 0.02, 0],
        [0.091, 0.118, 0],
      ].map((a) => new T.Vector3(...a)),
    )
    const catchHook = new T.Mesh(new T.TubeGeometry(path, 32, 0.029, 10, false), steel)
    hook.add(catchHook)
    makeBox(hook, 0.017, 0.145, 0.024, 0.046, 0.123, 0, metal).rotation.z = 0.61
    const hub = (parent, x, y, z, r, long, mat, across = true) => {
      const a = new T.Mesh(new T.CylinderGeometry(r, r, long, 22), mat)
      a.position.set(x, y, z)
      if (across) a.rotation.z = Math.PI * 0.5
      a.castShadow = true
      parent.add(a)
    }
    hub(hook, 0, 0.236, 0, 0.066, 0.094, dark, false)
    hub(hook, 0, 0.297, 0, 0.103, 0.056, metal, false)
    makeBox(hook, 0.43, 0.103, 0.24, 0, 0.345, 0, side)
    for (let j of [-1, 1]) {
      makeBox(hook, 0.045, 0.297, 0.317, j * 0.194, 0.497, 0, side)
      hub(hook, j * 0.195, 0.57, 0, 0.162, 0.047, side)
      hub(hook, j * 0.229, 0.57, 0, 0.066, 0.03, steel)
      hub(hook, j * 0.249, 0.57, 0, 0.035, 0.016, metal)
      makeBox(hook, 0.39, 0.123, 0.029, 0, 0.431, j * 0.161, yellow)
      for (let k = -1; k <= 1; k++)
        makeBox(hook, 0.047, 0.126, 0.031, k * 0.111, 0.431, j * 0.162, dark).rotation.z = -0.38
    }
    falls = s.profile.falls
    const span = falls === 2 ? 0 : 0.27 / (falls / 2 - 1)
    sheaves = new T.Group()
    hook.add(sheaves)
    sheaves.position.y = 0.57
    for (let j = 0; j < falls / 2; j++) {
      const x = span * j - (falls > 2 ? 0.135 : 0)
      hub(sheaves, x, 0, 0, 0.132, 0.048, steel)
      for (const k of [-1, 1]) hub(sheaves, x + k * 0.024, 0, 0, 0.145, 0.01, dark)
    }
    if (tandem) {
      extraHook = hook.clone(true)
      root.add(extraHook)
    }
    cable = Array.from({ length: falls }, () => hoistLine(root, dark, falls > 4 ? 0.012 : 0.015))
  } else if (lane) {
    progress = plane(
      canvas((c) => {
        c.fillStyle = '#6c5334cf'
        c.fillRect(0, 0, 512, 512)
        c.fillStyle = '#a18055'
        for (let y = 0; y < 512; y += 10)
          for (let x = 0; x < 512; x += 2) c.fillRect(x, y + Math.sin(x) * 4, 2, 5)
        c.fillStyle = '#ffbc21'
        for (let i of [1, 496]) c.fillRect(i, 0, 15, 512)
      }),
      root,
      3,
      12,
      s.source.x,
      -6,
    )
  } else {
    const dirt = paint(s.clay?.sand ? 0xd9ac67 : 0x986c40)
    gravel = new T.InstancedMesh(
      s.clay?.sand
        ? new T.IcosahedronGeometry(0.02, 0)
        : new T.DodecahedronGeometry(s.clay ? 0.048 : 0.071, 0),
      dirt,
      s.clay?.sand ? 3300 : s.clay ? 900 : 64,
    )
    gravel.frustumCulled = false
    root.add(gravel)
    if (m.kind !== 'mixer') heap(cargo, !!s.clay?.sand)
  }
  const flow = s.clay ? soilStream(root, gravel, cargo, s) : null
  const rollRotation = new T.Quaternion(),
    rollAxis = new T.Vector3()
  const mix = m.kind === 'mixer'
  let stream, foam
  if (mix) {
    const mat = new T.MeshStandardMaterial({ color: 0x837b6f, roughness: 0.54, metalness: 0.09 })
    stream = new T.Mesh(new T.CylinderGeometry(0.147, 0.089, 1, 14, 14), mat)
    stream.castShadow = true
    foam = new T.Mesh(new T.SphereGeometry(1, 18, 10), mat)
    root.add(stream, foam)
    const wood = paint(0x98724a)
    for (const side of [-1, 1]) {
      makeBox(root, 3.12, 0.98, 0.095, s.goal.x, 0.49, s.goal.z + side * 1.53, wood)
      makeBox(root, 0.095, 0.98, 3, s.goal.x + side * 1.51, 0.49, s.goal.z, wood)
      for (let i = -1; i <= 1; i++) {
        makeBox(root, 0.11, 0.99, 0.12, s.goal.x + side * 1.62, 0.38, s.goal.z + i * 1.1, steel)
        makeBox(root, 0.11, 0.99, 0.12, s.goal.x + i * 1.1, 0.38, s.goal.z + side * 1.62, steel)
      }
    }
    gravel.material.color.setHex(0x857d6f)
    gravel.geometry.dispose()
    gravel.geometry = new T.SphereGeometry(0.035, 7, 5)
    makeBox(cargo, 2.9, 1, 2.9, 0, 0.5, 0, paint(0x918a7d))
  }
  return {
    root,
    update() {
      yard()
      decor()
      course?.()
      if (walk) walk(s)
      shadow.position.x = s.x
      shadow.position.z = s.z
      shadow.rotation.z = s.yaw
      const source = m.pivot && s.loaded ? { ...s.hook, y: s.hook.y - craneHeight } : s.source
      cargo.position.copy(source)
      cargo.rotation.set(
        m.heel && s.loaded ? s.tilt : s.boxPitch || 0,
        m.pivot && s.loaded ? s.cargoYaw : source.yaw || 0,
        s.loaded ? (m.pivot ? s.cargoLean : s.loadLean) : s.boxRoll || 0,
        'YXZ',
      )
      if (s.moduleRotation) cargo.quaternion.copy(s.moduleRotation)
      if (s.crash) cargo.quaternion.copy(s.crash.skid.q)
      if (m.heel) {
        const pieces = s.crash?.parcels
        for (const band of bands) band.visible = !pieces?.length
        for (let i = 0; i < parcels.length; i++) {
          const item = parcels[i],
            pose = pieces?.[i]
          const shade = shades[i]
          shade.visible = !!pose
          if (pose) {
            shade.position.set(pose.x, 0.026, pose.z)
            shade.material.opacity = 0.38 / (1 + Math.max(0, pose.y - 0.22) * 4)
            if (item.parent !== root) root.add(item)
            item.position.copy(pose)
            item.quaternion.copy(pose.q)
          } else if (item.parent !== cargo) {
            cargo.add(item)
            item.position.copy(cartons[i])
            item.quaternion.identity()
          }
        }
      }
      if (m.heel && s.loaded && s.tipAngle > 0) {
        // Apply the carrier's support-edge transform to the pallet until
        // actual release, then let the free-load integrator take over.
        const [x, z] = s.tipDir,
          c = Math.cos(s.yaw),
          sn = Math.sin(s.yaw)
        const wx = c * x + sn * z,
          wz = c * z - sn * x
        const p = cargo.position
        const reach = (p.x - s.x) * wx + (p.z - s.z) * wz - s.pivotDistance
        const shift = reach * (Math.cos(s.tipAngle) - 1) + p.y * Math.sin(s.tipAngle)
        p.x += wx * shift
        p.z += wz * shift
        p.y = p.y * Math.cos(s.tipAngle) - reach * Math.sin(s.tipAngle) + (s.groundRise || 0)
        cargo.quaternion.premultiply(rollRotation.setFromAxisAngle(rollAxis.set(wz, 0, -wx), s.tipAngle))
      }
      if (cable) {
        hook.position.copy(s.hook)
        hook.visible = !s.lineBroken
        if (tandem) {
          hook.position.z -= 2.81
          hook.position.y -= s.trim * 0.5
          extraHook.position.copy(s.hook)
          extraHook.position.z += 2.81
          extraHook.position.y += s.trim * 0.5
          extraHook.visible = hook.visible
          if (s.loaded) {
            cargo.rotation.x = -Math.asin(Math.max(-1, Math.min(1, s.trim / 5.62)))
            cargo.position.z -= 1.9 * Math.sin(cargo.rotation.x)
            cargo.position.y += 1.9 * (1 - Math.cos(cargo.rotation.x))
            cargo.rotation.y = 0
          }
        }
        const a = m.rig === 'air' ? s.heading : s.slew,
          c = Math.cos(a),
          sn = Math.sin(a)
        hook.rotation.y = a
        sheaves.rotation.x = -s.rope / 0.132
        for (let i = 0; i < falls; i++) {
          const dx = falls <= 2 ? 0 : (Math.floor(i / 2) / (falls / 2 - 1)) * 0.27 - 0.135,
            dz = falls === 1 ? 0 : (i % 2 ? 1 : -1) * 0.132
          const side = i < falls / 2 ? -1 : 1,
            x = c * dx + sn * dz,
            z = -sn * dx + c * dz + (tandem ? side * 2.81 : 0)
          cable[i](
            { x: s.head.x + x, y: s.head.y, z: s.head.z + z },
            s.lineBroken
              ? { x: s.head.x + x, y: s.head.y - 1.1, z: s.head.z + z }
              : { x: s.hook.x + x, y: s.hook.y + 0.57 + (tandem ? side * s.trim * 0.5 : 0), z: s.hook.z + z },
            s.lineBroken ? 0 : s.slack,
          )
        }
      }
      if (gravel) {
        const spilled = s.spillSite && !s.unloading && !s.done ? s.spillSite : null
        const origin = spilled || s.job?.unload || s.tool
        const dropped = s.unloading || s.done || spilled || s.clay?.delivered > 0
        const fraction = spilled ? s.spilled : s.clay ? Math.min(1.2, s.clay.delivered / 1.88) : 1 - s.fill
        if (dropped)
          cargo.position.set(
            spilled ? origin.x : s.hopper || s.clay ? s.goal.x : origin.x,
            s.hopper ? 0.102 : 0,
            spilled ? origin.z : s.hopper || s.clay ? s.goal.z : origin.z,
          )
        cargo.visible = fraction > 0.001 && (!s.clay || dropped)
        cargo.scale.setScalar(Math.max(0.001, Math.cbrt(fraction)) * (m.kind === 'tipper' ? 1.22 : 0.86))
        if (s.hopper && dropped) cargo.scale.y *= 0.77
        if (spilled) {
          const f = Math.cbrt(fraction)
          cargo.scale.set(f * 1.19, f * 0.86, f * (m.kind === 'tipper' ? 2.13 : 1.24))
          cargo.rotation.set(0, s.yaw, 0)
        }
        if (flow) flow(s.clay)
        else gravel.visible = s.spill > 0.001
        if (!flow && gravel.visible) {
          const o = new T.Object3D(),
            height = Math.max(0.25, origin.y),
            flight = Math.sqrt(height / 4.905)
          gravel.count = Math.min(
            gravel.instanceMatrix.count,
            Math.ceil(s.spill * (s.clay?.sand ? 155 : mix ? 105 : 46)),
          )
          for (let j = 0; j < gravel.count; j++) {
            const t = (s.time / flight + j * 0.618034) % 1,
              dx = Math.sin(j * 7) * (0.31 + t * 0.58),
              dz = Math.cos(j * 31) * (0.18 + t * 0.48)
            o.position.set(
              origin.x + dx * (spilled ? 1.72 : s.clay?.sand ? 0.72 : 1),
              height * (1 - t * t) + (s.hopper ? 0.11 * t * t : 0),
              origin.z + dz * (spilled ? 2.3 : s.clay?.sand ? 0.49 : 1),
            )
            if (mix)
              o.position.set(
                s.tool.x + dx * 0.14,
                height * (1 - t * t) + Math.min(0.946, s.poured / 8.41) * t * t,
                s.tool.z + dz * 0.17,
              )
            o.rotation.set(5 * t, j, t * 10 + j)
            o.scale.setScalar(0.58 + (j % 5) * 0.155)
            o.updateMatrix()
            gravel.setMatrixAt(j, o.matrix)
          }
          gravel.instanceMatrix.needsUpdate = true
        }
      }
      if (mix) {
        const level = 0.036 + Math.min(0.946, s.poured / 8.41)
        const radius = Math.min(1.12, Math.sqrt(s.spill))
        stream.visible = foam.visible = s.spill > 0.008
        stream.position.set(s.tool.x, (s.tool.y + level) / 2, s.tool.z)
        stream.scale.set(radius, Math.max(0.01, s.tool.y - level), radius)
        foam.position.set(s.tool.x, level, s.tool.z)
        foam.scale.set(0.34 * radius, 0.132 * radius, 0.35 * radius)
        cargo.visible = s.poured > 0.001
        cargo.position.set(s.goal.x, 0.036, s.goal.z)
        cargo.scale.set(1, Math.min(0.946, Math.max(0.001, s.poured / 8.41)), 1)
      }
      if (progress) {
        progress.position.x = s.source.x
        progress.scale.y = Math.max(0.001, 1 - s.passes / 12)
        progress.position.z = -6 - s.passes / 2
      }
      pickup.visible =
        (s.helper || !!s.job) &&
        !s.clay &&
        !mix &&
        !lane &&
        !s.loaded &&
        !s.done &&
        m.kind !== 'tipper' &&
        s.phase < 2
      pickup.position.x = s.source.x
      pickup.position.z = s.source.z
      if (s.platform) {
        pickup.position.y = s.source.y + 0.026
        pickup.visible &&= !s.event
      }
      landing.position.x = s.goal.x
      landing.visible =
        !s.shelfRack?.failed &&
        !(s.platform && s.event) &&
        (s.helper || !!s.job) &&
        !s.job?.delivered &&
        (!lane || s.phase === 2)
      contact.position.x = cargo.position.x
      contact.position.z = cargo.position.z
      contact.visible =
        cargo.visible &&
        !lane &&
        (m.rig !== 'float' ||
          s.berths.some(
            (q) => Math.abs(q.x - cargo.position.x) < 3 && Math.abs(q.z - cargo.position.z) < 2.8,
          ))
      contact.material.opacity = 0.47 / (1 + Math.max(0, cargo.position.y))
    },
  }
}
