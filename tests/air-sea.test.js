import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, Box3 } from 'three'
import { Session } from '../src/sim.js'
import { fleet } from '../src/fleet.js'
import { tip } from '../src/heavy.js'
import { modelFor } from '../src/models.js'
import { upperContact } from '../src/envelopes.js'
import { liftingContact } from '../src/contact.js'
import { gamepad, analogue } from '../src/analogue.js'
const world = { bounds: { x: 31, z: 40 }, obstacles: [] }
const setup = (air, pct = 65) =>
  new Session(
    fleet.find((m) => m.id === (air ? 'skyhook' : 'harbour')),
    world,
    0,
    { percent: pct },
    false,
  )
function run(s, n, cmd = '') {
  const keys = typeof cmd === 'string' ? Object.fromEntries([...cmd].map((k) => ['Key' + k, 1])) : cmd
  for (let j = 0; j < Math.round(n * 120) && !s.done; j++) {
    s.tick(1 / 120, keys)
    for (const v of [
      s.heading,
      s.rotorSpeed,
      s.bank,
      s.airPower,
      s.airPitch,
      s.trimHull,
      s.heave,
      s.list,
      s.hook.y,
      s.tension,
      s.slack,
      s.head.x,
      s.head.y,
      s.head.z,
    ])
      assert.ok(Number.isFinite(v))
  }
}
function lift(air, pct) {
  const s = setup(air, pct)
  run(s, 3.3, 'Q')
  run(s, 0.61)
  run(s, 0.116, 'G')
  assert.ok(s.loaded && s.slack > 0 && s.tension < 0.06)
  run(s, 4, 'E')
  return s
}
test('Kite / matched climb and strafe at 18% and 82% with real rig, take-up and flight controls', () => {
  const pair = [18, 82].map((pct) => lift(true, pct))
  for (const s of pair) {
    assert.ok(s.loaded && s.tension > 0 && !s.event)
    run(s, 2, 'WD')
    assert.ok(s.bank < 0 && s.slide > -3.8 && s.swing > 6)
    console.log(
      'Kite',
      s.mass,
      'kg',
      'altitude',
      s.head.y.toFixed(3),
      'power',
      s.airPower.toFixed(3),
      'swing',
      s.swing.toFixed(2),
    )
  }
  assert.ok(pair[1].airPower > pair[0].airPower && pair[1].altitudeRate < pair[0].altitudeRate)
  assert.ok(pair[1].head.y < pair[0].head.y && pair[1].tension > pair[0].tension)
})
test('Kite / yaw input rotates the flight axes and rotor drive persists at hover', () => {
  const s = setup(true)
  run(s, 2.65, 'U')
  run(s, 1)
  assert.ok(s.heading > 1.43 && s.heading < 1.7)
  const z = s.head.z
  run(s, 2.2, 'R')
  assert.ok(s.head.x < -8 && Math.abs(s.head.z - z) < 0.71 && s.rotorPhase > 52)
  const b = Array.from({ length: 16 }, (_, i) => ({ pressed: i === 14, value: 0 }))
  assert.ok(gamepad(s.m, { mapping: 'standard', buttons: b, axes: [0, 0, 0, 0] }).KeyU)
  assert.ok(analogue(s.m, 0.7, -0.61).KeyW)
})
test('Kite / higher load costs more rotor power during steady hover and reduced line swing follows braking', () => {
  const s = lift(true, 65),
    empty = setup(true)
  run(s, 1.64, 'D')
  run(empty, 10)
  const swing = s.swing
  run(s, 18, { Space: 1 })
  assert.ok(s.airPower > empty.airPower + 0.133 && Math.abs(s.slideV) < 0.16 && s.swing < swing * 0.18)
  assert.ok(Math.abs(s.altitudeRate) < 0.153)
})
test('Kite / rotor radius and tail reach clear or contact a pole depending on position and yaw', () => {
  const s = setup(true)
  const pole = { x: s.head.x + 10.8, z: s.head.z, h: 22, d: 0.06, w: 0.06, tag: 'Pole' }
  s.solids = [pole]
  assert.ok(upperContact(s, s.head) && s.contact.part === 'Rotor disc')
  pole.x += 0.46
  assert.equal(upperContact(s, s.head), false)
  pole.x = s.head.x
  pole.z += 13.6
  assert.ok(upperContact(s, s.head) && s.contact.part === 'Tail rotor')
  s.heading = Math.PI / 2
  assert.equal(upperContact(s, s.head), false)
  s.heading = 0
  run(s, 0.18, 'W')
  assert.equal(s.event.title, 'Rotor strike')
})
test('Kite / tail rotor, main rotor and hoist have clearance through a full revolution', async () => {
  const s = setup(true),
    m = await modelFor(s.m)
  const spin = m.root.getObjectByName('Six blade articulated main rotor'),
    tail = m.root.getObjectByName('Anti torque rotor')
  for (let i = 0; i < 72; i++) {
    s.rotorPhase = (i * Math.PI) / 36
    m.update(s)
    m.root.updateMatrixWorld(true)
    const a = new Box3().setFromObject(spin, true),
      b = new Box3().setFromObject(tail, true)
    assert.ok(b.min.z > a.max.z + 0.32 && a.min.y > s.head.y + 2.68)
  }
})
test('Tide / physical head follows the moving sheave through 135 combined boom, slew, trim and roll poses', async () => {
  const s = setup(false),
    m = await modelFor(s.m)
  const head = m.root.getObjectByName('Crown sheave centre'),
    pos = new Vector3()
  for (const e of [12, 16.2, 22])
    for (const a of [-1.72, -0.77, 0, 0.9, 1.72])
      for (const b of [0.37, 0.83, 1.11])
        for (const roll of [-0.16, 0, 0.155]) {
          Object.assign(s, {
            extension: e,
            slew: a,
            boom: b,
            list: roll,
            trimHull: roll * 0.29,
            heave: roll * 0.83,
          })
          m.update(s)
          head.getWorldPosition(pos)
          assert.ok(pos.distanceTo(new Vector3(...tip(s.m, s))) < 1e-6)
        }
})
test('Tide / matched slew produces greater list and trim at higher displacement', () => {
  const results = [18, 82].map((pct) => {
    const s = lift(false, pct)
    run(s, 2, 'D')
    run(s, 6)
    assert.ok(!s.event && s.loaded && s.list > 0)
    console.log(
      'Tide',
      s.mass,
      'kg',
      'list',
      ((s.list * 180) / Math.PI).toFixed(3),
      'trim',
      ((s.trimHull * 180) / Math.PI).toFixed(3),
      'heave',
      s.heave.toFixed(3),
    )
    return s
  })
  assert.ok(results[1].list > results[0].list * 2 && results[1].heave < results[0].heave)
})
test('Tide / wind waves increase vertical travel at the mooring', () => {
  const range = (weather) => {
    const s = setup(false)
    s.weather = weather
    let min = 0,
      max = 0
    for (let i = 0; i < 320; i++) {
      run(s, 0.1)
      min = Math.min(min, s.heave)
      max = Math.max(max, s.heave)
    }
    return max - min
  }
  assert.ok(range('rain') > range('day') * 1.5)
})
test('Tide / cargo remains outside occupied deck space and an off-berth immersion produces an incident', () => {
  const s = setup(false)
  s.loaded = true
  s.fill = 1
  s.hook = { x: 6.4, y: 2, z: 0.5 }
  s.vx = -2
  s.vz = 0
  liftingContact(s, { ...s.hook }, 1.9)
  assert.ok(s.contacts === 1 && s.hook.x > 6.47)
  const w = lift(false, 45)
  run(w, 2.22, 'D')
  run(w, 7)
  run(w, 8, 'Q')
  assert.equal(w.event?.title, 'Load in water')
})
for (const air of [true, false])
  test((air ? 'Kite' : 'Tide') + ' / sustained free-mode overload fails the line after slack take-up', () => {
    const s = lift(air, 158)
    assert.ok(s.lineBroken && s.event.title === 'Hoist failure')
  })
