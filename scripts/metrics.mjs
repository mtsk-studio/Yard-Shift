import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { fleet } from '../src/fleet.js'
import { trials } from './cycles.js'
import { controls } from '../src/controls.js'
import assert from 'node:assert/strict'
const read = (f) => readFileSync(existsSync('work/' + f) ? 'work/' + f : 'verification/' + f)
const json = (f) => JSON.parse(read(f))
const rows = json('v11-runs.json')
const ids = new Map(rows.map((r) => [r.id, r]))
for (const f of process.argv.slice(2)) for (const r of json(f)) ids.set(r.id, r)
const mesh = new Map(json('v11-pairs-fleet.json').map((m) => [m.id, m]))
const records = []
const groups = ['Lift trucks', 'Cranes', 'Construction', 'Access lifts']
const sum = (a, fn) => a.reduce((n, r) => n + fn(r), 0)
const mm = (n) => (n * 1000).toFixed(2)
const fmt = (x) => Math.round(x).toLocaleString('en-US')
const shots = ['delivery', 'fast', 'overload', 'balance', 'corner', 'push']
const all = []
for (const m of fleet) {
  const r = ids.get(m.id)
  assert.ok(r && mesh.has(m.id), m.id)
  const [d, l, f, o, b, t, c, p] = r.rows
  assert.equal(r.rows.length, trials(m).length)
  assert.ok(r.rows.every((q) => q.helper === false && q.seconds > 0 && q.id === m.id))
  assert.ok(d.done && !d.event && ((!m.heel && !m.pivot) || (d.attached && !d.loads)), 'Drill ' + m.id)
  assert.ok(
    f.contact?.name === 'Trial wall' &&
      l.contact?.name === 'Trial wall' &&
      f.hitSpeed > l.hitSpeed &&
      f.impact > l.impact,
    'Wall ' + m.id,
  )
  assert.ok(o.peakDemand > 1, 'Demand ' + m.id)
  assert.ok(b.labs && t.trace.length > 3, 'Stability or travel ' + m.id)
  if (m.heel) assert.ok(c.carry && p.shift > 0.1 && p.highPitch < 0.02, 'Pallet ' + m.id)
  const group = m.heel ? 0 : m.pivot ? 1 : m.access ? 3 : 2
  const keys = r.rows.flatMap((q) => q.trace.map((t) => t[0])).join('')
  const missing = controls(m)
    .flatMap(([k]) => k.split(' '))
    .filter((k) => !keys.includes(k === 'Space' ? '!' : k === 'Shift' ? '+' : k))
  const warnings = []
  if (m.rig !== 'float' && r.min < -0.0005) warnings.push(mm(-r.min) + ' mm floor overlap')
  if (r.front > 0.0005) warnings.push(mm(r.front) + ' mm wall overlap')
  if (missing.length) warnings.push('Keys not exercised ' + missing.join(', '))
  const pair = mesh.get(m.id)
  const task = m.heel
    ? 'Pick up and place'
    : m.pivot
      ? 'Rig, hoist and land'
      : m.access
        ? 'Inspect and stow'
        : {
            tipper: 'Unload and lower',
            loader: 'Scoop and discharge',
            excavator: 'Dig, swing and discharge',
            mixer: 'Pour and stow',
            roller: 'Compact the lane',
            dozer: 'Grade the lane',
          }[m.kind]
  const rating =
    m.pivot && ['gantry', 'tower'].includes(m.kind)
      ? 'Fixed installation'
      : m.rig === 'air'
        ? 'Flight'
        : m.rig === 'float'
          ? 'Vessel'
          : m.heel
            ? 'Pallet'
            : m.access
              ? 'Platform'
              : m.kind === 'roller' || m.kind === 'dozer'
                ? 'Work demand'
                : 'Payload'
  const result = { ...r, task, group, rating, warnings, pair }
  records.push(result)
  if (warnings.length) console.log(m.id, warnings)
  all.push(...r.rows)
}
assert.equal(records.length, 48)
const facts = {
  count: all.length,
  seconds: sum(all, (r) => r.seconds),
  poses: sum(records, (r) => r.poses),
  transforms: sum(records, (r) => r.transforms),
  pairs: sum(records, (r) => r.pair.checks),
  pairPoses: sum(records, (r) => r.pair.poses),
  roll: sum(records, (r) => +r.rows[4].tipped),
  corner: sum(records, (r) => +!!r.rows[6]?.tipped),
  warnings: records.filter((r) => r.warnings.length).length,
}
console.log(facts)
mkdirSync('work', { recursive: true })
writeFileSync('work/v11-results.json', JSON.stringify({ facts, records }))
const md = [
  '# Yardshift 0.11.0 · Helper-off trials',
  '',
  'All ' +
    facts.count +
    ' operations used the simulation controls from normal starts at 120 Hz. A script sent browser key presses and releases. It advanced the same solver in fixed steps, with accelerated timing. It did not assign a starting velocity, attach the payload or set an actuator position. Both impact runs add one stationary test wall. The cranes strike it with their suspended load. The operating trials use the first drill on each machine.',
  '',
  '**Simulation only.** The measurements are outputs of fictional models. Do not use them for operating limits, safe distances, operator training sign-off or real lift plans.',
  '',
  'The overload trial requests 182% in the lab. Demand is the peak simulated ratio during the manoeuvre. Dozers and rollers use working resistance or ballast demand. They have no hoisted load. The test checks the response, including a machine that stays upright.',
  '',
  'Stability uses a 35° virtual cross-slope for ground vehicles, 21° for access lifts, and off-centre loading with support and motion changes on cranes. Slope can trigger a roll before pickup. Each lift truck therefore also makes a separate raised, 54% load turn on level ground. Fixed installations and aircraft are assessed through line load and motion.',
  '',
  '## Operating results',
  '',
  '| Machine | Completed task | Creep → fast (m/s) | Contact (kJ) | Peak demand | Overload result | Stability result | Peak tip |',
  '|---|---|---:|---:|---:|---|---|---:|',
]
function outcome(r) {
  if (r.arrested) return 'Arrested by ' + r.arrested.against.toLowerCase()
  const relief = r.issues.find((a) => /relief/i.test(a))
  return r.event && relief ? 'Relief and ' + r.event.toLowerCase() : r.event || relief || 'No incident'
}
for (const r of records) {
  const [d, l, f, o, b] = r.rows
  md.push(
    '| ' +
      [
        r.name,
        r.task,
        l.hitSpeed.toFixed(2) + ' → ' + f.hitSpeed.toFixed(2),
        l.impact.toFixed(2) + ' → ' + f.impact.toFixed(2),
        Math.round(o.peakDemand * 100) + '%',
        outcome(o),
        outcome(b),
        b.maxTip.toFixed(1) + '°',
      ].join(' | ') +
      ' |',
  )
}
md.push(
  '',
  '## Lift truck controls',
  '',
  '| Machine | Level turn | Tip angle | Forward pallet motion | Reverse pitch |',
  '|---|---|---:|---:|---:|',
)
for (const r of records.filter((r) => r.group === 0)) {
  const [c, p] = r.rows.slice(6)
  md.push(
    '| ' +
      [
        r.name,
        outcome(c),
        c.maxTip.toFixed(1) + '°',
        p.shift.toFixed(2) + ' m',
        ((p.highPitch * 180) / Math.PI).toFixed(2) + '°',
      ].join(' | ') +
      ' |',
  )
}
md.push(
  '',
  '## Geometry review',
  '',
  'The scan projects mesh vertices and instances onto the floor and the ground-machine wall at control transitions and during travel. Negative values indicate overlap. The vessel is designed to sit below the waterline. Crane wall trials use the suspended load contact solver, separate from the machine meshes.',
  '',
  'The separate triangle check flags surface intersections between moving pairs whose relative transforms change. It also reports expected contact at pins, sliding rails, tyres, rods and nested sections. This screen cannot distinguish every intentional joint from cosmetic clipping. It does not check every triangle continuously or certify zero clipping. Raw contact names and input traces are in verification/v11-results.json.',
  '',
  '| Machine | Poses | Changed transforms | Minimum floor (mm) | Wall overlap (mm) | Pair tests | Notes |',
  '|---|---:|---:|---:|---:|---:|---|',
)
for (const r of records)
  md.push(
    '| ' +
      [
        r.name,
        r.poses,
        r.moving,
        r.rig === 'float' ? 'Water' : mm(r.min),
        r.group === 1 ? 'Load only' : mm(Math.max(0, r.front)),
        r.pair.checks,
        r.warnings.join(', ') || '',
      ].join(' | ') +
      ' |',
  )
writeFileSync('PHYSICS.md', md.join('\n') + '\n')
