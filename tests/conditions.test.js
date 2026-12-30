import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Session } from '../src/sim.js'
import { lifts } from '../src/lifts.js'
import { trucks, cranes } from '../src/heavy.js'
import { analogue, gamepad } from '../src/analogue.js'
import { junction } from '../src/conditions.js'
const world = { bounds: { x: 30, z: 40 }, obstacles: [] }
function run(s, seconds, k = {}) {
  for (let i = 0; i < seconds * 120; i++) s.tick(1 / 120, k)
}
test('Outdoor rain increases the Granite stopping distance from the same initial speed', () => {
  const stop = (weather) => {
    const s = new Session(trucks[0], world)
    s.weather = weather
    s.speed = 4
    const start = s.z
    run(s, 3, { Space: 1 })
    assert.equal(s.speed, 0)
    return start - s.z
  }
  const dry = stop('day'),
    wet = stop('rain')
  console.log('Granite simulated stop from 4 m/s dry and wet (m)', dry.toFixed(3), wet.toFixed(3))
  assert.ok(wet > dry * 1.08)
})
test('Wet steel changes available grip and the indoor surface stays dry', () => {
  const s = new Session(trucks[0], world)
  s.weather = 'rain'
  s.z = 0
  run(s, 0.05)
  const grip = s.grip
  s.z = 6.8 + s.m.wheelbase / 2
  run(s, 0.05)
  assert.equal(s.surface, 'steel')
  assert.ok(s.grip < grip)
  const hall = new Session(lifts[0], world)
  hall.weather = 'rain'
  run(hall, 1)
  assert.equal(hall.wetness, 0)
  assert.equal(hall.wind.x, 0)
})
test('Cone impact displaces and tips the cone with one strike recorded', () => {
  const s = new Session(trucks[0], world)
  const cone = s.cones[0]
  Object.assign(cone, { x: 0.13, z: s.z - s.m.length / 2 - 0.15 })
  const start = cone.z
  s.speed = 2.1
  run(s, 1.35, { Space: 1 })
  assert.equal(s.coneCount, 1)
  assert.ok(cone.z < start - 0.2 && cone.tilt > 1.3)
})
test('Crossing vehicle waits for first input. A full stop and a horn are both required', () => {
  const s = new Session(trucks[0], world, 3)
  const a = s.traffic
  s.weather = 'rain'
  run(s, 3)
  assert.equal(a.active, false)
  run(s, 11, { KeyW: 1 })
  assert.ok(a.clear && !a.ok && s.hold && s.speed === 0)
  run(s, 0.1, { KeyB: 1 })
  assert.ok(a.ok && a.signal && !s.hold)
  run(s, 1, { KeyW: 1 })
  assert.ok(s.speed > 0)
})
test('A released load cannot freeze a crossing that is already active', () => {
  const s = new Session(lifts[0], world, 4)
  Object.assign(s, { started: true, loaded: true, z: 5.8 })
  s.updateFork()
  junction(s, 0.01, { KeyB: 1 })
  assert.ok(s.hold)
  s.loaded = false
  for (let i = 0; i < 1440; i++) junction(s, 1 / 120, {})
  assert.ok(s.traffic.ok && !s.hold)
})
test('Signal poles and hopper lip participate in collision checks', () => {
  const s = new Session(trucks[0], world, 3)
  s.x = 5.08
  s.z = s.traffic.z + 3.19
  assert.match(s.blocked(), /Signal post/)
  for (const m of trucks.filter((t) => t.kind === 'excavator')) {
    const e = new Session(m, world, 3)
    Object.assign(e.tool, { x: e.goal.x, z: e.goal.z + 1.72, y: 0.6 })
    assert.match(e.blocked(), /Hopper lip/)
    e.tool.y = 1.1
    assert.equal(e.blocked(), '')
  }
})
test('Gusts exert drag on all ten crane hooks and move them off vertical', () => {
  for (const m of cranes) {
    const normal = new Session(m, world)
    const gust = new Session(m, world, 3)
    run(normal, 2)
    run(gust, 2)
    assert.ok(gust.dragForce > normal.dragForce && gust.peakSwing > normal.peakSwing, m.id)
    assert.equal(gust.deck, 0.86)
    assert.ok(Number.isFinite(gust.hook.y))
  }
})
test('Analogue demand has a neutral zone, scaled steering and family-specific mappings', () => {
  for (const m of [...lifts, ...cranes, ...trucks]) {
    assert.deepEqual(analogue(m, -0.06, 0.08), {})
    const out = analogue(m, 0.6, -1)
    assert.ok(out.KeyD > 0.1 && out.KeyD < 0.6)
    assert.equal(out[m.pivot && m.kind !== 'boom' ? 'KeyE' : 'KeyW'], 1)
    assert.deepEqual(gamepad(m, { mapping: '' }), {})
    const buttons = Array.from({ length: 16 }, (_, i) => ({
      pressed: [0, 4, 5, 15].includes(i),
      value: i === 7 ? 0.67 : 0,
    }))
    const keys = gamepad(m, { mapping: 'standard', buttons, axes: [-0.44, 0.84, 0.74, -0.88] })
    assert.equal(keys[m.pivot ? 'KeyG' : 'KeyB'], 1)
    assert.ok(keys.Space && keys.ShiftLeft && keys.KeyA)
    if (m.kind === 'excavator') assert.ok(keys.KeyI && keys.KeyR === 0.67)
    assert.ok(Object.values(keys).every((x) => Number.isFinite(x) && x >= 0 && x <= 1))
  }
})
