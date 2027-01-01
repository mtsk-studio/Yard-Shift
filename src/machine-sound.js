// Per-machine tuning over the engine type, idle pulse, speeds and reeving
// already defined in dynamics.js. Ratios set the reduction gear and pump
// character. The last value is the travel surface or working mechanism.
const tuning = {
  titan: [1.02, 0.97, 'solid'],
  'flt-metro': [1.15, 1.21, 'solid'],
  'flt-vector': [1.03, 1.1, 'mast'],
  'flt-scout': [1.4, 1.29, 'small'],
  'flt-atlas': [0.79, 0.82, 'tyre'],
  'flt-terra': [0.92, 0.91, 'tyre'],
  'flt-orion': [0.97, 0.84, 'ram'],
  'flt-nova': [1.17, 1.08, 'mast'],
  'flt-extend': [1.11, 1.02, 'mast'],
  'flt-axis': [0.93, 1.07, 'solid'],
  pallet: [1.57, 1.42, 'small'],
  picker: [1.34, 1.13, 'mast'],
  compass: [0.87, 0.91, 'solid'],
  aisle: [1.19, 1.17, 'mast'],
  atlas: [0.87, 0.8, 'ram'],
  summit: [0.91, 0.97, 'ram'],
  meridian: [0.98, 0.88, 'ram'],
  tundra: [0.82, 0.83, 'ram'],
  mantis: [1.19, 1.18, 'ram'],
  brutus: [0.71, 0.77, 'lattice'],
  kestrel: [0.88, 0.73, 'lattice'],
  spire: [0.85, 0.94, 'trolley'],
  vertex: [0.95, 1.02, 'trolley'],
  portal: [0.82, 0.81, 'rail'],
  bridge: [1, 0.98, 'rail'],
  tandem: [0.84, 0.78, 'rail'],
  skyhook: [1, 1.16, 'rotor'],
  harbour: [0.73, 0.69, 'ship'],
  summit700: [0.69, 0.63, 'lattice'],
  highline: [0.79, 0.83, 'trolley'],
  granite: [1, 0.97, 'tyre'],
  terra: [0.89, 0.84, 'tyre'],
  quarry: [0.71, 0.73, 'tyre'],
  forge: [0.96, 0.88, 'tyre'],
  lynx: [1.21, 1.2, 'tyre'],
  bobtail: [1.1, 1.05, 'track'],
  strata: [0.89, 0.84, 'track'],
  cobalt: [0.97, 0.92, 'tyre'],
  ridge: [0.76, 0.74, 'track'],
  stride: [0.91, 0.9, 'drum'],
  mixer: [0.94, 0.87, 'mixer'],
  deck: [1.17, 1.12, 'scissor'],
  roughdeck: [0.98, 0.9, 'scissor'],
  lance: [0.92, 0.96, 'ram'],
  joint: [1.06, 1.05, 'ram'],
  service: [0.96, 0.88, 'ram'],
  arachne: [1.21, 1.11, 'track'],
  push: [1.55, 1.34, 'manual'],
  selfmast: [1.43, 1.28, 'small'],
  tow: [1.18, 1.08, 'manual'],
}
const { abs, hypot, max, min, sin, sqrt } = Math
const sat = (x) => max(0, min(1, x || 0))

// Sample the displacement of the actual joints. A key held against a
// clearance stop must not keep a winch winding or a chain running.
const joints = {
  height: 1.6,
  tilt: 6,
  sideShift: 7,
  reach: 2,
  forkSpacing: 4,
  lift: 3.2,
  stick: 1.35,
  curl: 1.7,
  extension: 1.4,
  leg: 2.4,
  jack: 4,
  boom: 14,
  elbow: 3,
  chuteYaw: 1.4,
  joint: 1.4,
  trim: 2,
  slide: 0.73,
  slew: 4,
  rope: 0.88,
}
const projectJoints = {
  jack: 0.87,
  insert: 4,
  pins: 1,
  rails: 2,
  seat: 2,
  lock: 5,
  clamp: 1.1,
  roll: 3,
  yaw: 2,
}
function jointsMoved(s, prev) {
  const dt = s.time - prev.at
  const valid = dt > 0 && dt < 0.65
  let pump = 0,
    gear = 0,
    winch = 0
  const crane = s.m.pivot
  function check(o, fields, project) {
    for (const key in fields) {
      const value = key === 'pins' ? o.pins?.[0] + o.pins?.[1] : o[key]
      if (!Number.isFinite(value)) continue
      const id = project ? 'p' + key : key
      const travel = valid ? abs(value - prev[id]) : 0
      prev[id] = value
      if (!travel) continue
      const rate = sat((travel * fields[key]) / dt)
      if (key === 'rope') winch = s.project && s.phase === 0 ? 0 : rate
      else if (
        key === 'slew' ||
        key === 'slide' ||
        (crane && key === 'extension' && s.m.kind !== 'boom') ||
        (project && ['rails', 'insert', 'lock', 'yaw', 'roll', 'pins'].includes(key))
      )
        gear += rate
      else pump += rate
    }
  }
  check(s, joints, false)
  if (s.project) check(s.project, projectJoints, true)
  prev.at = s.time
  return s.event ? [0, 0, 0] : [sat(pump), sat(gear), winch]
}

export function machineSound(fx, s, k) {
  const m = s.m,
    p = s.profile,
    state = fx.motion
  const [drive, tool, type] = tuning[m.id]
  const [pump, gear, winch] = jointsMoved(s, state)
  const air = type === 'rotor',
    marine = type === 'ship',
    rail = type === 'rail' || type === 'trolley'
  const manual = type === 'manual',
    engine = p.engine === 'diesel' && !air
  const heavy = p.kg >= 11000
  const speed = abs(s.speed)
  const roll = sat(speed / (m.speed || 3) + abs(s.turn || 0) * 0.24)
  const tracks = type === 'track',
    mast = type === 'mast' || m.heel
  const mass = sat(s.loaded || m.access ? s.mass / m.capacity : 0)
  const load = sat(max(s.usage || 0, mass * 0.84))
  const cut = s.clay && !s.event ? sat((s.clay.cutRate / s.clay.capacity) * 2) : 0
  const effort = s.event ? 0 : sat(abs(s.effort || 0) * 0.64 + roll * 0.62 + cut * 0.45)
  const strain = sat((s.usage - 0.8) * 3.5)
  const drum = sat(abs(s.rpm || 0) / 11)
  const vibrate = s.vibration || 0
  const working = sat(effort + 0.53 * pump + 0.55 * winch + 0.41 * gear + 0.26 * drum + 0.27 * vibrate)
  const active = s.event ? sat(1 - s.incidentTime * 1.4) : 1
  const rpm = 1 + 0.77 * working + 0.22 * roll - 0.09 * load * working
  const idle = p.pulse * rpm
  const steel = s.surface === 'steel'
  const indoor = s.place === 'warehouse' && abs(s.z) < 24
  const wet = s.wetness || 0
  const Loop = (...args) => fx.loop(...args)
  const Tone = (...args) => fx.tone(...args)
  const Noise = (...args) => fx.noiseBand(...args)
  const now = fx.a.currentTime
  // Diesel combustion, electric traction and push-around running gear.
  if (fx.fallback) Noise('engine', rpm * p.pulse * 6, engine ? 0.25 * active : 0)
  if (engine) {
    Loop('idle', drive * (0.96 + 0.41 * working), (0.16 - 0.045 * working) * active)
    Loop('knock', drive * (0.82 + 0.46 * working + roll * 0.24), (heavy ? 0.219 : 0.178) * active)
    Loop(
      'diesel',
      drive * (0.78 + 0.43 * working),
      (0.032 + 0.18 * working + 0.047 * mass * working) * active,
    )
    Tone('combustion', idle * (heavy ? 1.06 : 1.21), (0.026 + 0.021 * working) * active)
  } else if (!air && !manual) {
    Loop('electric', drive * (0.52 + roll * 0.65 + gear * 0.22), 0.164 * sat(roll + effort + gear))
    Tone('inverter', p.pulse * drive * (2.8 + 5.3 * roll + 1.2 * gear), 0.024 * sat(roll + gear + effort))
    Tone('motor', drive * (88 + 245 * roll + 105 * gear), 0.039 * sat(roll + gear))
  }
  if (!m.pivot) {
    const contact = sat(speed * 1.5 + abs(s.turn) * 0.4)
    const rough = s.surface === 'gravel' || s.surface === 'soil' || !!s.clay
    Noise('rolling', steel ? 860 : 185 + speed * 62, (steel ? 0.39 : rough ? 0.31 : 0.19) * contact)
    Loop('road', drive * (0.53 + roll * 0.68), rough ? 0.129 * contact : 0)
    if (tracks) Loop('track', 0.53 + roll * 0.73, 0.27 * contact)
    if (tracks || type === 'small' || manual) {
      fx.rattle(
        'running',
        (s.travel || 0) + s.yaw * m.width * 0.49,
        tracks ? 0.26 : 0.54,
        tracks ? 'chain' : 'bolt',
        tracks ? 0.173 : 0.066,
        drive,
      )
    }
    const skid = sat((s.slip || 0) * 1.36 + abs(s.lateralSpeed || 0) * 0.4 + abs(s.turn) * speed * 0.18)
    Noise('skid', wet ? 1480 : 723, contact * (wet * 0.15 + skid * 0.18))
    Tone('rubber', 495 + 280 * skid, !tracks && !rough ? contact * sat(skid - 0.43) * 0.065 : 0)
    const reverse = s.speed < -0.06 && !manual && !s.event
    if (!state.reverse && reverse) state.reverseAt = now
    state.reverse = reverse
    Tone('reverse', heavy ? 786 : 955, reverse && (now - state.reverseAt) % 0.94 < 0.29 ? 0.102 : 0)
    const horn = !s.event && !!(k.KeyB || s.hornTime > 0)
    const hz = heavy ? 264 : m.access ? 423 : 356
    Tone('horn', hz, 0.087 * horn)
    Tone('second', hz * 1.239, 0.066 * horn)
    if (state.rolling && speed < 0.09) {
      if (!s.event && !manual) fx.shot(heavy ? 'brake' : 'bolt', heavy ? 0.23 : 0.13, drive, now, 0)
      state.rolling = false
    }
    if (speed > 0.84) state.rolling = true
  }
  // Pumps, slewing gears, lifting chains, outriggers and wire rope.
  const valve = sqrt(pump)
  Loop('pump', tool * (0.72 + 0.46 * pump - 0.1 * load), valve * (0.205 + 0.119 * load))
  Tone('hydraulic', tool * (242 + pump * 97 - load * 39), valve * 0.032)
  Noise('valve', 870 + valve * 710, valve * 0.092)
  const winding = sat(winch + gear + (mast || type === 'scissor' ? pump * 0.39 : 0))
  Loop('gears', tool * (0.57 + 0.61 * winding), sqrt(winding) * (0.163 + 0.13 * load))
  Tone('wire', tool * (177 + 152 * winch), winch * (0.025 + 0.022 * load))
  if (mast || type === 'scissor')
    fx.rattle(
      'chain',
      m.heel ? s.height : s.lift * 3,
      0.32,
      'chain',
      type === 'scissor' ? 0.108 : 0.087,
      tool,
    )
  if (m.pivot) {
    Loop('winch', tool * (0.48 + 0.71 * winch), sqrt(winch) * (0.12 + load * 0.054))
    fx.rattle('winch', s.rope, 1.12, 'bolt', 0.09 + 0.06 * load, tool)
    if (rail) fx.rattle('bogie', (s.slide || 0) + s.extension, 1.8, 'panel', 0.075, tool)
    if (s.project && s.phase === 4 && s.project.seat === 1)
      fx.rattle('ratchet', s.project.lock, 0.038, 'bolt', 0.21, 1.29)
  }
  if (type === 'scissor' || m.access) {
    const lowering = pump > 0.025 && s.liftV < -0.004
    Tone('platform', 1070, lowering && s.time % 0.93 < 0.19 ? 0.063 : 0)
  }
  if (state.pumping && pump < 0.02 && !s.event) fx.shot('brake', 0.072, 1.35 * tool, now, 0, 0, 0.28)
  state.pumping = pump > 0.25 || (state.pumping && pump >= 0.02)
  if (!s.event && strain > 0.1 && (s.loaded || m.access) && now >= (state.stressAt || 0)) {
    fx.shot('groan', 0.092 * strain, tool, now, 0, 0.2, 0.98)
    state.stressAt = now + 2.7
  }
  if (air) {
    const power = sat(s.airPower)
    const rotor = s.rotorSpeed || 0.01
    // Six main blades at 181 rpm. The four-blade tail turns 5.18 times faster.
    const bladePass = (181 / 60) * rotor
    const intact = s.event?.title === 'Rotor strike' ? sat(1 - s.incidentTime * 0.77) : 1
    Loop('rotor', rotor, (0.4 + 0.21 * power) * intact)
    Noise('rotor', 208 + 164 * power, (0.31 + 0.17 * power) * intact)
    fx.modulateRotor(6 * bladePass, (0.29 + 0.16 * power) * intact)
    Tone('tail', 4 * 5.18 * bladePass, (0.033 + 0.033 * power) * intact)
    Tone('shaft', 355 * rotor, 0.021 + 0.012 * power)
    Noise('turbine', 1510 + power * 460, 0.085)
  }
  if (marine) Loop('water', 0.83, 0.18 + 0.065 * sin(1.3 * s.time))
  if (type === 'mixer') {
    const lobe = 0.76 + 0.24 * sin(3 * s.drumAngle)
    Tone('mixer', 43 + drum * 37, drum * 0.064)
    Loop('mix', 0.67 + 0.23 * drum, sqrt(drum) * 0.19 * lobe * mass)
    fx.rattle('drum', s.drumAngle, 1.04, 'stone', 0.11 * mass, 0.72)
  }
  if (type === 'drum') {
    Tone('vibrator', s.highAmplitude ? 42 : 53, 0.095 * vibrate)
    Tone('steel', s.highAmplitude ? 84 : 106, 0.059 * vibrate)
    Noise('ballast', 175, 0.31 * vibrate)
  }
  // Surface-dependent digging, spilling, wheel wash and wet material.
  const grading = m.kind === 'dozer' && s.lift < 0.16 ? sat(speed) : 0
  const fill = m.kind === 'loader' ? sat((s.fill - (state.fill ?? s.fill)) * 45) : 0
  state.fill = s.fill
  const spill = sat(s.event && s.clay && !s.clay.flights.length ? 0 : s.spill)
  const clay = s.clay && !s.clay.sand
  const pouring = s.clay?.sand
  const dry = sat(grading + fill + (!s.clay && type !== 'mixer' ? spill : 0))
  if (s.clay || m.kind === 'dozer' || type === 'mixer' || m.kind === 'tipper' || m.kind === 'loader') {
    Loop('sand', 0.78 + cut * 0.39, pouring ? sqrt(sat(cut + spill)) * 0.18 : 0)
    Loop('grit', 0.79 + dry * 0.29, dry * 0.29 + 0.16 * cut)
    if (clay || type === 'mixer') Loop('wet', 0.65 + 0.2 * spill, 0.35 * sat(cut + spill))
  }
  const fall = max(
    0,
    s.drop?.splashed ? 0 : -(s.drop?.y || 0),
    -(s.loose?.vy || 0),
    s.project?.failed?.drop ? -s.project.failed.vy : 0,
  )
  const free = s.m.heel && !s.loaded && !s.event ? hypot(s.freeVx || 0, s.freeVz || 0) : 0
  const slide = sat(max(s.scrapeSpeed || 0, free, s.tipAngle > 0.36 ? abs(s.rollout?.v || 0) : 0))
  const falling = sat(fall / 13 + abs(s.tipVelocity || 0) * 0.26)
  Loop('drag', 0.58 + 0.33 * slide, slide * 0.23)
  const d = s.project?.failed
  const fallingStructure = d && ((!d.rest && (d.broken || d.topple)) || (d.towerHit && d.lean < 1.4))
  const leaning = !!s.rollCommitted && s.tipAngle < (s.restAngle || 1.5) - 0.015
  if ((fallingStructure || leaning) && !state.fallStarted) {
    fx.shot(
      'groan',
      fallingStructure ? 0.36 : 0.18,
      fallingStructure ? 0.75 : 1.07,
      now,
      0,
      0.32,
      fallingStructure ? 1.91 : 0.53,
    )
    state.fallStarted = true
  }
  if (d && fallingStructure) Noise('collapse', 266, 0.32 * sat(d.rate + d.leanRate))
  else Noise('collapse', 266, 0)
  Noise('fall', 198 + fall * 30, 0.206 * falling)
  const rain = s.weather === 'rain' || s.weather === 'squall'
  const wind = sat(hypot(s.wind.x, s.wind.z) / 10)
  Noise('weather', 196 + wind * 135, wind * (indoor ? 0.028 : 0.24))
  Loop('rain', 0.97 + wind * 0.14, rain ? (indoor ? 0.074 : 0.15) : 0)
  Noise('rain', 2010, rain ? (indoor ? 0.026 : 0.079) : 0)
  const t = s.traffic,
    passing = t?.active ? (sat(abs(t.speed)) * 4) / (4 + hypot(t.x - s.x, t.z - s.z)) : 0
  Loop('passing', 0.91 + passing * 0.24, passing * 0.33, t ? sat(0.5 + (t.x - s.x) * 0.11) * 1.6 - 0.8 : 0)
}
