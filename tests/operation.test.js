import test from 'node:test'
import assert from 'node:assert/strict'
import { fleet } from '../src/fleet.js'
import { Session } from '../src/sim.js'
import { liftingContact, driveImpact, testShape } from '../src/contact.js'
import { freeCrane } from '../src/consequences.js'
import { cycle, lab } from '../scripts/cycles.js'
const clear = { bounds: { x: 100, z: 100 }, obstacles: [] }
function start(id, opts = null) {
  return new Session(
    fleet.find((m) => m.id === id),
    clear,
    0,
    opts,
    false,
  )
}
function run(s, time, k) {
  for (let i = 0; i < time * 120 && !s.done; i++) s.tick(1 / 120, k)
}
test('Parallel bumper strike has no yaw impulse, opposite corner strikes have opposite moments', () => {
  const hit = (x) => {
    const s = start('titan')
    const { width: w, length: d } = s.m
    s.solids.push({ x: s.x + x, z: s.z - d / 2, w: 0.22, d: 0.2, h: 2 })
    s.speed = 2
    assert.ok(testShape(s, s, w, d))
    driveImpact(s, 'Post')
    return s
  }
  const a = hit(-0.44),
    b = hit(0.44),
    c = hit(0)
  assert.ok(a.bounceYaw * b.bounceYaw < 0)
  assert.ok(Math.abs(c.bounceYaw) < 1e-6)
  assert.ok(a.impactPeak < c.impactPeak)
})
test('Crab-drive side contact resolves velocity in travel frame', () => {
  const s = start('compass')
  s.crabAngle = Math.PI / 2
  s.speed = 1.9
  s.contact = { nx: -1, nz: 0, p: s, object: { tag: 'Wall' } }
  driveImpact(s, 'Wall')
  assert.ok(s.speed <= 0 && s.impactPeak > 0)
  assert.ok(Math.abs(s.lateralSpeed) < 1e-8)
})
test('An unloaded machine struck by a moving object receives velocity in the direction of travel', () => {
  const s = start('titan')
  s.contact = { nx: 1, nz: 0, p: s, object: { vx: 2 } }
  driveImpact(s, 'Vehicle')
  assert.ok(s.lateralSpeed > 0 && s.lateralSpeed < 3)
})
test('A fixed mast cannot draw reach or sideshift flow', () => {
  const a = start('titan'),
    b = start('titan')
  run(a, 1, { KeyE: 1, KeyR: 1, KeyU: 1 })
  run(b, 1, { KeyE: 1 })
  assert.equal(a.height, b.height)
  assert.equal(a.reachV, 0)
})
test('Extended forks cannot keep feeding speed into cargo at the travel stop', () => {
  const s = start('flt-orion')
  run(s, 9, { KeyR: 1, KeyO: 1, KeyU: 1 })
  assert.equal(s.reach, s.m.maxReach)
  assert.equal(s.reachV, 0)
  assert.equal(s.spacingV, 0)
  assert.equal(s.shiftV, 0)
})
test('A load can pass under a beam, land on its upper surface and be unhooked there without reeling in', () => {
  const s = start('atlas')
  const p = s.hook
  s.loaded = true
  s.fill = 1
  s.solids.push({ tag: 'Beam', x: p.x, z: p.z, w: 4, d: 3, h: 5, bottom: 4 })
  p.y = 2.9
  const x = p.x
  liftingContact(s, { ...p }, 1.9)
  assert.equal(p.y, 2.9)
  assert.equal(p.x, x)
  p.y = 6.888
  s.rope = s.head.y - 6.9 + 0.25
  const before = s.rope
  s.vy = -0.4
  liftingContact(s, { ...p, y: 6.91 }, 1.9)
  assert.equal(p.y, 6.9)
  assert.equal(s.rope, before)
  assert.ok(s.slack > 0.24)
  freeCrane(s, 1 / 120, { KeyG: 1 }, s.floorHook)
  assert.ok(!s.loaded && !s.event)
  assert.equal(s.source.y, 5)
})
test('Deployed spider pads prevent differential steering in place', () => {
  const s = start('arachne')
  run(s, 0.1, { KeyG: 1 })
  run(s, 3, {})
  assert.equal(s.leg, 1)
  run(s, 2, { KeyA: 1 })
  assert.equal(s.yaw, 0)
})
test('Overload mixer retains mass through drum runout and controlled stow', () => {
  const s = start('mixer', lab(null, 'overload'))
  const row = cycle(s, 'overload')
  assert.ok(row.peakDemand > 1.8 && s.poured > 0 && !s.event)
  assert.ok(Math.abs(s.mass * s.fill + 2400 * (s.poured + s.mixLoss) - s.mass) < 0.02)
})

for (const id of ['ridge', 'stride']) {
  test(id + ' | a falling cab is arrested by the perimeter during unassisted travel', () => {
    const m = fleet.find((q) => q.id === id)
    const s = new Session(m, { bounds: { x: 31, z: 40 }, obstacles: [] }, 0, lab(m, 'balance'), false)
    const r = cycle(s, 'balance')
    assert.equal(r.arrested?.against, 'Perimeter')
    assert.ok(r.maxTip > 2 && r.maxTip < 24)
    assert.ok(r.contacts > 0)
  })
}

test('Scout | oblique rollover catches the mast or frame on the neighbouring rack', () => {
  const m = fleet.find((m) => m.id === 'flt-scout')
  const rack = { x: 7.23, z: 8.85, w: 2.95, d: 12.87, h: 7.75, tag: 'Racking' }
  const s = new Session(m, { bounds: { x: 20, z: 24 }, obstacles: [rack] }, 0, lab(m, 'balance'), false)
  const result = cycle(s, 'balance')
  assert.equal(result.arrested?.against, 'Racking')
  assert.ok(result.maxTip > 1 && result.maxTip < 15)
})
