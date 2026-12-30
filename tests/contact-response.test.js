import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Session } from '../src/sim.js'
import { groups, fleet } from '../src/fleet.js'
import { accessPose, articulated, roofContact, padPosition } from '../src/access.js'
import { behaviour, slewingMass, loadMotion } from '../src/response.js'
import { modelFor } from '../src/models.js'
import { world, site, hold, run } from './control-drills.js'
import { Vector3 } from 'three'
const dt = 1 / 120
function flat(m, load = 30) {
  return new Session(m, { bounds: { x: 44, z: 56 }, obstacles: [] }, 0, { percent: load }, false)
}
function hit(m, high, v, yaw = 0, load = 30, wet = false) {
  const s = flat(m, load)
  s.height = high
  s.speed = v
  s.source.yaw = s.yaw = yaw
  s.z = Math.cos(yaw) * (m.heel + 1.75)
  s.x = Math.sin(yaw) * (m.heel + 1.75)
  if (wet) {
    s.place = 'freight'
    s.weather = 'rain'
  }
  s.updateFork()
  for (let i = 0; i < 30; i++) {
    s.tick(dt, { KeyW: v / m.speed })
    assert.ok(Number.isFinite(s.source.z))
    if (s.pushing || s.event) break
  }
  return s
}
for (const m of groups[0]) {
  test(m.name + ' | low contact translates a free load, never rolls it back', () => {
    const v = m.speed * 0.945
    const s = hit(m, 0.215, v)
    run(s, 0.46, { KeyW: 0.85 })
    assert.ok(!s.event && !s.loaded && s.source.z < -0.094, JSON.stringify([s.source, s.event]))
    assert.equal(s.boxPitch, 0)
    assert.equal(s.boxRoll, 0)
    const z = s.source.z
    run(s, 2, { Space: 1 })
    assert.ok(s.source.z < z && Math.abs(s.freeVz) < 0.01)
  })
  test(m.name + ' | push with both blades fully inserted, then keep driving while lifting', () => {
    const s = new Session(m, world, 0, null, false)
    run(s, 12, { KeyW: 1 }, () => s.source.z < -0.55)
    assert.ok(s.source.z < -0.55 && !s.loaded)
    const z = s.source.z
    run(s, 0.72, { KeyE: 1, KeyW: 1 })
    assert.ok(s.source.z < z - 0.1 && s.loaded && !s.event)
    assert.equal(s.boxPitch, 0)
  })
  test(m.name + ' | shallow support tips away from the contact at an oblique heading', () => {
    const s = flat(m),
      a = 1.059
    s.source.yaw = s.yaw = a
    s.z = Math.cos(a) * (m.heel + 1.269)
    s.x = Math.sin(a) * (m.heel + 1.269)
    s.updateFork()
    hold(s, 'KeyE', 2.2)
    assert.ok(s.event && s.boxPitch < -1.46)
    assert.ok(Math.sin(a) * s.source.x + Math.cos(a) * s.source.z < -0.4)
  })
}
test('High-speed contact crosses the far skid with no reverse component, at multiple headings', () => {
  for (const a of [0, 0.73, -1.62, Math.PI]) {
    const s = hit(fleet[0], 1.017, 3.55, a)
    assert.equal(s.event?.title, 'Pallet overturned')
    let last = 0
    for (let i = 0; i < 200; i++) {
      s.tick(dt, {})
      const leading = s.source.x * Math.sin(a) + s.source.z * Math.cos(a) + Math.sin(s.boxPitch)
      assert.ok(leading < last + 0.0005)
      last = leading
    }
    assert.ok(s.boxPitch < -1.54)
    assert.ok(last < -1.47)
  }
})
test('Loose load settles on a supporting face and cannot pass through a barrier', () => {
  for (const [pitch, expected] of [
    [-0.23, 0],
    [-1.17, -Math.PI / 2],
  ]) {
    const s = flat(fleet[0])
    s.solids.push({ x: 0, z: -2, w: 4, d: 0.25, h: 3, tag: 'Barrier' })
    s.event = { title: 'Pallet lost' }
    s.loose = { x: 0, y: 0.01, z: 0, roll: 0, pitch: 0, yaw: 0, vx: 0, vy: 0, vz: -5 }
    s.boxPitch = pitch
    run(s, 2)
    assert.ok(Math.abs(s.boxPitch - expected) < 0.001)
    const projection = 0.585 * Math.abs(Math.cos(s.boxPitch)) + 1.044 * Math.abs(Math.sin(s.boxPitch))
    assert.ok(s.source.z - projection >= -1.876)
  }
})
test('Speed, height, floor friction and load mass govern overturning', () => {
  const m = fleet[0]
  for (const [h, v, kg, wet] of [
    [1, 0.61, 30, false],
    [0.32, 3.5, 30, false],
    [1, 3.48, 120, false],
    [1, 3.48, 30, true],
  ]) {
    const s = hit(m, h, v, 0, kg, wet)
    assert.ok(s.pushing && !s.event)
  }
  const light = hit(m, 0.3, 3.41, 0, 19),
    heavy = hit(m, 0.3, 3.41, 0, 104)
  assert.ok(heavy.speed < light.speed && Math.abs(heavy.freeVz) < Math.abs(light.freeVz))
})
test('Continued thrust cannot push the pallet through a concrete barrier', () => {
  const s = hit(fleet[0], 0.25, 2.81)
  s.solids.push({ x: 0, z: -1.64, w: 4, d: 0.28, h: 2, tag: 'Barrier' })
  run(s, 3, { KeyW: 1 })
  assert.ok(s.source.z >= -0.911)
  assert.ok(s.fork.z - s.source.z > 1.01)
})
for (const m of groups[3]) {
  test(m.name + ' | basket and actuator travel, leg contact and return', async () => {
    const s = flat(m),
      model = await modelFor(m)
    const cab = model.root.getObjectByName('Self levelling platform')
    assert.ok(cab)
    for (let t = 0; t <= 60; t++) {
      s.lift = t / 60
      s.extension = m.boom || m.scissor ? t / 60 : 0
      s.slew = m.boom ? Math.sin(t * 0.1) * 0.72 : 0
      s.elbow = articulated(m) ? t / 60 : 0
      s.leg = m.legs ? t / 60 : 0
      model.update(s, dt)
      model.root.updateMatrixWorld(true)
      const p = accessPose(m, s)
      assert.ok(cab.position.distanceTo(new Vector3(...p.tip)) < 1e-6)
      assert.equal(cab.rotation.x, 0)
      assert.equal(cab.rotation.z, 0)
      if (m.boom) {
        const end = model.root.getObjectByName('Levelling knuckle')
        assert.ok(end.getWorldPosition(new Vector3()).distanceTo(new Vector3(...p.end)) < 1e-6)
        const count = articulated(m) ? 3 : 4
        const stages = Array.from({ length: count }, (_, i) =>
          model.root.getObjectByName('Telescopic section ' + (i + 1)),
        )
        const distal = stages.at(-1)
        if (articulated(m)) {
          const riser = model.root.getObjectByName('Riser assembly')
          const wrist = model.root.getObjectByName('Elbow yoke')
          const lower = riser.localToWorld(new Vector3(0, 0, -p.first))
          const upper = wrist.getWorldPosition(new Vector3())
          assert.ok(lower.distanceTo(new Vector3(...p.riser)) < 1e-6)
          assert.ok(upper.y - lower.y > 0.41 && Math.hypot(lower.x - upper.x, lower.z - upper.z) < 1e-6)
        }
        const start = accessPose(m, {}).ext - (count - 1) * 0.191
        for (let i = 1; i < count; i++) {
          const travel = stages[i - 1].position.z - stages[i].position.z
          assert.ok(travel >= 0.191 - 1e-6, 'collars must be staggered')
          assert.ok(start - travel > 0.2, 'nested boom must remain engaged')
          const sleeve = stages[i].getObjectByName('Pressed boom section')
          sleeve.geometry.computeBoundingBox()
          assert.ok(Math.abs(sleeve.geometry.boundingBox.min.z + start) < 1e-5)
        }
        assert.ok(distal.localToWorld(new Vector3(0, 0, -start)).distanceTo(new Vector3(...p.end)) < 1e-6)
      }
      if (m.legs) {
        const end = padPosition(m, -1, -1, s.leg)
        assert.ok(end[1] >= 0)
        assert.equal(end[1] < 0.000001, s.leg >= 0.94)
        const pad = model.root.getObjectByName('Levelling jack')
        assert.ok(pad.position.distanceTo(new Vector3(...end)) < 1e-6)
      }
      if (m.scissor) {
        const rest = model.root.getObjectByName('Fixed boarding platform')
        assert.equal(rest.position.z, 0)
        assert.equal(rest.position.y, cab.position.y)
        assert.ok(Math.abs(cab.position.z + s.extension * m.reach) < 1e-6)
      }
    }
  })
}
test('Truck boom cannot pass through the road cab while low, but clears it high', () => {
  const m = fleet.find((m) => m.id === 'service')
  assert.ok(roofContact(m, { lift: 0, slew: Math.PI }))
  assert.ok(!roofContact(m, { lift: 1, slew: Math.PI }))
  const s = flat(m)
  hold(s, 'KeyX', 15)
  assert.ok(s.slew < 2.51 && !roofContact(m, s))
})
for (const m of groups[1].filter((m) => !['float', 'air'].includes(m.rig))) {
  test(m.name + ' | suspended mass increases drive inertia, hold arrests the drive', () => {
    const s = flat(m, 84)
    const empty = slewingMass(s)
    s.loaded = true
    assert.ok(slewingMass(s) > empty)
    s.loaded = false
    hold(s, 'KeyD', 0.4)
    assert.ok(Math.abs(s.slideV || s.slewV) > 0)
    run(s, 2.2, { Space: 1 })
    assert.ok(Math.abs(s.slideV || s.slewV) < 0.001)
  })
}
for (const m of groups[2]) {
  test(m.name + ' | attachment responds to load and tool input', () => {
    const s = flat(m)
    assert.ok(behaviour[m.id])
    if (m.kind === 'roller') {
      hold(s, 'KeyJ', 0.49)
      assert.ok(s.highAmplitude)
      hold(s, 'KeyF', 1)
      assert.ok(s.vibration > 0.9)
    } else if (m.kind === 'mixer') {
      hold(s, 'KeyE', 2.54)
      hold(s, 'KeyX', 3)
      assert.ok(s.rpm < 0 && s.fill < 1)
    } else if (m.kind === 'dozer') {
      hold(s, 'KeyQ', 2.4)
      hold(s, 'KeyX', 1.2)
      assert.ok(s.lift < 0.05 && s.curl > 0.25)
    } else {
      s.loaded = true
      s.fill = 1
      s.acceleration = -9
      for (let i = 0; i < 72; i++) loadMotion(s, dt)
      assert.ok(s.fill < 0.98 && Math.abs(1 - s.fill - s.spilled) < 0.00001)
      assert.ok(Number.isFinite(s.spillSite.y))
    }
  })
}
