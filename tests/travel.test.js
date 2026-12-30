import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fleet } from '../src/fleet.js'
import { Session } from '../src/sim.js'
import { exercise } from '../scripts/stroke.js'
import { padStroke, pads } from '../src/mechanics.js'
import { padPosition } from '../src/access.js'
import { attachment, wristPoints, wristDimensions } from '../src/heavy-kinematics.js'
const create = (m) =>
  new Session(
    m,
    { bounds: { x: 150, z: 150 }, obstacles: [] },
    0,
    { percent: m.kind === 'mixer' ? 100 : 12 },
    false,
  )
const run = (s, k, seconds) => {
  for (let i = 0; i < seconds * 120; i++) s.tick(1 / 120, k)
}
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]))
for (const m of fleet) {
  test(m.name + ' | Helper off, bidirectional operating travel', () => {
    const s = create(m)
    const r = exercise(s)
    assert.equal(r.helper, false)
    assert.equal(r.event, '')
    if (['tipper', 'mixer'].includes(m.kind)) assert.equal(s.lift, 0)
    assert.ok(r.tests.length >= 5)
    assert.deepEqual(
      r.tests.filter((t) => !t.ok),
      [],
    )
    if (m.kind === 'mixer') {
      assert.ok(s.poured > 0)
      assert.ok(s.mixLoss < 0.001)
      assert.ok(s.done)
    }
  })
  if (['loader', 'excavator'].includes(m.kind))
    test(m.name + ' | rigid wrist pins remain connected across mixed inputs', () => {
      const ex = m.kind === 'excavator'
      for (let i = 0; i <= 26; i++)
        for (let j = 0; j <= 24; j++)
          for (let k = -7; k <= 7; k++) {
            const f = attachment(m, { lift: i / 26, curl: j / 24, stick: k / 7 })
            const { a, b, meet } = wristPoints(f, ex),
              { l1, l2 } = wristDimensions(f, ex)
            assert.ok(Math.abs(distance(a, meet) - l1) < 1e-8)
            assert.ok(Math.abs(distance(b, meet) - l2) < 1e-8)
            assert.ok(distance(a, b) > Math.abs(l1 - l2) + 0.001 && distance(a, b) < l1 + l2 - 0.001)
          }
    })
  if (m.legs)
    test(m.name + ' | platform pads seated throughout support transfer', () => {
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          assert.ok(padPosition(m, a, b, 0.8)[1] > 0.03)
          assert.ok(padPosition(m, a, b, 0.94)[1] < 1e-8)
          assert.equal(padPosition(m, a, b, 1)[1], 0)
        }
    })
  if (pads(m))
    test(m.name + ' | support collision and hydraulic recovery', () => {
      const s = create(m)
      run(s, { KeyJ: 1 }, 0.1)
      run(s, {}, 7)
      assert.equal(s.jack, 0)
      const { outer, span } = padStroke(m, 0)
      assert.ok(padStroke(m, 0.78).rise > 0.2)
      assert.ok(padStroke(m, 0.962).rise < 1e-8)
      const obstacle = {
        x: span + 0.2,
        z: m.id === 'mantis' ? 2.25 : m.id === 'summit' ? 2.89 : 3.43,
        w: 0.1,
        d: 0.3,
        h: 2,
        tag: 'Bollard',
      }
      assert.ok(obstacle.x > outer + 0.4)
      if (m.id === 'atlas' || m.id === 'meridian') {
        const x = obstacle.x
        obstacle.x = -obstacle.z
        obstacle.z = x
        obstacle.d = 0.1
        obstacle.w = 0.3
      }
      s.solids.push(obstacle)
      run(s, { KeyJ: 1 }, 0.1)
      run(s, {}, 7)
      assert.equal(s.jackTarget, 0)
      assert.equal(s.jack, 0)
      assert.ok(s.contacts > 0)
      s.solids.pop()
      run(s, { KeyJ: 1 }, 0.1)
      run(s, {}, 7)
      assert.equal(s.jack, 1)
    })
  if (m.kind === 'boom' && m.rig !== 'air')
    test(m.name + ' | reverse immediately after sustained luff input', () => {
      const s = create(m)
      run(s, { KeyE: 1 }, 17)
      run(s, { KeyW: 1 }, 26)
      assert.equal(s.boomV, 0)
      const top = s.boom
      run(s, { KeyS: 1 }, 0.13)
      assert.ok(s.boom < top)
      assert.ok(s.extension * Math.cos(s.boom) >= s.radiusStop - 1e-8)
    })
}

test('Ridge | push-arm pin spacing stays fixed through combined lift and blade pitch', () => {
  const m = fleet.find((m) => m.id === 'ridge')
  const fixed = attachment(m, {})
  const length = Math.hypot(fixed.delta[1] + 0.296, fixed.delta[2] + 0.392)
  for (let i = 0; i <= 100; i++)
    for (let j = 0; j <= 25; j++) {
      const f = attachment(m, { lift: i / 100, curl: j / 25 })
      const c = Math.cos(f.b),
        s = Math.sin(f.b)
      const y = f.end[1] + 0.296 * c - 0.392 * s
      const z = f.end[2] + 0.296 * s + 0.392 * c
      assert.ok(Math.abs(length - Math.hypot(y - f.start[1], z - f.start[2])) < 1e-9)
      assert.ok(f.tip[1] >= 0)
      assert.ok(f.end[2] + 0.942 * s + 0.493 * c < -2.37)
    }
})

test('Transit | folded and swung discharge rails strike at their rim, clear below and above', () => {
  const m = fleet.find((m) => m.kind === 'mixer'),
    s = create(m)
  for (const [lift, swing] of [
    [0, 0],
    [0.6, -0.5],
    [1, 0.87],
  ]) {
    s.lift = lift
    s.chuteYaw = swing
    s.updateTool()
    const ang = 0.98 - 0.44 * lift,
      yaw = s.yaw + swing
    const at = (1.08 + 1.48 * lift) * Math.cos(ang) + 0.264 * Math.sin(ang)
    const h = 2.46 - (1.08 + 1.48 * lift) * Math.sin(ang) + 0.264 * Math.cos(ang)
    const wall = {
      x: s.x + 4.02 * Math.sin(s.yaw) + Math.sin(yaw) * at,
      z: s.z + 4.02 * Math.cos(s.yaw) + Math.cos(yaw) * at,
      w: 0.025,
      d: 0.025,
      h: h + 0.01,
      bottom: h - 0.01,
      yaw,
      tag: 'Rim fixture',
    }
    s.solids.push(wall)
    assert.ok(s.blocked())
    assert.equal(s.contact.part, 'Discharge chute')
    wall.h = wall.bottom = h + 1
    assert.equal(s.blocked(), '')
    wall.h = 0.2
    wall.bottom = 0
    assert.equal(s.blocked(), '')
    s.solids.pop()
  }
})
