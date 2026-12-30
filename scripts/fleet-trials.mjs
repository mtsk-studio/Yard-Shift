import { fleet } from '../src/fleet.js'
import { Session } from '../src/sim.js'
import { pads } from '../src/mechanics.js'
import { fixed, assess } from '../src/balance.js'
import { liftingContact, driveImpact } from '../src/contact.js'
import { accessContact, fltContact, workContact, upperContact } from '../src/envelopes.js'
import { controls } from '../src/controls.js'
const world = { bounds: { x: 31, z: 40 }, obstacles: [] }
const sim = (m, percent = 65, extra = {}) => new Session(m, world, 0, { percent, ...extra }, false)
function run(s, keys, t) {
  for (let i = 0; i < Math.round(t * 120) && !s.done; i++) s.tick(1 / 120, keys)
}
const pos = (s) => (s.m.heel ? s.fork : s.m.pivot ? s.hook : s.tool)
function raise(s, t = 2.4) {
  if (s.m.legs) run(s, { KeyG: 1 }, 2.1)
  if (s.m.pivot) {
    run(s, { KeyQ: 1 }, 3.3)
    run(s, {}, 0.55)
    run(s, { KeyG: 1 }, 0.12)
  }
  if (s.m.heel) {
    s.z = s.source.z + s.m.heel + 0.65
    s.updateFork()
  }
  if (['loader', 'excavator'].includes(s.m.kind)) {
    s.fill = 1
    s.loaded = true
    s.phase = 1
  }
  run(s, { KeyE: 1 }, t)
}
function barrier(m, speed) {
  const s = sim(m)
  if (m.pivot) {
    s.loaded = true
    s.fill = 1
    s.phase = 1
    s.vx = speed
    s.vz = 0
    s.solids = [
      {
        x: s.hook.x + (m.rig === 'tandem' ? 0.57 : 1.17) + 0.465,
        z: s.hook.z,
        w: 1,
        d: 9,
        h: 8,
        tag: 'Test wall',
      },
    ]
    liftingContact(s, { ...s.hook }, 1.9)
    return { impacts: s.contacts, energy: s.impactEnergy, rebound: s.vx }
  }
  s.speed = speed
  s.yaw = 0
  if (!m.heel) s.updateTool()
  let reach = m.length * 0.5
  // Locate the first solid working surface from outside the machine.
  s.solids = [{ x: 0, z: s.z - 13, w: m.width * 4, d: 1, h: 9, tag: 'Barrier' }]
  if (m.heel) {
    s.source.z -= 10
    s.updateFork()
  }
  for (let r = 12; r > 0; r -= 0.02) {
    s.solids[0].z = s.z - r - 0.5
    if (s.blocked()) {
      reach = r + 0.025
      break
    }
  }
  s.solids = [{ x: 0, z: s.z - reach - 0.51, w: m.width * 4, d: 1, h: 9, tag: 'Barrier' }]
  const z = s.z
  run(s, { KeyW: 1 }, 0.13)
  return {
    impacts: s.contacts,
    energy: s.impactEnergy,
    rebound: s.speed,
    travel: z - s.z,
    part: s.strike?.component,
  }
}
function probe(m) {
  const s = sim(m)
  const p = pos(s)
  const box = (x, y, z, w = 0.045) => ({
    x,
    y,
    z,
    w,
    d: 0.045,
    h: y + 0.028,
    bottom: y - 0.026,
    tag: 'Probe',
  })
  if (m.heel) {
    s.height = 1.03
    s.updateFork()
    const f = s.fork
    s.solids = [box(f.x + s.forkSpacing * 0.5, f.y - 0.02, f.z)]
    const hit = fltContact(s) && s.contact.part
    s.solids[0].x = f.x
    return { part: hit, clear: !fltContact(s) }
  }
  if (m.pivot) {
    const q = s.head
    s.solids = [box(q.x, q.y, q.z + (m.rig === 'tandem' ? 2.81 : 0))]
    const hit = upperContact(s, q) && s.contact.part
    s.solids[0].x += 19
    return { part: hit, clear: !upperContact(s, q) }
  }
  const hit = () => (m.access ? accessContact(s) : m.kind === 'mixer' ? s.blocked() : workContact(s))
  const a = m.kind === 'tipper' ? { x: 0, y: p.y + 0.12, z: p.z - 0.95 } : m.rig ? p : { ...p, y: p.y + 0.04 }
  s.solids = [box(a.x, a.y, a.z)]
  const yes = hit() && (s.contact?.part || 'Chute')
  s.solids[0].x += 16
  return { part: yes, clear: !hit() }
}
function exercise(m) {
  const s = sim(m),
    q = s.physical
  const base = { ...pos(s) }
  const first = { ...s }.lift
  const inputs = controls(m)
    .map((item) => item[0])
    .join(' / ')
  if (m.kind === 'roller') {
    run(s, { KeyF: 1 }, 0.85)
    run(s, { KeyW: 1, KeyA: 1 }, 0.7)
  } else if (m.kind === 'dozer') run(s, { KeyQ: 1, KeyX: 1 }, 2)
  else if (m.kind === 'mixer') run(s, { KeyE: 1, KeyR: 1 }, 1.65)
  else raise(s, m.pivot ? 3.3 : 2.4)
  const p = pos(s)
  const moved = m.heel
    ? s.height - 0.09
    : m.pivot
      ? s.hook.y - 1.9
      : Math.hypot(p.x - base.x, p.y - base.y, p.z - base.z)
  const elevated = m.heel ? s.height : m.pivot ? s.hook.y : s.lift
  const high = sim(m, 182)
  if (m.kind === 'dozer') {
    high.displaced = 1
    assess(high, 0)
  } else if (m.kind === 'roller') run(high, { KeyF: 1 }, 1)
  else raise(high, 6.8)
  const strike = barrier(m, 2.75),
    touch = barrier(m, 0.68)
  const probeResult = probe(m)
  let tilt
  if (!fixed(m)) {
    const grade = sim(m, 85, { slope: 37, bias: 0.41 })
    if (m.heel) {
      grade.loaded = true
      grade.fill = 1
      grade.height = m.maxLift * 0.73
      grade.updateFork()
    }
    if (m.access) {
      grade.lift = 0.75
      grade.extension = 0.4
      grade.slew = -1.1
      grade.updateTool()
    }
    if (m.pivot) {
      grade.support = 0.35
      raise(grade, 5.1)
      run(grade, {}, 3.3)
    } else run(grade, { Space: 1 }, 4.1)
    tilt = { outcome: grade.event?.title || 'Supported', remaining: grade.stability, angle: grade.tipAngle }
  } else tilt = { outcome: m.rig === 'air' ? 'Airborne' : 'Anchored' }
  let supports
  if (pads(m)) {
    const test = sim(m)
    const span = test.pressure.side + test.pressure.front
    run(test, { KeyJ: 1 }, 6.2)
    supports = [span, test.pressure.side + test.pressure.front]
  }
  return {
    id: m.id,
    name: m.name,
    inputs,
    base: s.profile.kg,
    reference: s.reference,
    normal: s.event?.title || 'Operating',
    moved,
    elevated,
    heavy:
      high.event?.title ||
      (high.issues.some((i) => /relief/i.test(i.text))
        ? 'Pressure relief'
        : high.usage > 1
          ? 'Excess demand'
          : 'Supported'),
    peak: high.peakUsage,
    tilt,
    part: probeResult.part,
    clear: probeResult.clear,
    energy: strike.energy,
    glance: touch.energy,
    contacts: strike.impacts,
    rebound: strike.rebound,
    supports,
  }
}
export const trials = () => fleet.map(exercise)
import { mkdirSync, writeFileSync } from 'node:fs'
mkdirSync('work', { recursive: true })
const results = trials()
writeFileSync('work/v8-trials.json', JSON.stringify(results, null, 2))
for (const r of results)
  console.log(
    r.id,
    r.normal,
    r.moved.toFixed(2),
    r.heavy,
    r.peak.toFixed(2),
    r.part,
    r.clear,
    r.energy.toFixed(2),
    r.glance.toFixed(2),
    r.tilt.outcome,
    r.tilt.angle?.toFixed(2) || '',
  )

import assert from 'node:assert/strict'
assert.equal(results.length, 48)
for (const r of results) {
  assert.equal(r.normal, 'Operating', r.id + ' baseline')
  assert.ok(r.moved > 0.01, r.id + ' no motion')
  assert.ok(r.part && r.clear, r.id + ' geometry probe')
  assert.ok(r.energy > r.glance && r.glance > 0, r.id + ' two contact speeds')
  assert.ok(r.peak > 1 && Number.isFinite(r.peak), r.id + ' demand')
  if (r.supports) assert.ok(r.supports[0] > r.supports[1], r.id + ' support span')
}
console.log('PASS 48 machine comparisons, 96 impact trials, 48 contact probes')
