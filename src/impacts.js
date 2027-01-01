// Keep the contact time and energy in the fixed-step loop. Multiple contacts
// can occur between two frames, so allow the load and chassis to sound separately.
export function impact(s, kind, speed, mass) {
  if (speed < 0.27 || !(mass > 0)) return
  const energy = 0.5 * mass * speed ** 2
  const last = s.impacts?.[kind]
  if (last && s.time - last.time < 0.14 && energy < last.energy * 1.6) return
  const strike = { time: s.time, energy, kind, mass }
  if (kind === 'chassis') s.chassisEnergy = Math.max(s.chassisEnergy || 0, energy / 1000)
  ;(s.impacts ??= {})[kind] = strike
  s.impact = Math.max(s.impact || 0, Math.min(1, Math.sqrt(energy / 14000)))
  if (s.event && energy > 80) s.lastImpact = s.incidentTime
}

// Short modal responses for steel, a timber pallet and a collapsing rack.
// The same Web Audio bus, gain and mute switch control the whole machine.
export function playImpact(a, bus, noise, hit) {
  const { energy, mass, kind } = hit,
    t = a.currentTime
  const timber = kind === 'pallet',
    rack = kind === 'rack'
  const size = Math.max(0.64, Math.min(1.65, (2600 / mass) ** 0.18))
  const strength = Math.min(1.2, 0.1 + 0.21 * Math.log1p(energy / 310))
  function pulse(offset, peak, decay) {
    const gain = a.createGain(),
      start = t + offset
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * strength), start + 0.003)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + decay)
    gain.connect(bus)
    return gain
  }
  function mode(hz, gain, decay, delay, drop) {
    const o = a.createOscillator(),
      start = t + delay
    o.frequency.setValueAtTime(hz * size * drop, start)
    o.frequency.exponentialRampToValueAtTime(hz * size, start + 0.063)
    o.connect(pulse(delay, gain, decay))
    o.start(start)
    o.stop(start + decay + 0.01)
  }
  function crunch(hz, gain, decay, delay) {
    const n = a.createBufferSource(),
      filter = a.createBiquadFilter()
    n.buffer = noise
    filter.type = 'bandpass'
    filter.frequency.value = hz * size
    filter.Q.value = 0.74
    n.connect(filter).connect(pulse(delay, gain, decay))
    n.start(t + delay, 0.17 + delay, decay)
  }
  mode(timber ? 91 : 49, 0.98, 0.66, 0, 1.79)
  mode(timber ? 173 : 109, 0.55, 0.38, 0.006, 1.31)
  crunch(timber ? 1400 : 637, 1.45, 0.56, 0.001)
  crunch(3300, 0.51, 0.21, 0.013)
  if (!timber) {
    mode(327, 0.22, 1.04, 0.012, 1.014)
    mode(763, 0.113, 0.79, 0.018, 1.007)
    mode(1272, 0.057, 0.58, 0.023, 1.002)
  }
  const knocks = rack ? 6 : timber ? 3 : 2
  for (let i = 0; i < knocks; i++) {
    const delay = 0.068 + 0.084 * i + 0.012 * i * i
    crunch((timber ? 570 : 1420) + i * 230, 0.56 / (1 + i * 0.46), 0.23, delay)
    mode((timber ? 140 : 242) + i * 49, 0.27 / (i + 1), 0.235, delay, 1.16)
  }
}
