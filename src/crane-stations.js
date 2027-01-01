// Project-only controls. These are simplified crew actions for the exercise.
import { impact } from './impacts.js'
const { max, min, abs, hypot } = Math
const sat = (n) => min(1, max(0, n))
export const climates = ['day', 'dusk', 'rain', 'wind', 'squall']
export const skyName = { day: 'Daylight', dusk: 'Dusk', rain: 'Rain', wind: 'Windy', squall: 'Wind + rain' }
export const climbSteps = [
  ['E', 'Raise collar', 'Jack +'],
  ['R', 'Feed section', 'Feed'],
  ['Q', 'Seat collar', 'Seat'],
  ['A', 'Pin left pair', 'Left pins'],
  ['D', 'Pin right pair', 'Right pins'],
  ['F', 'Retract rails', 'Retract'],
  ['J', 'Confirm mast lock', 'Confirm'],
]
export function climb(s, k, dt) {
  const p = s.project
  const key = climbSteps[p.stage][0]
  const input = (name) => k['Key' + name] || 0
  const inc = dt * (k.ShiftLeft ? 0.25 : 1)
  const before = p.jack
  if (!k.Space) {
    if (p.stage === 0) {
      p.jack = min(6.32, max(0, p.jack + (input('E') - input('Q')) * inc * 1.12))
      if (p.jack >= 6.32) p.stage++
    } else if (p.stage === 1) {
      p.insert = sat(p.insert + ((input('R') - input('F')) * inc) / 4.2)
      if (p.insert === 1) p.stage++
    } else if (p.stage === 2) {
      p.jack = max(6, min(6.32, p.jack + (input('E') - input('Q')) * inc * 0.15))
      if (p.jack === 6) p.stage++
    } else if (p.stage < 5) {
      const side = p.stage - 3
      p.pins[side] = sat(p.pins[side] + (input(key) * inc) / 1.08)
      if (p.pins[side] === 1) p.stage++
    } else if (p.stage === 5) {
      p.rails = sat(p.rails + (input('F') * inc) / 2.4)
      if (p.rails === 1) p.stage++
    } else if (input('J')) {
      p.stage++
      s.phase = 1
    }
  }
  s.pump = input(key)
  const delta = p.jack - before
  s.head.y += delta
  s.rope += delta
  p.stroke = [p.jack / 6.32, p.insert, (6.32 - p.jack) / 0.32, ...p.pins, p.rails, 0, 1][p.stage]
  p.climb = (p.stage + p.stroke) / 7
  if (p.lastStage !== p.stage) {
    impact(s, p.stage === 3 ? 'girder' : 'pin', 0.84, p.stage === 3 ? 4800 : 1800)
    p.lastStage = p.stage
    s.alertEnd = 0
  }
}
export function station(s) {
  const p = s.project
  if (s.phase === 0) return climbSteps[p.stage]
  if (p.wind && s.phase === 1) {
    if (p.opening || p.held || p.pendingGrip) return null
    if (p.clamp) return ['G', 'Open yoke', 'Open']
    if (!s.helper) return ['G', 'Close yoke', 'Close']
  }
  if (
    s.helper &&
    s.phase === 1 &&
    !p.held &&
    !p.onPick &&
    p.hookError < (p.wind ? 0.35 : 0.2) &&
    p.yGap < (p.wind ? -0.16 : -0.115)
  )
    return ['Q', 'Lower to pickup', 'Lower']
  if (
    s.helper &&
    s.phase === 3 &&
    p.wind &&
    p.lateral < 0.27 &&
    Math.abs(p.yaw) < 0.0148 &&
    Math.abs(p.roll) >= 0.02618
  )
    return p.roll > 0 ? ['F', 'Pitch − · Roll blade', 'Pitch −'] : ['R', 'Pitch + · Roll blade', 'Pitch +']
  if (s.phase === 1 && p.onPick && !p.held) return ['G', p.wind ? 'Close yoke' : 'Pin slings', 'Rig']
  if (s.phase === 3 && p.ready) return ['J', p.wind ? 'Engage guide' : 'Engage both seats', 'Engage']
  if (s.phase === 4) {
    if (p.seat < 1) return p.wind ? ['R', 'Feed studs', 'Feed'] : ['Q', 'Lower onto seats', 'Seat']
    if (p.wind) return ['J', 'Tighten group ' + Math.min(4, Math.floor(p.lock * 4) + 1) + ' of 4', 'Tighten']
    return p.lock < 0.5 ? ['A', 'Secure left joint', 'Bolt left'] : ['D', 'Secure right joint', 'Bolt right']
  }
  if (s.phase === 5) return ['Q', 'Pay out line', 'Slack']
  if (s.phase === 6 && !p.opening) return ['G', 'Disconnect rig', 'Release']
  if (s.phase === 7) return ['E', 'Lift rig clear', 'Lift']
  return null
}
export function connection(s, dt, k) {
  const p = s.project
  if (k.Space) return
  if (p.seat < 1) {
    // Final travel runs on the guides. Until seated it can be reversed.
    const sign = p.wind ? (k.KeyR || 0) - (k.KeyF || 0) : (k.KeyQ || 0) - (k.KeyE || 0)
    const old = p.seat
    p.seat = sat(p.seat + (sign * dt) / (p.wind ? 3.8 : 1.55))
    const w = p.seat * p.seat * (3 - 2 * p.seat)
    for (const a of ['x', 'y', 'z']) p.load[a] = p.before[a] + w * (s.goal[a] - p.before[a])
    p.yaw = p.before.yaw * (1 - w)
    p.roll = p.before.roll * (1 - w)
    s.pump = abs(sign)
    if (p.seat === 1) impact(s, p.wind ? 'hub' : 'girder', 0.57, s.mass - p.rigMass, p.load)
    if (old === 0 && sign < 0) {
      s.phase = 3
      s.rope = hypot(s.head.x - s.hook.x, s.head.y - s.hook.y, s.head.z - s.hook.z)
    }
    return
  }
  const n = p.wind ? 4 : 2,
    idx = Math.floor(p.lock * n)
  const key = p.wind ? 'KeyJ' : idx === 0 ? 'KeyA' : 'KeyD'
  s.pump = k[key] ? 1 : 0
  if (!k[key]) return
  p.lock = min(1, p.lock + dt / (p.wind ? 6 : 3.6))
  if (Math.floor(p.lock * n) > idx) impact(s, 'bolt', 0.87, 890, p.load)
  if (p.lock === 1) {
    p.secured = true
    s.phase = 5
    s.alertEnd = 0
  }
}
export function projectWind(s) {
  const p = s.project
  const squall = s.weather === 'squall',
    wind = s.weather === 'wind' || squall
  const gust =
    1 + 0.145 * Math.sin(s.time * 0.57) + 0.094 * Math.sin(s.time * 1.3) + 0.05 * Math.sin(s.time * 2.3)
  const yaw = 0.37 + 0.19 * Math.sin(s.time * 0.18) + (wind ? 0.52 : 0)
  const velocity =
    (wind ? max(p.windSpeed, squall ? 9.1 : 7.2) : p.windSpeed * (s.weather === 'rain' ? 1.18 : 1)) * gust
  p.windNow = velocity
  p.peakWind = max(p.peakWind || 0, velocity)
  s.wind.x = velocity * Math.sin(yaw)
  s.wind.z = velocity * Math.cos(yaw)
}
