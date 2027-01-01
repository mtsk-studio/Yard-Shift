import { playImpact } from './impacts.js'
import { quota } from './soil.js'
import { airVector, checkpoint, gateHint } from './jobs.js'
import { pads } from './mechanics.js'
import { accessHint, accessControls } from './access.js'
import { mixerHint } from './mix.js'
import { trafficHint } from './conditions.js'
import { drills, rad, craneHeight } from './sim.js'
export function controls(m) {
  if (m.project) {
    const wind = m.project === 'wind'
    return [
      ...(wind ? [['W S', 'Luff', 'Raise boom / lower boom (in / out)', 'In', 'Out']] : []),
      ['A D', 'Slew', 'Slew left / right', 'Left', 'Right'],
      ['E Q', 'Hoist', 'Raise / lower hook', 'Lift', 'Lower'],
      wind
        ? ['R F', 'Pitch', 'Roll the blade to index the root', 'Pitch +', 'Pitch −']
        : ['R F', 'Trolley', 'Move trolley out / in', 'Out', 'In'],
      [
        'X Z',
        'Yaw',
        wind ? 'Rotate yoke or blade left / right' : 'Rotate suspended load left / right',
        'Yaw +',
        'Yaw −',
      ],
      [
        'G',
        'Rig',
        wind ? 'Close or open jaws · Hold to release in flight with Helper off' : 'Grip or release the load',
        'Rig',
      ],
      [
        'J',
        wind ? 'Fasten' : 'Engage',
        wind ? 'Engage guides / tighten flange' : 'Confirm mast / engage girder guides',
        wind ? 'Fasten' : 'Engage',
      ],
      ['Space', 'Hold', 'Brake and damp swing', 'Hold'],
      ['Shift', 'Creep', 'Fine movement', 'Creep'],
      ['8', 'Transit', 'Toggle 4× time for clear vertical hoisting', 'Transit'],
    ]
  }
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
          m.kind === 'excavator' ? 'Curl' : 'Return',
        ])
      if (m.kind === 'excavator')
        list.push(
          ['I U', 'Stick out / in', 'Extend stick forward / pull stick in', 'Extend', 'Pull in'],
          ['R F', 'Slew', 'Slew left / right', 'Left', 'Right'],
        )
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
  const gate = checkpoint(s)
  if (gate) return gateHint(s, gate, touch)
  if (s.platform && s.loaded && s.phase > 1) {
    const dy = s.hook.y - s.goal.y - 1.9
    if (!s.near) {
      if (s.distance < 3 && dy < 0.24) return 'Hoist clear of the rails before adjusting.'
      if (s.distance < 0.42 && Math.abs(Math.sin(s.cargoYaw)) > 0.095)
        return 'Yaw back to align both runners with the yellow rails.'
      return (
        airVector(s, s.goal) +
        (s.distance < 2 ? ' · ' + key('Shift', 'Creep') + ' for fine control' : ' · Rails ' + s.goal.y + ' m')
      )
    }
    if (dy > 0.002) return 'Lower ' + dy.toFixed(2) + ' m · Keep both runners over the rails.'
    if (
      !s.settled ||
      Math.hypot(s.vx, s.vz) > 0.18 ||
      Math.abs(s.lineV) > 0.17 ||
      Math.abs(s.vy) >= 0.16 ||
      Math.abs(s.cargoRate) >= 0.09
    )
      return 'Hold until the sling settles.'
    return 'Both runners seated · ' + key('G', 'Rig') + ' to release.'
  }
  if (m.access) return accessHint(s, touch)
  if (s.clay) {
    const b = s.clay,
      t = s.source
    if (b.flights.length && !s.loaded) return 'Wait for the material to land.'
    if (p === 0) {
      if (s.fill > 0 || (s.clay.drag > 0.19 && s.curl < 0.46 && s.curl > 0.04)) {
        const ready = b.credit + b.marked >= quota(s)
        return ready
          ? 'Finish curling with ' + key('Z', 'Curl') + ' and raise with ' + key('E', 'Raise') + '.'
          : 'Pull in with ' +
              key('U', 'Pull in') +
              ' and curl with ' +
              key('Z', 'Curl') +
              '. Repeat for a deeper cut.'
      }
      const a = Math.atan2(Math.sin((t.slew ?? 0) - s.slew), Math.cos((t.slew ?? 0) - s.slew))
      if (Math.abs(a) > 0.03)
        return (
          'Slew ' +
          (a > 0 ? 'left ' : 'right ') +
          Math.round(Math.abs(a) / rad) +
          '° with ' +
          key('R / F', 'Slew') +
          '.'
        )
      const delta = (t.stick ?? 0) - s.stick
      if (Math.abs(delta) > 0.055)
        return (
          key(delta > 0 ? 'Extend (I)' : 'Pull in (U)', delta > 0 ? 'Extend' : 'Pull in') +
          ' to ' +
          Math.round((t.stick ?? 0) * 100) +
          '% · Now ' +
          Math.round(s.stick * 100) +
          '%'
        )
      if (s.curl < 0.32 || s.curl > 0.46)
        return 'Set tip near 40% · ' + key(s.curl < 0.32 ? 'X' : 'Z', s.curl < 0.32 ? 'Tip' : 'Curl')
      return (
        'Lower with ' +
        key('Q', 'Lower') +
        ', pull in with ' +
        key('U', 'Pull in') +
        ' and curl with ' +
        key('Z', 'Curl') +
        '.'
      )
    }
    if (s.fill > 0 && s.curl > 0.17 && p === 1)
      return 'Curl back for transport with ' + key('Z', 'Curl') + '.'
    if (s.loaded && p <= 2 && s.lift < 0.53)
      return 'Raise clear with ' + key('E', 'Raise') + ' · Aim for 68% arm.'
    if (p === 2 && Math.abs(s.stick) > 0.09)
      return (
        'Centre the stick with ' +
        key(s.stick > 0 ? 'U' : 'I', s.stick > 0 ? 'Pull in' : 'Extend') +
        ' before swinging.'
      )
    if (p === 3) return 'Stop the swing and hold ' + key('X', 'Tip') + ' until empty.'
  }
  if (s.parked) return 'Parking brake on · ' + key('K', 'Park') + ' to release.'
  const signal = trafficHint(s, touch)
  if (signal) return signal
  if (m.kind === 'mixer') return mixerHint(s, key)
  if (m.heel) {
    if (s.flatbed && p === 2) {
      if (s.distance > 2)
        return s.job ? 'Line up with the rear of the lorry.' : 'Drive out through the centre shutter.'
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
      return s.hook.y > craneHeight + (s.loaded ? s.deck : s.source.y) + 0.08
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
    const bearing = Math.atan2(-s.head.x, -s.head.z)
    const angle = Math.atan2(Math.sin(target - bearing), Math.cos(target - bearing)) / rad
    if (Math.abs(angle) > 4)
      return 'Slew ' + (angle > 0 ? 'left' : 'right') + ' another ' + Math.round(Math.abs(angle)) + '°.'
    const inward = Math.hypot(s.goal.x, s.goal.z) < Math.hypot(s.head.x, s.head.z)
    if (Math.abs(Math.hypot(s.goal.x, s.goal.z) - Math.hypot(s.head.x, s.head.z)) < 0.45)
      return 'Ease off and let the load settle.'
    return m.kind === 'boom'
      ? (inward ? 'Raise' : 'Lower') + ' the boom to adjust radius.'
      : (inward ? 'Retract' : 'Extend') + ' the trolley to align.'
  }
  if (s.clay && s.phase === 2 && s.job) {
    const a = Math.atan2(Math.sin(s.job.swing - s.slew), Math.cos(s.job.swing - s.slew))
    return Math.abs(a) > 0.1
      ? 'Slew ' + (a > 0 ? 'left ' : 'right ') + Math.round(Math.abs(a) / rad) + '° toward the skip.'
      : 'Centre the bucket over the skip.'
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
    chart = s.platform?.chart,
    scale =
      big && chart
        ? chart.scale
        : big
          ? s.job
            ? s.job.park
              ? 4.23
              : s.job.type === 'air'
                ? 7.2
                : 9.3
            : s.m.heel
              ? 7
              : 4.25
          : s.m.pivot
            ? 11
            : s.m.heel
              ? 13
              : 8.3
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.clearRect(0, 0, w, h)
  c.translate(w / 2, h / 2)
  c.scale(scale, scale)
  const air = s.job?.type === 'air'
  c.translate(
    big ? -(chart?.x || 0) : air ? -s.head.x : -s.x,
    big ? (chart ? -chart.z : air ? 11 : 0) : air ? -s.head.z : -s.z + (s.m.pivot ? 4.5 : 3),
  )
  c.lineWidth = 1 / scale
  c.strokeStyle = '#ffffff15'
  c.beginPath()
  const span = chart ? 170 : 80
  for (let i = -span; i <= span; i += chart && big ? 10 : 2) {
    c.moveTo(i, -span)
    c.lineTo(i, span)
    c.moveTo(-span, i)
    c.lineTo(span, i)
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
    p = checkpoint(s) || s.target
  function label(point, text, fill) {
    dot(point, 12, fill)
    c.save()
    c.translate(point.x, point.z)
    c.scale(1 / scale, 1 / scale)
    c.fillStyle = '#131c24'
    c.font = '900 17px Arial'
    c.textAlign = 'center'
    c.fillText(text, 0, 6)
    c.restore()
  }
  if (s.job) {
    const j = s.job
    if (j.gates.length && !j.delivered) {
      c.strokeStyle = '#84cfdd95'
      c.lineWidth = 3 / scale
      c.beginPath()
      const start = j.start || s.source
      c.moveTo(start.x, start.z)
      for (const g of j.gates) c.lineTo(g.x, g.z)
      c.lineTo(s.goal.x, s.goal.z)
      c.stroke()
      j.gates.forEach((g, i) => {
        const color = i < j.next ? '#6ce4b7' : '#9dc8de'
        if (big && g !== p) label(g, i + 1, color)
        else dot(g, 7, color)
      })
    }
    for (const x of j.strips || []) {
      c.fillStyle = x === s.source.x ? '#fec74d9d' : '#8a9da7'
      c.fillRect(x - 1.5, -12, 3, 12)
    }
    for (const { base } of j.stations || []) dot(base, 7, '#8fb6ce', true)
    if (s.clay?.sand) {
      for (const path of [1, 2]) {
        const row = j.cuts.filter((q) => q.path === path)
        c.beginPath()
        for (const q of row) c.lineTo(q.x, q.z)
        c.strokeStyle = '#f3dbc1'
        c.lineWidth = 3 / scale
        c.stroke()
      }
    }
    for (const [i, q] of (j.cuts || []).entries()) dot(q, 5, i < j.round ? '#6ce4b7' : '#8fb6ce')
    if (j.park && j.park !== p) {
      if (big) label(j.park, 'P', '#76d6d6')
      else dot(j.park, 8, '#76d6d6', true)
    }
  }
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
    dot({ x: 3.8, z: s.traffic.lane + 3.19 }, 7, s.traffic.ok ? '#5fd793' : '#fc6449')
  }
  for (const a of s.cones) dot(a, 2.4, a.struck ? '#f0432e' : '#ffa354')
  dot(s.goal, 12, '#ffbe253d', true)
  dot(s.goal, 6, '#ffc53a', true)
  if (s.job && big && s.goal !== p && !s.job.delivered) label(s.goal, 'B', '#ffc53a')
  dot(p, 24, '#ffbd2836')
  dot(p, 14, '#ffd463')
  dot(p, 9, '#e59600')
  if (s.job) {
    c.save()
    c.translate(p.x, p.z)
    c.scale(1 / scale, 1 / scale)
    c.fillStyle = '#152120'
    c.font = '900 21px Arial'
    c.textAlign = 'center'
    const tag = s.job.delivered
      ? 'P'
      : checkpoint(s)
        ? s.job.approach
          ? 'A'
          : s.job.next + 1
        : p === s.goal
          ? 'B'
          : 'A'
    c.fillText(tag, 0, 7)
    c.restore()
  }
  if (s.m.rig === 'air') {
    dot(s.hook, 5, '#ffa621')
    c.translate(s.head.x, s.head.z)
  } else c.translate(a.x, a.z)
  c.rotate(-(s.m.rig === 'air' ? s.heading : s.m.pivot ? s.slew : s.yaw))
  const size = big && s.job?.park ? 0.57 : 1
  c.scale(size / scale, size / scale)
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
    if (this.a) {
      if (this.a.state === 'suspended') this.a.resume().catch(() => {})
      return
    }
    if (!globalThis.AudioContext) return
    const a = (this.a = new AudioContext())
    if (a.state === 'suspended') a.resume().catch(() => {})
    this.mixer = a.createGain()
    this.mixer.gain.value = 0
    // Keep the wheel, frame and carton transients from clipping when
    // several contacts land in the same audio buffer.
    const limiter = a.createDynamicsCompressor()
    limiter.threshold.value = -6
    limiter.knee.value = 5
    limiter.ratio.value = 12
    limiter.attack.value = 0.002
    limiter.release.value = 0.17
    this.mixer.connect(limiter).connect(a.destination)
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
    this.noise = buffer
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
    if (this.enabled !== on) {
      this.mixer.gain.setTargetAtTime(on ? 0.24 : 0, t, 0.025)
      this.enabled = on
    }
    if (s?.impacts)
      for (const kind in s.impacts) {
        const hit = s.impacts[kind]
        if (hit.heard) continue
        hit.heard = true
        if (on && s.time - hit.time < 0.25) playImpact(this.a, this.mixer, this.noise, hit)
      }
    if (!on) return
    if (this.nextUpdate > t) return
    this.nextUpdate = t + 0.024
    const v = Math.abs(s.speed),
      p = s.profile,
      electric = p.engine !== 'diesel'
    const motion = Math.min(1, v / (s.m.speed || 1) + s.effort * 0.34 + Math.abs(s.turn) * 0.31)
    const pump = s.event ? 0 : Math.min(1, s.pump)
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
    const rain = s.weather === 'rain' || s.weather === 'squall' ? (s.m.heel ? 0.2 : 1) : 0
    const steel = s.surface === 'steel',
      roll = Math.min(1, v / 3)
    run(this.passing, (s.m.heel ? 152 : 62) + proximity * 14, proximity * 0.22)
    run(this.wash, 1800 + rain * 530, rain * 0.16 + proximity * 0.09)
    run(
      this.road,
      steel ? 860 : 280 + v * 50,
      (steel ? 0.32 : s.m.heel ? 0.07 : 0.23) * roll +
        Math.min(0.055, s.impact * 0.07) +
        0.18 * (s.spill || 0),
    )
    const cut = s.clay ? Math.min(1, s.clay.cutRate / s.clay.capacity) : 0
    run(
      this.hiss,
      cut ? (s.clay.sand ? 1380 : 470) : 1200 + pump * 410,
      0.027 * pump + (0.16 * s.slip + 0.057 * s.wetness) * roll + 0.19 * cut,
    )
  }
}
