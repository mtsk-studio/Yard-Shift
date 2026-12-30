import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fleet } from '../src/fleet.js'
import { controls } from '../src/controls.js'
import { mechanical, pads } from '../src/mechanics.js'
import { Session } from '../src/sim.js'
import { assess } from '../src/balance.js'
import { contactPatch } from '../src/consequences.js'
import { upperContact, accessContact, fltContact } from '../src/envelopes.js'
const { abs, hypot } = Math
function make(m, percent = 58) {
  return new Session(m, { bounds: { x: 31, z: 40 }, obstacles: [] }, 0, { percent }, false)
}
function hold(s, key, duration = 0.53) {
  const k = key ? { [key === 'Space' ? 'Space' : 'Key' + key]: 1 } : {}
  for (let j = 0; j < duration * 120 && !s.done; j++) s.tick(1 / 120, k)
}
function compare(s, prop, key, reverse, t = 0.58) {
  const a = s[prop]
  hold(s, key, t)
  const b = s[prop]
  assert.ok(
    Number.isFinite(b) && abs(b - a) > 0.001,
    s.m.id + ' ' + prop + ' unresponsive to ' + key + ' ' + [a, b, s.alert],
  )
  // Reverse through neutral. With an inertial drive, the axis can still
  // advance while the previous angular velocity decays.
  hold(s, reverse, t * 1.55)
  const afterBrake = s[prop]
  hold(s, reverse, t * 0.86)
  const c = s[prop]
  assert.ok(
    (c - b) * (b - a) < 0 || (c - afterBrake) * (b - a) < 0,
    s.m.id + ' ' + prop + ' did not reverse ' + [a, b, c, s.alert],
  )
}
test('Mechanical data is independent and complete for every fleet ID', () => {
  assert.equal(Object.keys(mechanical).length, 48)
  assert.equal(new Set(fleet.map((m) => JSON.stringify(mechanical[m.id]))).size, 48)
  for (const m of fleet) assert.ok(Object.values(mechanical[m.id]).every(Number.isFinite))
})
for (const m of fleet) {
  test(m.name + ' / individual control response and reversal, Helper off', () => {
    const s = make(m)
    const has = (key) => controls(m).some((v) => v[0].split(' ').includes(key))
    if (m.pivot) {
      compare(s, 'rope', 'E', 'Q', 0.82)
      compare(s, m.kind === 'gantry' ? 'slide' : 'slew', 'A', 'D', 0.82)
      if (m.maxExt > m.minExt) compare(s, 'extension', 'R', 'F', 0.87)
      if (m.kind === 'boom') compare(s, 'boom', 'W', 'S', 0.85)
      if (m.rig === 'air') compare(s, 'altitude', 'W', 'S', 1.18)
      if (m.rig === 'tandem') compare(s, 'trim', 'U', 'I', 0.75)
      if (pads(m)) {
        const original = s.pressure.side + s.pressure.front
        hold(s, 'J', 6.25)
        assert.ok(s.jack === 0 && s.pressure.side + s.pressure.front < original)
        hold(s, '', 0.1)
        hold(s, 'J', 6.25)
        assert.ok(s.jack > 0.999 && abs(s.pressure.side + s.pressure.front - original) < 1e-6)
      }
    } else {
      const drive = make(m)
      hold(drive, 'W', 0.84)
      const v = drive.speed
      assert.ok(v > 0)
      hold(drive, 'Space', 1.75)
      assert.ok(abs(drive.speed) < 0.005 && drive.brakePressure > 0.91)
      hold(drive, 'S', 0.64)
      assert.ok(drive.speed < 0)
      compare(drive, 'steer', 'A', 'D', 0.23)
      if (m.heel) {
        compare(s, 'height', 'E', 'Q')
        if (has('X')) compare(s, 'tilt', 'X', 'Z')
        if (has('R')) compare(s, 'reach', 'R', 'F')
        if (has('I')) compare(s, 'sideShift', 'I', 'U')
        if (has('O')) compare(s, 'forkSpacing', 'O', 'Y')
        if (m.variant === 'crab') {
          hold(s, 'J', 0.42)
          assert.ok(s.crabAngle > 0.2 && s.crabAngle < 1.42)
          hold(s, 'J', 0.7)
          assert.ok(s.crabAngle > 1.5)
        }
      } else if (m.access) {
        if (m.legs) {
          hold(s, 'G', 0.6)
          assert.equal(s.support, 1)
          hold(s, '', 1.6)
          assert.ok(s.leg > 0.99 && s.support > 1)
        }
        compare(s, 'lift', 'E', 'Q')
        if (has('R')) compare(s, 'extension', 'R', 'F')
        if (has('X')) compare(s, 'slew', 'X', 'Z')
        if (has('U')) {
          hold(s, 'E', 3)
          compare(s, 'elbow', 'U', 'I')
        }
      } else if (m.kind === 'mixer') {
        hold(s, 'E', 2.4)
        compare(s, 'chuteYaw', 'R', 'F')
        hold(s, 'X', 1.5)
        const rpm = s.rpm
        hold(s, 'Z', 1.6)
        assert.ok(s.rpm > rpm)
      } else if (m.kind === 'roller') {
        hold(s, 'F', 1)
        assert.ok(s.vibrate && s.vibration > 0)
        hold(s, '', 0.1)
        hold(s, 'F', 1)
        assert.ok(!s.vibrate && s.vibration < 0.01)
      } else {
        compare(s, 'lift', 'E', 'Q')
        if (has('X')) {
          hold(s, 'E', 1.7)
          compare(s, 'curl', 'X', 'Z')
        }
        if (m.kind === 'excavator') {
          compare(s, 'slew', 'R', 'F')
          compare(s, 'stick', 'I', 'U')
        }
      }
    }
    assert.ok([s.stability, s.usage, s.cog.y, s.normalFront, s.normalRight].every(Number.isFinite))
  })
}
test('A brief lateral pulse lifts a wheel and settles without committing a rollover', () => {
  const s = make(fleet[0])
  s.started = true
  s.turn = 1.8
  s.speed = 3.5
  for (let j = 0; j < 6; j++) assess(s, 1 / 120)
  assert.ok(s.tipAngle > 0 && s.liftGap > 0)
  s.turn = 0
  s.speed = 0
  for (let j = 0; j < 120; j++) assess(s, 1 / 120)
  assert.equal(s.tipAngle, 0)
  assert.equal(s.event, null)
})
test('The open gap between tines is clear while the right tine contacts a post', () => {
  const s = make(fleet[0])
  s.height = 1.8
  s.updateFork()
  const f = s.fork
  const post = { x: f.x, z: f.z, w: 0.06, d: 0.06, h: f.y + 0.05, bottom: f.y - 0.08 }
  s.solids = [post]
  assert.equal(fltContact(s), false)
  post.x += s.forkSpacing / 2
  assert.equal(fltContact(s), true)
  assert.equal(s.contact.part, 'Right tine')
})
test('Spider support deployment reverses on a blocked pad without taking load', () => {
  const s = make(fleet.find((m) => m.id === 'arachne'))
  s.solids = [{ x: 1.52, z: s.z + 1.54, w: 0.26, d: 0.48, h: 0.54, tag: 'Curb' }]
  hold(s, 'G', 2.2)
  assert.equal(s.legTarget, 0)
  assert.equal(s.support, 1)
  assert.ok(s.contacts >= 1)
})
test('A grounded rigged load does not overload a slack line, then fails after taking weight', () => {
  const s = make(
    fleet.find((m) => m.id === 'spire'),
    194,
  )
  hold(s, 'Q', 3.6)
  hold(s, '', 1)
  hold(s, 'G', 0.1)
  hold(s, '', 4)
  assert.ok(s.loaded && s.slack > 0.08 && !s.event && s.breakage === 0)
  hold(s, 'E', 3)
  assert.equal(s.event?.title, 'Hoist failure')
})
