// Once a material collision ends an exercise, transfer the moving bodies to
// a single contact solver. The driving controller must no longer overwrite
// vehicle positions or keep a pallet attached to the moving fork frame.
import { Body, Box, GSSolver, Plane, Quaternion, Vec3, World } from 'cannon-es'
import { profiles } from './dynamics.js'
import { balanceProfiles, incident } from './balance.js'
import { impact, cue } from './impacts.js'

const { cos, sin, min, max, hypot, abs } = Math
const worlds = new WeakMap()
const up = new Vec3(0, 1, 0)
const vector = (x = 0, y = 0, z = 0) => new Vec3(x, y, z)
const clamp = (x, a, b) => max(a, min(b, x))
const rotation = (yaw, tilt = 0, roll = 0) => new Quaternion().setFromEuler(tilt, yaw, roll, 'YXZ')

// Cannon-es clamps the accumulated impulse, but creates a full weight
// friction limit for every point of a contact patch. Share the available
// impulse between contacts so four tyres do not behave as welded feet.
class ContactSolver extends GSSolver {
  solve(dt, world) {
    const pairs = new Map()
    const key = (a, b) => min(a.index, b.index) * world.bodies.length + max(a.index, b.index)
    for (const eq of world.frictionEquations) {
      const id = key(eq.bi, eq.bj)
      pairs.set(id, (pairs.get(id) || 0) + 0.5)
    }
    for (const eq of world.frictionEquations) {
      const n = pairs.get(key(eq.bi, eq.bj))
      const impulse = (eq.maxForce * dt) / n
      eq.minForce = -impulse
      eq.maxForce = impulse
    }
    for (const c of world.contacts) {
      const a = c.bi,
        b = c.bj
      const struck = a.mass && (!b.mass || a.mass < b.mass) ? a : b
      const speed = c.getImpactVelocityAlongNormal()
      const energy = struck.mass * speed * speed
      // Merge contacts on the same material, not an entire pile-up into one bang.
      if (speed > 0.74 && struck.kind && energy > (this.sounds[struck.kind]?.energy || 0)) {
        const floor = a === this.floor || b === this.floor
        const material =
          floor && struck.kind === 'chassis'
            ? struck.quaternion.vmult(up).y < 0.76
              ? 'rollover'
              : 'tyre'
            : struck.kind
        this.sounds[struck.kind] = {
          energy,
          kind: struck.kind,
          speed,
          mass: struck.mass,
          point: struck.position,
          material,
        }
      }
    }
    return super.solve(dt, world)
  }
}
function body(world, mass, origin, centre, q, velocity, kind) {
  const position = q.vmult(centre).vadd(vector(origin.x, origin.y || 0, origin.z))
  const b = new Body({
    mass,
    position,
    velocity,
    quaternion: q,
    linearDamping: 0.05,
    angularDamping: 0.19,
    sleepSpeedLimit: 0.094,
    sleepTimeLimit: 0.4,
  })
  b.datum = centre
  b.kind = kind
  world.addBody(b)
  return b
}
function box(b, x, y, z, w, h, d, q) {
  b.addShape(new Box(vector(w * 0.5, h * 0.5, d * 0.5)), vector(x, y, z).vsub(b.datum), q)
}
// A warehouse contains thousands of separate rack components. Make short
// groups, each with a conservative sphere. Add each static group once,
// before a moving body can reach it, including during a secondary bounce.
function rackCells(o, cells) {
  const bins = new Map()
  for (const m of o.members) {
    const y = (m.bottom + m.h) / 2
    const key = Math.floor(m.x / 3) + ',' + Math.floor(y / 3) + ',' + Math.floor(m.z / 3)
    let cell = bins.get(key)
    if (!cell) {
      cell = { x: m.x, y, z: m.z, radius: 0, members: [] }
      bins.set(key, cell)
      cells.push(cell)
    }
    cell.members.push(m)
    cell.radius = max(
      cell.radius,
      hypot(m.x - cell.x, y - cell.y, m.z - cell.z) + hypot(m.w, m.h - m.bottom, m.d) / 2,
    )
  }
}
function prepareRackContacts({ world, movers, cells }, dt) {
  if (!cells.length) return
  for (const mover of movers) {
    if (mover.sleepState === Body.SLEEPING) continue
    const p = mover.position
    const reach = mover.boundingRadius + 0.35 + dt * mover.velocity.length()
    for (let i = cells.length - 1; i >= 0; i--) {
      const c = cells[i]
      if ((p.x - c.x) ** 2 + (p.y - c.y) ** 2 + (p.z - c.z) ** 2 > (reach + c.radius) ** 2) continue
      const rack = body(world, 0, c, vector(), rotation(0), vector())
      for (const m of c.members)
        box(
          rack,
          m.x - c.x,
          (m.h + m.bottom) / 2 - c.y,
          m.z - c.z,
          m.w,
          m.h - m.bottom,
          m.d,
          rotation(m.yaw || 0),
        )
      cells[i] = cells[cells.length - 1]
      cells.pop()
    }
  }
}
function ground(world, s, cells) {
  const floor = new Body({ mass: 0 })
  world.solver.floor = floor
  floor.addShape(new Plane())
  floor.quaternion.setFromEuler(-Math.PI / 2, 0, 0)
  world.addBody(floor)
  for (const o of s.solids) {
    if (o.crossing || !o.w || !o.d) continue
    if (o.members) {
      rackCells(o, cells)
      continue
    }
    const bottom = o.bottom || 0,
      h = (o.h ?? 9) - bottom
    if (h <= 0) continue
    const item = body(world, 0, { ...o, y: bottom + h / 2 }, vector(), rotation(o.yaw || 0), vector())
    box(item, 0, 0, 0, o.w, h, o.d)
  }
  const { x, z } = s.world.bounds
  for (const side of [-1, 1]) {
    const fence = body(world, 0, { x: 0, z: 0 }, vector(), rotation(0), vector())
    box(fence, side * (x + 0.2), 2, 0, 0.4, 4, 2 * z)
    box(fence, 0, 2, side * (z + 0.2), 2 * x, 4, 0.4)
  }
}
function truck(world, s, other = false) {
  const m = other ? s.traffic.unit : s.m
  const a = other ? s.traffic : s
  const yaw = other ? -Math.PI / 2 : s.yaw,
    dir = yaw - (other ? 0 : s.crabAngle)
  const side = other ? 0 : s.lateralSpeed
  const v = vector(-sin(dir) * a.speed + cos(dir) * side, 0, -cos(dir) * a.speed - sin(dir) * side)
  const spec = balanceProfiles[m.id] || s.balance
  const kg = profiles[m.id].kg,
    lift = other ? 0.175 : s.height
  const centre = vector(0, spec.h + max(0, lift - 0.35) * 0.058, spec.z)
  const b = body(world, kg, a, centre, rotation(yaw), v, 'chassis')
  const w = m.width,
    d = m.length
  const roof = m.cab[1] + 0.47
  const steeringAxle = m.wheelbase * 0.5
  // Footprint is carried by the tyres, with a narrow pivoting rear axle.
  for (const j of [-1, 1]) {
    box(b, j * (spec.side - 0.062), 0.175, -steeringAxle, 0.128, 0.35, 0.35)
    box(b, j * spec.side * spec.rearRatio, 0.175, steeringAxle, 0.135, 0.35, 0.35)
  }
  box(b, 0, 0.57, 0, w, 0.86, d)
  if (m.variant !== 'jack') {
    box(b, 0, 1 + (roof - 1) / 2, 0, w * 0.92, roof - 1, d * 0.59)
    const top = max(roof, lift + 1.07)
    box(b, 0, top / 2 + 0.08, -d * 0.45, w * 0.84, top - 0.16, 0.16)
  }
  const joint = other ? 0 : s.joint || 0,
    tilt = other ? 0 : s.tilt
  const offset = other ? 0 : s.sideShift,
    depth = other ? m.heel : s.depth
  const local = (x, y, z, w, h, d) =>
    box(
      b,
      cos(joint) * x + sin(joint) * z,
      y,
      cos(joint) * z - sin(joint) * x,
      w,
      h,
      d,
      rotation(joint, tilt),
    )
  const forkY = other ? 0.175 : s.fork.y
  for (const j of [-1, 1])
    local(
      offset + j * (other ? 0.281 : s.forkSpacing * 0.5),
      forkY - 0.023,
      -depth - 0.57 * cos(tilt),
      0.109,
      0.046,
      1.138,
    )
  if (m.variant !== 'jack')
    local(offset, lift + 0.55, -depth + 0.068, other ? 0.91 : s.physical.mast || w * 0.84, 1.1, 0.13)
  b.angularVelocity.y = other ? 0 : s.turn
  // An empty tine and the open volume above the cab have very little
  // inertia. Use mass radii for the counterweight and mast, not the AABB.
  const roll = w * 0.34,
    pitch = d * 0.31,
    mast = 0.06 * lift * lift
  b.inertia.set(
    kg * (pitch * pitch + 0.13 + mast),
    kg * (pitch * pitch + roll * roll),
    kg * (roll * roll + 0.14 + mast),
  )
  b.invInertia.set(1 / b.inertia.x, 1 / b.inertia.y, 1 / b.inertia.z)
  b.updateInertiaWorld(true)
  return b
}
export const cartons = []
for (const x of [-0.285, 0.285])
  for (const z of [-0.285, 0.285]) for (const y of [0.381, 0.813]) cartons.push({ x, y, z })

function freight(world, s, carrier, broken) {
  const q = rotation(s.source.yaw || 0, s.loaded ? s.tilt : s.boxPitch, s.loaded ? s.loadLean : s.boxRoll)
  const v = s.loaded ? carrier.velocity.clone() : vector(s.freeVx, 0, s.freeVz)
  if (s.loaded) v.y = s.liftV
  const kg = s.mass
  const centre = vector(0, broken ? 0.079 : 0.55, 0)
  const skid = body(world, broken ? min(42, kg * 0.16) : kg, s.source, centre, q, v, 'pallet')
  for (const x of [-0.516, 0, 0.516]) box(skid, x, 0.065, 0, 0.132, 0.13, 1.17)
  box(skid, 0, 0.148, 0, 1.2, 0.035, 1.17)
  const parcels = []
  if (!broken) box(skid, 0, 0.603, 0, 1.14, 0.87, 1.14)
  else
    for (const item of cartons) {
      const rel = q.vmult(vector(item.x, item.y, item.z))
      const b = body(world, (kg - skid.mass) / 8, rel.vadd(s.source), vector(), q, v, 'carton')
      box(b, 0, 0, 0, 0.561, 0.425, 0.561)
      parcels.push(b)
    }
  return { skid, parcels }
}
function read(b) {
  const v = b.position.vsub(b.quaternion.vmult(b.datum))
  return { x: v.x, y: v.y, z: v.z, q: { ...b.quaternion } }
}
function snapshot(s, state, dt) {
  const { driver, other, skid, parcels } = state
  // Plain poses are immutable for the motion-review buffer. Never retain
  // a full physics world per frame.
  const pose = (s.crash = {
    driver: read(driver),
    other: other && read(other),
    skid: read(skid),
    parcels: parcels.map(read),
  })
  s.x = pose.driver.x
  s.z = pose.driver.z
  s.travel += dt * (-sin(s.yaw) * driver.velocity.x - cos(s.yaw) * driver.velocity.z)
  Object.assign(s.source, { x: pose.skid.x, y: pose.skid.y, z: pose.skid.z })
  if (other) {
    const t = s.traffic
    t.x = pose.other.x
    t.z = pose.other.z
    t.roll = Math.acos(clamp(other.quaternion.vmult(up).y, -1, 1))
    t.speed = hypot(other.velocity.x, other.velocity.z)
    t.travel += dt * other.velocity.x
    if (t.roll > 1.1 && !state.rolled) {
      state.rolled = true
      s.event.title = 'Crossing truck overturned'
      s.event.reason = 'The impact rolled the crossing forklift beyond its wheel support.'
    }
  }
}
// Only pass the impulse to rigid bodies once. Subsequent contacts with
// the floor, cab, racks, forks and individual cartons belong to Cannon.
export function beginCrash(s, { crossing = false, broken = false, speed, contact, point, reason }) {
  if (s.helper || !s.m.heel || s.event) return
  const world = new World({ gravity: vector(0, -9.81, 0), solver: new ContactSolver(), allowSleep: true })
  world.solver.iterations = 18
  Object.assign(world.defaultContactMaterial, {
    friction: 0.54 * (1 - 0.37 * s.wetness),
    restitution: 0.055,
    contactEquationStiffness: 1.6e8,
    contactEquationRelaxation: 3,
  })
  const cells = []
  ground(world, s, cells)
  const driver = truck(world, s)
  const nearby = s.traffic?.unit && (crossing || hypot(s.traffic.x - s.x, s.traffic.z - s.z) < 7)
  const other = nearby ? truck(world, s, true) : null
  const { skid, parcels } = freight(world, s, driver, broken)
  const state = {
    world,
    driver,
    other,
    skid,
    parcels,
    rolled: false,
    cells,
    movers: world.bodies.filter((b) => b.mass),
  }
  worlds.set(s, state)
  // Use the contact manifold found at the end of the driving step. At
  // handoff the drive solver has rewound the truck to the last clear pose.
  if (crossing && other && contact) {
    const { nx, nz } = contact
    const n = vector(nx, 0, nz)
    const arm = point.vsub(other.position)
    const src = point.vsub(driver.position)
    const compliance = (b, r) => {
      const axis = r.cross(n)
      return b.invMass + axis.dot(b.invInertiaWorld.vmult(axis))
    }
    const impulse = (speed * 1.025) / (compliance(other, arm) + compliance(driver, src))
    driver.applyImpulse(n.scale(impulse), src)
    other.applyImpulse(n.scale(-impulse), arm)
  }
  incident(s, crossing ? 'Forklift collision' : 'Load restraints failed', reason)
  if (broken) {
    s.breakage = 1
    cue(s, 'restraint', speed, s.mass, s.source)
  }
  s.loaded = false
  s.fill = s.pump = s.lateralSpeed = 0
  if (other) s.traffic.active = false
  snapshot(s, state, 0)
  if (broken && crossing) impact(s, 'pallet', speed, s.mass)
}
export function crashStep(s, dt) {
  const state = worlds.get(s)
  if (!state) return false
  const { world } = state
  s.clock += dt
  s.incidentTime += dt
  s.impact = max(0, s.impact - dt * 2.6)
  world.solver.sounds = {}
  // Short substeps for the thin blades and the deck below an open pallet.
  prepareRackContacts(state, dt)
  world.step(dt / 2)
  world.step(dt / 2)
  let skidSpeed = 0
  for (const b of [state.driver, state.other, state.skid]) {
    if (!b || (b !== state.skid && b.quaternion.vmult(up).y > 0.76)) continue
    if (world.contacts.some((c) => c.bi === b || c.bj === b))
      skidSpeed = max(skidSpeed, hypot(b.velocity.x, b.velocity.z))
  }
  s.scrapeSpeed = skidSpeed
  for (const sound of Object.values(world.solver.sounds)) {
    if (s.incidentTime <= 0.09 && sound.kind !== 'carton') continue
    impact(s, sound.kind, sound.speed, sound.mass, sound.point, sound.material)
  }
  snapshot(s, state, dt)
  if (s.incidentTime - (state.poseTime || 0) > 0.125) {
    const bodies = world.bodies.filter((b) => b.mass)
    state.poseTime = s.incidentTime
    const poses = bodies.map((b) => [b.position.clone(), b.quaternion.clone()])
    // A wedged skid can have small alternating solver velocities at rest.
    // Require actual translation or rotation across several substeps.
    state.displaced =
      !state.poses ||
      poses.some(([p, q], i) => {
        const [prev, rot] = state.poses[i]
        const dot = abs(q.w * rot.w + q.x * rot.x + q.y * rot.y + q.z * rot.z)
        return p.distanceSquared(prev) > 0.012 ** 2 || dot < 0.99991
      })
    state.poses = poses
  }
  const active =
    state.displaced &&
    world.bodies.some(
      (b) =>
        b.mass &&
        b.sleepState !== Body.SLEEPING &&
        (b.velocity.lengthSquared() > 0.021 || b.angularVelocity.lengthSquared() > 0.04),
    )
  s.stillTime = active ? 0 : s.stillTime + dt
  if ((s.incidentTime > 3.5 && s.stillTime > 1.65) || s.incidentTime > 13) s.done = true
  return true
}

export function strikeTraffic(s, h, speed, lever) {
  const nx = h.nx,
    nz = h.nz
  const ty = h.part === 'Carried pallet' ? s.source.y + 0.56 : (h.p?.y ?? 0.48)
  const x = s.x - nz * lever,
    z = s.z + nx * lever
  const reach =
    (h.object.x - x) * nx + (h.object.z - z) * nz + 0.5 * (abs(nx) * h.object.w + abs(nz) * h.object.d)
  const point = vector(x + reach * nx, clamp(ty, h.object.bottom + 0.01, h.object.h - 0.01), z + reach * nz)
  const broken = s.loaded && speed > (h.part === 'Carried pallet' ? 2.32 : 2.86)
  beginCrash(s, {
    speed,
    crossing: true,
    broken,
    point,
    contact: h,
    reason: broken
      ? 'The cross-aisle impact broke the load restraints and scattered the cartons.'
      : 'The two trucks made contact in the crossing. Check travel speed and sight lines.',
  })
}
