import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fleet, access, groups, specialty } from '../src/fleet.js'
import { Session, drills } from '../src/sim.js'
import { modelFor } from '../src/models.js'
import { contactPatch } from '../src/consequences.js'
import { testShape, driveImpact } from '../src/contact.js'
import { controls } from '../src/controls.js'
import { world, site, hold, run, stop } from './control-drills.js'
const make = (id, lab = null, helper = false, level = 0) => {
  const m = fleet.find((m) => m.id === id)
  return new Session(m, m.heel ? world : site, level, lab, helper)
}
test('Helper off permits a single-tine lift and a gravity-driven side drop', () => {
  const f = make('titan')
  f.x = 0.465
  hold(f, 'KeyW', 2.0)
  stop(f)
  assert.equal(contactPatch(f).count, 1)
  hold(f, 'KeyE', 1.3)
  assert.equal(f.event?.title, 'Pallet tipped')
  assert.ok(Math.abs(f.boxRoll) > 1.38)
  assert.ok(f.motion?.length)
  const g = make('titan', null, true)
  g.x = 0.465
  hold(g, 'KeyW', 2.0)
  stop(g)
  hold(g, 'KeyE', 1.3)
  assert.ok(!g.loaded && !g.event)
})
test('Tip-only insertion rotates a box forward, full insertion carries it', () => {
  for (const shallow of [false, true]) {
    const s = make('titan')
    s.z = shallow ? 2.91 : 2.14
    s.updateFork()
    hold(s, 'KeyE', 1.36)
    if (shallow) {
      assert.ok(s.boxPitch < -1.33 && s.source.z < -0.35)
      assert.ok(s.event)
    } else {
      assert.ok(s.loaded)
      assert.ok(!s.event)
      hold(s, 'KeyQ', 2)
      assert.equal(s.loaded, false)
    }
  }
})
test('Free operation removes travel restriction with raised forks', () => {
  const s = make('titan')
  hold(s, 'KeyE', 5)
  hold(s, 'KeyW', 1.2)
  assert.ok(s.height > 1.5 && s.speed > 1)
})
test('Rack column response depends on striking speed, mass and direction', () => {
  const ram = (id, speed, yaw = -Math.PI / 2) => {
    const s = make(id)
    const r = s.racks.find((r) => r.x > 0 && r.z > 0)
    s.speed = speed
    s.yaw = yaw
    s.z = r.z
    s.contact = { object: r, p: { x: 4.5, y: 0.3, z: r.z }, nx: -1, nz: 0 }
    driveImpact(s, 'Rack')
    run(s, 2.5)
    return [s, r]
  }
  const [slow, r1] = ram('titan', 0.66),
    [fast, r2] = ram('titan', 3.45),
    [, r3] = ram('flt-atlas', 0.66),
    [, r4] = ram('titan', 3.45, -0.122)
  assert.ok(!slow.event && r1.damage > 0 && r1.damage < 1)
  assert.equal(fast.event.title, 'Rack collapse')
  assert.ok(r2.crush > 0.66 && Math.abs(r2.angle) > 1.1)
  assert.ok(r3.damage > r1.damage && r4.damage < r1.damage)
  assert.ok(make('titan').racks.every((r) => !r.damage))
})
test('Actual rack collision can collapse a bay. Replay poses include frame motion', () => {
  const s = make('titan')
  s.z = 8.85
  s.yaw = -Math.PI / 2
  hold(s, 'KeyW', 7)
  assert.equal(s.event?.title, 'Rack collapse')
  assert.ok(s.motion.some((p) => p.rackReplay.some((r) => r[2] > 0.5)))
})
test('Hoist overload can separate a free lift while the guided limiter holds', () => {
  for (const helper of [true, false]) {
    const s = make('spire', { percent: 184 }, helper)
    hold(s, 'KeyQ', 3)
    run(s, 1.3)
    hold(s, 'KeyG', 0.1)
    hold(s, 'KeyE', 3.6)
    if (helper) assert.ok(!s.event && s.hook.y < 2)
    else {
      assert.equal(s.event?.title, 'Hoist failure')
      assert.ok(s.lineBroken && !s.loaded)
    }
  }
})
test('An airborne release produces a dropped load', () => {
  const s = make('atlas')
  hold(s, 'KeyQ', 3)
  run(s, 1.3)
  hold(s, 'KeyG', 0.1)
  hold(s, 'KeyE', 1.8)
  hold(s, 'KeyG', 0.15)
  run(s, 2)
  assert.equal(s.event?.title, 'Load released')
  assert.ok(s.source.y < 0.02)
})
test('Tandem secondary winch changes load sharing and can cause loss of level', () => {
  const s = make('tandem')
  hold(s, 'KeyQ', 3)
  run(s, 1)
  hold(s, 'KeyG', 0.1)
  hold(s, 'KeyE', 2.1)
  hold(s, 'KeyU', 1)
  assert.ok(s.trim > 0.3 && s.share > 0.51)
  hold(s, 'KeyU', 3)
  assert.ok(s.event)
})
test('Digging changes local surface samples and conserves the material excavated', () => {
  for (const id of ['strata', 'cobalt']) {
    const s = make(id, null, true, 4),
      before = s.clay.heights.slice()
    hold(s, 'KeyQ', 4)
    const diff = before.reduce((v, h, i) => v + h - s.clay.heights[i], 0) * s.clay.step ** 2
    assert.ok(diff >= (s.mass / 1750) * 0.96 && Math.abs(diff - s.clay.volume) < 0.0001 && s.loaded)
  }
})
test('Orion fork plane and coupler positions agree with boom tip and keep clear of front cross member', async () => {
  const m = fleet[6],
    rig = await modelFor(m),
    s = make(m.id)
  const mount = rig.root.getObjectByName('Quick coupler')
  const tip = rig.root.getObjectByName('Telescope 2')
  for (const height of [0.067, 0.09, 0.22, 0.71, 1, 1.5, 2.7, 3.99, 5.1])
    for (const reach of [0, 0.44, 0.95, 1.55])
      for (const tilt of [-0.07, 0, 0.09, 0.15]) {
        Object.assign(s, { height, reach, tilt })
        s.updateFork()
        rig.update(s)
        rig.root.updateMatrixWorld(true)
        const end = tip.localToWorld(tip.position.clone().set(0, 0, 0))
        const pin = mount.localToWorld(mount.position.clone().set(0.086, 0.975, 0.366))
        assert.ok(end.distanceTo(pin) < 0.002)
        if (height < 1.16) assert.ok(pin.z < -2.45)
        const centre = mount.localToWorld(pin.clone().set(0, 0, -0.6))
        assert.ok(Math.abs(centre.y - s.fork.y) < 0.001 && Math.abs(centre.z + s.z - s.fork.z) < 0.001)
      }
})
for (const m of fleet.slice(31))
  test(m.name + ' | mixed free controls and finite transforms', async () => {
    const s = make(m.id, { percent: 112 })
    const rig = await modelFor(m)
    for (const [codes] of controls(m))
      for (const key of codes.split(' ')) {
        hold(s, key.length === 1 ? 'Key' + key : key, 0.32)
        rig.update(s, 1 / 120)
        rig.root.updateMatrixWorld(true)
        rig.root.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
        assert.ok([s.mass, s.stability, s.usage, s.origin.x, s.origin.y, s.origin.z].every(Number.isFinite))
      }
  })
test('232 drill starts expose a finite origin, goal, reference mass and contact envelope', () => {
  let count = 0
  for (const m of fleet)
    for (let i = 0; i < drills(m).length; i++) {
      const s = make(m.id, null, true, i)
      stop(s)
      count++
      assert.ok(
        [
          s.origin.x,
          s.origin.y,
          s.origin.z,
          s.goal.x,
          s.goal.y,
          s.goal.z,
          s.mass,
          s.stability,
          s.distance,
        ].every(Number.isFinite),
        m.id + ' ' + i,
      )
    }
  assert.equal(count, 232)
})

test('A low backrest strike moves the pallet along the ground without overturning it', () => {
  const s = make('titan')
  hold(s, 'KeyW', 3)
  assert.ok(!s.event && s.source.z < -0.3 && !s.boxPitch && !s.boxRoll)
  assert.ok(s.contacts > 0 && !s.loaded)
})
test('The pallet stays in the local frame of the articulated carriage', () => {
  const s = make('aisle')
  s.z = s.source.z + s.m.heel + 0.6
  s.updateFork()
  hold(s, 'KeyE', 1)
  assert.ok(s.loaded)
  s.joint = 0.46
  s.updateFork()
  assert.ok(Math.abs(s.source.yaw - s.fork.yaw) < 1e-5)
  assert.ok(Math.abs(contactPatch(s).x) < 0.005)
  assert.ok(Math.abs(contactPatch(s).z - 0.6) < 0.005)
})

test('Free mode flatbed supports a centred stack but not one beyond its edge', () => {
  for (const offset of [0, 1.49]) {
    const s = make('titan', null, false, 6)
    s.loaded = true
    s.fill = 1
    s.phase = 2
    s.x = offset
    s.z = s.goal.z + s.m.heel + 0.6
    s.height = 1.52
    s.updateFork()
    hold(s, 'KeyQ', 2.2)
    if (offset) {
      assert.equal(s.event?.title, 'Unsupported landing')
      assert.ok(Math.abs(s.boxRoll) > 1.21)
    } else {
      assert.equal(s.event, null)
      assert.ok(!s.loaded && s.phase === 3)
      assert.equal(s.source.y, s.shelf)
      assert.ok(s.fork.y > s.shelf + 0.05)
    }
  }
})

for (const m of fleet.filter((m) => m.heel && m.variant !== 'jack')) {
  test(m.name + ' | unassisted flatbed transfer on analogue controls without impact', () => {
    const key = { KeyW: 1, ShiftLeft: 1 }
    const s = new Session(m, { bounds: { x: 31, z: 40 }, obstacles: [] }, 6, null, false)
    run(s, 33, key, () => s.fork.z <= s.source.z + 0.235)
    stop(s)
    const patch = contactPatch(s)
    hold(s, 'KeyE', 0.73)
    assert.ok(s.loaded && patch.count === 2)
    run(s, 43, key, () => s.distance < 2)
    stop(s)
    run(s, 12, { KeyE: 1 }, () => s.height >= 1.4)
    run(
      s,
      13,
      () => ({ KeyW: Math.min(1, 0.7 * s.distance), ShiftLeft: 1 }),
      () => s.distance < 0.261,
    )
    stop(s)
    const d = s.distance
    hold(s, 'KeyQ', 1.5)
    assert.ok(s.phase === 3 && d < s.radius)
    run(s, 11, { KeyS: 1, ShiftLeft: 1 }, () => s.fork.z > s.goal.z + 2)
    stop(s)
    hold(s, 'KeyQ', 10)

    assert.ok(s.done && !s.event && !s.loaded && s.source.y === s.shelf)
    assert.equal(s.contacts, 0)
  })
}

test('Same truck, speed and turn in free mode, changing only lift height changes the outcome', () => {
  const turn = (duration) => {
    const s = new Session(fleet[0], { bounds: { x: 31, z: 40 }, obstacles: [] }, 5, null, false)
    run(s, 33, { KeyW: 1, ShiftLeft: 1 }, () => s.fork.z <= s.source.z + 0.235)
    stop(s)
    hold(s, 'KeyE', duration)
    assert.ok(s.loaded)
    hold(s, 'KeyW', 2.8)
    const speed = s.speed
    run(s, 2, { KeyW: 1, KeyD: 0.59 })
    return { s, speed }
  }
  const low = turn(1),
    high = turn(8)
  assert.ok(Math.abs(low.speed - high.speed) < 0.002)
  assert.equal(low.s.event, null)
  assert.equal(high.s.event?.title, 'Side rollover')
  assert.ok(high.s.tipAngle > 0.25 && high.s.tipAngle < 1.4)
  run(high.s, 2)
  assert.ok(high.s.tipAngle > 1.4)
})
