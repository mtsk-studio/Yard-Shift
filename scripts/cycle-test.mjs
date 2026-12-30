import { fleet } from '../src/fleet.js'
import { Session } from '../src/sim.js'
import { world, site } from '../tests/control-drills.js'
import { cycle, lab, trials } from './cycles.js'
import { mkdirSync, writeFileSync } from 'node:fs'
mkdirSync('work', { recursive: true })
const out = []
for (const m of fleet) {
  if (process.argv.length > 2 && !process.argv.includes(m.id)) continue
  const all = trials(m).map((type) =>
    cycle(new Session(m, m.heel ? world : site, 0, lab(m, type), false), type),
  )
  const [d, l, f, o, b, t] = all
  console.log(
    m.id,
    d.done && !d.event
      ? 'OK'
      : (d.event || 'phase ' + d.phase) +
          ' ' +
          [d.distance, d.z, d.tool.y, d.insertion, d.drift].map((v) => v?.toFixed(2)).join(' '),
    l.contact?.name,
    l.hitSpeed.toFixed(2),
    f.hitSpeed.toFixed(2),
    o.peakDemand?.toFixed(2),
    o.event || o.issues?.[0]?.slice(0, 10),
    b.event || 'steady',
    b.maxTip.toFixed(0),
    t.event || '-',
  )
  out.push(...all)
}
writeFileSync('work/cycle-' + (process.argv[2] || 'fleet') + '.json', JSON.stringify(out))
