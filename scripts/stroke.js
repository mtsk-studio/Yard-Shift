// Closed-loop control tests. Positions, velocities and attachments are never seeded.
import { pads } from '../src/mechanics.js'
import { articulated } from '../src/access.js'
import { toCode } from '../src/controls.js'
const { abs, min, max, PI, sign } = Math
const rad = PI / 180
export function exercise(s, driver = {}) {
  const m = s.m,
    fl = m.heel,
    cr = m.pivot,
    air = m.rig === 'air',
    ship = m.rig === 'float',
    gan = m.kind === 'gantry',
    dig = m.kind === 'excavator',
    mix = m.kind === 'mixer',
    roll = m.kind === 'roller',
    ac = m.access
  const tests = [],
    limits = {},
    trace = []
  let n = 0,
    tag = '',
    frames = 0,
    stops = 0
  const read = (k) => (k === 'hook' ? s.hook.y - s.floorHook : k === 'travel' ? s.travel : s[k])
  function sample(label) {
    if (s.helper || !Number.isFinite(s.x + s.z + s.speed + s.origin.y))
      throw Error('Invalid simulation state ' + m.id)
    frames++
    driver.sample?.(label, s)
  }
  function move(keys, seconds, until, prop = '', target = 0) {
    const codes = [...keys].map((k) => (k === '!' ? 'Space' : k === '+' ? 'ShiftLeft' : toCode(k)))
    const k = driver.down ? driver.down(codes) : Object.fromEntries(codes.map((c) => [c, 1]))
    const start = n,
      last = prop ? read(prop) : 0
    let steady = 0,
      prev = last
    for (let j = 0; j < Math.ceil(seconds * 120) && !s.done && !s.event; j++) {
      if (until?.()) break
      s.tick(1 / 120, k)
      n++
      if (prop) {
        const v = read(prop)
        if (!Number.isFinite(v)) throw Error('Invalid ' + m.id + ' ' + prop)
        steady = abs(v - prev) < 1e-10 ? steady + 1 : 0
        prev = v
        const q = (limits[prop] ??= [last, last])
        q[0] = min(q[0], v)
        q[1] = max(q[1], v)
      }
      if (j === 8 || j % 48 === 47) sample((prop || keys) + ' ' + (j + 1))
      if (steady > 74 && !(mix && keys === 'Q' && abs(s.chuteYaw) > 0.024)) break
    }
    driver.up?.(codes)
    if (n > start) {
      sample(prop || keys)
      trace.push([keys || 'idle', n - start])
    }
  }
  function axis(prop, keys, target, budget = 85, eps = 0.00001) {
    const from = read(prop),
      dir = sign(target - from),
      start = n
    if (abs(target - from) > eps) move(keys, budget, () => dir * (target - read(prop)) <= eps, prop, target)
    const value = read(prop),
      ok = dir * (target - value) <= eps
    tests.push({
      prop,
      keys,
      from,
      target,
      value,
      ok,
      time: (n - start) / 120,
      reason: ok ? '' : s.event?.title || s.alert || 'Travel limit',
    })
  }
  const tap = (c) => {
    move(c, 0.07)
    move('', 0.06)
  }
  function rest(t = 0.55) {
    move('!', t)
  }
  sample('stowed')
  if (!cr) {
    const a = m.steerMax * rad
    axis('steer', 'A', a, 5)
    axis('steer', 'D', -a, 5)
    rest(3.6)
    if (m.variant === 'crab') {
      axis('crabAngle', 'J', PI / 2, 2)
      move('JW', 0.8)
      rest(1.2)
      axis('crabAngle', '!', 0, 1)
    }
    // Rolling contact and both brake transitions, including complete wheel revolutions.
    axis('travel', 'S', s.travel - (mix ? 3.4 : max(m.length * 1.1, 3.1)), 22, 0.018)
    rest(4)
    axis('travel', 'W', s.travel + max(m.length * 0.6, 2.1), 20, 0.018)
    rest(4)
  }
  if (fl) {
    if (m.id !== 'titan') {
      axis('forkSpacing', 'O', 0.7)
      axis('sideShift', 'I', 0.12)
      axis('sideShift', 'U', -0.12)
      if (m.maxReach) {
        axis('reach', 'R', m.maxReach)
        axis('reach', 'F', 0)
      }
      axis('sideShift', 'I', 0, 3, 0.002)
    }
    axis('height', 'E', m.maxLift)
    if (m.maxReach) axis('reach', 'R', m.maxReach)
    if (m.id !== 'titan') {
      axis('sideShift', 'U', -0.12)
      axis('sideShift', 'I', 0.12)
      axis('forkSpacing', 'Y', 0.44)
      axis('forkSpacing', 'O', 0.7)
    }
    axis('tilt', 'X', s.profile.back * rad)
    axis('tilt', 'Z', -s.profile.forward * rad)
    if (m.maxReach) axis('reach', 'F', 0)
    axis('tilt', 'X', 0, 4, 0.001)
    axis('height', 'Q', 0.067)
  } else if (cr) {
    if (pads(m)) {
      for (let i = 0; i < 2; i++) {
        tap('J')
        axis('jack', '', s.jackTarget, 8)
      }
    }
    axis('rope', 'E', air ? 3.42 : 1.25)
    if (air) {
      axis('hoverRef', 'W', 16)
      axis('heading', 'U', PI * 2)
      axis('heading', 'I', -0.1)
      rest(3)
      axis('slide', 'D', 24)
      axis('slide', 'A', -24)
      axis('slide', 'D', 0)
      rest(3)
      axis('extension', 'R', 33)
      axis('extension', 'F', -12)
      axis('extension', 'R', 12)
      rest(4)
      axis('hoverRef', 'S', -9.6)
      rest(4)
    } else {
      if (m.maxExt > m.minExt) axis('extension', 'R', m.maxExt)
      if (m.kind === 'boom') {
        axis('boom', 'S', m.minBoom * rad)
        const minRadius =
          m.id === 'kestrel'
            ? 2.85
            : ship
              ? 8.65
              : Math.min(Math.hypot(s.source.x, s.source.z) - 0.55, m.length * 0.5 + 1.05)
        axis('boom', 'W', Math.min(m.maxBoom * rad, Math.acos(minRadius / s.extension)), 25, 0.00001)
        axis('boom', 'S', 0.62, 20, 0.001)
      }
      if (gan) {
        axis('slide', 'D', 8)
        axis('slide', 'A', -8)
      } else if (ship) {
        axis('slew', 'A', 1.82)
        axis('slew', 'D', -1.82)
      } else {
        axis('slew', 'A', 2 * PI)
        axis('slew', 'D', -0.025)
      }
      if (m.maxExt > m.minExt) axis('extension', 'F', m.minExt)
      if (m.rig === 'tandem') {
        axis('trim', 'U', 1.85)
        axis('trim', 'I', -1.85)
        axis('trim', 'U', 0)
      }
    }
    rest(3)
    axis('hook', 'Q', 0, 85, 0.01)
  } else if (ac) {
    if (m.legs) {
      tap('G')
      axis('leg', '', 1, 5)
    }
    axis('lift', 'E', 1)
    if (articulated(m)) axis('elbow', 'U', 1)
    if (m.boom) {
      axis('slew', 'X', PI)
      axis('slew', 'Z', -PI)
      axis('slew', 'X', 0)
    }
    if (m.boom || m.scissor) {
      if (m.boom) axis('lift', 'Q', 0.25)
      if (articulated(m)) axis('elbow', 'I', 0.22)
      axis('extension', 'R', 1)
      axis('extension', 'F', 0)
    }
    if (articulated(m)) axis('elbow', 'I', 0)
    axis('lift', 'Q', 0)
    if (m.legs) {
      tap('G')
      axis('leg', '', 0, 5)
    }
  } else if (roll) {
    tap('F')
    tap('J')
    axis('vibration', '', 1)
    tap('F')
    axis('vibration', '', 0)
  } else if (mix) {
    move('S+', 50, () => s.z - (s.goal.z + 6.22) < 0.15 + (s.speed * s.speed) / (1.8 * s.profile.brake))
    rest(3)
    axis('lift', 'E', 1)
    axis('chuteYaw', 'R', 1.25)
    axis('chuteYaw', 'F', -1.25)
    axis('chuteYaw', 'R', -0.07, 5, 0.003)
    rest(1)
    axis('rpm', 'Z', 7.1)
    move('Z', 8.6)
    axis('rpm', 'X', -11.6)
    move('X', 12, () => !s.loaded)
    axis('lift', 'Q', 0, 10, 0)
  } else {
    if (m.kind === 'tipper') {
      move('W+', 60, () => s.tool.z - s.goal.z < 0.38 + (s.speed * s.speed) / (1.8 * s.profile.brake))
      rest(3)
    }
    axis('lift', 'E', 1)
    if (m.kind === 'tipper') {
      move('', 3)
      axis('lift', 'Q', 0, 22, 0)
    } else {
      if (dig) {
        axis('curl', 'X', 1)
        axis('stick', 'U', -1)
        axis('stick', 'I', 1)
        axis('slew', 'R', 2 * PI)
        axis('slew', 'F', -0.02)
      }
      if (!dig) axis('curl', 'X', 1)
      axis('curl', 'Z', 0)
      axis('lift', 'Q', 0)
    }
  }
  sample('end')
  return JSON.parse(
    JSON.stringify(
      {
        id: m.id,
        name: m.name,
        helper: s.helper,
        n,
        frames,
        tests,
        limits,
        trace,
        event: s.event?.title || '',
        contacts: s.contacts,
        loss: s.mixLoss,
        poured: s.poured,
      },
      (k, v) => (typeof v === 'number' ? +v.toFixed(6) : v),
    ),
  )
}
