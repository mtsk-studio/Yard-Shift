import fs from 'node:fs'
import assert from 'node:assert/strict'
import { fleet } from '../src/fleet.js'

function load(file) {
  const f = 'v11-' + file + '-fleet.json'
  return JSON.parse(fs.readFileSync(fs.existsSync('work/' + f) ? 'work/' + f : 'verification/' + f, 'utf8'))
}
const original = JSON.parse(fs.readFileSync('scripts/contacts.json', 'utf8'))
const single = load('pairs'),
  multi = load('coupled')
const sum = (rows, k) => rows.reduce((n, r) => n + r[k], 0)
const number = (n) => n.toLocaleString('en-US')
assert.equal(new Set(original.map((r) => r.id + ' ' + r.pair)).size, 99)
assert.equal(new Set(original.map((r) => r.id)).size, 29)
assert.equal(single.length, 48)
assert.equal(multi.length, 144)
const notes = []
for (const m of fleet) {
  const free = single.find((r) => r.id === m.id)
  const tries = multi.filter((r) => r.id === m.id)
  assert.ok(free && free.poses > 0 && free.checks > 0, m.id)
  assert.deepEqual(
    tries.map((t) => t.percent),
    [24, 78, 165],
  )
  for (const r of tries) {
    assert.equal(r.helper, false)
    assert.equal(r.run.helper, false)
    assert.equal(r.run.labs.percent, r.percent)
    assert.ok(r.poses > 0 && r.run.seconds > 0 && r.run.trace.length > 0 && r.run.kg > 0, m.id)
  }
  assert.equal(new Set(tries.map((t) => t.run.kg)).size, 3)
  for (const r of [free, ...tries]) {
    assert.equal(r.new.length, 0, m.name + ' ' + r.percent + '% ' + JSON.stringify(r.new))
  }
  const summary = tries.map(
    (r) =>
      number(r.run.kg) + ' · ' + (r.run.event || r.run.issues?.at(-1) || 'Stroke ended').replaceAll('|', '/'),
  )
  notes.push(
    '| ' +
      [m.name, ...summary, number(sum(tries, 'poses')), tries.reduce((n, t) => n + t.new.length, 0)].join(
        ' | ',
      ) +
      ' |',
  )
}
const details = [],
  groups = new Set()
for (const c of original) {
  const m = fleet.find((m) => m.id === c.id)
  const runs = [...single, ...multi].filter((r) => r.id === c.id)
  const rest = runs.some((r) => r.initial.includes(c.pair))
  if (rest) groups.add(c.index)
  details.push(
    '| ' +
      [c.index, m.name, c.pair, c.tag.trim() || 'Deploy', c.correction, '0 / 4', rest ? 'Yes' : 'No'].join(
        ' | ',
      ) +
      ' |',
  )
}
const held = multi.filter((t) => t.run.attached).length
const stops = multi.filter((t) => t.run.event).length
const scripts = multi.filter((t) => t.run.trace.some(([k]) => k.replace(/[+!·]/g, '').length > 1))
const text = [
  '# Yardshift 0.11.0 · Contact review',
  '',
  'The 99 original contact groups came from 29 machines. The same movement sequence was repeated across the entire fleet. Three additional runs per machine combined multiple controls with Helper off. No newly intersecting groups appeared in the recorded samples of the final runs.',
  '',
  '## Simultaneous controls',
  '',
  'The combined runs covered ' +
    number(sum(multi, 'poses')) +
    ' poses and ' +
    number(sum(multi, 'checks')) +
    ' mesh pair checks. ' +
    scripts.length +
    ' of 144 runs reached simultaneous inputs. ' +
    held +
    ' registered a carried, onboard or suspended load. ' +
    stops +
    ' produced an incident. Motion after a failure can stop short of a target. See [Range](RANGE.md) for travel targets.',
  '',
  'The table shows experimental mass in kilograms at each load setting, followed by the incident or latest feedback. The roller and dozer use work demand. The percentage is a lab setting relative to the drill reference, which varies by machine. Stroke ended means that the input sequence ended without a recorded incident or message. It does not certify a safe lift or successful delivery.',
  '',
  '| Machine | 24% | 78% | 165% | Poses | New groups |',
  '|---|---|---|---|---:|---:|',
  ...notes,
  '',
  '## Original contacts',
  '',
  'Each row identifies one previously reported contact and the corresponding change. The count is the number of retest runs in which the named group appeared as a new intersection. The rest column flags the ' +
    groups.size +
    ' group labels also recorded in an initial pose. A group can contain several mesh pairs, including pinned connections or sliding hardware. The scanner does not determine whether an initial overlap is an intended joint or an error.',
  '',
  '| ID | Machine | Original group | First input | Change | New in retests | At rest |',
  '|---:|---|---|---|---|---:|---|',
  ...details,
  '',
  '## Test boundary',
  '',
  'The separate sweeps exercise the operating limits. The simultaneous sequences include steering while lifting and tilting, slewing during hoisting and extension, and combined tool, boom and platform controls. Open-yard runs use the simulation input bindings at 120 Hz. Samples include input transitions and periodic poses at 0.4-second intervals. The original 2 mm bounding-box gate is unchanged. Surface checks use triangle intersections between moving meshes. Overlaps present at the initial relative pose are counted separately. Individual touches within a merged mesh, fast passes between samples and complete containment can escape this check. The trials sample combinations and do not enumerate the continuous state space.',
  '',
  'Original observations including the part names and first intersection coordinates are stored in `scripts/contacts.json`. The `verification` directory contains the run traces and contact lists.',
  '',
].join('\n')
fs.writeFileSync('CONTACTS.md', text)
console.log({
  original: original.length,
  rest: groups.size,
  held,
  stops,
  combined: scripts.length,
  poses: sum(multi, 'poses'),
  checks: sum(multi, 'checks'),
})
