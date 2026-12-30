import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Session, rad } from '../src/sim.js'
import { cranes, trucks } from '../src/heavy.js'
import { lifts } from '../src/lifts.js'
const clear = { bounds: { x: 31, z: 40 }, obstacles: [] }
const input = (s, sec, k = {}) => {
  for (let j = 0; j < Math.round(sec * 120); j++) s.tick(1 / 120, k)
}
test('third drill shows stationary worker immediately in initial hazard cases', () => {
  for (const m of [...cranes, ...trucks.filter((v) => ['roller', 'tipper', 'dozer'].includes(v.kind))]) {
    const s = new Session(m, clear, 2)
    assert.ok(s.worker)
    input(s, 2)
    assert.equal(s.worker.elapsed, 0)
    input(s, 7.25, { Space: 1 })
    assert.ok(!s.worker && s.clear)
  }
})
test('delivery crossing stops a truck when the path is occupied', () => {
  const s = new Session(lifts[0], clear, 2)
  input(s, 8, { KeyW: 1 })
  input(s, 0.35, { KeyE: 1 })
  assert.ok(s.loaded && s.worker)
  const z = s.z
  input(s, 2, { KeyW: 1 })
  assert.equal(s.z, z)
  assert.ok(s.issues.length)
  input(s, 6, { Space: 1 })
  assert.ok(s.clear)
  input(s, 0.4, { KeyW: 1 })
  assert.ok(s.z < z)
})
test('load at height cannot tilt forward', () => {
  const s = new Session(lifts[0], clear)
  input(s, 8, { KeyW: 1 })
  input(s, 4.7, { KeyE: 1 })
  assert.ok(s.height > 1.25)
  input(s, 2, { KeyZ: 1 })
  assert.ok(s.tilt >= 0)
  input(s, 3, { KeyW: 1 })
  assert.equal(s.speed, 0)
})
test('unsupported crane motion triggers a stop with a grounded load', () => {
  const s = new Session(cranes[0], clear)
  input(s, 2.5, { KeyQ: 1 })
  input(s, 0.9)
  input(s, 0.1, { KeyG: 1 })
  const start = s.slew
  input(s, 0.7, { KeyA: 1 })
  assert.equal(s.slew, start)
  assert.ok(s.issues.length)
})
test('crane minimum radius and rope stay finite at extremes', () => {
  for (const m of cranes) {
    const s = new Session(m, clear)
    input(s, 20, { KeyW: 1, KeyF: 1, KeyE: 1, KeyA: 1 })
    input(s, 24, { KeyS: 1, KeyR: 1, KeyQ: 1, KeyD: 1 })
    assert.ok(s.hook.y >= 0.249 && s.rope > 0 && Number.isFinite(s.swing))
    assert.ok(s.extension <= m.maxExt && s.extension >= m.minExt)
    assert.ok(s.boom >= m.minBoom * rad && s.boom <= m.maxBoom * rad)
  }
})
test('tipper refuses a moving discharge and stops when body is up', () => {
  const s = new Session(trucks[0], clear)
  input(s, 1, { KeyW: 1, KeyE: 1 })
  assert.equal(s.lift, 0)
  // Brake when the rear is a stopping distance from the pad.
  for (let i = 0; i < 1300 && s.distance > (s.speed * s.speed) / 9.8; i++) s.tick(1 / 120, { KeyW: 1 })

  input(s, 1.6, { Space: 1 })
  assert.equal(s.phase, 1)
  input(s, 1.9, { KeyE: 1 })
  assert.ok(s.lift > 0.1)
  const pos = s.z
  input(s, 1.3, { KeyW: 1 })
  assert.equal(s.z, pos)
})
