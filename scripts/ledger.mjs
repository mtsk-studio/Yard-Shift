import { readFileSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { mechanical } from '../src/mechanics.js'
import { fleet } from '../src/fleet.js'

const read = (key) => JSON.parse(readFileSync('work/v8-' + key + '.json', 'utf8'))
const trials = read('trials'),
  models = read('geometry')
const family = (m) =>
  m.heel ? 'Lift trucks' : m.pivot ? 'Cranes' : m.access ? 'Access lifts' : 'Construction'
const lines = [
  '# Yardshift 0.8.0  ·  Machine physics trials',
  '',
  'These results come from the game with Helper off. Every row represents a separate machine. The specifications, thresholds, impact energies and responses are fictional. Never use these results to plan a lift or predict the outcome of an accident.',
  '',
  '## What to try',
  '',
  '- Press **6** for Helper, **T** for live instruments, **5** for Load lab and **H** for the active controls. The helper switch removes coaching interventions. Actuator limits, obstructions, inertia and pressure relief still operate.',
  '- With the TITAN and the outdoor freight drill, compare the same loaded turn with the pallet low and raised. In our simulated comparison, the truck entered both turns at 3.35 m/s carrying 900 kg. With the forks at 0.53 m it stayed upright. At 2.80 m it was about 32° into a side rollover after two seconds. A separate short steering pulse lifted a wheel and the truck recovered.',
  '- Compare a grounded crane load on a slack line with the same load after the line takes the weight. On Atlas AT 60, Summit RT 38, Meridian TC 30 and Mantis SP 8, **J** or **Aux → Jacks** changes the support footprint. Compare the indicators with the machine at rest before moving the boom.',
  '',
  '## Reading the tables',
  '',
  'Each machine has its own parameters and a separate input test. Ground machines are checked for forward and reverse movement, steering and braking. The motion tests also reverse the available lifting and positioning axes or operate the relevant switches. The timing column shows one distinguishing parameter from the model. Brake and crane response times are nominal, and platform cycle time is the unloaded value.',
  '',
  '**Travel** is the change in metres during a short test at 65% of game reference demand. This measures fork lift, net hook rise or tool displacement, depending on the model. For a roller it includes travel of the drum with the vehicle. Input sequences differ by task. These values are not lift heights or a ranking.',
  '',
  '**Probe** identifies a component touched by a narrow test object. Moving the object clear must end the contact. The fork test moves it into the gap between the two tines. **Impact** is a separate comparison of energy in kJ at low and high approach speeds. The test starts ground vehicles at 0.68 and 2.75 m/s near a wall or sets a suspended load moving sideways at those speeds. These imposed starting conditions can exceed normal travel speeds.',
  '',
  '**Demand** gives the observed outcome at a lab setting of 182%. A working limit can be exceeded before hydraulic relief, hoist damage or instability. An excess demand reading alone indicates no incident in that test window.',
  '',
  '**Stability** is a separate stress case using a deliberately extreme 37° equivalent cross slope and 85% reference setting, with load bias where applicable. Fork trucks start loaded and elevated. Access platforms start raised. Mobile crane tests reduce the support setting. A supported result applies only to that sequence. A dropped load can be the first recorded event even if the vehicle subsequently rolls. Anchored rigs and the airborne rig have no vehicle side-roll trial. The crane vessel has a simplified moored hull response.',
  '',
  '**Poses** counts the visual positions examined for invalid transforms and clearance against the floor. This is a sample of the moving geometry. It does not test every possible pair of surfaces.',
]
assert.equal(trials.length, 48)
assert.equal(models.length, 48)
for (const group of ['Lift trucks', 'Cranes', 'Construction', 'Access lifts']) {
  const machines = fleet.filter((m) => family(m) === group)
  lines.push(
    '',
    '## ' + group + ' · ' + machines.length,
    '',
    '| Machine | Timing | Travel (m) | Probe | Impact (kJ) | Demand | Stability | Poses |',
    '| --- | --- | ---: | --- | ---: | --- | --- | ---: |',
  )
  for (const m of machines) {
    const r = trials.find((x) => x.id === m.id),
      g = models.find((x) => x.id === m.id),
      q = mechanical[m.id]
    assert.ok(
      r.part &&
        r.clear &&
        r.energy > r.glance &&
        r.glance > 0 &&
        r.moved > 0 &&
        r.normal === 'Operating' &&
        r.peak > 1,
    )
    assert.ok(!g.invalid && g.meshes && g.checks)
    const timing = m.access
      ? q.cycle.toFixed(1) + ' s lift'
      : m.pivot
        ? Math.round(q.delay * 1000) + ' ms drive'
        : Math.round(q.brakeLag * 1000) + ' ms brake'
    const angle = r.tilt.angle ? ' · ' + Math.round((r.tilt.angle * 180) / Math.PI) + '°' : ''
    lines.push(
      '| ' +
        [
          m.name,
          timing,
          r.moved.toFixed(2),
          r.part,
          r.glance.toFixed(2) + ' / ' + r.energy.toFixed(2),
          r.heavy,
          r.tilt.outcome + angle,
          g.checks,
        ].join(' | ') +
        ' |',
    )
  }
}
lines.push(
  '',
  '## What the numbers cover',
  '',
  'All 48 component probes made and cleared contact. All 48 faster impacts recorded greater energy. The stability angles are readings at the end of the test interval. The simulation can release the load, rotate around a support, rebound, slide or settle against a projecting tool. A brief loss of support can also recover.',
  '',
  'The visual sweep sampled ' +
    models.reduce((n, g) => n + g.checks, 0) +
    ' poses and checked ' +
    models.reduce((n, g) => n + g.matrices, 0).toLocaleString('en-US') +
    ' mesh and instance transforms. The largest upright floor overlap outside the floating hull was ' +
    (-1000 * Math.min(0, ...models.filter((g) => g.id !== 'harbour').map((g) => g.floor))).toFixed(1) +
    ' mm, rounded to 0.1 mm. The hull extends below the water plane by design.',
  '',
  'Collision shapes approximate the moving parts. Individual bolts, flexible hoses, internal gears, chassis deformation, soil failure and every possible self-contact are outside this test. Crane carriers remain at their lifting stations. The aircraft, vessel and shared two-hoist rig are simplified.',
  '',
  '## Reproducing the comparisons',
  '',
  'The source archive includes the input tests in tests/motion.test.js and the raw trial and geometry results in verification/. Run npm ci, npm test, npm run check:fleet and npm run check:geometry from the source directory. The geometry test needs Playwright with Chromium or BROWSER_EXE set to a compatible browser. Run node scripts/ledger.mjs to regenerate this file.',
  '',
)
writeFileSync('PHYSICS.md', lines.join('\n'))
console.log('Wrote PHYSICS.md for ' + trials.length + ' machines')
