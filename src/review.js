// A rolling buffer of poses, sampled from the 120 Hz solver. Playback does
// not integrate physics or alter saved results. Atmospheric effects stay live.
const keys =
  'heading bank airPitch rotorPhase airPower rotorSpeed trimHull altitudeRate liftV tiltV shiftV reachV extendRate elbowRate slewV stickV curlV chuteRate extV slideV jack slack breakage crabAngle brakePressure joint liftGap leg elbow altitude share trim list heave crab inspected boxRoll boxPitch lineBroken time speed travel yaw x z turn steer acceleration spill spilled spillSite loadLean cargoYaw cargoLean pitch roll suspension impact tilt height sideShift forkSpacing reach lift stick curl extension slew boom slide rope tension loadRatio swing vibration highAmplitude parked braking lights pump lineV drumAngle rpm chuteYaw poured slump fill loaded unloading tipAngle pivotDistance tipDir phase stability usage contacts passes'.split(
    ' ',
  )
const vectors = ['head', 'hook', 'source', 'goal', 'tool', 'fork']
function sample(s) {
  const v = {
    crash: s.crash,
    moduleRotation: s.moduleRotation && { ...s.moduleRotation },
    trafficPose: s.traffic
      ? { x: s.traffic.x, z: s.traffic.z, speed: s.traffic.speed, travel: s.traffic.travel }
      : null,
    rackReplay: s.racks.map((r) => [r.angle, r.age, r.crush]),
  }
  if (s.job)
    v.shift = {
      round: s.job.round,
      next: s.job.next,
      delivered: s.job.delivered,
      approach: s.job.approach,
      unload: s.job.unload,
    }
  if (s.clay) {
    const b = s.clay,
      prior = s.motion?.at(-1)?.soil
    v.soil = {
      marked: b.marked,
      binFrame: b.binFrame,
      bin: prior?.binFrame === b.binFrame && prior?.delivered === b.delivered ? prior?.bin : b.bin?.slice(),
      heights: prior?.version === b.version ? prior.heights : b.heights.slice(),
      version: b.version,
      delivered: b.delivered,
      volume: b.volume,
      removed: b.removed,
      spilled: b.spilled,
      credit: b.credit,
      flights: b.flights.map((p) => ({ ...p })),
      spots: b.spots.map((p) => ({ ...p })),
    }
  }
  for (const key of keys) v[key] = s[key]
  for (const key of vectors) if (s[key]) v[key] = { ...s[key] }
  return v
}
export function remember(s) {
  if ((!s.lab && s.helper) || !s.started) return
  if (s.time < (s.nextPose || 0) && !s.done) return
  s.nextPose = s.time + 0.041
  const buffer = (s.motion ??= [])
  buffer.push(sample(s))
  if (buffer.length > (s.event ? 436 : 193)) buffer.shift()
}
// Reuse the single View loop while the original session is suspended.
export function review(s, view, finish, audio = () => {}) {
  const el = document.createElement('div')
  el.id = 'motion'
  el.innerHTML =
    '<div class="motionHeader"><b>Motion review</b><output></output></div><div class="motionRow"><button>Pause</button><input type="range" aria-label="Review position" min="0" step="1"><button>½×</button><button>Done</button></div>'
  document.body.append(el)
  document.body.classList.add('reviewing')
  const [play, rate, close] = el.querySelectorAll('button')
  const range = el.querySelector('input'),
    read = el.querySelector('output')
  const frames = s.motion,
    final = sample(s)
  let position = 0,
    running = true,
    factor = 0.5
  const last = frames.length - 1
  range.max = last
  range.value = 0
  view.resetCamera()
  const restore = ({ shift, soil, trafficPose, ...pose }) => {
    if (trafficPose) Object.assign(s.traffic, trafficPose)
    Object.assign(s, pose)
    if (shift) Object.assign(s.job, shift)
    if (soil) {
      Object.assign(s.clay, soil)
      s.clay.changed = null
    }
  }
  const ended = () => {
    audio(0)
    restore(final)
    el.remove()
    document.body.classList.remove('reviewing')
    view.draw(0)
    finish()
  }
  close.onclick = ended
  play.onclick = () => {
    if (position >= last) {
      position = 0
      running = true
    } else running = !running
  }
  range.oninput = () => {
    running = false
    position = +range.value
    audio(0)
  }
  rate.onclick = () => {
    factor = factor === 0.5 ? 1 : factor === 1 ? 0.25 : 0.5
    rate.textContent = factor === 0.5 ? '½×' : factor === 1 ? '1×' : '¼×'
  }
  return {
    ended,
    frame(dt) {
      if (running) position = Math.min(last, position + 24 * dt * factor)
      if (position === last) running = false
      play.textContent = running ? 'Pause' : position === last ? 'Replay' : 'Play'
      range.value = Math.round(position)
      const pose = frames[Math.round(position)]
      restore(pose)
      read.textContent =
        (pose.time - frames[0].time).toFixed(1) +
        ' s · ' +
        Math.round(100 * pose.usage) +
        '% demand · ' +
        Math.round(100 * pose.stability) +
        '% margin'
      view.draw(0)
      audio(running ? factor : 0)
    },
  }
}
