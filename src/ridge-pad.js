import { ground } from './alpine-ground.js'
import { Body, Box, Vec3, World, Heightfield } from 'cannon-es'
import { impact } from './impacts.js'

const { abs, max, min, hypot, cos, sin } = Math
const sides = [-1, 1]
export function ridgePad(s) {
  const { goal: g, job: j } = s
  s.world = { ...s.world, bounds: { x: 166, z: 166 } }
  let top = 0
  for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) top = max(top, ground(g.x + x, g.z + z))
  g.y = Math.ceil(top) + 6 + (j.task.index % 4) * 1.5
  const r = (s.radius = j.task.tolerance)
  const pad = (s.platform = { parts: [], feet: [], braces: [], top: g.y })
  function add(tag, x, z, w, d, low, h, colour) {
    pad.parts.push({ tag, x: g.x + x, z: g.z + z, w, d, bottom: low, h, colour })
  }
  const amber = 0xffb31f,
    blue = 0x155e77
  for (const z of sides) {
    // The two contact strips sit directly under the actual skid runners.
    add('Landing rail', 0, 0.682 * z, 2.31 + r * 2, r * 1.6, g.y - 0.16, g.y, amber)
    add('Rail web', 0, 0.682 * z, 2.28 + r * 2, 0.118, g.y - 0.42, g.y - 0.16, blue)
    for (const x of sides) {
      const u = 1.005 * x,
        v = 0.682 * z,
        base = ground(g.x + u, g.z + v)
      add('Trestle leg', u, v, 0.176, 0.176, base - 0.55, g.y - 0.42, blue)
      add('Anchor block', u, v, 0.49, 0.49, base - 0.65, base + 0.35, 0xa7acaa)
      pad.feet.push({ x: u, z: v, y: base })
    }
    add('Cross tie', 1.005 * z, 0, 0.172, 1.56, g.y - 0.59, g.y - 0.425, 0x485860)
  }
  // Keep the diagonal stays as segments. Filling the space between
  // posts with a single solid would stop a dropped skid in mid-air.
  const sill = max(...pad.feet.map((f) => f.y)) + 0.38
  const count = Math.ceil((g.y - 0.57 - sill) / 2.1)
  pad.sill = sill
  pad.rise = (g.y - 0.57 - sill) / count
  pad.bays = count
  for (const f of pad.feet)
    for (let i = 0; i < count; i++) {
      const u = g.x + f.x,
        v = g.z + f.z,
        lo = sill + pad.rise * i,
        hi = lo + pad.rise
      if (f.z > 0) pad.braces.push({ a: [u, lo, v], b: [u, hi, g.z - f.z], width: 0.069, colour: 0x87969e })
      if (f.x > 0) pad.braces.push({ a: [u, lo, v], b: [g.x - f.x, hi, v], width: 0.078, colour: 0x475866 })
    }
  j.gates.forEach((p, i) => {
    // Leave a clear approach even where the synthetic range rises sharply.
    const q = j.gates[i - 1] || s.source
    for (let a = 0; a <= 1; a += 0.0625)
      p.y = max(p.y, Math.ceil(ground(q.x + (p.x - q.x) * a, q.z + (p.z - q.z) * a)) + 8)
    p.r = i === 0 ? 4.6 : max(2.05, 3.6 - j.task.index * 0.15)
  })
  const last = j.gates.at(-1)
  last.y = max(last.y, Math.ceil(g.y + 6))
  const route = [s.source, ...j.gates, g]
  let minX = 0,
    maxX = 0,
    minZ = 0,
    maxZ = 0
  for (const p of route) {
    minX = min(p.x, minX)
    maxX = max(p.x, maxX)
    minZ = min(p.z, minZ)
    maxZ = max(p.z, maxZ)
  }
  pad.chart = {
    x: (minX + maxX) / 2,
    z: (minZ + maxZ) / 2,
    scale: min(382 / (maxX - minX + 24), 304 / (maxZ - minZ + 24)),
  }
  s.steps[2] = 'Fly the sling to the trestle'
  s.steps[3] = 'Seat both runners and release'
}
export function padFit(s) {
  const { hook: q, goal: g } = s
  const c = abs(cos(s.cargoYaw)),
    t = abs(sin(s.cargoYaw))
  // Require overlap along the length of BOTH runners, not just the hook.
  return (
    abs(q.x - g.x) + 0.77 * t <= s.radius &&
    abs(q.z - g.z) + 1.11 * t + 0.682 * (1 - c) <= s.radius * 0.8 + 0.026
  )
}
// Collision geometry follows the real skid. The low crossmembers can
// also catch a rail, but that contact is not a valid landing.
const lowerFrame = []
for (const a of sides) {
  lowerFrame.push({ x: 0, z: 0.682 * a, hw: 1.148, hd: 0.088, y: 0.081, hh: 0.081 })
  lowerFrame.push({ x: 1.023 * a, z: 0, hw: 0.079, hd: 0.729, y: 0.126, hh: 0.0765 })
}
lowerFrame.push({ x: 0, z: 0, hw: 0.888, hd: 0.6325, y: 0.225, hh: 0.036 })
export function railHeight(s, q = s.hook) {
  if (!s.loaded || !s.platform || abs(q.x - s.goal.x) > 3 || abs(q.z - s.goal.z) > 2.4) return 0
  const c = cos(s.cargoYaw),
    t = sin(s.cargoYaw),
    a = abs(c),
    b = abs(t)
  const w = 1.155 + s.radius,
    d = s.radius * 0.8
  let top = 0
  for (const f of lowerFrame) {
    const y = s.goal.y + 1.9 - (f.y - f.hh)
    if (q.y < y - 0.001 || y <= top) continue
    const u = f.hw,
      v = f.hd
    for (const j of sides) {
      const x = q.x - s.goal.x + f.x * c + f.z * t,
        z = q.z - s.goal.z + f.z * c - f.x * t - j * 0.682
      if (
        abs(x) < w + u * a + v * b &&
        abs(z) < d + u * b + v * a &&
        abs(x * c - z * t) < u + w * a + d * b &&
        abs(x * t + z * c) < v + w * b + d * a
      )
        top = y
    }
  }
  return top
}
export function padLanded(s) {
  return (
    padFit(s) &&
    abs(s.hook.y - s.goal.y - 1.9) < 0.0025 &&
    hypot(s.vx, s.vz) < 0.18 &&
    abs(s.lineV) < 0.17 &&
    abs(s.vy) < 0.16 &&
    abs(s.cargoRate) < 0.09
  )
}
const drops = new WeakMap()
// Rebuild only when the dropped module approaches an edge. On a steep
// slope a freely tumbling load can travel far outside the landing area.
function terrainTile(p) {
  const cell = 390 / 254
  const anchor = (t) => Math.floor((t + 195) / cell) * cell - 195
  const x0 = anchor(p.x) - cell * 23,
    z0 = anchor(p.z) - cell * 23
  const heights = Array.from({ length: 47 }, (_, i) =>
    Array.from({ length: 47 }, (_, j) => ground(x0 + j * cell, z0 + i * cell)),
  )
  const bed = new Body({
    mass: 0,
    shape: new Heightfield(heights, { elementSize: cell }),
    position: new Vec3(x0, 0, z0),
  })
  bed.quaternion.set(-0.5, -0.5, -0.5, 0.5)
  return bed
}
export function ridgeDrop(s) {
  const world = new World({ gravity: new Vec3(0, -9.81, 0) })
  world.solver.iterations = 20
  world.defaultContactMaterial.friction = 0.58
  world.defaultContactMaterial.restitution = 0.055
  const { source: p, drop: d } = s
  const v = (a, b, c) => new Vec3(a, b, c)
  const body = new Body({ mass: s.mass, position: v(p.x, p.y + 0.49, p.z), velocity: v(d.x, d.y, d.z) })
  body.quaternion.setFromEuler(0, p.yaw, 0, 'YXZ')
  body.angularVelocity.set(0, s.cargoRate, 0)
  body.addShape(new Box(v(1.02, 0.398, 0.473)), v(0, 0.075, 0))
  for (const f of lowerFrame) body.addShape(new Box(v(f.hw, f.hh, f.hd)), v(f.x, f.y - 0.49, f.z))
  world.addBody(body)
  for (const o of s.solids) {
    const lo = o.bottom || 0
    if (o.h <= lo) continue
    world.addBody(
      new Body({
        mass: 0,
        position: v(o.x, (o.h + lo) / 2, o.z),
        shape: new Box(v(o.w / 2, (o.h - lo) / 2, o.d / 2)),
      }),
    )
  }
  if (hypot(p.x - s.goal.x, p.z - s.goal.z) < 45) {
    for (const { a, b, width: w } of s.platform.braces) {
      const u = v(...a),
        z = v(...b),
        delta = z.vsub(u)
      const brace = new Body({
        mass: 0,
        position: u.vadd(z).scale(0.5),
        shape: new Box(v(w / 2, delta.length() / 2, w / 2)),
      })
      brace.quaternion.setFromVectors(v(0, 1, 0), delta.unit())
      world.addBody(brace)
    }
  }
  // Match the triangle diagonal, grid and elevation of the flight terrain.
  // Local X,Y,Z of the Cannon heightfield point along world Z,X,Y.
  const bed = terrainTile(p)
  world.addBody(bed)
  body.addEventListener('collide', (e) => {
    const speed = abs(e.contact.getImpactVelocityAlongNormal())
    if (speed > 0.7) {
      impact(s, e.body === drops.get(s)?.bed ? 'ground' : 'cargo', speed, s.mass, body.position)
      s.lastImpact = s.incidentTime
    }
  })
  drops.set(s, { world, body, bed })
}
export function ridgeStep(s, dt) {
  const run = drops.get(s)
  if (!run) return false
  const { world, body } = run,
    n = max(1, Math.ceil((body.velocity.length() * dt) / 0.048))
  const x = body.position.x - run.bed.position.x,
    z = body.position.z - run.bed.position.z
  if (x < 8 || x > 62 || z < 8 || z > 62) {
    world.removeBody(run.bed)
    run.bed = terrainTile(body.position)
    world.addBody(run.bed)
  }
  for (let i = 0; i < n; i++) world.step(dt / n)
  const q = body.quaternion,
    p = body.pointToWorldFrame(new Vec3(0, -0.49, 0))
  Object.assign(s.source, { x: p.x, y: p.y, z: p.z })
  s.moduleRotation = { x: q.x, y: q.y, z: q.z, w: q.w }
  Object.assign(s.drop, body.velocity)
  return true
}
