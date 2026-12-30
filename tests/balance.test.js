import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Session } from '../src/sim.js'
import { trucks, cranes } from '../src/heavy.js'
import { lifts } from '../src/lifts.js'
import { balanceProfiles, assess, fixed, craneRating } from '../src/balance.js'
import { testShape, driveImpact, liftingContact } from '../src/contact.js'
const world = { bounds: { x: 31, z: 40 }, obstacles: [] }
const run = (s, k, t) => {
  for (let i = 0; i < 120 * t && !s.done; i++) s.tick(1 / 120, k)
}
const pick = (s) => {
  run(s, { KeyW: 1 }, 9)
  run(s, { Space: 1 }, 1)
  run(s, { KeyE: 1 }, 0.7)
}
const rig = (s) => {
  run(s, { KeyQ: 1 }, 3)
  run(s, {}, 1.3)
  run(s, { KeyG: 1 }, 0.1)
  assert.ok(s.loaded)
  run(s, { KeyE: 1 }, 3.6)
}
test('Each unit has its own support and mass profile', () => {
  const fleet = [...lifts, ...cranes, ...trucks]
  assert.equal(new Set(fleet.map((m) => JSON.stringify(balanceProfiles[m.id]))).size, 31)
})
for (const m of [...lifts, ...trucks]) {
  test(m.name + ' | body contact and load transfer', () => {
    const wall = { x: 1.1, z: 0, w: 1.6, d: 16 }
    const s = new Session(m, { ...world, obstacles: [wall] }, 0, { percent: 130, bias: 0.51, slope: 0 })
    s.x = 0.32 - m.length * 0.5
    s.yaw = -Math.PI * 0.5
    s.z = 0
    assert.ok(testShape(s, s, m.width, m.length))
    s.speed = 3.1
    driveImpact(s, 'Obstacle')
    assert.equal(s.contacts, 1)
    assert.ok(s.impactEnergy > 0 && s.impact > 0)
    assert.ok(s.speed < 0)
    const tilt = new Session(m, world, 0, { percent: 135, slope: 24, bias: 0.62 })
    const flat = new Session(m, world, 0, { percent: 135, slope: 0, bias: 0.62 })
    for (const t of [flat, tilt]) {
      if (m.kind !== 'roller' && m.kind !== 'dozer') {
        t.fill = 1
        t.loaded = true
      }
      if (m.heel) {
        t.height = 1.25
        t.updateFork()
      }
      if (m.kind === 'dozer') t.displaced = 0.92
      assess(t, 0)
      assert.ok(t.usage > 1)
      assert.ok(Number.isFinite(t.stability))
      assert.equal(t.normalRight + t.normalLeft, 1)
      assert.equal(t.normalRear + t.normalFront, 1)
    }
    assert.ok(tilt.normalRight !== flat.normalRight)
  })
}
for (const m of cranes)
  test(m.name + ' | hook contact, radius, and overload response', () => {
    const s = new Session(m, world, 0, { percent: 130, support: 44 })
    assert.ok(craneRating(m, 9, m.minExt) >= craneRating(m, 15, m.maxExt))
    rig(s)
    if (fixed(m)) {
      assert.ok(
        !s.event && s.hook.y < 1.95 && s.usage > 1 && s.issues.some((i) => i.text.includes('Hoist limit')),
      )
    } else {
      assert.ok(s.event && s.tipAngle > 0.2 && s.maxRisk > 1)
      assert.ok([s.head.x, s.hook.y, s.hook.z].every(Number.isFinite))
    }
    const hit = new Session(m, world)
    hit.solids = [{ x: 1.12, z: 0, w: 1, d: 5, h: 5 }]
    hit.loaded = true
    hit.fill = 1
    hit.hook = { x: 0, y: 3, z: 0 }
    hit.head = { x: 0, y: 13, z: 0 }
    hit.rope = 10
    hit.vx = 1.4
    liftingContact(hit, { ...hit.hook }, 1.9)
    assert.ok(hit.vx < 0 && hit.contacts === 1 && hit.hook.x < 0)
  })
test('TITAN at 155 percent loses front support and drops the pallet under gravity', () => {
  const s = new Session(lifts[0], world, 0, { percent: 155 })
  pick(s)
  run(s, {}, 5)
  assert.ok(s.done && s.event && s.loose && s.loose.y < 0.001)
  assert.ok(s.tipAngle > 0.05 && s.normalRear === 0)
})
test('Granite spills its bed load during a lateral rollover', () => {
  const s = new Session(trucks[0], world, 0, { percent: 140, slope: 29, bias: 0.82 })
  run(s, { Space: 1 }, 4.1)
  assert.equal(s.event?.title, 'Side rollover')
  assert.ok(s.tipAngle > 1.25 && s.spillSite && s.spilled > 0.5)
  assert.ok(Math.abs(s.spilled + s.fill - 1) < 0.002)
})
test('An off-centre pallet can slip clear at a high-impact stop', () => {
  const s = new Session(lifts[0], world, 0, { percent: 48, bias: 0.16 })
  pick(s)
  assert.ok(s.loaded)
  s.speed = 4.8
  s.contact = { nx: 0, nz: 1, p: s.fork, object: { tag: 'Racking' } }
  driveImpact(s, 'Racking')
  run(s, {}, 4.8)
  assert.ok(s.event && s.loose && s.contacts > 0)
})
test('A glancing blow retains more tangential than normal velocity', () => {
  const s = new Session(trucks[0], world)
  s.speed = 4.8
  s.yaw = -0.3
  s.contact = { nx: -1, nz: 0, p: s, object: { tag: 'Test wall' } }
  driveImpact(s, 'Test wall')
  assert.ok(s.speed > 2.3 && s.speed < 4.8)
})
test('The mixer outlet interlock holds, then concrete mass decreases as the drum reverses', () => {
  const m = trucks.at(-1)
  const s = new Session(m, world, 0)
  run(s, { KeyX: 1 }, 1)
  assert.equal(s.fill, 1)
  s.z = 0.23
  s.updateTool()
  run(s, { KeyE: 1 }, 2.8)
  assert.ok(s.phase === 2)
  run(s, { KeyW: 1 }, 0.4)
  assert.equal(s.speed, 0)
  run(s, { KeyX: 1 }, 0.35)
  assert.equal(s.poured, 0)
  run(s, { KeyX: 1 }, 2.4)
  assert.ok(s.rpm < 0 && s.poured > 0 && s.fill < 1)
  assert.ok(Math.abs(s.poured * 2400 + s.mass * s.fill - s.mass) < 0.001)
  run(s, { KeyX: 1 }, 5)
  run(s, { KeyQ: 1 }, 4)
  assert.ok(s.done && !s.event)
})
test('High loading triggers hydraulic relief on both excavators', () => {
  for (const m of trucks.filter((m) => m.kind === 'excavator')) {
    const s = new Session(m, world, 0, { percent: 200 })
    run(s, { KeyQ: 1 }, 3.5)
    assert.ok(s.loaded)
    run(s, { KeyE: 1 }, 0.35)
    assert.ok(s.lift < 0.07 && s.issues.some((i) => i.text.startsWith('Hydraulic')))
  }
})

test('Optional stack intercepts a moving forklift and records energy once', () => {
  const s = new Session(lifts[0], world, 0, { percent: 42, obstacle: true })
  pick(s)
  run(s, { KeyW: 1 }, 4)
  assert.ok(s.contacts === 1 && s.impactPeak > 0)
  assert.ok(s.strike.name === 'Test stack')
  assert.ok(s.z > s.testBlock.z + 1.75)
})
test('The slewing load cannot pass through an optional test stack', () => {
  const s = new Session(cranes[0], world, 0, { percent: 48, obstacle: true })
  run(s, { KeyQ: 1 }, 3)
  run(s, {}, 1.3)
  run(s, { KeyG: 1 }, 0.1)
  run(s, { KeyE: 1 }, 1.6)
  run(s, {}, 0.8)
  run(s, { KeyD: 1 }, 4)
  assert.ok(s.contacts > 0 && s.strike.name === 'Test stack')
  assert.ok(s.hook.x < s.testBlock.x)
})
