// Exercise the solver on both ends of the load sliders. These manoeuvres
// deliberately mix inputs. The goal is to check invariants, not to finish a drill.
import assert from 'node:assert/strict'
import { Session } from '../src/sim.js'
import { fleet } from '../src/fleet.js'
import { fixed } from '../src/balance.js'

const world = { bounds: { x: 31, z: 40 }, obstacles: [] }

const cases = [
  [5, 0, 0, 100],
  [100, 0, 0, 100],
  [155, 15, 0.52, 44],
  [225, -42, -0.95, 35],
]
const drive = (m) =>
  m.access
    ? [
        ['W', 2],
        ['Space', 1],
        ['G', 2],
        ['E', 6],
        ['RU', 3],
        ['XD', 2],
        ['Q', 2],
      ]
    : m.pivot
      ? [
          ['Q', 3],
          ['', 1.3],
          ['G', 0.15],
          ['E', 3.6],
          ['DR', 2.4],
          ['A', 1.6],
          ['Q', 2],
        ]
      : m.heel
        ? [
            ['W', 9],
            ['Space', 1],
            ['E', 4.6],
            ['REI', 1.4],
            ['WD', 3],
            ['Space', 1.1],
          ]
        : m.kind === 'mixer'
          ? [
              ['S', 5],
              ['Space', 1],
              ['E', 3],
              ['R', 1],
              ['Z', 1],
              ['X', 2],
              ['Q', 3],
            ]
          : m.kind === 'excavator'
            ? [
                ['Q', 3.5],
                ['E', 2.3],
                ['RI', 3.3],
                ['X', 2],
                ['F', 1.3],
              ]
            : [
                ['W', 5.4],
                ['Space', 1],
                ['E', 3.4],
                ['WD', 1.8],
                ['X', 2],
                ['QA', 2],
              ]
let runs = 0,
  poses = 0
for (const m of fleet) {
  const results = []
  for (const [percent, slope, bias, support] of cases) {
    const s = new Session(m, world, 0, { percent, slope, bias, support, obstacle: percent === 225 })
    const name = m.name + ' ' + percent + '%'
    assert.equal(s.mass, Math.round((s.reference * percent) / 100), name)
    for (const [codes, t] of drive(m)) {
      const keys = Object.fromEntries(
        (codes === 'Space' ? ['Space'] : [...codes].map((x) => 'Key' + x)).map((x) => [x, 1]),
      )
      for (let i = 0; i < Math.round(t * 120) && !s.done; i++) {
        s.tick(1 / 120, keys)
        assert.ok(
          [
            s.x,
            s.z,
            s.speed,
            s.yaw,
            s.usage,
            s.stability,
            s.tipAngle,
            s.fill,
            s.cog.x,
            s.cog.y,
            s.cog.z,
            s.payload,
            s.impactEnergy,
          ].every(Number.isFinite),
          name,
        )
        assert.ok(s.fill >= 0 && s.fill <= 1 && s.usage >= 0 && s.payload >= 0 && s.tipAngle >= 0, name)
        if (m.pivot) assert.ok([s.hook.x, s.hook.y, s.hook.z, s.rope, s.tension].every(Number.isFinite), name)
        if (fixed(m)) assert.equal(s.tipAngle, 0, name)
      }
    }
    assert.ok(s.motion.length > 1 && s.motion.length <= 193, name)
    assert.ok(
      s.motion.every((p, i) => i === 0 || p.time > s.motion[i - 1].time),
      name,
    )
    poses += s.motion.length
    runs++
    results.push(percent + '% ' + (s.event?.title || 'no incident') + ' (' + s.contacts + ' contacts)')
  }
  console.log(m.name + ' | ' + results.join(' | '))
}
console.log(
  'PASS',
  runs,
  'stress runs on',
  fleet.length,
  'machines.',
  poses,
  'retained motion samples verified in time order.',
)
