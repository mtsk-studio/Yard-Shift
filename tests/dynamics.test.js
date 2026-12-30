import { Vector3 } from 'three'
import { attachment } from '../src/heavy-kinematics.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Session } from '../src/sim.js'
import { lifts, createLift } from '../src/lifts.js'
import { cranes, trucks, tip, createHeavy } from '../src/heavy.js'
import { profiles } from '../src/dynamics.js'
import { controls } from '../src/controls.js'
const world = { bounds: { x: 100, z: 100 }, obstacles: [] }
function advance(s, sec, k = {}) {
  for (let i = 0; i < Math.round(sec * 120); i++) s.tick(1 / 120, k)
}
test('all 31 machines select explicit distinct dynamic profiles', () => {
  const all = [...lifts, ...cranes, ...trucks]
  assert.equal(Object.keys(profiles).length, all.length)
  assert.equal(new Set(all.map((m) => JSON.stringify(profiles[m.id]))).size, 31)
  for (const m of all) {
    const s = new Session(m, world)
    assert.ok(s.profile.kg > 0 && s.profile.lag > 0)
    const keys = controls(m).flatMap((a) => a[0].split(' '))
    assert.equal(keys.length, new Set(keys).size)
    assert.ok(keys.includes('N'))
  }
})
test('30 model hierarchies stay finite under combined inputs and full travel', async () => {
  for (const m of [...lifts.slice(1), ...cranes, ...trucks]) {
    const s = new Session(m, world),
      rig = m.heel ? await createLift(m) : createHeavy(m)
    let parts = 0,
      triangles = 0
    rig.root.traverse((o) => {
      if (o.isMesh) {
        parts++
        triangles += ((o.geometry.index?.count || o.geometry.attributes.position.count) / 3) * (o.count || 1)
        o.geometry.computeBoundingBox()
        assert.ok(Number.isFinite(o.geometry.boundingBox.max.length()), m.id)
      }
    })
    assert.ok(parts >= 5 && triangles >= 20000, m.id + ' incomplete assembly ' + triangles)
    for (let i = 0; i <= 8; i++) {
      const v = i / 8
      s.time = v * 10
      s.steer = ((2 * v - 1) * (m.steerMax || 0) * Math.PI) / 180
      s.slew = v * Math.PI
      s.stick = v * 2 - 1
      s.tilt = m.heel ? ((v * (s.profile.forward + s.profile.back) - s.profile.forward) * Math.PI) / 180 : 0
      s.lift = v
      s.curl = 1 - v
      s.height = 0.07 + v * ((m.maxLift || 1) - 0.07)
      s.sideShift = 0.24 * v - 0.12
      s.forkSpacing = 0.44 + v * 0.26
      s.travel = v * 13
      s.reach = v * (m.maxReach || 0)
      s.yaw = v * 2.5
      s.vibrate = i % 2 === 0
      s.lights = !!(i % 2)
      s.loaded = i < 7
      s.fill = 1 - v
      if (m.pivot) {
        s.slide = -8 + 16 * v
        s.boom = ((m.minBoom + v * (m.maxBoom - m.minBoom)) * Math.PI) / 180
        s.extension = m.minExt + v * (m.maxExt - m.minExt)
      }
      rig.update(s, 1 / 60)
      rig.root.updateMatrixWorld(true)
      // Evaluate the actual world matrix of the part the operator sees,
      // independently of the moving target calculated by the simulation.
      const pos = (name, offset = [0, 0, 0]) => {
        const o = rig.root.getObjectByName(name)
        assert.ok(o, m.id + ' missing ' + name)
        return o.localToWorld(new Vector3(...offset))
      }
      const within = (actual, expected) => {
        const error = actual.distanceTo(new Vector3(...expected))
        assert.ok(error < 0.001, m.id + ' pose ' + i + ' differs by ' + error + ' m')
      }
      if (m.heel) {
        for (const dir of [-1, 1])
          within(pos(dir < 0 ? 'Left fork' : 'Right fork'), [
            s.sideShift + (dir * s.forkSpacing) / 2,
            0.32 + (s.height - 0.32) * Math.cos(s.tilt),
            -m.heel - s.reach + (s.height - 0.32) * Math.sin(s.tilt),
          ])
      } else if (m.pivot) {
        const names = { tower: 'Jib trolley', gantry: 'Gantry trolley', boom: 'Head sheave' }
        // The portal trolley root is on its rail plane. The rope leaves it at the overhead crosshead.
        within(pos(names[m.kind], m.kind === 'gantry' ? [0, 10, 0] : [0, 0, 0]), tip(m, s))
      } else {
        const f = attachment(m, s)
        if (m.kind === 'mixer') within(pos('Discharge lip'), f.tip)
        else if (m.kind === 'tipper') within(pos('Tipping body', [0, 0.16, 0.45]), f.tip)
        else if (m.kind === 'roller') within(pos('Steel drum', [0, 0, 0]), [f.tip[0], 0.79, f.tip[2]])
        else if (m.kind === 'dozer') within(pos('Grading blade'), f.tip)
        else {
          within(pos('Bucket', f.lip), f.tip)
          const forge = m.id === 'forge'
          if (forge || m.kind === 'excavator')
            within(
              pos('Bucket idler links', [0, 0, forge ? -0.51 : -0.41]),
              pos('Bucket connecting link', [0, 0, forge ? -0.565 : -0.476]).toArray(),
            )
        }
      }
      rig.root.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite), m.id + ' ' + o.name))
    }
  }
})
test('9 lift trucks adjust carriage before pickup and interlock fork spacing with load', () => {
  for (const m of lifts.slice(1)) {
    const s = new Session(m, world)
    advance(s, 2.2, { KeyI: 1 })
    advance(s, 1)
    assert.equal(s.sideShift, 0.12)
    advance(s, 2.2, { KeyO: 1 })
    assert.equal(s.forkSpacing, 0.7)
    const ready = new Session(m, world)
    advance(ready, 10, { KeyW: 1 })
    advance(ready, 1, { Space: 1 })
    advance(ready, 1, { KeyE: 1 })
    advance(ready, 0.34)
    assert.ok(ready.loaded, m.id)
    advance(ready, 2, { KeyY: 1 })
    assert.equal(ready.forkSpacing, 0.562)
    const x = ready.source.x
    advance(ready, 1, { KeyI: 1 })
    assert.ok(ready.source.x - x > 0.046)
    ready.parked = true
    const z = ready.z
    advance(ready, 1.7, { KeyW: 1 })
    assert.equal(ready.z, z)
  }
})
test('constrained hook, changing rope, positive fall tension and damping on every crane', () => {
  for (const m of cranes) {
    const s = new Session(m, world)
    advance(s, 1.2, { KeyA: 1, KeyE: 1 })
    assert.ok(s.swing > 0.25 && s.tension > 0, m.id)
    for (let i = 0; i < 260; i++) {
      advance(s, 1 / 120, { KeyQ: i < 140 ? 1 : 0 })
      const p = s.hook,
        h = s.head
      assert.ok(Math.abs(Math.hypot(p.x - h.x, p.y - h.y, p.z - h.z) - s.rope) < 1e-6, m.id)
    }
    advance(s, 20)
    assert.ok(s.swing < 0.52, m.id)
  }
})
test('independent stick and ground restraint on both excavators', () => {
  for (const m of trucks.filter((m) => m.kind === 'excavator')) {
    const s = new Session(m, world)
    const reach = s.tool.z
    advance(s, 1, { KeyI: 1 })
    assert.ok(s.stick > 0.5 && s.tool.z < reach - 0.4)
    for (let i = 0; i < 500; i++) {
      advance(s, 1 / 120, { KeyU: 1, KeyQ: 1 })
      assert.ok(s.tool.y >= 0)
    }
  }
})
test('all 3 bodies empty progressively and stop travel while raised', () => {
  for (const m of trucks.filter((m) => m.kind === 'tipper')) {
    const s = new Session(m, world)
    s.z += s.goal.z - s.tool.z
    s.updateTool()
    let draining = false
    const position = s.z
    for (let i = 0; i < 1800; i++) {
      advance(s, 1 / 120, { KeyE: 1, KeyW: s.lift > 0.1 ? 1 : 0 })
      if (s.fill > 0 && s.fill < 1) draining = true
    }
    assert.equal(s.z, position)
    assert.ok(draining && !s.loaded && !s.fill, m.id)
  }
})
test('differential undercarriages turn in place and articulated rigs follow a curve', () => {
  for (const m of trucks) {
    const s = new Session(m, world)
    const startHeading = s.yaw
    advance(s, 0.75, { KeyA: 1 })
    if (m.drive === 'skid') assert.ok(s.turn > 0 && s.yaw > 0 && s.travel === 0)
    else assert.equal(s.yaw, startHeading)
    advance(s, 1.2, { KeyA: 1, KeyW: 1 })
    assert.ok(s.yaw > startHeading && s.travel > 0)
  }
})
