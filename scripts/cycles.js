// Drives the public control axes, never seeds a pose, payload attachment or velocity.
// session comes from normal startup. A single additional obstacle is used in impact trials.
import { controls, toCode } from '../src/controls.js'
import { fixed } from '../src/balance.js'
import { pads } from '../src/mechanics.js'
const { abs, min, max, sin, cos, atan2, hypot } = Math
export const cases = ['delivery', 'low', 'fast', 'overload', 'balance', 'travel']
export const trials = (m) => (m.heel ? [...cases, 'corner', 'push'] : cases)
export function lab(m, type) {
  if (type === 'corner') return { percent: 54 }
  if (type === 'overload') return { percent: 182 }
  if (type === 'balance')
    return m.pivot
      ? { percent: fixed(m) ? 96 : 104, support: 35, bias: 0.83 }
      : { percent: 78, bias: 0.34, slope: m.access ? 21 : 35 }
  return null
}
export function cycle(s, type, driver = {}) {
  if (s.helper) throw Error('Helper must be off')
  const m = s.m,
    id = m.id,
    step = 1 / 120,
    kind = m.kind,
    loaders = kind === 'loader',
    dig = kind === 'excavator',
    roll = kind === 'roller',
    cut = kind === 'dozer',
    mix = kind === 'mixer',
    tip = kind === 'tipper'
  const early = type === 'balance' || type === 'overload' || type === 'corner',
    gantry = kind === 'gantry'
  const result = {
    id,
    type,
    helper: s.helper,
    kg: s.mass,
    labs: s.lab,
    trace: [],
    highest: 0,
    maxLift: 0,
    maxTip: 0,
    maxSway: 0,
    maxTilt: 0,
    peakDemand: 0,
    peakGap: 0,
    peakFill: 0,
    peakSpeed: 0,
    peakRisk: 0,
    minMargin: 1,
    attached: false,
  }
  const sample = (tag, frame) => {
    if (!s.origin || !Number.isFinite(s.origin.y + s.stability + s.usage + s.x + s.z + s.speed) || s.helper)
      throw Error('Bad state ' + id + ' ' + tag)
    const r = result
    r.maxTip = max(r.maxTip, (abs(s.tipAngle) * 180) / Math.PI)
    r.maxTilt = max(r.maxTilt, (abs(s.list || 0) * 180) / Math.PI, (abs(s.bank || 0) * 180) / Math.PI)
    r.maxLift = max(r.maxLift, s.height || s.lift || 0)
    r.highest = max(r.highest, s.origin.y)
    r.peakSpeed = max(r.peakSpeed, m.pivot ? hypot(s.vx, s.vz) : abs(s.speed))
    r.maxSway = max(r.maxSway, s.swing || 0)
    r.peakDemand = max(r.peakDemand, s.usage)
    r.peakRisk = max(r.peakRisk, s.edgeRisk || 0)
    r.peakGap = max(r.peakGap, s.liftGap || 0)
    r.minMargin = min(r.minMargin, s.stability)
    r.peakFill = max(r.peakFill, s.fill)
    if (m.heel) {
      r.lowPitch = min(r.lowPitch || 0, s.boxPitch || 0)
      r.highPitch = max(r.highPitch || 0, s.boxPitch || 0)
    }
    r.attached ||= s.loaded
    if (frame) driver.sample?.(tag, s)
  }
  let n = 0,
    card = 0
  function key(set, seconds, exit = () => false, force = false) {
    if (s.done || (!force && s.event) || exit()) return
    const codes = set.split('').map((c) => (c === '!' ? 'Space' : c === '+' ? 'ShiftLeft' : toCode(c)))
    const k = driver.down ? driver.down(codes) : Object.fromEntries(codes.map((c) => [c, 1]))
    const old = n
    for (let j = 0; j < Math.round(seconds * 120) && !s.done && (force || !s.event) && !exit(); j++) {
      s.tick(step, k)
      n++
      sample(set, n % 48 === 0 && (type === 'travel' || type === 'coupled'))
    }
    driver.up?.(codes)
    if (n > old) {
      result.trace.push([set || '·', n - old])
      sample(set, true)
    }
  }
  function stop() {
    key('!', 1.52)
  }
  function mark(name) {
    driver.mark?.(name, s)
    card++
  }
  function approach(value, to = 0, k = 'W', tolerance = 0.04) {
    const lead = () =>
      abs(s.speed) * (0.054 + s.physical.brakeLag * 0.43) + s.speed ** 2 / (1.86 * s.profile.brake)
    key(k + '+', 65, () => value() - to <= lead() + tolerance)
    stop()
  }
  function pick() {
    // Brake when both blades reach the far end of the two channels.
    approach(() => s.fork.z, s.source.z, 'W', -0.015)
    result.insertion = s.fork.z - s.source.z
    key('E', early ? 10 : 1.48, () => s.loaded && !early && s.height > (m.variant === 'jack' ? 0.149 : 0.318))
    key('', 0.44)
  }
  function attach() {
    key('Q', 4.8, () => s.hook.y <= s.source.y + 1.93)
    key('', 0.68)
    key('G', 0.1)
    key('', 0.18)
    key('E', early ? 10 : 5.9, () => !early && s.hook.y > (m.rig === 'float' ? 5.82 : 4.32))
    key('', 0.66)
  }
  function aim(value, target, positive, negative, tol, budget = 18) {
    for (let j = 0; j < 5 && !s.event && abs(value() - target) > tol; j++) {
      const d = target - value(),
        sign = Math.sign(d)
      key(
        (d >= 0 ? positive : negative) + (j ? '+' : ''),
        budget,
        () => sign * (target - value()) < tol * 0.44,
      )
      key('!', 0.93)
    }
  }
  function legs() {
    if (m.legs) {
      key('G', 0.15)
      key('', 2.51)
    }
  }
  sample('Start', true)
  if (type === 'coupled') {
    // Loads are acquired with the normal controls. Keep ticking after an
    // incident so that the recorded pose includes any arrested overturn.
    const axes = controls(m).map((v) => v[0])
    const opt = (axis, k) => (axes.includes(axis) ? k : '')
    const reverse = (a, b, t) => {
      key(a, t)
      key(b, t * 1.18)
    }
    if (m.heel) {
      pick()
      const t = max(8, m.maxLift / (s.profile.lift || 0.28) + 3)
      const a = opt('U I', 'U') + opt('R F', 'R') + opt('Y O', 'O')
      const b = opt('U I', 'I') + opt('R F', 'F') + opt('Y O', 'Y')
      key('EXA' + a, t)
      reverse('ZD' + b, 'XA' + a, 3.5)
      key('QZ' + b, t * 1.25)
    } else if (m.pivot) {
      attach()
      const a = opt('R F', 'R'),
        b = opt('R F', 'F')
      if (m.rig === 'air') reverse('EWDU' + a, 'QSAI' + b, 6)
      else if (m.kind === 'boom') {
        key('EWA' + a, 19)
        key('ESD' + a, 16)
        key('EWA' + b, 17)
        key('QSD' + b, 13)
      } else {
        const pair = m.rig === 'tandem'
        key('EA' + a + (pair ? 'U' : ''), 17)
        key('ED' + b + (pair ? 'I' : ''), 27)
        key('QA' + a, 14)
      }
    } else if (m.access) {
      legs()
      const t = s.physical.cycle * 1.42 + 2
      const a = opt('U I', 'U') + opt('R F', 'R') + opt('X Z', 'X')
      const b = opt('U I', 'I') + opt('R F', 'F') + opt('X Z', 'Z')
      key('E' + a + 'A', t)
      key('E' + b + 'D', t)
      key('Q' + a + 'D', t)
      key('Q' + b + 'A', t)
    } else if (mix) {
      reverse('ERZ', 'EFX', 6)
      key('QRZ', 7)
    } else if (tip) {
      key('EA', 6)
      key('ED', 6)
      key('QA', 12)
    } else if (roll || cut) {
      if (roll) key('FJ', 0.14)
      reverse(roll ? 'WA' : 'EXA', roll ? 'SD' : 'QZD', 3)
      if (roll) key('FJ', 0.14)
    } else {
      if (loaders) {
        approach(() => s.tool.z, 0)
        key('', 1.7)
      } else key('Q', 3.4, () => s.loaded)
      key(dig ? 'ERU' : 'EA', 6)
      key(dig ? 'EFIX' : 'EXD', 7)
      key(dig ? 'QRUZ' : 'QZA', 7)
      key(dig ? 'QFIX' : 'QXD', 6)
    }
    mark('coupled')
  } else if (type === 'travel') {
    const axes = controls(m).map((v) => v[0])
    if (driver.down) {
      key('N', 0.09)
      key('N', 0.09)
      if (!m.pivot) {
        key('K', 0.09)
        key('K', 0.09)
      }
    }
    if (!m.pivot) {
      key('WA', 0.74)
      stop()
      key('SD', 0.79)
      stop()
      if (m.variant === 'crab') {
        key('J', 1)
        key('JW', 0.71)
        stop()
      }
    } else if (pads(m)) {
      key('J', 0.21)
      key('', 5.7)
      key('J', 0.21)
      key('', 5.7)
    }
    if (m.access) legs()
    if (roll) {
      key('F', 0.75)
      key('J', 0.48)
      key('W', 1)
      stop()
      key('F', 1)
    }
    if (m.pivot) {
      key('E', 4)
      key('Q', 2)
      if (m.rig === 'air') {
        key('W', 1.4)
        key('U', 0.7)
        key('I', 0.8)
        key('S', 1)
      } else if (m.kind === 'boom') {
        key('W', 5.6)
        key('S', 6.1)
      }
      if (axes.includes('R F')) {
        key('R', 5.6)
        key('F', 6.2)
      }
      key('D', 3.8)
      stop()
      key('A', 5.3)
      stop()
      if (m.rig === 'tandem') {
        key('U', 1.3)
        key('I', 2)
      }
    } else if (mix) {
      key('E', 2.8)
      key('R', 2.45)
      key('F', 4.6)
      key('Z', 1.3)
      key('X', 0.66)
      key('Q', 6.2)
    } else if (!roll) {
      key(
        'E',
        m.heel
          ? max(8, m.maxLift / (s.profile.lift || 0.28) + 2)
          : m.access
            ? s.physical.cycle * 1.25
            : tip
              ? 10
              : 4,
      )
      if (axes.includes('U I')) {
        key('U', 2.75)
        key('I', 2.95)
      }
      if (axes.includes('Y O')) {
        key('Y', 2)
        key('O', 3)
      }
      if (axes.includes('R F')) key('R', dig ? 2.3 : 4.45)
      if (axes.includes('X Z')) {
        key('X', 1.88)
        key('Z', 2.8)
      }
      if (axes.includes('R F')) key('F', dig ? 4.4 : 5)
      key('Q', m.heel ? 18 : m.access ? 14 : 9)
      if (m.access) legs()
    }
    mark('travel')
  } else if (type === 'low' || type === 'fast') {
    const slow = type === 'low'
    if (m.pivot) attach()
    const a = m.pivot ? s.hook : s.origin
    let block
    if (m.pivot) {
      block = { x: a.x + (m.rig === 'tandem' ? 0.57 : 1.17) + 2.06, z: a.z, w: 0.25, d: 5.6, h: a.y - 0.12 }
    } else {
      const front = min(
        s.z - m.length * 0.5,
        s.origin.z - (m.heel ? 0.57 : m.access ? m.length * 0.12 + 0.57 : 0.48),
      )
      block = { x: s.x, z: front - (m.heel ? 1.93 : 2.71), w: max(m.width, 2.66), d: 0.29, h: 5.2 }
    }
    const wall = { ...block, tag: 'Trial wall' }
    s.solids.push(wall)
    driver.fixture?.(wall)
    result.wall = wall
    const hit = () => s.strike?.name === 'Trial wall' || s.contacts > 0
    key((m.pivot ? 'D' : mix ? 'S' : 'W') + (slow ? '+' : ''), 22, hit)
    result.contact = s.strike ? { ...s.strike } : null
    result.impact = s.impactPeak || 0
    result.hitSpeed = s.strike?.velocity || 0
    mark(type)
    stop()
    key(m.pivot ? 'A' : mix ? 'W' : 'S', 0.61)
    stop()
  } else if (type === 'push') {
    const start = s.source.z
    key('E', 3, () => s.height >= 0.68)
    key('', 0.54)
    key('W', 8, () => s.source.z < start - 1.32)
    stop()
    result.shift = start - s.source.z
    result.pitch = s.boxPitch
    mark('push')
  } else if (m.heel) {
    pick()
    mark('lift')
    if (type === 'corner') {
      result.carry = s.loaded
      key('W', 2.9)
      key('WD', 2.6)
      stop()
    } else if (!early) {
      approach(() => s.source.z, s.goal.z)
      key('Q', 3)
      key('S+', 10)
      stop()
    } else if (type === 'balance') {
      key('W', 2.8)
      key('WD', 2.4)
    }
  } else if (m.pivot) {
    attach()
    mark('lift')
    if (!early) {
      if (gantry) aim(() => s.head.x, s.goal.x, 'D', 'A', 0.19)
      else aim(() => s.slew, atan2(-s.goal.x, -s.goal.z), 'A', 'D', 0.014)
      key('', 7)
      if (m.rig === 'float') {
        aim(() => hypot(s.head.x, s.head.z), hypot(s.goal.x, s.goal.z), 'R', 'F', 0.19)
        key('', 6)
      }
      result.drift = s.distance
      key('Q+', 21, () => s.hook.y <= 1.918 + (m.rig === 'float' ? max(0, (s.floorHook || 1.9) - 1.9) : 0))
      key('', 1.26)
      key('G', 0.12)
    } else if (type === 'balance') {
      if (pads(m)) key('J', 2.3)
      if (m.rig === 'tandem') key('U', 2)
      key('D', gantry ? 4.25 : 7)
      stop()
      if (m.rig === 'air') key('W', 3)
      key('R', 4)
      key('S', 3.4)
    }
  } else if (m.access) {
    if (!early) approach(() => s.z, 1.8)
    if (type !== 'balance') legs()
    if (!early) {
      aim(() => s.lift, s.targetLift, 'E', 'Q', 0.013)
      if (s.targetBend) aim(() => s.elbow, s.targetBend, 'U', 'I', 0.014)
      if (s.targetReach) aim(() => s.extension, s.targetReach, 'R', 'F', 0.013)
      key('', 1.46)
      result.reached = s.inspected
      mark('lift')
      if (m.scissor || m.boom) key('F', 5)
      if (s.targetBend) key('I', 4.5)
      key('Q', 13)
      legs()
    } else {
      key('E', s.physical.cycle + 3)
      key('R', 3.1)
      if (m.boom) key('X', 4)
      key('WA', 2)
    }
  } else if (mix) {
    if (type !== 'balance') approach(() => s.z, s.goal.z + 6.22, 'S')
    key('E', 2.4)
    if (type === 'balance') key('WD', 4)
    else key('X', early ? 3.7 : 14)
    mark('pour')
    if (type === 'overload') key('Z', 5)
    key('Q', 4)
  } else if (tip) {
    if (!early) approach(() => s.tool.z, s.goal.z)
    key('E', early ? 6 : 10)
    mark('empty')
    key('Q', 10)
  } else if (cut || roll) {
    approach(() => s.tool.z, 0.1)
    if (roll) key('F', 0.55)
    else key('Q', 1.8)
    key('W+', 55, () => s.passes >= 11.72)
    stop()
    mark('pass')
    key(roll ? 'F' : 'E', 2)
  } else if (loaders || dig) {
    if (loaders) {
      approach(() => s.tool.z, 0)
      key('', 1.7)
    } else key('Q', 3.4, () => s.loaded)
    key('E', early ? 6 : 4, () => !early && s.lift >= 0.68)
    key('', 0.5)
    mark('bucket')
    if (!early) {
      if (dig) aim(() => s.slew, -1.35, 'R', 'F', 0.047)
      else approach(() => s.tool.z, s.goal.z)
      key('X', 3)
    } else key(dig ? 'R' : 'WD', 4.2)
  }
  key('', s.event ? 3.6 : 1, () => false, true)
  if (!card) mark(type)
  sample('final', true)
  driver.end?.(s)
  const out = Object.assign(result, {
    seconds: n / 120,
    done: s.done,
    phase: s.phase,
    event: s.event?.title || '',
    tipped: s.event?.title === 'Side rollover' || s.event?.title === 'Overbalance',
    endAngle: (s.tipAngle * 180) / Math.PI,
    arrested: s.fallStrike,
    issues: s.issues.slice(-4).map((t) => t.text),
    place: s.place,
    contacts: s.contacts,
    loss: s.mixLoss || s.spilled || 0,
    fill: s.fill,
    loads: s.loaded,
    distance: s.distance,
    tool: { ...s.origin },
    z: s.z,
    passes: s.passes,
    goal: s.goal,
    alert: s.alert,
  })
  return JSON.parse(JSON.stringify(out, (k, v) => (typeof v === 'number' ? +v.toFixed(5) : v)))
}
