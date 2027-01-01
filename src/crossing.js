import * as T from 'three'
import { assembly, black, steel, bright, white, half, sides } from './heavy-parts.js'

// Third-drill hazard. The practice interlock is a game assist, not a machine feature.
export function pedestrian(s, dt, k) {
  if (s.extended || s.level !== 2 || s.clear) return
  const m = s.m,
    crane = !!m.pivot,
    exc = m.kind === 'excavator',
    work = crane || exc
  // An excavator can carry a trace of soil before the stroke is finished.
  // Start its landing-zone exercise when the scoop closes or lifts.
  const ready = exc
    ? s.loaded && s.phase >= 1
    : crane || m.kind === 'tipper' || m.kind === 'dozer' || m.kind === 'roller' || s.loaded
  if (!ready) return
  if (!s.worker) {
    const z = work
      ? s.goal.z + 1.8
      : m.heel
        ? -1.54
        : m.kind === 'mixer'
          ? s.z - 6.18
          : m.kind === 'tipper'
            ? -1.68
            : m.kind === 'roller' || m.kind === 'dozer'
              ? 3
              : -3.1
    s.worker = { x: work ? s.goal.x - 0.6 : -5.2, z, elapsed: 0, work }
  }
  const person = s.worker
  if (s.started) person.elapsed += dt
  const dx = person.elapsed * 1.52
  person.x = (work ? s.goal.x - 0.6 : -5.2) + dx
  const length = work ? 6 : 10.4
  s.clear = dx > length
  s.hold =
    !s.clear &&
    (work ||
      (s.loaded && m.kind !== 'tipper') ||
      s.origin.z < person.z + 4.1 ||
      s.z - m.length * 0.5 < person.z + 3.25)
  if (s.helper && !s.clear && s.hold) {
    if (
      (work && (k.KeyA || k.KeyD || k.KeyW || k.KeyS || k.KeyR || k.KeyF || k.KeyG)) ||
      (!work && (k.KeyW || k.KeyS))
    ) {
      s.warn('Safety stop · Worker in the route', true)
      s.intrusion = true
    }
  }
  if (s.clear) {
    s.warn('Worker clear · Check your route')
    s.worker = null
  }
}
export function walker(parent) {
  const root = new T.Group()
  parent.add(root)
  root.name = 'Pedestrian • crossing exercise'
  const { joint, round, box, drum, finish } = assembly(root)
  const navy = 0x24425e,
    orange = 0xff5b08,
    skin = 0x925134,
    hi = 0xd9fa5e
  const head = joint(root, 'Helmet', 0, 1.575, 0)
  round(head, skin, 0, 0.009, -0.013, 0.184, 0.24, 0.208, 0.075)
  round(head, black, 0, 0.032, -0.108, 0.186, 0.051, 0.04, 0.014)
  drum(head, white, 0, 0.104, -0.018, 0.138, 0.026)
  round(head, 0xffcc1a, 0, 0.135, 0, 0.22, 0.132, 0.245, 0.064)
  box(head, white, 0, 0.174, -0.109, 0.074, 0.034, 0.02)
  drum(root, skin, 0, 1.45, 0, 0.07, 0.149)
  round(root, navy, 0, 0.936, 0, 0.362, 0.253, 0.235, 0.065)
  round(root, orange, 0, 1.21, 0, 0.402, 0.521, 0.262, 0.083)
  for (const y of [1.052, 1.142]) round(root, hi, 0, y, 0, 0.41, 0.05, 0.269, 0.018)
  box(root, black, 0, 1.217, -0.133, 0.023, 0.49, 0.01)
  const limbs = []
  for (const sign of sides) {
    box(root, hi, 0.108 * sign, 1.307, 0, 0.049, 0.306, 0.267)
    const leg = joint(root, 'Hip', 0.097 * sign, 0.92, 0),
      knee = joint(leg, 'Knee', 0, -0.4, 0)
    round(leg, navy, 0, -0.194, 0, 0.151, 0.49, 0.186, 0.051)
    round(knee, navy, 0, -0.187, 0, 0.132, 0.421, 0.162, 0.046)
    round(knee, bright, 0, -0.234, 0, 0.134, 0.042, 0.164, 0.019)
    round(knee, black, 0, -0.412, -0.041, 0.149, 0.144, 0.269, 0.031)
    box(knee, 0x29221b, 0, -0.481, -0.041, 0.153, 0.035, 0.27)
    const arm = joint(root, 'Shoulder', sign * 0.238, 1.384, 0)
    round(arm, navy, 0, -0.13, 0, 0.122, 0.356, 0.147, 0.05)
    round(arm, orange, 0, -0.038, 0, 0.133, 0.211, 0.16, 0.05)
    round(arm, navy, 0, -0.39, -0.045, 0.1, 0.296, 0.119, 0.041, [0.33, 0, 0])
    round(arm, black, 0, -0.561, -0.104, 0.104, 0.146, 0.11, 0.034)
    limbs.push({ leg, knee, arm, sign })
  }
  finish()
  root.rotation.y = -half
  return (s) => {
    root.visible = !!s.worker
    if (!s.worker) return
    const { x, z, elapsed: t } = s.worker
    const cycle = t * 6.7
    root.position.set(x, 0.008 + 0.024 * Math.cos(cycle * 2), z)
    head.rotation.y = Math.cos(t * 2) * 0.28
    for (const { leg, knee, arm, sign } of limbs) {
      leg.rotation.x = sign * Math.sin(cycle) * 0.46 + 0.13
      knee.rotation.x = -0.11 - Math.max(0, Math.cos(cycle) * sign) * 0.73
      arm.rotation.x = -sign * Math.sin(cycle) * 0.34
    }
  }
}
