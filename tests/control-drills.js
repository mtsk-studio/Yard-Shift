import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Session, rad, dist, clamp } from '../src/sim.js'
import { lifts } from '../src/lifts.js'
import { cranes, trucks, tip, toolTip } from '../src/heavy.js'
import { controls } from '../src/controls.js'
const fleet = [...lifts, ...cranes, ...trucks]
import { createWorld } from '../src/world.js'
// The simulation runs against the actual play area and generated static collision boxes.
// No graphics calls are required to collect obstacle geometry in the Node test runner.
function collisionLayout(kind) {
  const c = new Proxy(
    {
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} }),
    },
    { get: (o, k) => o[k] ?? (() => {}) },
  )
  const original = globalThis.document
  globalThis.document = { createElement: () => ({ getContext: () => c }) }
  try {
    const { bounds, obstacles } = createWorld(kind)
    return { bounds, obstacles }
  } finally {
    if (original === undefined) delete globalThis.document
    else globalThis.document = original
  }
}
const world = collisionLayout('warehouse'),
  site = collisionLayout('site')
const step = 1 / 120
function run(s, sec, k = {}, until = () => false) {
  for (let i = 0; i < sec / step && !until() && !s.done; i++) s.tick(step, typeof k === 'function' ? k() : k)
}
function stop(s) {
  run(s, 1.2, { Space: 1 })
}
function hold(s, key, sec) {
  run(s, sec, { [key]: 1 })
}
function drive(s, end, goal, side = 0) {
  const start = s.z,
    len = start - end,
    x0 = s.x
  run(
    s,
    42,
    () => {
      const p = clamp((start - s.z) / len, 0, 1)
      const q = clamp(p / 0.8, 0, 1)
      const aim = x0 + (goal - x0) * q * q * (3 - 2 * q)
      const slope = q < 1 ? ((goal - x0) * 6 * q * (1 - q)) / (0.8 * len) : 0
      const axle = s.m.heel ? s.m.wheelbase * 0.5 : 0
      const target = -Math.atan(slope) - 0.47 * (aim - (s.x - axle * Math.sin(s.yaw)))
      const steer = clamp((target - s.yaw) * (s.m.drive === 'skid' ? 2.8 : 3.3), -1, 1)
      return { KeyA: Math.max(0, steer), KeyD: Math.max(0, -steer), KeyW: 1, ShiftLeft: 1 }
    },
    () => s.z <= end + Math.min(0.14, (s.speed * s.speed) / 9.8) || (s.phase === side && side !== 0),
  )
  stop(s)
}
export function play(m, level, weather = 'day') {
  const both = (m.heel && level < 5) || (!m.heel && level < 4 && !m.rig && !m.access)
  const s = new Session(
    m,
    both ? (m.heel ? world : site) : { bounds: { x: 31, z: 40 }, obstacles: [] },
    level,
  )
  s.weather = weather
  const expect = (condition, t) =>
    assert.ok(
      condition,
      t +
        ' ' +
        JSON.stringify({
          phase: s.phase,
          z: s.z,
          x: s.x,
          yaw: s.yaw,
          d: s.distance,
          tool: s.origin,
          goal: s.goal,
          msg: s.msg,
        }),
    )
  const yieldToWorker = () => {
    if (s.traffic) {
      run(
        s,
        15,
        { KeyW: 1, ShiftLeft: 1 },
        () => Math.min(s.origin.z, s.z - m.length / 2) - s.traffic.z <= 4.83,
      )
      stop(s)
      hold(s, 'KeyB', 0.25)
      run(s, 13, { Space: 1 }, () => s.traffic.ok)
      expect(s.traffic.ok, 'vehicle clear')
    }
    if (level === 2) {
      hold(s, 'Space', 7.1)
      expect(s.clear, 'pedestrian clear')
    }
  }
  if (m.access) {
    run(s, 29, { KeyW: 1 }, () => s.z < 1.87)
    stop(s)
    const legs = () => {
      if (m.legs) {
        hold(s, 'KeyG', 0.12)
        run(s, 2.34)
      }
    }
    legs()
    const set = (prop, key, v) => {
      run(s, 15, { [key]: 1 }, () => s[prop] >= v)
      run(s, 0.5)
    }
    set('lift', 'KeyE', s.targetLift - 0.022)
    set('elbow', 'KeyU', s.targetBend - 0.5 * s.physical.delay * 0.31)
    if (s.targetSlew)
      run(s, 4, { KeyZ: 1 }, () => s.slew <= s.targetSlew + 0.5 * s.physical.delay * s.physical.slew)
    set('extension', 'KeyR', s.targetReach - s.physical.delay * s.physical.reach * 0.5)
    run(s, 2)
    expect(s.inspected, 'reach target ' + [s.lift, s.elbow, s.extension, s.leg, s.slew, s.event?.title])
    run(s, 8, { KeyF: 1 }, () => s.extension <= 0.002)
    if (s.targetSlew) run(s, 4, { KeyX: 1 }, () => s.slew >= 0)
    hold(s, 'KeyI', 3.6)
    hold(s, 'KeyQ', 10)
    legs()
  } else if (m.heel && (s.shelf || s.place === 'dispatch')) {
    hold(s, 'KeyW', 9)
    stop(s)
    hold(s, 'KeyE', 0.6)
    run(s, 22, { KeyW: 1 }, () => s.distance < 1.58)
    stop(s)
    run(s, 11, { KeyE: 1 }, () => s.height > s.shelf + 0.196)
    run(s, 10, { KeyW: 1 }, () => s.distance < 0.103)
    stop(s)
    expect(s.near, 'rack or truck')
    hold(s, 'KeyQ', 1.45)
    expect(s.phase === 3, 'set down')
    run(s, 11, { KeyS: 1 }, () => s.steps[3].startsWith('Stop'))
    stop(s)
    hold(s, 'KeyQ', 10)
  } else if (m.heel) {
    hold(s, 'KeyW', 10)
    stop(s)
    expect(s.phase === 1, 'align')
    hold(s, 'KeyE', m.variant === 'jack' ? 1.48 : 0.65)
    expect(s.loaded, 'load')
    yieldToWorker()
    if (level === 2) hold(s, 'KeyE', 0.24)
    drive(s, s.goal.z + m.heel + 0.6, s.goal.x)
    expect(s.near, 'approach')
    hold(s, 'KeyQ', m.variant === 'jack' ? 2.9 : 1.4)
    expect(s.phase === 3, 'deposit')
    hold(s, 'KeyS', 5)
  } else if (m.pivot) {
    yieldToWorker()
    hold(s, 'KeyQ', 2.6)
    run(s, 1)
    hold(s, 'KeyG', 0.1)
    expect(s.loaded, 'attach')
    hold(s, 'KeyE', s.deck > 1 ? 6.32 : m.rig === 'float' ? 5.35 : 3)
    run(s, 1)
    const gantry = m.kind === 'gantry'
    const delta = gantry ? s.goal.x + 3.8 : [-48, 63, -77, -59, -48][level] * rad
    const motion = (key, d, r) => {
      hold(s, key, d / r)
      run(s, 1)
    }
    if (level && !s.deck) {
      if (m.kind === 'boom')
        motion(
          level === 1 ? 'KeyS' : 'KeyW',
          (level === 1 ? 11 : 7) * rad,
          m.rig ? s.profile.luff * (1 - (0.18 * s.mass) / m.capacity) : 0.085,
        )
      else
        motion(
          level === 1 ? 'KeyR' : 'KeyF',
          level === 1 ? 3 : 2,
          m.rig ? s.profile.ram * (1 - (0.12 * s.mass) / m.capacity) : 1.2,
        )
    }
    motion(gantry || delta < 0 ? 'KeyD' : 'KeyA', Math.abs(delta), gantry ? 1.22 : m.slewRate)
    if (m.rig === 'float') {
      const err = Math.atan2(-s.goal.x, -s.goal.z) - s.slew
      motion(err > 0 ? 'KeyA' : 'KeyD', Math.abs(err), m.slewRate)
    }
    if (m.rig === 'float') {
      run(s, 5)
      const radius = (p) => Math.hypot(p.x, p.z)
      const drift = radius(s.head) - radius(s.goal)
      if (Math.abs(drift) > 0.24)
        motion(
          drift > 0 ? 'KeyF' : 'KeyR',
          Math.abs(drift) * 0.68,
          Math.cos(s.boom) * s.profile.ram * (1 - (0.12 * s.mass) / m.capacity),
        )
    }
    run(s, 11)
    expect(s.phase === 3, 'slew')
    hold(s, 'KeyQ', m.rig === 'float' ? 12 : 8)
    run(s, 4)
    if (m.rig === 'float')
      run(s, 18, {}, () => s.near && s.settled && s.distance < 0.6 && Math.abs(s.hook.y - 1.9) < 0.07)
    hold(s, 'KeyG', 0.06)
  } else if (m.kind === 'mixer') {
    yieldToWorker()
    run(s, 40, { KeyS: 1, ShiftLeft: 1 }, () => s.z <= s.goal.z + 6.29)
    stop(s)
    hold(s, 'KeyE', 2.6)
    stop(s)
    if (s.goal.x) run(s, 3, { [s.goal.x < 0 ? 'KeyR' : 'KeyF']: 1 }, () => Math.abs(s.chuteYaw) > 0.53)
    stop(s)
    expect(s.phase === 2, 'chute')
    hold(s, 'KeyX', 13)
    expect(s.poured > s.mass / 2400 - 0.005, 'pour')
    hold(s, 'KeyQ', 7)
  } else if (m.kind === 'tipper') {
    yieldToWorker()
    drive(s, s.goal.z - s.tool.z + s.z, s.goal.x)
    expect(s.phase === 1, 'position')
    hold(s, 'KeyE', 12)
    hold(s, 'KeyQ', 9)
  } else if (m.kind === 'roller' || m.kind === 'dozer') {
    yieldToWorker()
    drive(s, -s.tool.z + s.z + 0.12, s.source.x)
    if (m.kind === 'roller') hold(s, 'KeyF', 0.18)
    else hold(s, 'KeyQ', 1.5)
    drive(s, -12 - s.tool.z + s.z, s.goal.x)
    if (m.kind === 'roller') hold(s, 'KeyF', 0.18)
    else hold(s, 'KeyE', 1.4)
  } else {
    if (m.kind === 'excavator') hold(s, 'KeyQ', s.clay ? 4 : 1.6)
    else drive(s, s.z - s.tool.z, 0, 1)
    expect(s.loaded, 'scoop')
    yieldToWorker()
    run(s, 5, { KeyE: 1 }, () => s.lift >= 0.7 - 0.5 * s.profile.lag * s.profile.raise)
    run(s, 0.5)
    if (m.kind === 'excavator') {
      const target = [-1.35, 1.6, -2.2, -1.61, -1.35][level]
      run(
        s,
        12,
        () => {
          const err = target - s.slew
          return { [err > 0 ? 'KeyR' : 'KeyF']: clamp(Math.abs(err) * 3, 0, 1) }
        },
        () => Math.abs(target - s.slew) < 0.014,
      )
      run(s, 1)
    } else drive(s, s.goal.z + s.z - s.tool.z, s.goal.x)
    hold(s, 'KeyX', 2)
  }
  expect(s.done && !s.event, 'finish without incident')
}

export { world, site, step, run, stop, hold, drive }
