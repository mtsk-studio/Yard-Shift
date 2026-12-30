import { fleet } from '../src/fleet.js'
import { Session } from '../src/sim.js'
import { exercise } from './stroke.js'
import { writeFileSync, mkdirSync } from 'node:fs'
mkdirSync('work', { recursive: true })
const rows = []
for (const m of fleet) {
  if (process.argv[2] && !process.argv.includes(m.id)) continue
  const s = new Session(
    m,
    { bounds: { x: 150, z: 150 }, obstacles: [] },
    0,
    { percent: m.kind === 'mixer' ? 100 : 12 },
    false,
  )
  const r = exercise(s)
  rows.push(r)
  const missed = r.tests.filter((t) => !t.ok)
  console.log(
    m.id,
    r.tests.length,
    r.frames,
    r.event,
    missed
      .map(
        (t) =>
          t.prop +
          ' ' +
          t.keys +
          ' ' +
          t.value.toFixed(2) +
          ' / ' +
          t.target.toFixed(2) +
          ' ' +
          t.reason.slice(0, 14),
      )
      .join('  '),
  )
}
writeFileSync('work/endpoints-' + (process.argv[2] || 'fleet') + '.json', JSON.stringify(rows))
