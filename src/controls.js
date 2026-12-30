import { pads } from './mechanics.js'
import { accessHint, accessControls } from './access.js'
import { mixerHint } from './mix.js'
import { trafficHint } from './conditions.js'
import { drills, rad, craneHeight } from './sim.js'
export function controls(m) {
  if (m.access) return accessControls(m)
  const list = m.pivot
    ? [
        ...(m.kind === 'boom' ? [['W S', 'Boom', 'Raise / lower boom', 'Boom +', 'Boom −']] : []),
        [
          'A D',
          m.kind === 'gantry' ? 'Traverse' : 'Slew',
          m.kind === 'gantry' ? 'Slide left / right' : 'Slew left / right',
          'Left',
          'Right',
        ],
        ['E Q', 'Hoist', 'Hoist up / down', 'Hoist', 'Lower'],
        ...(m.maxExt > m.minExt
          ? [
              [
                'R F',
                m.kind === 'boom' ? 'Extend' : 'Travel',
                m.kind === 'boom' ? 'Extend / retract' : 'Travel out / in',
                'Out',
                'In',
              ],
            ]
          : []),
        ['G', 'Rig', 'Attach / release', 'Rig'],
      ]
    : [
        ['W S', 'Drive', 'Forward / reverse', 'Drive', 'Rev'],
        ['A D', 'Steer', 'Turn left / right', 'Left', 'Right'],
      ]
  if (m.heel) {
    list.push(
      ['E Q', 'Lift', 'Raise / lower forks', 'Lift', 'Lower'],
      ['X Z', 'Tilt', 'Tilt back / forward', 'Back', 'Fwd'],
    )
    if (m.maxReach) list.push(['R F', 'Reach', 'Extend / retract', 'Out', 'In'])
  } else if (!m.pivot) {
    if (m.kind === 'mixer')
      list.push(
        ['E Q', 'Chute', 'Deploy / stow', 'Out', 'Stow'],
        ['R F', 'Swing', 'Swing right / left', 'Right', 'Left'],
        ['X Z', 'Drum', 'Reverse to pour / mix', 'Pour', 'Mix'],
      )
    else if (m.kind === 'roller') list.push(['F', 'Vibration', 'Toggle vibration', 'Vibrate'])
    else {
      const name = { tipper: 'Body', excavator: 'Arm', dozer: 'Blade', loader: 'Lift' }[m.kind]
      list.push(['E Q', name, 'Raise / lower ' + name.toLowerCase(), 'Raise', 'Lower'])
      if (m.kind !== 'tipper')
        list.push([
          'X Z',
          m.kind === 'dozer' ? 'Pitch' : 'Bucket',
          m.kind === 'dozer' ? 'Pitch / return blade' : 'Dump / curl bucket',
          m.kind === 'dozer' ? 'Pitch' : 'Tip',
          'Return',
        ])
      if (m.kind === 'excavator') list.push(['R F', 'Slew', 'Slew left / right', 'Left', 'Right'])
    }
  }
  list.push(
    ['Space', m.pivot ? 'Hold' : 'Brake', m.pivot ? 'Slow all crane motions' : 'Brake'],
    ['Shift', 'Creep', 'Precision mode'],
  )
  if (m.heel && m.id !== 'titan')
    list.push(
      ['U I', 'Shift', 'Side shift left / right', 'Left', 'Right'],
      ['Y O', 'Tines', 'Narrow / widen forks', 'Narrow', 'Wide'],
    )
  if (m.kind === 'excavator') list.push(['U I', 'Stick', 'Crowd / extend stick', 'In', 'Out'])
  if (pads(m)) list.push(['J', 'Jacks', 'Deploy / stow outriggers', 'Jacks'])
  if (m.rig === 'air') {
    list[0] = ['A D', 'Strafe', 'Fly left / right', 'Left', 'Right']
    list[2] = ['R F', 'Fly', 'Fly forward / back', 'Fwd', 'Back']
    list.unshift(['W S', 'Height', 'Climb / descend', 'Climb', 'Descend'])
    list.push(['U I', 'Yaw', 'Turn nose left / right', 'Yaw L', 'Yaw R'])
  }
  if (m.rig === 'tandem') list.push(['U I', 'Hoist B', 'Trim second hoist', 'B up', 'B down'])
  if (m.variant === 'crab') list.push(['J', 'Crab', 'Hold for lateral travel', 'Crab'])
  if (m.kind === 'roller') list.push(['J', 'Amplitude', 'Change drum amplitude', 'Amp'])
  if (!m.pivot) list.push(['K', 'Park', 'Toggle parking brake', 'Park'])
  list.push(['N', 'Lights', 'Toggle work lights', 'Lights'])
  return list
}
export const toCode = (k) => (k === 'Space' ? 'Space' : k === 'Shift' ? 'ShiftLeft' : 'Key' + k)
export function hint(s, touch) {
  const { m, phase: p } = s,
    key = (v, t) => (touch ? t : v)
  if (m.access) return accessHint(s, touch)
  if (s.clay && s.phase === 0)
    return 'Hold ' + key('Q', 'Lower') + ' to cut clay. Lift or crowd with ' + key('U', 'Aux → In') + '.'
  if (s.parked) return 'Parking brake on · ' + key('K', 'Park') + ' to release.'
  const signal = trafficHint(s, touch)
  if (signal) return signal
  if (m.kind === 'mixer') return mixerHint(s, key)
  if (m.heel) {
    if (s.place === 'dispatch' && p === 2) {
      if (s.distance > 2) return 'Drive out through the centre shutter.'
      if (s.height < 1.33) return 'Stop and raise to 1.40 m.'
      return s.near ? 'Lower onto the flatbed.' : 'Creep forward over the bed.'
    }
    if (p === 0)
      return s.distance > 2
        ? 'Drive forward with the forks low.'
        : s.aligned
          ? 'Ease forward into both pockets.'
          : 'Centre both forks on the pallet.'
    if (p === 1)
      return Math.abs(s.speed) > 0.16
        ? 'Stop before lifting.'
        : 'Hold ' + key('E', 'Lift') + ' to lift clear of the floor.'
    if (p === 2 && s.shelf) {
      if (s.distance > 1.76) return 'Approach shelf B with the load low.'
      if (s.near) return 'Stop, level and lower onto the deck.'
      if (s.height < 1.2) return 'Stop and raise forks to 1.25 m.'
      if (s.height > 1.48) return 'Lower forks to 1.25 m.'
      return 'Creep forward and centre the pallet.'
    }
    if (p === 2)
      return s.near
        ? 'Stop, level and lower with ' + key('Q', 'Lower') + '.'
        : s.height > 0.55
          ? 'Lower to travel height.'
          : s.reach > 0.1
            ? 'Retract before moving.'
            : 'Keep the load low as you approach.'
    return s.shelf && s.steps[3].startsWith('Stop')
      ? 'Lower to the travel position.'
      : 'Reverse slowly until the forks clear.'
  }
  if (m.pivot) {
    if (m.rig === 'tandem' && Math.abs(s.trim) > 0.19)
      return 'Balance hoist B with ' + key('U / I', 'Aux → B up / down') + '.'
    if (p === 0 && !s.near) return 'Move the hook back above the load.'
    if (p === 0 || p === 3)
      return s.hook.y > craneHeight + (s.loaded ? s.deck : 0) + 0.08
        ? 'Hold ' + key('Q', 'Lower') + ' to lower to the rigging.'
        : !s.settled || Math.abs(s.lineV) > 0.25
          ? 'Release the controls and let it settle.'
          : 'Press ' + key('G', 'Rig') + (p === 0 ? ' to attach.' : ' to release.')
    if (p === 1)
      return 'Hold ' + key('E', 'Hoist') + (s.deck ? ' until clear of the deck.' : ' to lift vertically.')
    if (s.hook.y < craneHeight + s.deck + 0.18) return 'Hoist clear before moving again.'
    if (m.rig === 'air') {
      const x = s.goal.x - s.slide,
        z = s.goal.z + s.extension
      const right = x * Math.cos(s.heading) - z * Math.sin(s.heading)
      const ahead = -z * Math.cos(s.heading) - x * Math.sin(s.heading)
      return Math.abs(right) > 0.46
        ? right > 0
          ? 'Fly right.'
          : 'Fly left.'
        : Math.abs(ahead) > 0.46
          ? ahead > 0
            ? 'Fly forward.'
            : 'Fly back.'
          : 'Hold the hover and let the load settle.'
    }
    if (m.kind === 'gantry')
      return Math.abs(s.slide - s.goal.x) > 0.46
        ? s.slide < s.goal.x
          ? 'Traverse right.'
          : 'Traverse left.'
        : Math.abs(s.extension + s.goal.z) > 0.48
          ? s.extension < -s.goal.z
            ? 'Travel out to the pad.'
            : 'Travel in to the pad.'
          : 'Let the load settle.'
    const target = Math.atan2(-s.goal.x, -s.goal.z)
    const angle = Math.atan2(Math.sin(target - s.slew), Math.cos(target - s.slew)) / rad
    if (Math.abs(angle) > 4)
      return 'Slew ' + (angle > 0 ? 'left' : 'right') + ' another ' + Math.round(Math.abs(angle)) + '°.'
    const inward = Math.hypot(s.goal.x, s.goal.z) < Math.hypot(s.head.x, s.head.z)
    if (Math.abs(Math.hypot(s.goal.x, s.goal.z) - Math.hypot(s.head.x, s.head.z)) < 0.45)
      return 'Ease off and let the load settle.'
    return m.kind === 'boom'
      ? (inward ? 'Raise' : 'Lower') + ' the boom to adjust radius.'
      : (inward ? 'Retract' : 'Extend') + ' the trolley to align.'
  }
  if (m.kind === 'tipper')
    return [
      'Drive past B until the tail is centred.',
      'Hold ' + key('E', 'Raise') + ' to discharge.',
      'Hold ' + key('Q', 'Lower') + ' to stow the body.',
    ][p]
  if (m.kind === 'dozer' || m.kind === 'roller') {
    if (p === 2)
      return m.kind === 'dozer'
        ? 'Use ' + key('E', 'Raise') + ' to stow the blade.'
        : 'Use ' + key('F', 'Vibrate') + ' to switch off.'
    if (m.kind === 'dozer' && s.lift > 0.16)
      return 'Lower blade with ' + key('Q', 'Lower') + ' near the strip.'
    if (m.kind === 'roller' && !s.vibrate) return 'Start vibration with ' + key('F', 'Vibrate') + '.'
    return (
      'Use ' +
      key('Shift', 'Creep') +
      ' to move slowly · ' +
      Math.min(100, Math.round((s.passes / 12) * 100)) +
      '%'
    )
  }
  if (!s.loaded && s.fill > 0 && !s.done)
    return 'Keep the teeth in the pile · ' + Math.round(100 * s.fill) + '%'
  return [
    m.kind === 'excavator' ? 'Lower the bucket into the pile.' : 'Approach slowly with bucket down.',
    'Hold ' + key('E', 'Raise') + ' to raise the arm.',
    m.kind === 'excavator'
      ? 'Slew ' + (s.level === 1 ? 'left' : 'right') + (s.hopper ? ' toward the hopper.' : ' toward the pad.')
      : 'Keep the bucket level in transit.',
    s.hopper && s.tool.y < 0.9
      ? 'Raise the bucket above the hopper.'
      : 'Stop and hold ' + key('X', 'Tip') + ' to dump.',
  ][p]
}

export function mapDraw(c, s, big) {
  const w = 440,
    h = 358,
    scale = big ? (s.m.heel ? 7 : 4.25) : s.m.pivot ? 11 : s.m.heel ? 13 : 8.3
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.clearRect(0, 0, w, h)
  c.translate(w / 2, h / 2)
  c.scale(scale, scale)
  c.translate(big ? 0 : -s.x, big ? 0 : -s.z + (s.m.pivot ? 4.5 : 3))
  c.lineWidth = 1 / scale
  c.strokeStyle = '#ffffff15'
  c.beginPath()
  for (let i = -80; i <= 80; i += 2) {
    c.moveTo(i, -80)
    c.lineTo(i, 80)
    c.moveTo(-80, i)
    c.lineTo(80, i)
  }
  c.stroke()
  const { bounds: b } = s.world,
    obstacles = s.solids
  c.lineWidth = 2 / scale
  c.strokeStyle = '#879297'
  c.strokeRect(-b.x, -b.z, b.x * 2, b.z * 2)
  for (let o of obstacles) {
    c.fillStyle = '#4a535b'
    c.strokeStyle = '#758088'
    c.fillRect(o.x - o.w / 2, o.z - o.d / 2, o.w, o.d)
    c.strokeRect(o.x - o.w / 2, o.z - o.d / 2, o.w, o.d)
    if (s.m.heel && o.d > 5) {
      c.fillStyle = '#30393f'
      for (let j = 1; j < 5; j++) c.fillRect(o.x - o.w / 2, o.z - o.d / 2 + (o.d * j) / 5, o.w, 0.19)
    }
  }
  if (s.m.rig === 'air') {
    c.beginPath()
    c.arc(s.head.x, s.head.z, 10.97, 0, Math.PI * 2)
    c.strokeStyle = '#8acddd88'
    c.fillStyle = '#8acddd12'
    c.fill()
    c.stroke()
    c.beginPath()
    c.moveTo(s.head.x, s.head.z)
    c.lineTo(s.head.x + 13.49 * Math.sin(s.heading), s.head.z + 13.49 * Math.cos(s.heading))
    c.strokeStyle = '#86deda'
    c.lineWidth = 4 / scale
    c.stroke()
  } else if (s.m.pivot) {
    if (s.m.rig === 'float') {
      c.fillStyle = '#2f5666'
      c.fillRect(-5.35, -4.79, 10.7, 20.8)
      c.fillStyle = '#6e8384'
      c.fillRect(-3.65, 8.07, 7.3, 5.91)
      for (const q of s.berths) c.fillRect(q.x - 3.11, q.z - 2.82, 6.22, 5.64)
    }
    c.fillStyle = '#8d949d'
    c.fillRect(-1.33, -1.65, 2.66, 3.3)
    c.strokeStyle = '#b3c9d9'
    c.lineWidth = 5 / scale
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(s.head.x, s.head.z)
    c.stroke()
  }
  const a = s.m.pivot ? s.hook : s,
    p = s.target
  c.beginPath()
  c.moveTo(a.x, a.z)
  c.lineTo(p.x, p.z)
  c.setLineDash([7 / scale, 8 / scale])
  c.strokeStyle = '#ffc137'
  c.lineWidth = 3 / scale
  c.stroke()
  c.setLineDash([])
  function dot(t, r, col, square = false) {
    c.beginPath()
    c.fillStyle = col
    if (square) c.rect(t.x - r / scale, t.z - r / scale, (2 * r) / scale, (2 * r) / scale)
    else c.arc(t.x, t.z, r / scale, 0, Math.PI * 2)
    c.fill()
  }
  if (s.testBlock) dot(s.testBlock, 10, '#f69842', true)
  if (s.traffic) {
    dot(s.traffic, 11, '#f37139', true)
    dot({ x: 3.8, z: s.traffic.z + 3.19 }, 7, s.traffic.ok ? '#5fd793' : '#fc6449')
  }
  for (const a of s.cones) dot(a, 2.4, a.struck ? '#f0432e' : '#ffa354')
  dot(s.goal, 12, '#ffbe253d', true)
  dot(s.goal, 6, '#ffc53a', true)
  dot(p, 24, '#ffbd2836')
  dot(p, 14, '#ffd463')
  dot(p, 9, '#e59600')
  if (s.m.rig === 'air') {
    dot(s.hook, 5, '#ffa621')
    c.translate(s.head.x, s.head.z)
  } else c.translate(a.x, a.z)
  c.rotate(-(s.m.rig === 'air' ? s.heading : s.m.pivot ? s.slew : s.yaw))
  c.scale(1 / scale, 1 / scale)
  c.beginPath()
  c.arc(0, 0, 28, 0, Math.PI * 2)
  c.fillStyle = '#5da6d948'
  c.fill()
  c.beginPath()
  c.moveTo(0, -22)
  c.lineTo(16, 16)
  c.lineTo(0, 10)
  c.lineTo(-16, 16)
  c.closePath()
  c.fillStyle = 'white'
  c.lineWidth = 4
  c.strokeStyle = '#182024'
  c.stroke()
  c.fill()
}

export class FX {
  init() {
    if (this.a) return this.a.resume()
    if (!globalThis.AudioContext) return
    const a = (this.a = new AudioContext())
    this.mixer = a.createGain()
    this.mixer.gain.value = 0
    this.mixer.connect(a.destination)
    const voice = (type) => {
      const o = a.createOscillator(),
        g = a.createGain()
      o.type = type
      g.gain.value = 0
      o.connect(g)
      g.connect(this.mixer)
      o.start()
      return [o, g]
    }
    this.motor = voice('triangle')
    this.idle = voice('sine')
    this.hyd = voice('sine')
    this.reverse = voice('sine')
    this.horn = voice('sawtooth')
    this.drum = voice('triangle')
    // Shared filtered noise for tyres, hydraulics, airborne grit and rain.
    const buffer = a.createBuffer(1, a.sampleRate * 3, a.sampleRate)
    const samples = buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1
    const source = a.createBufferSource()
    source.buffer = buffer
    source.loop = true
    const noise = (type, Q) => {
      const filter = a.createBiquadFilter(),
        g = a.createGain()
      filter.type = type
      filter.Q.value = Q
      g.gain.value = 0
      source.connect(filter).connect(g).connect(this.mixer)
      return [filter, g]
    }
    this.road = noise('lowpass', 0.85)
    this.hiss = noise('bandpass', 0.62)
    // Modulate filtered air noise at blade-passing frequency, independently
    // of the rendering frame rate. The original mute switch gates the mix.
    this.downwash = noise('lowpass', 0.73)
    this.turbine = noise('bandpass', 1.86)
    this.chop = a.createOscillator()
    this.pulseDepth = a.createGain()
    this.pulseDepth.gain.value = 0
    this.chop.connect(this.pulseDepth).connect(this.downwash[1].gain)
    this.chop.start()
    this.wash = noise('lowpass', 0.39)
    this.passing = voice('triangle')
    source.start()
  }
  set(on, s, k) {
    if (!this.a) return
    const t = this.a.currentTime
    this.mixer.gain.setTargetAtTime(on ? 0.24 : 0, t, 0.05)
    if (!on) return
    const v = Math.abs(s.speed),
      p = s.profile,
      electric = p.engine !== 'diesel'
    const motion = Math.min(1, v / (s.m.speed || 1) + s.effort * 0.34 + Math.abs(s.turn) * 0.31)
    const pump = Math.min(1, s.pump)
    const rpm = p.pulse * (1 + motion * 1.12 + pump * 0.39 + (s.vibration || 0) * 0.19)
    const run = ([o, g], f, vol) => {
      o.frequency.setTargetAtTime(f, t, 0.06)
      g.gain.setTargetAtTime(vol, t, 0.04)
    }
    const flying = s.m.rig === 'air',
      marine = s.m.rig === 'float'
    const rpmFactor = flying ? s.rotorSpeed : 1,
      demand = flying ? Math.min(1.3, s.airPower) : 0
    this.chop.frequency.setTargetAtTime(18.1 * rpmFactor, t, 0.065)
    this.pulseDepth.gain.setTargetAtTime(flying ? 0.35 + 0.26 * demand : 0, t, 0.074)
    run(this.downwash, 223 + 233 * demand, flying ? 0.527 + 0.26 * demand : 0)
    run(this.turbine, 1492 + 516 * demand, flying ? 0.106 + 0.056 * demand : 0)
    if (flying || marine) {
      run(this.drum, flying ? 54.3 * rpmFactor : 39.7, flying ? 0.069 + 0.061 * demand : 0.078)
      run(this.idle, flying ? 108.6 * rpmFactor : 79.4, flying ? 0.039 : 0.033)
      run(this.motor, flying ? 362.1 * rpmFactor : 122, flying ? 0.014 : 0.022)
      run(this.hyd, 212 + Math.abs(s.lineV) * 144, Math.abs(s.lineV) * 0.036)
      run(this.road, 276, 0.26 * Math.min(1, s.impact))
      run(this.hiss, 697, marine ? 0.095 + 0.045 * Math.sin(1.37 * s.time) : 0)
      run(this.wash, 1723, s.weather === 'rain' ? 0.141 : 0)
      run(this.passing, 92, 0)
      run(this.reverse, 910, 0)
      run(this.horn, 306, 0)
      return
    }
    run(this.drum, 45 + Math.abs(s.rpm || 0) * 3.14, s.rpm ? 0.07 + 0.027 * Math.sin(s.drumAngle * 3) : 0)
    run(this.motor, electric ? rpm * 2.86 : rpm, electric ? 0.074 * (motion + pump) : 0.137 + motion * 0.087)
    run(this.idle, electric ? rpm * 5.98 : rpm * 2.014, electric ? 0.03 * motion : 0.091 + 0.08 * s.vibration)
    run(this.hyd, 226 + p.pulse * 2.1 + 37 * pump + Math.abs(s.lineV) * 55, pump ? 0.086 : 0)
    run(this.reverse, 940, s.speed < -0.05 && s.time % 1 < 0.32 ? 0.22 : 0)
    run(this.horn, 306, k.KeyB || s.hornTime > 0 ? 0.14 : 0)
    const traffic = s.traffic,
      proximity = traffic?.active
        ? (Math.min(1, traffic.speed) * 4) / (4 + Math.hypot(s.x - traffic.x, s.z - traffic.z))
        : 0
    const rain = s.weather === 'rain' ? (s.m.heel ? 0.2 : 1) : 0
    const steel = s.surface === 'steel',
      roll = Math.min(1, v / 3)
    run(this.passing, (s.m.heel ? 152 : 62) + proximity * 14, proximity * 0.22)
    run(this.wash, 1800 + rain * 530, rain * 0.16 + proximity * 0.09)
    run(
      this.road,
      steel ? 860 : 280 + v * 50,
      (steel ? 0.32 : s.m.heel ? 0.07 : 0.23) * roll + Math.min(0.55, s.impact) + 0.18 * (s.spill || 0),
    )
    run(this.hiss, 1200 + pump * 410, 0.027 * pump + (0.16 * s.slip + 0.057 * s.wetness) * roll)
  }
}
