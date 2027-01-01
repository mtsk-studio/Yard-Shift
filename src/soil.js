import { cue } from './impacts.js'
import { attachment } from './heavy-kinematics.js'
// Height and cell spacing are metres. Each cut transfers cubic metres from the
// terrain into the bucket. Surface relaxation exchanges volume between neighbours.
const { min, max, floor, hypot, abs, sin, cos } = Math
const saturate = (x) => max(0, min(1, x))
const blend = (t) => t * t * (3 - 2 * t)
const mix = (a, b, t) => a + (b - a) * t
export function hash(x, z) {
  let k = Math.imul(x, 374761393) + Math.imul(z, 668265263)
  k = Math.imul(k ^ (k >>> 13), 1274126177)
  return ((k ^ (k >>> 16)) >>> 0) / 4294967296
}
export function noise(x, z, period = 0) {
  const i = floor(x),
    j = floor(z),
    tx = blend(x - i),
    tz = blend(z - j)
  const tile = (a, b) =>
    period ? hash(((a % period) + period) % period, ((b % period) + period) % period) : hash(a, b)
  return mix(mix(tile(i, j), tile(i + 1, j), tx), mix(tile(i, j + 1), tile(i + 1, j + 1), tx), tz)
}
export function relief(x, z) {
  return (
    0.56 * noise(x, z) +
    0.26 * noise(1.83 * x - 0.93 * z, 1.83 * z + 0.93 * x) +
    0.125 * noise(4.11 * x, 4.11 * z) +
    0.055 * noise(9.38 * z, 9.38 * x)
  )
}
export function makeBank(s, sand = false) {
  const n = 97,
    step = 0.08,
    c = (n - 1) / 2
  const bank = {
    x: s.source.x,
    z: s.source.z,
    n,
    c,
    step,
    heights: new Float32Array(n * n),
    work: new Float32Array(n * n),
    cells: new Uint16Array(100),
    width: s.m.id === 'cobalt' ? 0.932 : 1.087,
    depth: 0,
    sand,
    version: 0,
    volume: 0,
    capacity: s.m.id === 'cobalt' ? 0.235 : 0.335,
    flights: [],
    spots: [],
    seed: 0,
    spilled: 0,
    credit: 0,
    removed: 0,
    delivered: 0,
    relax: 0,
    marked: 0,
    density: sand ? 1610 : 1750,
    drag: 0,
    cutRate: 0,
  }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (i - c) * step,
        z = (j - c) * step
      const warp = relief(x * 0.79 + 4, z * 0.71 + 6) - 0.5
      const ridge = 0.22 * sin(x * 1.61) + 0.44 * warp
      const face = min(
        (3.01 - abs(x) + 0.26 * sin(z * 2.4 + x)) * 0.78,
        (2.73 + z - ridge) * 0.75,
        (1.91 - z + ridge * 0.49) * 0.85,
        (4.05 - abs(x) - abs(z + 0.23) + 0.38 * warp) * 0.61,
      )
      const top = (sand ? 1.17 : 0.93) + 0.26 * warp + 0.08 * sin(x * 2.52 + z * 0.97) - 0.095 * abs(x)
      const slump = min(top, face + 0.16 * warp)
      const detail = 0.093 * (relief(x * 3.1, z * 2.44) - 0.47) + 0.023 * sin(14 * z + 5.9 * x + 5 * warp)
      bank.heights[j * n + i] = max(0, slump + detail * saturate(slump * 6))
    }
  bank.initial = bank.heights.slice()
  return bank
}
export function bedHeight(b, x, z) {
  const u = (x - b.x) / b.step + b.c,
    v = (z - b.z) / b.step + b.c
  if (u < 0 || v < 0 || u >= b.n - 1 || v >= b.n - 1) return 0
  const k = floor(v) * b.n + floor(u),
    f = u - floor(u),
    h = b.heights
  return mix(mix(h[k], h[k + 1], f), mix(h[k + b.n], h[k + b.n + 1], f), v - floor(v))
}
function settle(b, dt) {
  if (b.relax <= 0) return
  b.relax -= dt
  b.wait = (b.wait || 0) + dt
  if (b.wait < 1 / 24) return
  b.wait = 0
  const n = b.n,
    h = b.heights,
    slope = b.step * (b.sand ? 0.71 : 1.24)
  let changed = false
  function transfer(i, k) {
    const excess = abs(h[i] - h[k]) - slope
    if (excess < 0.001) return
    const v = Math.sign(h[i] - h[k]) * excess * (b.sand ? 0.24 : 0.12)
    h[i] -= v
    h[k] += v
    changed = true
  }
  const bnd = b.region
  for (let z = bnd.z0; z <= bnd.z1; z++)
    for (let x = bnd.x0; x <= bnd.x1; x++) {
      const i = z * n + x
      transfer(i, i + 1)
      transfer(i, i + n)
    }
  if (changed) dirty(b, bnd.x0, bnd.x1 + 1, bnd.z0, bnd.z1 + 1)
}
// Integrate the swept cross section at the lip. Twenty-five strips resolve the
// five teeth, the recessed plate and the cheeks. A corner in contact cannot cut
// a full bucket width. Use the untouched face for all samples before writing.
function cut(s, b, dt, pose, dx, dz) {
  const p = s.tool,
    last = b.last,
    yaw = s.yaw + s.slew,
    co = cos(yaw),
    si = sin(yaw)
  if (!last || (last.stick - s.stick <= 1e-7 && last.curl - s.curl <= 1e-7)) return
  // Do not collect soil by driving the carrier, swinging or oscillating the
  // boom. The tip trajectory already includes the arc swept during curl.
  const travel = (dx - (s.x - last.baseX)) * si + (dz - (s.z - last.baseZ)) * co
  const draw = min(travel, 2.4 * max(0, last.stick - s.stick) + pose.lip[2] * 1.5 * max(0, last.c - pose.c))
  if (
    draw < 1e-7 ||
    pose.c > 0.86 ||
    b.volume >= b.capacity - 1e-9 ||
    abs(s.speed) > 0.38 ||
    abs(s.slewV) > 0.24
  )
    return
  const inLine =
    !s.job || hypot(p.x - s.source.x, p.z - s.source.z) <= (s.job.task?.tolerance ?? (b.sand ? 0.58 : 0.83))
  if (s.helper && !inLine) return
  const width = b.width,
    span = width / 25,
    area = b.step * b.step,
    y = 0.5 * (last.y + p.y),
    along = b.step * 0.29 + draw * 0.5,
    factor = (b.sand ? 0.97 : 0.92) * (1 - 0.18 * s.fill) * saturate((0.86 - pose.c) / 0.35),
    work = b.work,
    cells = b.cells
  let x0 = b.n,
    z0 = b.n,
    x1 = 0,
    z1 = 0,
    count = 0
  function add(k, v) {
    if (v <= 1e-12) return
    if (!work[k]) cells[count++] = k
    work[k] += v
  }
  for (let i = 0; i < 25; i++) {
    const side = (i - 12) * span,
      x = p.x + co * side,
      z = p.z - si * side,
      tooth = abs((i % 5) - 2),
      lip = y + (tooth === 0 ? 0 : tooth === 1 ? 0.015 : 0.032) + 0.027 * ((side * 2) / width) ** 6
    const depth = min(0.4, bedHeight(b, x + si * b.step * 0.38, z + co * b.step * 0.38) - lip)
    if (depth <= 0) continue
    const u = (x - si * along - b.x) / b.step + b.c,
      v = (z - co * along - b.z) / b.step + b.c
    const a = floor(u),
      c = floor(v)
    if (a < 0 || c < 0 || a >= b.n - 1 || c >= b.n - 1) continue
    const f = u - a,
      g = v - c,
      k = c * b.n + a
    const slice = (depth * span * draw * factor) / area
    add(k, slice * (1 - f) * (1 - g))
    add(k + 1, slice * f * (1 - g))
    add(k + b.n, slice * (1 - f) * g)
    add(k + b.n + 1, slice * f * g)
    x0 = min(x0, a)
    x1 = max(x1, a + 1)
    z0 = min(z0, c)
    z1 = max(z1, c + 1)
  }
  if (!count) return
  let requested = 0
  for (let i = 0; i < count; i++) {
    const k = cells[i]
    work[k] = min(work[k], max(0, b.heights[k] - y))
    requested += work[k] * area
  }
  const available = requested > 0 ? min(1, (b.capacity - b.volume) / requested) : 0
  let total = 0
  for (let i = 0; i < count; i++) {
    const k = cells[i],
      slice = work[k] * available
    work[k] = 0
    b.heights[k] -= slice
    total += slice * area
  }
  if (total <= 0) return
  b.volume += total
  b.removed += total
  if (inLine) b.marked += total
  b.cutRate = total / dt
  disturb(b, x0, x1, z0, z1)
}
// Several fixed physics steps may precede one draw. Keep the union of their
// dirty rectangles, including the neighbours needed to shade the cut face.
function dirty(b, x0, x1, z0, z1) {
  const d = b.changed
  if (!d) b.changed = { x0, x1, z0, z1 }
  else {
    d.x0 = min(d.x0, x0)
    d.x1 = max(d.x1, x1)
    d.z0 = min(d.z0, z0)
    d.z1 = max(d.z1, z1)
  }
  b.version++
}
function disturb(b, x0, x1, z0, z1) {
  dirty(b, x0, x1, z0, z1)
  if (b.relax > 0) {
    x0 = min(x0, b.region.x0 + 7)
    x1 = max(x1, b.region.x1 - 7)
    z0 = min(z0, b.region.z0 + 7)
    z1 = max(z1, b.region.z1 - 7)
  }
  b.relax = 1.45
  b.region = { x0: max(0, x0 - 7), x1: min(b.n - 2, x1 + 7), z0: max(0, z0 - 7), z1: min(b.n - 2, z1 + 7) }
}
// A landed parcel either enters the receiver, restores cuttable ground,
// or makes a spoil pile outside the active height field.
// The skip has a separate, volume-conserving fill grid. Retain a parcel
// once it crosses the rim from above, even if the carrier moves on.
export const binSize = 33,
  binStep = 0.101
const cell = (v) => max(0, min(binSize - 1, Math.round(v / binStep) + (binSize - 1) / 2))
function binIndex(s, q) {
  return cell(q.x - s.goal.x) + binSize * cell(q.z - s.goal.z)
}
function fillBin(s, b, q) {
  b.bin ??= new Float32Array(binSize * binSize)
  const h = q.volume / (binStep * binStep * 16)
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++)
      b.bin[cell(q.x - s.goal.x + i * binStep) + binSize * cell(q.z - s.goal.z + j * binStep)] +=
        h * (i ? 1 : 2) * (j ? 1 : 2)
  b.binTime = 1.8
}
function settleBin(b, dt) {
  if (!b.binTime) return
  b.binTime = max(0, b.binTime - dt)
  b.binWait = (b.binWait || 0) + dt
  if (b.binWait < 1 / 40) return
  b.binWait = 0
  const grid = b.bin,
    n = binSize
  // Alternate sweep directions to avoid piling all the material on one wall.
  for (let k = 0; k < 5; k++) {
    for (let i = 0; i < n * n; i++) {
      const a = k % 2 ? i : n * n - 1 - i
      for (let dir = 0; dir < 2; dir++) {
        const t = dir ? a + n : a + 1
        if (t >= n * n || (!dir && t % n === 0)) continue
        const delta = grid[a] - grid[t],
          limit = binStep * (b.sand ? 0.64 : 0.89)
        if (abs(delta) <= limit) continue
        const shift = (delta - Math.sign(delta) * limit) * 0.43
        grid[a] -= shift
        grid[t] += shift
      }
    }
  }
  b.binFrame = (b.binFrame || 0) + 1
}
function land(s, b, q, receiver) {
  cue(
    s,
    receiver && s.hopper ? 'skip' : b.sand ? 'sand' : 'soil',
    abs(q.vy),
    q.volume * (b.sand ? 1590 : 1820),
    q,
  )
  if (receiver && !s.event) {
    if (s.hopper) fillBin(s, b, q)
    b.delivered += q.volume
    b.credit += q.marked
    return
  }
  b.spilled += q.volume
  s.spilled = b.spilled / b.capacity
  if (!b.missed && !s.event) s.warn('Material outside the target · Recheck reach and swing', true)
  b.missed = true
  const u = Math.round((q.x - b.x) / b.step) + b.c,
    v = Math.round((q.z - b.z) / b.step) + b.c
  if (min(u, v) >= 4 && max(u, v) < b.n - 4) {
    let sum = 0
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) sum += max(0, 12 - i * i - j * j)
    const scale = q.volume / (sum * b.step * b.step)
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) b.heights[(j + v) * b.n + i + u] += scale * max(0, 12 - i * i - j * j)
    disturb(b, u - 4, u + 4, v - 4, v + 4)
  } else {
    let pile = b.spots.find((k) => hypot(k.x - q.x, k.z - q.z) < 0.61)
    if (!pile) {
      pile = { x: q.x, z: q.z, volume: 0 }
      b.spots.push(pile)
    }
    pile.volume += q.volume
    pile.x += ((q.x - pile.x) * q.volume) / pile.volume
    pile.z += ((q.z - pile.z) * q.volume) / pile.volume
  }
}
function fall(s, b, dt) {
  for (let i = b.flights.length - 1; i >= 0; i--) {
    const q = b.flights[i]
    q.age += dt
    q.x += dt * q.vx
    q.z += dt * q.vz
    q.y += dt * (q.vy - 4.905 * dt)
    q.vy -= dt * 9.81
    const x = abs(q.x - s.goal.x),
      z = abs(q.z - s.goal.z)
    if (s.hopper && q.y <= 0.82 && q.inside === undefined) q.inside = max(x, z) < 1.69 && q.aboveRim
    const receiver = s.hopper ? q.inside : hypot(x, z) < s.radius
    if (q.inside) {
      for (const axis of ['x', 'z']) {
        const d = q[axis] - s.goal[axis]
        if (abs(d) > 1.65) {
          q[axis] = s.goal[axis] + Math.sign(d) * 1.65
          q['v' + axis] *= -0.17
        }
      }
    }
    const floor = receiver
      ? s.hopper
        ? 0.102 + (b.bin?.[binIndex(s, q)] ?? 0)
        : min(0.62, Math.cbrt(b.delivered) * 0.44)
      : bedHeight(b, q.x, q.z)
    if (q.y > floor) continue
    land(s, b, q, receiver)
    b.flights.splice(i, 1)
  }
}
export function quota(s) {
  return s.clay.capacity * (s.job?.task?.quota ?? (s.job ? (s.clay.sand ? 0.6 : 0.4) : 0.12))
}
export function excavate(s, dt) {
  const b = s.clay,
    p = s.tool,
    last = b.last ?? p
  const pose = attachment(s.m, s)
  const dx = p.x - last.x,
    dz = p.z - last.z,
    dy = p.y - last.y
  if (!s.event) cut(s, b, dt, pose, dx, dz)
  b.last = { ...p, baseX: s.x, baseZ: s.z, c: pose.c, stick: s.stick, curl: s.curl }
  // The free surface loses support as the mouth rolls forward. Centrifugal
  // acceleration and chassis roll reduce the retained proportion. Clay breaks
  // away later than dry sand. No proximity test can hold the load in place.
  const radius = hypot(p.x - s.x, p.z - s.z)
  const inertia = Math.atan2(s.slewV ** 2 * radius + abs(s.sideAccel || 0) * 0.6, 9.81)
  const pitch = pose.c + inertia * 0.62 + abs(s.slope) * 0.52
  const tilt = max(s.tipAngle * 1.3, pitch)
  const open = saturate((tilt - (b.sand ? 0.44 : 0.56)) / (b.sand ? 0.77 : 0.87))
  const excess = b.volume - b.capacity * (1 - blend(open))
  if (excess > 1e-8) {
    const portion = min(excess, b.capacity * dt * (b.sand ? 2.35 : 1.72) * Math.sqrt(open))
    const volume = b.volume - portion < 1e-7 ? b.volume : portion
    const marked = (b.marked * volume) / b.volume
    b.marked -= marked
    b.volume -= volume
    s.spill = volume / (dt * b.capacity)
    s.unloading = true
    const angle = s.yaw + s.slew,
      co = cos(angle),
      si = sin(angle)
    const seed = ++b.seed
    const side = (hash(seed, 22) - 0.5) * 0.78
    const speed = (v) => max(-3.5, min(3.5, v / dt)) * 0.76
    const scatter = (hash(seed, 89) - 0.5) * 0.26
    // The continuous sheet leaves the cutting plate, just behind the teeth.
    const inset = pose.lip[2] * 0.175
    const offset = -inset * cos(pose.c)
    const lipY = p.y + inset * sin(pose.c) + 0.025
    b.flights.push({
      volume,
      marked,
      age: 0,
      seed,
      co,
      si,
      side,
      aboveRim: lipY >= 0.82,
      x: p.x + co * side + si * offset,
      y: lipY,
      z: p.z - si * side + co * offset,
      vx: speed(dx) + scatter * co,
      vz: speed(dz) - scatter * si,
      vy: min(0, speed(dy)) - 0.25,
    })
  }
  fall(s, b, dt)
  settleBin(b, dt)
  s.fill = saturate(b.volume / b.capacity)
  s.loaded = b.volume > 0
  if (s.event) return
  if (s.loaded) {
    if (!s.phase && (s.curl < 0.13 || s.liftV > 0.02 || s.fill > 0.96)) s.phase = 1
    if (s.phase > 0 && s.lift > 0.32) s.phase = hypot(p.x - s.goal.x, p.z - s.goal.z) <= s.radius ? 3 : 2
  } else if (!b.flights.length && s.unloading) {
    s.unloading = false
    s.phase = 0
    b.missed = false
    b.qualified = b.credit >= quota(s) - 1e-7
    if (b.qualified || s.job) s.finish()
    else s.warn('No complete delivery · Scoop another load')
  }
}
export function soilStep(s, dt) {
  const b = s.clay
  settle(b, dt)
  b.cutRate *= Math.exp(-dt * 9)
  // Integrate draft across the width. A lone tooth meeting the bank exerts
  // much less reaction than a full-width cut. Wet clay needs more breakout force.
  const yaw = s.yaw + s.slew,
    dx = (cos(yaw) * b.width) / 7,
    dz = (-sin(yaw) * b.width) / 7
  let sum = 0
  for (let i = -3; i <= 3; i++) sum += max(0, bedHeight(b, s.tool.x + i * dx, s.tool.z + i * dz) - s.tool.y)
  b.depth = sum / 7
  const draft = saturate(b.depth / 0.36) * (b.sand ? 0.38 : 0.5)
  b.drag += (draft - b.drag) * (1 - Math.exp(-11 * dt))
}
