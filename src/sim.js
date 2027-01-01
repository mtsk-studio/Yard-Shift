import { cue } from './impacts.js'
import { rackCount, rackDrills, rackPractice, deckPoint, inBay } from './racking.js'
import { crashStep } from './impact-world.js'
import { installationList, initInstallation, tickInstallation } from './installation.js'
import { attachment } from './heavy-kinematics.js'
import { excavate, soilStep, bedHeight } from './soil.js'
import { jobStart, shiftCount, shiftList, initJob, updateJob, advanceJob, cleared } from './jobs.js'
import {
  activities,
  siteFor,
  locations,
  prepareSite,
  siteObstacles,
  specialMotion,
  supportMonitor,
} from './worksites.js'
import { initAccess, operateAccess, accessPose } from './access.js'
import { skidFloor, cableContact } from './alpine-ground.js'
import { padFit, padLanded, railHeight } from './ridge-pad.js'
import { prepareIncidents, racksStep, pressRack, freePallet, fallStep, freeCrane } from './consequences.js'
import { behaviour, slewingMass, movingResistance, loadMotion, platformForces } from './response.js'
import { fly } from './lift-motion.js'
import { remember } from './review.js'
import { assess, setupBalance, aftermath, incident, craneRating, fixed } from './balance.js'
import {
  prepareContact,
  fltContact,
  testShape,
  plantContact,
  driveImpact,
  boomContact,
  liftingContact,
  recordHit,
} from './contact.js'
import { initMix, updateMix } from './mix.js'
import { prepareConditions, outside, junction, driveForces, response } from './conditions.js'
import { profiles, valve, suspended } from './dynamics.js'
import { pedestrian } from './crossing.js'
import { tip, toolTip } from './heavy.js'

import { pads, padStroke, mechanical, roadGrip } from './mechanics.js'
export const rad = Math.PI / 180
export const clamp = (v, l, h) => Math.min(h, Math.max(l, v))
const approach = (v, t, d) => v + clamp(t - v, -d, d)
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const { sin, cos, abs, min, max } = Math
const vec = ([x, y, z]) => ({ x, y, z })
export function local(s, off, fwd, y = 0) {
  return { x: s.x + cos(s.yaw) * off - sin(s.yaw) * fwd, y, z: s.z - sin(s.yaw) * off - cos(s.yaw) * fwd }
}
function relative(s, p) {
  const x = p.x - s.x,
    z = p.z - s.z
  return [x * cos(s.yaw) - z * sin(s.yaw), -x * sin(s.yaw) - z * cos(s.yaw)]
}
// Separating-axis test in the two local bases. Angles are Three.js Y yaw.
function overlaps(a, w, d, b) {
  const [x, z] = relative(a, b),
    c = abs(cos(a.yaw - (b.yaw || 0))),
    s = abs(sin(a.yaw - (b.yaw || 0)))
  if (2 * abs(x) >= w + c * b.w + s * b.d || 2 * abs(z) >= d + s * b.w + c * b.d) return false
  const [u, v] = relative({ x: b.x, z: b.z, yaw: b.yaw || 0 }, a)
  return 2 * abs(u) < b.w + c * w + s * d && 2 * abs(v) < b.d + s * w + c * d
}
export const family = (m) => (m.heel ? 'lift' : m.pivot ? 'crane' : 'plant')
export const title = (m) =>
  ({
    lift: 'Pallet transfer',
    crane: 'Precision lift',
    loader: 'Load & carry',
    mixer: 'Concrete delivery',
    tipper: 'Aggregate delivery',
    roller: 'Soil compaction',
    excavator: 'Excavate & place',
    dozer: 'Blade grading',
  })[family(m) === 'plant' ? m.kind : family(m)]
export function drills(m) {
  if (m.project) return installationList(m)
  return [...activities(m, baseDrills(m)), ...shiftList(m), ...(rackCount(m) ? rackDrills : [])]
}
function baseDrills(m) {
  if (m.kind === 'mixer')
    return [
      ['Concrete delivery', 'Reverse into the bay, deploy the chute and reverse the drum to fill the form.'],
      ['Side pour', 'Use the chute swivel to fill the offset form.'],
      ['Work zone pour', 'Wait for the worker to clear, then pour on the opposite side.'],
      ['Haul road crossing', 'Yield to cross traffic before delivering a full batch.'],
    ]
  if (m.heel)
    return [
      ['Pallet transfer', 'Pick up a pallet and deliver it straight ahead.'],
      ['Offset delivery', 'Steer into the next lane with a heavier pallet.'],
      ['Precision placement', 'Wait for a pedestrian, then carry a heavy pallet to a tight bay.'],
      ['Rack placement', 'Lift a pallet onto a raised shelf, then lower the forks and reverse clear.'],
      [
        'Shared aisle',
        'Lift the pallet. Stop at the signal, sound the horn and wait for cross traffic before delivery.',
      ],
    ]
  if (m.pivot)
    return [
      ['Precision lift', 'Connect the hook and transfer the load to the marked pad.'],
      ['Variable radius', 'Change working radius while controlling sway.'],
      ['Heavy placement', 'Let a worker clear the landing zone, then place a heavier load.'],
      ['Crosswind landing', 'Lift clear of the elevated deck and compensate for gusts before setting down.'],
    ]
  return [
    [title(m), 'Complete a straight approach and operate the attachment.'],
    ['Offset approach', 'Work across a wider, offset route.'],
    ['Precision run', 'Wait for a clear route, then complete a tighter placement.'],
    m.kind === 'excavator'
      ? ['Hopper loading', 'Slew to the receiving hopper and tip the bucket above the rim.']
      : [
          'Haul road crossing',
          'Stop behind the white line, sound the horn and yield to a working vehicle before crossing.',
        ],
  ]
}
export const craneHeight = 1.9
export class Session {
  constructor(m, world, level = 0, settings = null, helper = true) {
    this.helper = helper
    this.m = m
    this.profile = profiles[m.id]
    this.physical = mechanical[m.id]
    if (pads(m)) this.jack = this.jackTarget = 1
    this.wasJ = false
    this.slack = this.altitudeRate = 0
    this.brakePressure = this.crabAngle = this.longSpeed = this.sideSpeed = this.sideAccel = 0
    this.stick =
      this.stickV =
      this.turn =
      this.acceleration =
      this.throttle =
      this.tension =
      this.vy =
      this.pump =
        0
    this.liftV = this.tiltV = this.curlV = this.shiftV = this.spacingV = this.reachV = 0
    this.sideShift = this.loadRatio = this.fill = this.vibration = 0
    this.forkSpacing = 0.562
    this.lights = this.parked = this.highAmplitude = false
    this.loadBias = this.loadAngle = 0
    this.unloading = false
    this.spilled = this.surge = this.spill = 0
    this.platformAx =
      this.platformAy =
      this.platformAz =
      this.platformVx =
      this.platformVy =
      this.platformVz =
        0
    this.effort = 0
    this.world = world
    this.level = level
    this.place = siteFor(m, level)
    const rackIndex = rackCount(m) ? level - jobStart(m) - shiftCount(m) : -1
    this.extended = level >= jobStart(m) && rackIndex < 0
    if (this.extended) level = 0
    if (level >= (m.heel ? 5 : 4) || (m.variant === 'jack' && level === 3)) level = 0
    this.mode = family(m)
    prepareConditions(this)
    this.mass = Math.round((m.capacity * [0.3, 0.5, 0.7, 0.45, 0.48][level]) / 10) * 10
    this.title = drills(m)[this.level][0]
    this.time = this.clock = this.speed = this.steer = this.travel = this.yaw = this.x = 0
    this.height = 0.09
    this.tilt = this.reach = this.lift = this.curl = this.slew = this.slide = this.boom = this.extension = 0
    this.slideV = this.extV = this.slewV = this.boomV = this.lineV = 0
    this.phase = 0
    this.loaded = false
    this.done = this.started = this.vibrate = false
    this.issues = []
    this.alert = ''
    this.alertEnd = 0
    this.near = false
    this.aim = 0
    this.passes = 0
    this.lineCount = 0
    const offset = [0, 2.8, -2.5, 0, 0][level]
    this.z = m.heel ? (this.special ? 10.6 : 7) : this.traffic?.before ? 13 : 10
    this.source = { x: 0, y: 0, z: this.special && m.heel ? 3.6 : 0, yaw: 0 }
    this.goal = { x: offset, z: -10, y: 0 }
    this.radius = level === 2 ? 0.58 : 0.9
    if (m.project) {
      initInstallation(this, settings)
      return
    }
    this.shelf = m.heel && level === 3 ? 1.05 : 0
    if (this.shelf) {
      this.goal.y = this.shelf
      this.radius = 0.15
    }
    if (m.heel) {
      this.steps = ['Approach the pallet', 'Lift the pallet', 'Deliver to bay B', 'Withdraw the forks']
      if (this.shelf) this.steps[2] = 'Place on shelf B'
      this.updateFork()
    } else if (m.pivot) {
      this.z = 0
      this.boom = m.kind === 'boom' ? 42 * rad : 0
      this.extension = m.minExt + (m.maxExt - m.minExt) * 0.42
      if (m.kind === 'gantry') this.slide = -3.8
      this.head = vec(tip(m, this))
      this.rope = this.head.y - craneHeight - 1.65
      this.hook = { ...this.head, y: craneHeight + 1.65 }
      this.vx = this.vz = this.swing = 0
      this.source = { ...this.head, y: 0 }
      // The carrier stays fixed even as the load swings or moves inboard.
      this.radiusStop =
        m.id === 'kestrel'
          ? 2.85
          : m.rig === 'float'
            ? 8.65
            : Math.min(Math.hypot(this.head.x, this.head.z) - 0.55, m.length * 0.5 + 1.05)
      const target = { ...this, slew: [-48, 63, -77, -59][level] * rad, slide: 4 }
      if (level && level !== 3) {
        if (m.kind === 'boom') target.boom = level === 1 ? 31 * rad : 49 * rad
        else target.extension += level === 1 ? 3 : -2
      }
      this.goal = { ...vec(tip(m, target)), y: this.deck }
      this.radius = level === 2 ? 0.62 : this.deck ? 0.78 : 1.12
      this.steps = [
        'Lower & connect the hook',
        'Hoist the load clear',
        m.kind === 'gantry' ? 'Move to the landing pad' : 'Slew to the landing pad',
        this.deck ? 'Land on the raised deck' : 'Land & release',
      ]
    } else {
      this.radius = level === 2 ? 1.35 : 2.25
      this.updateTool()
      if (m.access) {
      } else if (m.kind === 'mixer') initMix(this)
      else if (m.kind === 'tipper') {
        this.loaded = true
        this.fill = 1
        this.goal.z = -6
        this.steps = ['Position the rear over the pad', 'Stop & tip the load', 'Lower the empty body']
      } else if (m.kind === 'roller' || m.kind === 'dozer') {
        this.goal.z = -12
        this.source.x = offset
        this.radius = level === 2 ? 0.85 : 1.6
        this.steps = [
          'Line up with the strip',
          m.kind === 'roller' ? 'Compact the full strip' : 'Grade the full strip',
          m.kind === 'roller' ? 'Stop & switch vibration off' : 'Stop & raise the blade',
        ]
        this.lift = m.kind === 'dozer' ? 0.45 : 0
      } else {
        this.steps = ['Collect the aggregate', 'Raise the bucket', 'Move to the marked pad', 'Tip the bucket']
        if (m.kind === 'excavator') {
          this.z = 4.6
          this.curl = 0.45 / 2.16
          this.updateTool()
          this.curl = 0.4
          this.lift = 0.48
          this.source = { ...this.tool, y: 0 }
          const dest = toolTip(m, { ...this, lift: 0.7, curl: 0.8, slew: [-1.35, 1.6, -2.2, -1.61][level] })
          this.goal = local(this, dest[0], -dest[2])
          if (this.hopper) {
            this.goal.y = 0.77
            this.radius = 1.34
            this.steps[2] = 'Slew to the hopper'
            this.steps[3] = 'Tip above the hopper'
          }
        }
      }
    }
    if (!m.heel && !m.pivot) this.updateTool()
    prepareSite(this)
    if (this.extended) initJob(this, this.level - jobStart(m))
    if (rackIndex >= 0) rackPractice(this, rackIndex)
    setupBalance(this, settings)
    prepareContact(this)
    siteObstacles(this)
    prepareIncidents(this)
    outside(this, 0)
    pedestrian(this, 0, {})
  }
  get zone() {
    if (this.project) return this.project.wind ? 'North ridge · Wind farm' : 'Crown Square · High-rise'
    if (this.clay?.sand) return 'Sand works · Drainage cut'
    return (
      locations[this.place] ||
      (this.m.heel ? 'Warehouse 01' : this.m.pivot ? 'Lifting yard' : 'Construction site')
    )
  }
  get target() {
    if (this.project) return this.project.aim
    if (this.clay && !this.phase) return this.source
    if (this.m.access) return this.phase ? this.goal : this.source
    return this.m.kind === 'mixer' || this.m.kind === 'tipper' || this.phase >= 2 || this.loaded
      ? this.goal
      : this.source
  }
  get origin() {
    return this.m.pivot ? this.hook : this.m.heel ? this.fork : this.tool
  }
  get routeReady() {
    return cleared(this)
  }
  get distance() {
    if (this.m.access) {
      if (!this.phase) return dist(this, this.source)
      return Math.hypot(dist(this.tool, this.goal), this.tool.y - this.goal.y)
    }
    return dist(this.origin, this.target)
  }
  get msg() {
    return this.time < this.alertEnd ? this.alert : ''
  }
  warn(text, incident = false) {
    this.alert = text
    this.alertEnd = this.time + 1.8
    if (
      incident &&
      (!this.issues.length ||
        (this.issues.at(-1).text !== text && this.clock - this.issues.at(-1).at > 0.2) ||
        this.clock - this.issues.at(-1).at > 4)
    )
      this.issues.push({ text, at: this.clock })
  }
  finish() {
    if (this.job) {
      if (!cleared(this) || (this.m.kind === 'mixer' && this.poured < (0.92 * this.mass) / 2400)) {
        incident(
          this,
          'Incomplete delivery',
          'The load was discharged before the route or pour was complete.',
        )
        return
      }
      if (!advanceJob(this)) return
    }
    this.complete()
  }
  complete() {
    this.done = true
    this.speed = 0
    this.phase = this.steps.length
  }
  updateFork() {
    this.depth = this.m.heel + this.reach - (this.height - 0.32) * sin(this.tilt)
    const frame = { x: this.x, z: this.z, yaw: this.yaw + (this.joint || 0) }
    this.fork = local(
      frame,
      this.sideShift,
      this.depth + 0.6 * cos(this.tilt),
      0.32 + (this.height - 0.32) * cos(this.tilt) + 0.6 * sin(this.tilt),
    )
    this.fork.yaw = frame.yaw
    if (this.loaded)
      this.source = {
        ...local(
          frame,
          this.sideShift + this.loadBias + this.palletSide,
          this.depth + 0.6 * cos(this.tilt) + this.insertionError + this.palletSlide,
          max(
            0.585 * abs(sin(this.tilt)),
            this.fork.y - 0.13 + (this.insertionError + this.palletSlide) * sin(this.tilt),
          ),
        ),
        yaw: frame.yaw + this.loadAngle,
      }
    const [x, d] = relative(frame, this.source)
    // Test both tine centres swept through the pallet channels.
    const error =
      abs(x - this.sideShift) +
      0.5 * abs(this.forkSpacing - 0.54) +
      0.52 * abs(sin(frame.yaw - this.source.yaw))
    this.aligned =
      this.m.id === 'titan' ? abs(x) < 0.19 && abs(sin(frame.yaw - this.source.yaw)) < 0.21 : error < 0.126
    this.inPallet = this.aligned && abs(d - this.depth - 0.6) < 0.21
    if (this.bay && this.loaded) {
      this.near = inBay(this, this.source)
      return
    }
    this.near =
      (!this.loaded || cleared(this)) &&
      (this.loaded ? dist(this.source, this.goal) : this.distance) < this.radius
  }
  updateTool() {
    const [x, y, z] = toolTip(this.m, this)
    this.tool = local(this, x, -z, y)
  }
  tick(dt, k) {
    if (this.done) return
    this.time += dt
    if (this.project) {
      outside(this, dt)
      tickInstallation(this, dt, k)
      return
    }
    if (this.crash && crashStep(this, dt)) {
      remember(this)
      return
    }
    racksStep(this, dt)
    fallStep(this, dt)
    if (this.event) {
      aftermath(this, dt)
      if (this.clay) excavate(this, dt)
      remember(this)
      return
    }
    const axis = (a, b) => (k[a] || 0) - (k[b] || 0)
    if (!this.started && (this.hornTime > 0 || Object.values(k).some(Boolean))) this.started = true
    if (this.started) this.clock += dt
    outside(this, dt)
    junction(this, dt, k)
    pedestrian(this, dt, k)
    if (!this.helper) this.hold = false
    if (this.hold) {
      k = this.m.heel
        ? { Space: 1, ShiftLeft: k.ShiftLeft, KeyE: k.KeyE, KeyQ: k.KeyQ }
        : { Space: 1, ShiftLeft: k.ShiftLeft }
    }
    const slow = k.ShiftLeft ? 0.32 : 1
    this.precise = !!k.ShiftLeft
    this.braking = !!k.Space || this.parked
    this.throttle = this.braking ? 0 : axis('KeyW', 'KeyS')
    this.pump =
      abs(axis('KeyE', 'KeyQ')) +
      (!this.m.heel || this.m.maxReach ? abs(axis('KeyR', 'KeyF')) : 0) +
      abs(axis('KeyX', 'KeyZ')) +
      (this.m.id === 'titan' ? 0 : abs(axis('KeyI', 'KeyU')) + abs(axis('KeyO', 'KeyY')))
    if (this.m.pivot) this.pump += abs(axis('KeyA', 'KeyD')) + abs(axis('KeyW', 'KeyS'))
    this.flow = slow / max(1, this.pump ** 0.72)
    const carried = this.loaded,
      support = this.m.access ? this.leg : this.jack
    if (this.m.pivot) this.crane(dt, axis, slow, k)
    else {
      this.drive(dt, axis, slow, k)
      if (this.crash) return
      if (this.m.heel) this.forks(dt, axis, slow)
      else if (this.m.access) {
        operateAccess(this, dt, axis, k)
        platformForces(this, dt)
      } else if (this.m.kind === 'mixer') updateMix(this, dt, axis, k)
      else {
        this.plant(dt, axis, slow, k)
        if (!this.clay && ['loader', 'tipper'].includes(this.m.kind)) {
          if (this.spill <= 0.04) loadMotion(this, dt)
          if (this.spilled > 0.25 && !this.event)
            incident(
              this,
              'Material spill',
              'Acceleration displaced material over the edge of the body or bucket.',
            )
        }
      }
    }
    if (this.crash) return
    if (!this.event && carried !== this.loaded) {
      if (this.m.heel)
        cue(this, this.loaded ? 'fork' : 'setDown', max(0.12, abs(this.liftV)), this.mass, this.source)
      else if (this.m.pivot) cue(this, this.loaded ? 'rig' : 'unrig', 0.52, min(this.mass, 900), this.hook)
    }
    const leg = this.m.access ? this.leg : this.jack
    if (support !== leg && (leg === 1 || leg === 0)) cue(this, 'foot', 0.52, this.profile.kg * 0.13)
    if (this.job) updateJob(this, dt, k)
    this.wasF = !!k.KeyF
    response(this, dt)
    if (!this.done) {
      assess(this, dt)
      supportMonitor(this, dt)
    }
    remember(this)
  }
  blocked() {
    const m = this.m,
      { bounds: b, obstacles } = this.world
    const d = m.length,
      w = m.width
    // Bumper and carrier overhangs beyond the wheel frame.
    const nose = { granite: 0.119, quarry: 0.092, selfmast: 0.024, deck: 0.012 }[m.id] || 0
    this.contact = null
    const check = (p, w, d) => testShape(this, p, w, d)
    if (check(this, w, d) || (nose && check(local(this, 0, nose * 0.5), w, d + nose)))
      return (this.contact.object.tag || 'Obstacle') + ' · Check clearance'
    if (m.drive === 'articulated') {
      const front = local(this, -sin(this.steer * 0.76) * d * 0.26, cos(this.steer * 0.76) * d * 0.26)
      if (testShape(this, front, w * 0.98, d * 0.49, this.yaw + this.steer * 0.76))
        return 'Articulation · Check front clearance'
    }
    if (
      this.hopper &&
      this.tool.y < 0.823 &&
      abs(this.tool.x - this.goal.x) < 2.1 &&
      abs(this.tool.z - this.goal.z) < 2.1
    )
      return 'Hopper lip · Raise the bucket'
    if (m.heel) {
      if (this.shelf && this.helper) {
        const q = deckPoint(this, this.fork)
        if (q.z < 1.385 && q.z > -1.35 && abs(q.x) < (this.bay ? 1.45 : 2.02)) {
          if (abs(q.x) > (this.bay ? 0.25 : 0.53) || q.z < -0.085) return 'Shelf · Check alignment'
          if (this.loaded && this.height < this.shelf + 0.132) return 'Shelf · Raise the load first'
          if (!this.loaded && this.phase !== 3 && this.height < this.shelf + 0.059)
            return 'Shelf · Check fork height'
        }
      }
      if (this.loaded && testShape(this, this.source, 1.2, 1.17, this.source.yaw, this.source.y, 1.06)) {
        this.contact.part = 'Carried pallet'
        return 'Pallet · Check clearance'
      }
      if (fltContact(this)) return this.contact.part + ' · Check clearance'
      if (!this.loaded && this.helper) {
        const [x, z] = relative({ x: this.x, z: this.z, yaw: this.yaw + (this.joint || 0) }, this.source),
          gap = z - this.depth - 0.6
        if (
          z > 0 &&
          this.aligned &&
          gap >= -0.04 &&
          ((this.fork.y < 0.141 && abs(this.tilt) < 0.06) || this.fork.y > 1.28 || this.phase === 3)
        )
          return ''
        const a = { ...this.source, w: 1.15, d: 1.12 }
        if (overlaps(this, w, d, a) || (this.height < 1.25 && overlaps(this.fork, 0.7, 1.1, a)))
          return this.aligned && gap < 0 ? 'Pallet seated · Stop & lift' : 'Pallet · Align low and level'
      }
    } else if (this.tool && plantContact(this)) return 'Tool · Check clearance'
    return ''
  }
  drive(dt, axis, slow, k) {
    const m = this.m,
      steer = axis('KeyA', 'KeyD'),
      gas = axis('KeyW', 'KeyS')
    const p = this.profile,
      heavy = this.loaded ? (this.mass / m.capacity) * this.fill : 0,
      vmax = m.speed * (1 - 0.23 * heavy)
    const prev = { x: this.x, z: this.z, yaw: this.yaw, steer: this.steer, joint: this.joint }
    const sk = m.drive === 'skid'
    this.crab = m.variant === 'crab' && k.KeyJ ? 1 : 0
    this.crabAngle = approach(this.crabAngle, (this.crab * Math.PI) / 2, dt * 1.89)
    this.steer = approach(
      this.steer,
      (this.crabAngle > 0.01 ? 0 : steer) * m.steerMax * rad,
      p.steering * (steer ? 1 : m.drive === 'articulated' ? 0.85 : 1.45) * dt * (0.52 + 0.48 * slow),
    )
    this.joint = m.variant === 'artic' ? this.steer * 0.76 : 0
    // Guided operation slows a turn in advance. In free operation steering
    // alone cannot apply the service brakes. Tyre scrub dissipates speed.
    let cap = (vmax * slow) / (1 + abs(this.steer) * (this.helper ? 0.8 : 0))
    if (m.heel) {
      if (this.helper && !this.lab && (this.height > 0.55 || this.reach > 0.12)) {
        cap = min(cap, 0.38)
        if (gas && !(this.shelf && this.distance < 2.5)) this.warn('Creep only · Lower and retract forks')
      }
      if (this.helper && !this.lab && this.height > 1.5 && gas) {
        cap = 0
        this.warn('Travel locked · Lower forks', true)
      }
      const gap =
        relative({ x: this.x, z: this.z, yaw: this.yaw + (this.joint || 0) }, this.source)[1] -
        this.depth -
        0.6
      if (this.helper && !this.loaded && gas > 0 && this.aligned && gap > -0.1 && gap < 2.5)
        cap = min(cap, max(0.26, gap * 1.18))
      if (this.helper && this.loaded && this.distance < 2.7) cap = min(cap, max(0.36, this.distance * 1.26))
      if (
        this.helper &&
        this.shelf &&
        this.loaded &&
        this.distance < 3.5 &&
        this.height < this.shelf + 0.14 &&
        gas > 0
      )
        cap = min(cap, max(0.16, (this.distance - 1.31) * 1.5))
    } else if (this.helper && m.kind === 'mixer' && this.lift > 0.015) {
      cap = 0
      if (gas) this.warn('Travel locked · Stow chute', true)
    } else if (this.helper && m.kind === 'tipper' && this.lift > 0.03) {
      cap = 0
      if (gas) this.warn('Travel locked · Lower body', true)
    } else if (this.helper && !this.lab && this.lift > 0.5) cap = min(cap, 0.68)
    if (this.helper && m.kind === 'mixer' && gas < 0) {
      const gap = this.job?.alignment
        ? dist(this, this.job.alignment)
        : Math.hypot(this.z - 6.21 - this.goal.z, this.x)
      if ((this.job || this.z > this.goal.z + 5.94) && gap < 4) cap = min(cap, max(0.23, gap * 1.29))
    }
    if (m.access) {
      if (this.leg > 0.01 || (this.helper && this.lift > 0.02 && (m.legs || m.style === 'push'))) cap = 0
      else if (this.lift > 0.04 && this.helper) cap = min(cap, 0.35)
      if (this.helper && this.z > 1.8 && gas > 0 && this.z < 4.8 && abs(this.x - this.source.x) < 1.6)
        cap = min(cap, max(0.08, (this.z - 1.8) * 0.98))
    }
    if (this.helper && m.kind === 'loader' && !this.loaded && this.distance < 3.7)
      cap = min(cap, max(0.31, (this.distance - 0.93) * 1.13))
    if ((m.kind === 'roller' || m.kind === 'dozer') && k.ShiftLeft) cap = min(cap, 1.18)
    const joint = m.drive === 'articulated' || m.variant === 'artic'
    const curvature = joint
      ? (2 * Math.tan(this.steer * (m.kind === 'roller' ? 0.39 : 0.38))) / m.wheelbase
      : Math.tan(this.steer) / m.wheelbase
    const lateral =
      p.lateral /
      (1 + heavy * (0.62 + (m.heel ? this.height * 0.38 + abs(this.sideShift) * 1.6 : this.lift * 0.72)))
    if (!sk && abs(curvature) > 0.0001) {
      const turnCap = Math.sqrt(lateral / abs(curvature))
      if (abs(this.speed) > turnCap + 0.37) this.warn('Tight turn · Reduce speed', true)
      if (this.helper && !this.lab) cap = min(cap, turnCap)
    }
    if (this.parked && gas) this.warn('Parking brake set')
    const traction =
      m.kind === 'dozer' && this.lift < 0.16
        ? max(0.14, 0.69 - 0.19 * this.curl - 0.31 * this.displaced * max(0, this.mass / m.capacity - 0.71))
        : m.kind === 'roller' && this.vibrate
          ? max(0.33, 0.82 - 0.21 * max(0, this.mass / m.capacity - 0.91))
          : 1
    const target = gas * cap * (gas < 0 ? p.reverse : 1) * traction
    const prior = this.speed,
      slowing = gas * prior < 0 || abs(target) < abs(prior)
    const inertia = 1 + this.payload / p.kg
    const effort = clamp(abs(target - prior) / 0.69, 0, 1)
    this.effort = approach(this.effort, gas && !slowing && !this.braking ? max(0.2, effort) : 0, dt * 3.4)
    // The blade limits working speed. At low speed the tracks can still develop
    // drawbar pull against wet rolling resistance, subject to the ground grip budget.
    const pull =
      m.kind === 'dozer' && this.lift < 0.16
        ? traction + (1 - traction) * max(0, 1 - abs(prior) / 0.6)
        : traction
    const accel = ((1000 * p.push) / p.kg / inertia) * (1 - 0.29 * (abs(prior) / m.speed) ** 2) * pull
    const stop = p.brake / Math.sqrt(inertia)
    const braking = this.braking || gas * prior < 0
    const release = braking ? 1 : 0
    this.brakePressure +=
      (release - this.brakePressure) * (1 - Math.exp((-dt * (braking ? 2.5 : 4)) / this.physical.brakeLag))
    const pressure = this.helper ? 1 : 0.32 + 0.68 * this.brakePressure
    const demand = this.braking
      ? stop * pressure
      : slowing
        ? gas
          ? stop * 0.86 * (braking ? pressure : 1)
          : p.coast / Math.sqrt(inertia)
        : accel
    const rate = driveForces(this, dt, demand, this.braking ? 0 : target, sk ? 0 : curvature, this.braking)
    this.brakeDistance = this.speed ** 2 / (2 * min(roadGrip(this), stop) * (0.56 + 0.44 * this.grip))
    this.speed = approach(prior, this.braking ? 0 : target, dt * rate)
    movingResistance(this, target, dt)
    // Loose material builds resistance in front of a tyre or track. Sample
    // the leading edge only, so the carrier can always reverse out of a rut.
    if (this.clay && this.speed) {
      const tracked = m.id === 'strata'
      let depth = 0
      for (const side of [-0.41, 0, 0.41]) {
        const wheel = local(
          this,
          side * m.width,
          Math.sign(this.speed) * (tracked ? m.length * 0.44 : m.wheelbase * 0.5 + 0.29),
        )
        depth += bedHeight(this.clay, wheel.x, wheel.z) / 3
      }
      const resistance = clamp(depth / (tracked ? 0.39 : 0.32), 0, 1)
      const drag = resistance ** 2 * ((p.push * 1000) / p.kg + (this.clay.sand ? 2.2 : 3.1))
      this.speed = approach(this.speed, 0, drag * dt)
      if (!this.speed && gas && resistance > 0.55) this.warn('Soft bank · Reverse clear')
    }
    if (!this.helper && !sk && !this.braking) {
      const scrub =
        Math.min(roadGrip(this), abs(curvature) * prior * prior) *
        (0.085 + 0.19 * this.slip) *
        abs(Math.sin(this.steer))
      this.speed = approach(this.speed, 0, scrub * dt)
    }
    if (this.slope) {
      const down = 9.81 * sin(this.slope)
      const limit = roadGrip(this)
      const cross = cos(this.yaw) * down
      this.sideDrift += dt * (cross - clamp(cross + this.sideDrift * 16, -limit, limit))
      this.lateralSpeed += this.sideDrift * (1 - Math.exp(-dt * 8 * this.grip))
      if (!this.braking && abs(this.speed) > 0.03)
        this.speed = clamp(this.speed - dt * down * sin(this.yaw), -m.speed, m.speed)
    }
    this.acceleration += ((this.speed - prior) / dt - this.acceleration) * (1 - Math.exp(-dt * 9))
    this.bounceYaw *= Math.exp(-dt * 6)
    const yawLimit = this.helper ? Infinity : roadGrip(this) / Math.max(0.05, abs(this.speed))
    const omega =
      m.access && this.leg > 0.01
        ? 0
        : this.bounceYaw +
          (sk
            ? this.braking
              ? 0
              : (this.steer * slow * (1 - (0.33 * abs(this.speed)) / m.speed)) / Math.sqrt(inertia)
            : clamp(this.speed * curvature * (1 - 0.65 * this.slip), -yawLimit, yawLimit))
    this.turn = omega
    const mid = this.yaw + (omega * dt) / 2 - this.crabAngle
    const forward = this.speed * cos(this.crabAngle),
      lateralMotion = this.speed * sin(this.crabAngle)
    this.sideAccel += ((lateralMotion - this.sideSpeed) / dt - this.sideAccel) * (1 - Math.exp(-9 * dt))
    this.sideSpeed = lateralMotion
    if (m.variant === 'crab') {
      this.acceleration += ((forward - this.longSpeed - this.speed + prior) / dt) * (1 - Math.exp(-9 * dt))
    }
    this.longSpeed = forward
    const pivot = (sk ? 0 : m.heel ? 1 : -1) * m.wheelbase * 0.5
    this.yaw += omega * dt
    this.x += -sin(mid) * this.speed * dt + pivot * (sin(this.yaw) - sin(prev.yaw))
    this.z += -cos(mid) * this.speed * dt + pivot * (cos(this.yaw) - cos(prev.yaw))
    this.x += cos(mid) * this.lateralSpeed * dt
    this.z -= sin(mid) * this.lateralSpeed * dt
    if (m.heel) this.updateFork()
    else this.updateTool()
    if (
      omega ||
      this.speed ||
      this.lateralSpeed ||
      prev.steer !== this.steer ||
      (m.heel && this.traffic?.speed)
    ) {
      const hit = this.blocked()
      if (hit) {
        Object.assign(this, prev)
        if (m.heel) this.updateFork()
        else this.updateTool()
        driveImpact(this, hit)
        return
      }
    }
    if (this.bay && this.loaded && this.speed < 0) this.bay.backed -= this.speed * dt
    this.travel += this.speed * dt
  }
  forks(dt, axis, slow) {
    const m = this.m,
      dir = axis('KeyE', 'KeyQ'),
      tilt = axis('KeyX', 'KeyZ'),
      reach = m.maxReach ? axis('KeyR', 'KeyF') : 0
    const p = this.profile,
      f = this.flow
    const aux = m.id !== 'titan'
    const shift = aux ? axis('KeyI', 'KeyU') : 0
    const spacing = aux ? axis('KeyO', 'KeyY') : 0
    const prev = {
      height: this.height,
      tilt: this.tilt,
      reach: this.reach,
      sideShift: this.sideShift,
      forkSpacing: this.forkSpacing,
    }
    const canSpace =
      !this.helper || (!this.loaded && !this.inPallet && abs(this.speed) < 0.08 && this.height < 0.36)
    if (spacing && !canSpace) this.warn('Adjust spacing empty, low and stopped')
    if (!canSpace) this.spacingV = 0
    this.forkSpacing = clamp(
      this.forkSpacing + dt * valve(this, 'spacingV', canSpace ? spacing * f : 0, 0.14, dt),
      0.44,
      0.7,
    )
    if (this.helper && !this.loaded && this.inPallet) this.shiftV = 0
    this.sideShift = clamp(
      this.sideShift + dt * valve(this, 'shiftV', shift * f, p.shiftRate, dt),
      -0.12,
      0.12,
    )
    if (this.helper && !this.loaded && this.inPallet && shift) {
      this.sideShift = prev.sideShift
      this.shiftV = 0
      this.warn('Withdraw before side shifting')
    }
    const liftSpeed =
      !this.helper && dir < 0
        ? this.physical.lower
        : m.liftRate *
          (this.loaded && dir > 0
            ? max(
                0.08,
                1 -
                  ((this.helper ? 0.32 : behaviour[m.id].meter * (1 + 0.23 * this.reach)) * this.mass) /
                    m.capacity,
              )
            : 1)
    const relief = this.loaded && dir > 0 && this.usage > this.physical.relief
    if (relief) {
      this.liftV = 0
      this.warn('Hydraulic relief · Load exceeds lift force', true)
    }
    valve(this, 'liftV', relief ? 0 : dir * f, liftSpeed, dt)
    valve(
      this,
      'tiltV',
      tilt * f,
      p.tiltRate * (this.helper ? 1 : behaviour[m.id].tilt / (1 + (0.16 * this.payload) / m.capacity)),
      dt,
    )
    const grounded = this.inPallet && !this.loaded
    const localDeck = this.shelf && deckPoint(this, this.fork)
    const high =
      this.shelf && localDeck.z < 1.385 && localDeck.z > -1.3 && abs(localDeck.x) < (this.bay ? 1.42 : 1.95)
    const landing = high ? this.shelf : 0
    if (this.helper && !this.lab && this.loaded && this.height > 0.6 && tilt < 0 && this.tilt <= 0)
      this.warn('Forward tilt locked · Elevated load', true)
    else
      this.tilt = clamp(
        this.tilt + this.tiltV * dt,
        max(-p.forward * rad, Math.asin(clamp((0.06 - this.height) / 1.15, -1, 0))),
        p.back * rad,
      )
    if (this.helper && this.phase === 3 && dir > 0 && this.inPallet) {
      this.warn('Reverse clear before lifting')
      return
    }
    this.height = clamp(this.height + this.liftV * dt, 0.067 - min(0, 1.15 * sin(this.tilt)), m.maxLift)
    if (this.height === m.maxLift || this.height <= 0.067) this.liftV = 0
    this.reach = clamp(
      this.reach + dt * valve(this, 'reachV', reach * f, p.reachRate, dt),
      0,
      m.maxReach || 0,
    )
    // End stops cannot keep feeding an apparent velocity into the pallet.
    if (this.height <= 0.067 - min(0, 1.15 * sin(this.tilt)) && this.liftV < 0) this.liftV = 0
    if (this.tilt === prev.tilt) this.tiltV = 0
    if (this.forkSpacing === prev.forkSpacing) this.spacingV = 0
    if (this.sideShift === prev.sideShift) this.shiftV = 0
    if (this.reach === prev.reach) this.reachV = 0
    {
      this.updateFork()
      const moving =
        Math.abs(this.height - prev.height) +
        Math.abs(this.reach - prev.reach) +
        Math.abs(this.tilt - prev.tilt) +
        Math.abs(this.sideShift - prev.sideShift) +
        Math.abs(this.forkSpacing - prev.forkSpacing)
      if (moving > 1e-8) {
        const descending = dir < 0 && high && this.loaded && prev.height >= this.shelf + 0.113
        const tine = fltContact(this)
        const hit =
          tine ||
          (this.loaded && testShape(this, this.source, 1.2, 1.17, this.source.yaw, this.source.y, 1.06))
        const member = this.contact?.member
        const deck =
          member?.tag === 'Shelf deck' ||
          member?.tag === 'Shelf beam' ||
          this.contact?.object.tag === 'Flatbed'
        const seating = descending && !tine && deck && this.source.y >= this.shelf - 0.024
        if (hit && !seating) {
          const h = this.contact
          const pressed = dir > 0 && this.height > prev.height && pressRack(this, h, dt)
          if (!pressed) {
            if (!this.helper)
              recordHit(
                this,
                moving / dt,
                this.profile.kg * this.physical.moving + this.payload,
                member?.tag || h.part || 'Pallet',
              )
            this.warn((member?.tag || h.object.tag || 'Obstruction') + ' · Check clearance')
          }
          Object.assign(this, prev)
          this.liftV = this.reachV = this.tiltV = this.shiftV = this.spacingV = 0
          this.updateFork()
          return
        }
      }
      if (!this.helper) return freePallet(this, dt, dir, landing, prev)
    }
    if (this.shelf && this.phase === 3 && high)
      this.height = clamp(this.height, this.shelf + 0.072, this.shelf + 0.118)
    if (this.shelf && this.loaded && high && !this.near && this.height < this.shelf + 0.16 && dir < 0) {
      this.height = this.shelf + 0.16
      this.warn('Centre the pallet above the shelf')
    }
    if (this.shelf && this.loaded && high && Math.abs(this.tilt) > 0.012) this.tilt = 0
    this.updateFork()
    if (
      !this.loaded &&
      this.phase !== 3 &&
      (this.reach !== prev.reach ||
        this.sideShift !== prev.sideShift ||
        this.forkSpacing !== prev.forkSpacing) &&
      (this.blocked() ||
        (relative({ x: this.x, z: this.z, yaw: this.yaw + (this.joint || 0) }, this.source)[1] > 0 &&
          this.aligned &&
          relative({ x: this.x, z: this.z, yaw: this.yaw + (this.joint || 0) }, this.source)[1] - this.depth <
            0.56 &&
          reach > 0))
    ) {
      Object.assign(this, prev)
      this.updateFork()
    }
    if (this.loaded) {
      const loadFactor = (this.loadRatio =
        (this.mass / m.capacity) *
        (1 +
          this.reach * (m.id === 'flt-orion' ? 0.68 : 0.9) +
          (this.height / m.maxLift) * 0.35 +
          abs(this.sideShift + this.loadBias) * 0.96 +
          abs(this.turn * this.speed) * 0.06))
      if (
        (this.helper &&
          !this.lab &&
          loadFactor > 0.99 &&
          (this.reach > prev.reach ||
            this.height > prev.height ||
            abs(this.sideShift + this.loadBias) > abs(prev.sideShift + this.loadBias))) ||
        (this.blocked() && (this.reach > prev.reach || this.sideShift !== prev.sideShift))
      ) {
        Object.assign(this, prev)
        this.updateFork()
        this.warn('Limit reached · Retract or lower', true)
      }
      if (this.height < landing + 0.122 && dir < 0 && this.phase === 2) {
        if (!cleared(this) && dist(this.source, this.goal) < this.radius) {
          this.height = landing + 0.14
          this.updateFork()
          return this.warn('Complete the numbered route first')
        }
        if (abs(this.tilt) > 0.041 || abs(this.speed) > 0.15) {
          this.height = landing + 0.135
          this.warn('Stop and level the forks')
          this.updateFork()
          return
        }
        this.loaded = false
        this.fill = this.loadRatio = 0
        this.source.y = landing
        this.height = landing + 0.104
        this.phase = this.near ? 3 : 1
        if (!this.near) this.warn('Outside bay B · Pick up again')
      }
    } else if (this.phase === 3) {
      if (
        relative({ x: this.x, z: this.z, yaw: this.yaw + (this.joint || 0) }, this.source)[1] - this.depth >
        (this.shelf ? 2.04 : 1.91)
      ) {
        if (this.shelf && this.height > 0.19) this.steps[3] = 'Stop and lower empty forks'
        else if (!this.shelf || abs(this.speed) < 0.12) this.finish()
      }
    } else if (this.inPallet && this.fork.y < 0.17) {
      this.phase = 1
      if (grounded && dir > 0 && this.fork.y >= 0.13) {
        if (abs(this.speed) > 0.18 || abs(this.tilt) > 0.04) {
          this.height = 0.103
          this.warn('Stop and level before lifting')
        } else {
          this.insertionError =
            relative({ x: this.x, z: this.z, yaw: this.yaw + (this.joint || 0) }, this.source)[1] -
            this.depth -
            0.6
          this.palletSlide = this.palletSide = this.slideFrontV = this.slideSideV = 0
          this.loadBias =
            relative({ x: this.x, z: this.z, yaw: this.yaw + (this.joint || 0) }, this.source)[0] -
            this.sideShift
          this.loadAngle = this.source.yaw - this.fork.yaw
          this.loaded = true
          this.fill = 1
          this.phase = 2
          this.alertEnd = 0
          this.updateFork()
        }
      }
    } else {
      this.phase = 0
      if (
        this.fork.y >= 0.14 &&
        this.fork.y < 1.22 &&
        abs(relative({ x: this.x, z: this.z, yaw: this.yaw + (this.joint || 0) }, this.source)[0]) < 0.8 &&
        abs(
          relative({ x: this.x, z: this.z, yaw: this.yaw + (this.joint || 0) }, this.source)[1] -
            this.depth -
            0.6,
        ) < 1.09
      ) {
        Object.assign(this, prev)
        this.updateFork()
        this.warn('Centre the forks in both pockets')
      }
    }
  }
  crane(dt, axis, slow, k) {
    const m = this.m,
      gantry = m.kind === 'gantry',
      travel = axis('KeyA', 'KeyD'),
      boom = axis('KeyW', 'KeyS'),
      reach = axis('KeyR', 'KeyF'),
      hoist = axis('KeyE', 'KeyQ')
    if (pads(m)) {
      if (k.KeyJ && !this.wasJ) {
        if (this.helper && (this.loaded || Math.abs(this.slewV) > 0.005))
          this.warn('Set down the load before moving supports', true)
        else this.jackTarget = 1 - this.jackTarget
      }
      this.wasJ = !!k.KeyJ
      const previous = this.jack
      const next = approach(previous, this.jackTarget, dt * (m.id === 'mantis' ? 0.239 : 0.187))
      if (next > previous) {
        const { outer, rise } = padStroke(m, next)
        const spider = m.id === 'mantis'
        const z = spider ? 2.25 : m.id === 'summit' ? 2.89 : 3.43
        const before = padStroke(m, previous)
        let obstructed = false
        search: for (const a of [-1, 1])
          for (const b of [-1, 1]) {
            const transverse = m.id === 'atlas' || m.id === 'meridian'
            const p = transverse ? { x: -b * z, z: a * outer } : { x: a * outer, z: b * z }
            if (
              testShape(this, p, 0.69, 0.69, 0, rise, 0.242) ||
              testShape(this, p, 0.327, 0.327, 0, rise + 0.2, spider ? 0.83 : m.id === 'summit' ? 1.23 : 1.67)
            ) {
              obstructed = true
              break search
            }
          }
        if (obstructed) {
          recordHit(
            this,
            Math.hypot(outer - before.outer, rise - before.rise) / dt,
            this.profile.kg * 0.055,
            'Outrigger',
          )
          this.jackTarget = 0
          this.warn('Support obstructed · retracting', true)
        } else this.jack = next
      } else this.jack = next
    }
    specialMotion(this, dt, axis)
    const tuning = this.profile
    const weight = this.loaded ? this.mass / m.capacity : 0
    const stabilising = this.helper && pads(m) && this.jack < 0.995
    if (stabilising && this.pump) this.warn('Deploy the stabilisers · J / Aux', true)
    const active = this.braking || stabilising ? 0 : this.flow
    const inertia =
      (this.helper ? 1 : 1 + (this.physical.trolley / this.profile.kg) * 0.9 + this.physical.delay * 0.27) +
      weight * (m.kind === 'boom' ? 0.23 : 0.14) * (m.rig === 'air' ? 1 : (this.extension / m.maxExt) ** 2)
    const rotating = this.helper ? inertia : inertia * slewingMass(this)
    const previousHead = this.head,
      previousLength = this.rope
    const rate = (key, u, speed, acc) =>
      (this[key] = approach(
        this[key],
        u * speed * active,
        dt * acc * (this.braking ? (this.helper ? 2 : behaviour[m.id]?.brake || 2) : 1),
      ))
    const old = { slew: this.slew, boom: this.boom, extension: this.extension, slide: this.slide }
    if (m.rig === 'air') {
      Object.assign(old, {
        altitude: this.altitude,
        heading: this.heading,
        hoverRef: this.hoverRef,
        bank: this.bank,
        airPitch: this.airPitch,
      })
      fly(this, dt, axis, slow)
    } else {
      if (gantry)
        this.slide = clamp(this.slide - dt * rate('slideV', travel, 1.22, tuning.slewAccel / rotating), -8, 8)
      else this.slew += dt * rate('slewV', travel, m.slewRate, tuning.slewAccel / rotating)
      if (m.rig === 'float') {
        this.slew = clamp(this.slew, -1.82, 1.82)
        if (abs(this.slew) === 1.82 && this.slew * this.slewV > 0) this.slewV = 0
      }
      this.boom = clamp(
        this.boom +
          dt * rate('boomV', boom, tuning.luff * (1 - 0.18 * weight), (tuning.luff * 2.4) / inertia),
        m.minBoom * rad,
        m.maxBoom * rad,
      )
      this.extension = clamp(
        this.extension +
          dt * rate('extV', reach, tuning.ram * (1 - 0.12 * weight), (tuning.ram * 1.6) / inertia),
        m.minExt,
        m.maxExt,
      )
    }
    if (m.rig !== 'air') {
      if ((this.extension === m.minExt && this.extV < 0) || (this.extension === m.maxExt && this.extV > 0))
        this.extV = 0
      if (
        (this.boom === m.minBoom * rad && this.boomV < 0) ||
        (this.boom === m.maxBoom * rad && this.boomV > 0)
      )
        this.boomV = 0
      if (abs(this.slide) === 8 && this.slide * this.slideV < 0) this.slideV = 0
    }
    // Measure the minimum operating radius in the crane's rotating base
    // frame. A pitching hull must not trap a stopped actuator on a limit.
    if (m.kind === 'boom' && m.rig !== 'air') {
      const stop = this.radiusStop
      const minimum = Math.min(stop, old.extension * cos(old.boom))
      if (this.extension * cos(this.boom) < minimum - 1e-10) {
        // Project the closing axis only. A simultaneous lowering or outward
        // command must remain available to increase clearance.
        if (this.boom > old.boom) {
          this.boom = Math.max(old.boom, Math.acos(clamp(minimum / this.extension, 0, 1)))
          this.boomV = 0
        }
        if (this.extension * cos(this.boom) < minimum) {
          this.extension = clamp(minimum / cos(this.boom), m.minExt, m.maxExt)
          this.extV = 0
        }
        this.warn('Clearance limit · Keep clear of the base')
      }
    }
    let head = vec(tip(m, this))
    const radius = (p) => (gantry ? 1 : Math.hypot(p.x, p.z))
    let rating = craneRating(m, radius(head), this.extension)
    const limited = this.helper && (!this.lab || fixed(m)) && this.mass > rating

    if (boomContact(this, head)) {
      Object.assign(this, old)
      head = this.head
      recordHit(
        this,
        m.rig === 'air'
          ? Math.hypot(this.extV, this.slideV, this.altitudeRate, 11 * this.headingV)
          : Math.hypot(this.slewV * radius(head), this.extV, this.boomV * this.extension, this.slideV),
        this.physical.trolley,
        this.contact?.part || 'Boom',
      )
      this.extV = this.slewV = this.boomV = this.slideV = 0
      if (m.rig === 'air') {
        this.bankRate = this.pitchRate = this.altitudeRate = this.headingV = 0
        this.hoverRef = this.altitude
        this.warn((this.contact?.part || 'Aircraft') + ' contact · Reverse movement')
        if (!this.helper && /rotor/i.test(this.contact?.part || '')) {
          cue(this, 'rotorHit', max(3, 18 * this.rotorSpeed), 180, this.head)
          incident(
            this,
            'Rotor strike',
            'The rotor swept into an obstacle. Check the full rotor clearance during turns and descent.',
          )
          return
        }
      } else this.warn('Boom contact · Reverse movement')
    }
    if (m.kind === 'tower' && radius(head) < 2.85 && radius(head) < radius(this.head)) {
      Object.assign(this, old)
      head = this.head
      this.extV = 0
      this.warn('Clearance limit · Keep clear of the base')
    }
    if (
      this.helper &&
      this.loaded &&
      ((this.hook.y < craneHeight + this.deck + 0.16 &&
        (m.rig === 'float'
          ? abs(this.slewV) + abs(this.extV) + abs(this.boomV) > 0.0001
          : m.rig === 'air'
            ? abs(this.slideV) + abs(this.extV) > 0.16
            : dist(head, this.head) > 0.0001) &&
        head.y <= this.head.y) ||
        (limited && radius(head) > radius(this.head) + 1e-7))
    ) {
      Object.assign(this, old)
      head = this.head
      this.warn(
        this.hook.y < craneHeight + this.deck + 0.16
          ? 'Hoist clear before moving'
          : 'Radius limit · Bring load closer',
        true,
      )
    }
    if (head === previousHead) {
      this.slewV = this.boomV = this.extV = this.slideV = 0
    }
    rating = craneRating(m, radius(head), this.extension)
    this.loadRatio = this.loaded ? this.mass / rating : 0
    this.head = head
    const nearDeck =
      this.deck &&
      dist(this.hook, this.goal) < 2.56 &&
      (this.helper || this.hook.y > this.deck + (this.loaded ? 1.9 : 0.21) - 0.045)
    const overWater =
      m.rig === 'float' &&
      !this.berths.some((q) => abs(q.x - this.hook.x) < 3.1 && abs(q.z - this.hook.z) < 2.84)
    const trimClearance = m.rig === 'tandem' && this.loaded ? (Math.abs(this.trim) * 3.97) / 5.62 : 0
    const rail = railHeight(this)
    const bottom =
      rail ||
      (this.platform
        ? !this.loaded && dist(this.hook, this.source) < 1 && this.hook.y >= this.source.y + 1.895
          ? this.source.y + 1.9
          : skidFloor(this, this.hook) + (this.loaded ? 1.9 : 0.25)
        : this.loaded
          ? craneHeight +
            trimClearance +
            (nearDeck ? this.deck : overWater ? (this.helper ? 0.22 : -0.51) : 0)
          : dist(this.hook, this.source) < 1 && this.hook.y >= craneHeight + this.source.y - 0.005
            ? craneHeight + this.source.y
            : nearDeck
              ? this.deck + 0.21
              : 0.25)
    const lock =
      this.loaded &&
      hoist > 0 &&
      this.hook.y <= craneHeight + this.deck + 0.04 &&
      this.helper &&
      (this.mass > m.capacity * 1.15 || limited)
    if (lock) {
      this.lineV = 0
      this.warn('Hoist limit · Reduce the test load', true)
    }
    this.floorHook = bottom
    const previousHook = { ...this.hook }
    const free = rate(
      'lineV',
      lock ? 0 : hoist,
      (tuning.line / tuning.falls) * (1 - (0.235 + (this.helper ? 0 : behaviour[m.id]?.loss || 0)) * weight),
      tuning.hoistAccel / inertia,
    )
    const slackAllowance = !this.helper && hoist < 0 ? 0.34 * this.physical.chord : 0
    const payingOut =
      m.rig === 'float' && this.loaded && this.helper && free <= 0 && this.hook.y <= bottom + 0.008
    // A load on its berth stops pulling the hull down. Let the guided
    // winch pay out as the deck rises instead of repeatedly re-lifting it.
    if (payingOut) this.lineV = 0
    // A change of support cannot take up line on the operator's behalf.
    // Keep slack available until the drum winds it in.
    const ceiling = max(previousLength, head.y - bottom + (this.helper ? 0 : slackAllowance))
    const minimum = m.rig === 'air' ? 3.42 : 1.25
    this.rope = clamp(this.rope - dt * free, minimum, ceiling)
    if ((free > 0 && this.rope <= minimum) || (free < 0 && this.rope >= ceiling)) this.lineV = 0
    if (payingOut) {
      const p = this.hook
      const friction = Math.max(0, 1 - (4.2 * dt) / Math.max(0.0001, Math.hypot(this.vx, this.vz)))
      this.vx *= friction
      this.vz *= friction
      this.vy = 0
      p.x += dt * this.vx
      p.z += dt * this.vz
      p.y = bottom
      this.rope = Math.hypot(head.x - p.x, head.z - p.z, head.y - p.y)
      this.tension *= Math.exp(-dt * 9)
      this.swing = Math.atan2(Math.hypot(head.x - p.x, head.z - p.z), head.y - p.y) / rad
    } else suspended(this, previousHead, previousLength, dt, bottom)
    if (
      !this.loaded &&
      this.hook.y < craneHeight + this.source.y - 0.005 &&
      dist(previousHook, this.source) >= 1 &&
      dist(this.hook, this.source) < 1
    ) {
      this.hook.x = previousHook.x
      this.hook.z = previousHook.z
      this.vx = this.vz = 0
      this.warn('Hook against load · Raise clear')
    }
    if (rail && this.hook.y <= bottom + 0.0001) {
      this.vy = max(0, this.vy)
      this.vx *= Math.exp(-dt * 12)
      this.vz *= Math.exp(-dt * 12)
      this.cargoRate *= Math.exp(-dt * 8)
    }
    liftingContact(this, previousHook, bottom)
    if (m.rig === 'air') {
      const snag = cableContact(this, head, this.hook)
      if (snag) {
        cue(
          this,
          'chain',
          max(0.35, Math.hypot(this.vx, this.vz, this.vy)),
          this.loaded ? this.mass : 120,
          this.hook,
        )
        Object.assign(this, old)
        this.head = previousHead
        this.hook = previousHook
        this.rope = previousLength
        this.vx =
          this.vz =
          this.vy =
          this.slideV =
          this.extV =
          this.altitudeRate =
          this.lineV =
          this.bankRate =
          this.pitchRate =
          this.headingV =
            0
        this.hoverRef = this.altitude
        if (this.helper) this.warn('Sling clearance · ' + snag + ' · Climb or hoist', true)
        else incident(this, 'Sling strike', 'The line or cargo caught the ' + snag.toLowerCase() + '.')
        return
      }
    }
    if (overWater && this.loaded && this.hook.y < 1.56 && !this.helper) {
      cue(this, 'splash', max(0.7, -this.vy, -free), this.mass, this.hook)
      incident(
        this,
        'Load in water',
        'The suspended module reached the water outside the two landing berths.',
      )
      return
    }
    if (overWater && this.loaded && this.hook.y < 2.14 && this.helper)
      this.warn('Open water · Move to the receiving berth')
    if (this.loaded && this.hook.y <= bottom + 0.002 && previousHook.y > bottom + 0.002 && free < -0.18) {
      const v = max(0, -free)
      this.peakForce = max(this.peakForce, (this.mass * (9.81 + (v * v) / 0.116)) / 1000)
      if (v > 0.86) recordHit(this, v, this.mass, 'Hard landing')
      else cue(this, 'cargo', v, this.mass, this.hook)
    }
    const p = this.hook
    this.near = (!this.loaded || cleared(this)) && this.distance < (this.loaded ? this.radius : 0.46)
    if (this.platform && this.loaded) this.near = cleared(this) && padFit(this)
    this.settled =
      Math.hypot(this.vx, this.vz) < 0.27 && (this.swing < 3.2 || (payingOut && this.tension < 0.32))
    if (this.m.rig === 'tandem' && abs(this.trim) > 0.19) this.settled = false
    if (this.swing > 9) this.warn('Excess sway · Ease the controls', true)
    if (this.loaded) {
      if (this.phase === 1 && p.y > craneHeight + this.deck + 0.58) this.phase = 2
      if (this.phase > 1) this.phase = this.near ? 3 : 2
    }
    if (!this.helper) return freeCrane(this, dt, k, this.floorHook)
    if (k.KeyG && !this.wasG) {
      if (!this.near) this.warn('Centre the hook over the marker')
      else if (!this.loaded && dist(head, this.source) > 0.29)
        this.warn('Side pull · Centre the boom head first')
      else if (this.platform && this.loaded && !padLanded(this))
        this.warn('Seat both runners on the rails and let the sling settle')
      else if (
        abs(p.y - craneHeight - (this.loaded ? (this.platform ? this.goal.y : this.deck) : this.source.y)) >
        0.09
      )
        this.warn('Lower the hook to the rigging')
      else if (!this.settled || abs(this.lineV) > 0.25) this.warn('Let the hoist and load settle')
      else if (this.loaded) {
        this.loaded = false
        this.fill = this.loadRatio = 0
        this.source = { ...p, y: this.platform ? this.goal.y : this.deck, yaw: this.cargoYaw }
        this.finish()
      } else {
        this.loaded = true
        this.fill = 1
        this.phase = 1
        this.alertEnd = 0
      }
    }
    this.wasG = !!k.KeyG
  }
  plant(dt, axis, slow, k) {
    const m = this.m,
      kind = m.kind,
      dir = axis('KeyE', 'KeyQ'),
      curl = axis('KeyX', 'KeyZ'),
      stopped = abs(this.speed) < 0.12
    const prev = { lift: this.lift, curl: this.curl, slew: this.slew, stick: this.stick }
    const p = this.profile,
      load = (this.fill * this.mass) / m.capacity
    const dig = kind === 'excavator'
    if (this.clay) soilStep(this, dt)
    const f = this.flow
    this.spill = 0
    if (kind === 'roller') {
      if (k.KeyF && !this.wasF) this.vibrate = !this.vibrate
      if (k.KeyJ && !this.wasJ) {
        this.highAmplitude = !this.highAmplitude
        this.warn('Amplitude · ' + (this.highAmplitude ? 'High' : 'Low'))
      }
      this.wasJ = !!k.KeyJ

      this.vibration = approach(this.vibration, this.vibrate ? (this.highAmplitude ? 1 : 0.6) : 0, dt * 1.6)
      if (this.vibrate && abs(this.speed) < 0.05 && this.phase === 1)
        this.warn('Switch vibration off when stationary')
    } else {
      const relief = dir > 0 && load > this.physical.relief
      const lock = relief || (this.helper && kind === 'tipper' && dir > 0 && (!stopped || this.phase === 0))
      if (relief) {
        this.liftV = 0
        this.warn('Hydraulic relief · Too much material', true)
      } else if (lock) this.warn('Stop with rear centred on the pad')
      const b = behaviour[m.id]
      const hydraulicLoad = this.helper ? 0.24 : b.cut * (1 + 0.32 * this.curl + 0.185 * Math.abs(this.stick))
      const speed =
        dir < 0 ? p.lower * (1 - (this.clay?.drag || 0)) : p.raise * max(0.085, 1 - hydraulicLoad * load)
      const flow = valve(this, 'liftV', lock ? 0 : dir * f, speed, dt)
      this.lift = clamp(this.lift + dt * flow, 0, 1)
      if ((this.lift === 0 && flow < 0) || (this.lift === 1 && flow > 0)) this.liftV = 0
      this.curl = clamp(
        this.curl +
          dt *
            valve(
              this,
              'curlV',
              curl * f,
              p.curlRate * (dig ? (1 - 0.55 * this.clay.drag) * (1 - 0.33 * load) : 1),
              dt,
            ),
        0,
        1,
      )
      if (dig) {
        this.stick = clamp(
          this.stick +
            dt * valve(this, 'stickV', axis('KeyI', 'KeyU') * f, 0.76 * (1 - (this.clay?.drag || 0)), dt),
          -1,
          1,
        )
        if (this.stick === prev.stick) this.stickV = 0
        this.slew +=
          dt *
          valve(
            this,
            'slewV',
            axis('KeyR', 'KeyF') * f,
            p.swing * (1 - 0.91 * (this.clay?.drag || 0)),
            dt,
            0.34 + 0.26 * load,
          )
      }
    }
    this.updateTool()
    if (this.curl === prev.curl) this.curlV = 0
    // Loose ground resists a stroke without taking over the boom cylinder.
    // Ease off down-pressure as the cutting edge enters the bank. The heel
    // travels in its wake. Only solid subgrade can force a boom correction.
    if (dig) {
      const bank = this.clay
      if (this.lift < prev.lift) {
        const depth = bank.depth
        const limit = (bank.sand ? 0.34 : 0.3) * (1 - 0.18 * this.fill)
        const give = clamp((limit - depth) / 0.085, 0, 1)
        if (give < 1) {
          this.lift = prev.lift + (this.lift - prev.lift) * give
          // Bleed the stopped cylinder's velocity too. Otherwise releasing
          // Lower stores a second downward impulse for the next pull.
          this.liftV *= give
          this.updateTool()
        }
      }
      const grounded = () => {
        const tool = attachment(m, this)
        return tool.tip[1] < 0.005 || tool.heel[1] < 0.009
      }
      if (this.tool.y < 0.88 && grounded()) {
        let low = this.lift,
          high = 1
        for (let i = 0; i < 14; i++) {
          this.lift = 0.5 * (low + high)
          if (grounded()) low = this.lift
          else high = this.lift
        }
        this.lift = high
        this.liftV = max(0, this.liftV)
        this.updateTool()
      }
    }
    const obstruction = this.blocked()
    if (obstruction) {
      Object.assign(this, prev)
      this.updateTool()
      const strikeSpeed = Math.hypot(
        this.slewV * dist(this, this.tool),
        this.liftV * m.length * 0.62,
        this.curlV * m.width * 0.4,
        this.stickV * 1.85,
      )
      if (strikeSpeed > 0.18)
        recordHit(
          this,
          strikeSpeed,
          this.profile.kg * this.physical.moving + this.mass * this.fill,
          'Tool strike',
        )
      this.liftV = this.stickV = this.slewV = this.curlV = 0
      if (dir || curl || axis('KeyR', 'KeyF') || axis('KeyI', 'KeyU')) this.warn(obstruction)
    }
    if (dig) return excavate(this, dt)
    if (kind === 'tipper') {
      if (this.loaded) {
        this.phase = cleared(this) && this.distance < this.radius ? 1 : 0
        if (this.lift > 0.55 && ((this.phase === 1 && stopped) || !this.helper)) {
          if (!this.helper && !this.near && this.distance > this.radius) this.offPad = true
          this.unloading = true
          const angle =
            (this.helper ? 0.48 : behaviour[m.id].spill) +
            0.08 * this.wetness +
            0.048 * abs(this.bias) +
            0.04 * min(1, this.mass / m.capacity)
          this.spill =
            (Math.sqrt(max(0, Math.sin(this.lift * 0.95) - Math.sin(angle))) * 1.63) /
            (1 + 0.5 * max(0, this.mass / m.capacity - 0.7))
          this.fill = max(0, this.fill - dt * this.spill)
          if (!this.fill) {
            this.phase = 2
            this.loaded = false
            this.spill = 0
          }
        }
      } else if (this.lift === 0)
        this.offPad
          ? incident(this, 'Missed discharge', 'The tipper emptied outside the receiving area.')
          : this.finish()
    } else if (kind === 'roller' || kind === 'dozer') {
      const on = kind === 'roller' ? this.vibration > 0.31 : this.lift < 0.16
      if (this.job?.approach) return
      if (this.phase === 2) {
        if (!on && stopped) this.finish()
        return
      }
      this.source.z = -this.passes
      const limit = kind === 'roller' && this.highAmplitude ? 1.18 : 1.8
      if (this.distance < this.radius && on && abs(this.speed) < limit) {
        this.phase = 1
        this.passes = max(this.passes, -this.tool.z + 0.15)
        if (this.passes >= 11.7) this.phase = 2
      } else if (this.distance < this.radius && abs(this.speed) >= limit) this.warn('Slow to a walking pace')
    } else {
      if (this.job?.delivered) return
      if (!this.loaded) {
        if (this.distance < 1.03 && this.tool.y < 0.21 && this.curl < 0.24 && abs(this.speed) < 0.46) {
          const resistance =
            1 +
            0.48 * max(0, this.mass / m.capacity - 0.7) +
            0.124 * this.wetness +
            (this.helper ? 0 : behaviour[m.id].cut * (this.wetness + 0.21))
          this.fill = min(
            1,
            this.fill + (dt * (1.95 + abs(this.speed) * 1.44 + abs(this.stickV))) / resistance,
          )
          if (this.fill >= 1) {
            this.loaded = true
            this.phase = 1
            this.alertEnd = 0
          } else this.alertEnd = 0
        } else if (this.fill > 0) this.fill = max(0, this.fill - dt)
      } else {
        if (this.lift > 0.32 && this.phase === 1) this.phase = 2
        if (this.phase >= 2) this.phase = cleared(this) && this.distance < this.radius ? 3 : 2
        if ((this.lab || !this.helper) && this.curl > 0.47 && this.phase !== 3 && this.tool.y > 0.45) {
          this.spill = (this.curl - 0.47) * 1.25
          this.dropLoss += this.spill * dt
          this.fill = max(0, this.fill - this.spill * dt)
          if (this.dropLoss > 0.25)
            incident(this, 'Material spill', 'The bucket tipped before reaching the receiving area.')
        }
        if (this.curl > 0.65 && (this.helper || this.phase === 3)) {
          if (
            this.phase === 3 &&
            stopped &&
            this.lift > 0.3 &&
            (!this.hopper || this.tool.y > 0.82) &&
            abs(this.slewV) < 0.08
          ) {
            this.spill = clamp((this.curl - 0.65) * 8, 0, 2.4)
            this.unloading = true
            this.fill = max(0, this.fill - dt * this.spill)
            if (!this.fill) {
              this.loaded = false
              this.spill = 0
              this.finish()
            }
          } else {
            this.curl = 0.65
            this.curlV = min(0, this.curlV)
            this.warn(
              this.hopper
                ? 'Stop with the bucket above the hopper rim'
                : 'Stop above the pad with bucket raised',
            )
          }
        }
      }
    }
  }
}
