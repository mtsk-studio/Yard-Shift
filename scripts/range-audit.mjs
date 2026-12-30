import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { fleet } from '../src/fleet.js'
import { controls } from '../src/controls.js'
const read = (f) => JSON.parse(readFileSync(existsSync('work/' + f) ? 'work/' + f : 'verification/' + f))
const browser = read('v11-browser-fleet.json')
const { facts, records } = read('v11-results.json')
assert.equal(new Set(browser.map((r) => r.id)).size, 48)
assert.equal(records.length, 48)
const sum = (d, fn) => d.reduce((n, r) => n + fn(r), 0)
const fmt = (n) => n.toLocaleString('en-US')
const checks = sum(browser, (r) => r.tests.length)
const frames = sum(browser, (r) => r.frames)
const transforms = sum(browser, (r) => r.rig.transforms)
const steps = sum(browser, (r) => r.n)
const rows = []
const data = []
for (const m of fleet) {
  const b = browser.find((s) => s.id === m.id),
    record = records.find((r) => r.id === m.id)
  const { pair } = record
  assert.equal(b.helper, false)
  assert.ok(b.tests.length > 0 && b.tests.every((t) => t.ok))
  assert.equal(b.event, '')
  assert.equal(b.rig.poses, b.frames)
  assert.ok(b.rig.moving > 0)
  const low = m.rig === 'float' ? null : Math.max(0, -1000 * b.rig.min)
  const keyString = b.trace
    .concat(...record.rows.map((t) => t.trace))
    .map((t) => t[0])
    .join('')
  const missing = controls(m)
    .flatMap(([k]) => k.split(' '))
    .filter((k) => !keyString.includes(k === 'Space' ? '!' : k === 'Shift' ? '+' : k))
  const result = {
    id: m.id,
    name: m.name,
    checks: b.tests.length,
    poses: b.frames,
    moving: b.rig.moving,
    underMm: low,
    tests: pair.checks,
    flags: pair.new.length,
    initial: pair.initial.length,
    missing,
  }
  data.push(result)
  if (low > 0.5 || missing.length) console.log(result)
  rows.push(
    '| ' +
      [
        m.name,
        b.tests.length,
        b.frames,
        b.rig.moving,
        low === null ? 'Water' : low.toFixed(2),
        pair.checks,
        pair.new.length,
        pair.initial.length,
      ].join(' | ') +
      ' |',
  )
}
const totalNew = sum(data, (r) => r.flags)
const clear = data.filter((r) => !r.flags).length
const bad = data.filter((m) => m.underMm > 0.5 || m.missing.length).length
const summary = {
  machines: 48,
  checks,
  frames,
  steps,
  transforms,
  totalNew,
  clear,
  bad,
  operations: facts.count,
  trianglePairs: facts.pairs,
  meshPoses: facts.pairPoses,
}
console.log(summary)
writeFileSync('work/v11-audit.json', JSON.stringify({ summary, data }, null, 2))
const result = [
  '# Yardshift 0.11.0 · Travel and contact review',
  '',
  'All 48 runs used keyboard events in the simulator with Helper off. The machines reached ' +
    fmt(checks) +
    ' travel targets across ' +
    fmt(steps) +
    ' fixed simulation steps. The separate work trials cover ' +
    facts.count +
    ' starts with load handling, impacts, overload, stability and movement. See the offline Trials viewer for images, timing and control sequences.',
  '',
  '## How to read the measurements',
  '',
  'The range run uses the first drill. Simulated time advances at 120 steps per second. Position, attachment and operating speed come from the controls. Loads are set to 12% for free travel and 100% for the mixer pour. Continuous rotation is exercised through full turns where available. Endpoints for hoist, boom and access travel depend on the current geometry. A steering target is a steering command angle. A flight altitude target is a setting on the flight controller. Travel percentages describe simulated stroke.',
  '',
  'The browser checked ' +
    fmt(transforms) +
    ' mesh and instance transforms in ' +
    fmt(frames) +
    ' sampled poses. The motion column counts changing local transforms. One may drive a whole assembly. The ground column measures the largest sampled penetration below ground in millimetres. The vessel hull is intentionally submerged.',
  '',
  'An independent open-yard scan sampled ' +
    fmt(facts.pairPoses) +
    ' poses and made ' +
    fmt(facts.pairs) +
    ' triangle mesh pair tests. It uses a 2 mm broad-phase overlap gate and tests pairs with changing relative transforms until their first detected surface intersection. Contacts are grouped by parent names within each machine. The last two columns separate new contact groups from those also detected at rest. Pins, rollers, chain wheels, cylinder rods and telescoping joints can all register. Some contacts may be visible clipping. Zero new contacts does not prove that a model is clear.',
  '',
  '| Machine | Targets | Browser poses | Motion | Ground mm | Mesh pair tests | New groups | At rest |',
  '|---|---:|---:|---:|---:|---:|---:|---:|',
  ...rows,
  '',
  'Across the fleet, ' +
    totalNew +
    ' new contact groups were recorded. ' +
    clear +
    ' machines had no new group in this sequence. The source archive includes the first observed pose, part names and approximate intersection point for further review. Surface sampling can miss fast passes, overlaps within a combined mesh, full containment and combinations of controls outside the tested paths.',
  '',
  '## Changes in this version',
  '',
  'The [contact review](CONTACTS.md) lists the geometry changes for all 99 original groups. The follow-up pass also covers moving hose geometry, combined mast controls, raised and folded support feet, the loader wrist, rotating trusses and material inside the buckets.',
  '',
  'This simulator uses fictional geometry and load profiles. It cannot validate real-world capacities, lift plans or safe operation.',
]
writeFileSync('RANGE.md', result.join('\n') + '\n')
