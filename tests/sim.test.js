import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Session, rad, dist, clamp } from '../src/sim.js'
import { lifts } from '../src/lifts.js'
import { cranes, trucks, tip, toolTip } from '../src/heavy.js'
import { controls } from '../src/controls.js'
const fleet = [...lifts, ...cranes, ...trucks]
import { world, site, step, run, stop, hold, drive, play } from './control-drills.js'
test('Original 31 machines, including mixer', () => {
  assert.equal(new Set(fleet.map((m) => m.id)).size, 31)
  for (const list of [lifts, cranes, trucks]) assert.equal(list.length, list === trucks ? 11 : 10)
})
for (const m of fleet)
  for (let level = 0; level < 3; level++)
    test(m.name + ' / ' + (level + 1) + ' input-driven completion', () => play(m, level))
test('rear swing, stopping and bounds', () => {
  const s = new Session(lifts[0], world)
  run(s, 0.42, { KeyW: 1, KeyA: 1 })
  assert.ok(s.yaw > 0 && s.x > 0)
  stop(s)
  assert.equal(s.speed, 0)
  hold(s, 'KeyS', 26)
  assert.ok(s.issues.length)
  assert.ok(Math.abs(s.x) < 6)
})
test('cannot take load high or through its sides', () => {
  const s = new Session(lifts[0], world)
  hold(s, 'KeyE', 1)
  hold(s, 'KeyW', 16)
  assert.equal(s.loaded, false)
  assert.ok(s.z > 2.9)
  const side = new Session(lifts[0], world)
  side.x = 0.4
  hold(side, 'KeyW', 8)
  hold(side, 'KeyE', 1)
  assert.equal(side.loaded, false)
  assert.ok(side.z > 2.9)
})
test('high forks inhibit travel, limit and controls respected', () => {
  for (const m of lifts) {
    const s = new Session(m, world)
    hold(s, 'KeyE', 18)
    assert.equal(s.height, m.maxLift)
    hold(s, 'KeyW', 1)
    assert.equal(s.z, 7)
    hold(s, 'KeyQ', 35)
    assert.equal(s.height, 0.067)
  }
})
test('sway follows slew acceleration and dissipates', () => {
  const s = new Session(cranes[0], site)
  hold(s, 'KeyG', 0.2)
  assert.ok(!s.loaded)
  hold(s, 'KeyA', 1.3)
  assert.ok(s.swing > 1)
  run(s, 18)
  assert.ok(s.swing < 0.6)
})
test('all fleet state and transforms remain finite over mixed inputs', () => {
  for (const m of fleet) {
    const s = new Session(m, m.heel ? world : site)
    for (const [keys] of controls(m)) {
      for (const key of keys.split(' ')) {
        hold(s, key.length === 1 ? 'Key' + key : key, 0.68)
        const v = m.heel ? Object.values(s.fork) : m.pivot ? tip(m, s) : toolTip(m, s)
        assert.ok(v.every(Number.isFinite), m.id)
      }
    }
  }
})
for (const m of lifts)
  test(m.name + ' / 4 input-driven rack placement', () => {
    const s = new Session(m, world, 3)
    hold(s, 'KeyW', 9)
    stop(s)
    hold(s, 'KeyE', 0.56)
    run(s, 23, { KeyW: 1 }, () => s.distance < 1.55)
    stop(s)
    assert.ok(s.distance > 1.25 && s.distance < 1.8, 'staging ' + s.distance)
    run(s, 10, { KeyE: 1 }, () => s.height > 1.251)
    run(s, 10, { KeyW: 1 }, () => s.distance < 0.091)
    stop(s)
    assert.ok(s.near, 'shelf ' + s.distance + ' ' + s.msg)
    hold(s, 'KeyQ', 1.7)
    assert.equal(s.phase, 3)
    assert.equal(s.source.y, 1.05)
    run(s, 10, { KeyS: 1 }, () => s.steps[3].startsWith('Stop'))
    stop(s)
    hold(s, 'KeyQ', 7)
    assert.ok(s.done && !s.event, JSON.stringify([s.phase, s.height, s.speed, s.distance, s.msg]))
  })

for (const m of fleet) test(m.name + ' / live yard input-driven completion', () => play(m, m.heel ? 4 : 3))

for (const m of [...cranes, ...trucks])
  for (let level = 0; level < 4; level++)
    test(m.name + ' / ' + (level + 1) + ' rain completion', () => play(m, level, 'rain'))
