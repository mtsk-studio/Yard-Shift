import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fleet, groups } from '../src/fleet.js'
import { drills, Session } from '../src/sim.js'
import { play, world, site, hold, run, stop } from './control-drills.js'
test('Every current machine has an individual ID and a working profile', () => {
  assert.deepEqual(
    groups.map((a) => a.length),
    [14, 14, 11, 9],
  )
  assert.equal(new Set(fleet.map((m) => m.id)).size, 48)
})
for (const [j, m] of fleet.entries())
  for (let i = j >= 31 ? 0 : m.heel ? 5 : 4; i < drills(m).length; i++)
    test(m.name + ' > ' + drills(m)[i][0] + ' / full route', () => play(m, i))
