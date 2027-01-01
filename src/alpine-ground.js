const { cos, sin, PI, floor, abs, hypot, min, max } = Math
export const seedRandom = (seed) => () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
export const hash = (x, y) => {
  let s = Math.imul(x, 1597334677) ^ Math.imul(y, 3812015801)
  s = Math.imul(s ^ (s >>> 15), 2246822519)
  return ((s ^ (s >>> 13)) >>> 0) / 4294967296
}
export function noise(x, z) {
  const i = floor(x),
    j = floor(z)
  let a = x - i,
    b = z - j
  a *= a * (3 - 2 * a)
  b *= b * (3 - 2 * b)
  return (
    (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) +
    (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b
  )
}
export const ramp = (x, a, b) => min(1, max(0, (x - a) / (b - a)))
export function mountain(x, z) {
  const d = hypot(x, z + 9)
  const u = x + noise(x * 0.019, z * 0.025) * 17,
    v = z + noise(x * 0.017 + 7, z * 0.027) * 14
  let ridge = 0,
    a = 0.57,
    f = 0.016
  for (let i = 0; i < 6; i++) {
    const n = 1 - abs(2 * noise(u * f + i, v * f * 0.8) - 1)
    ridge += a * n * n
    f *= 2.12
    a *= 0.49
  }
  const range = 1 + 0.21 * cos(Math.atan2(z + 9, x) * 5.2) + 0.09 * sin(x * 0.088 + z * 0.072)
  return -0.095 + ramp(d, 46, 69) * (0.35 + ridge * 6) + ramp(d, 66, 144) * (14 + ridge * 40) * range
}

export function forestLayout(rand, add) {
  for (let j = 0; j < 3; j++) {
    let n = 0
    for (let i = 0; i < 2400 && n < 780; i++) {
      const a = rand() * PI * 2,
        d = 48 + rand() * 81,
        x = d * cos(a),
        z = -9 + d * sin(a)
      const y = mountain(x, z)
      if (
        y > 17 ||
        abs(mountain(x + 1, z) - y) > 0.98 ||
        abs(mountain(x, z + 1) - y) > 0.98 ||
        noise(x * 0.069, z * 0.069) < 0.373
      )
        continue
      const h = (3.1 + rand() * 8.3) * (1 - 0.48 * ramp(y, 13, 26))
      const angle = a + rand() * 2
      const hue = 0.23 + rand() * 0.078,
        saturation = 0.27 + rand() * 0.112,
        value = 0.782 + rand() * 0.181
      add(j, n++, x, y, z, h, angle, hue, saturation, value)
    }
  }
}

// Interpolate the same two triangles per cell as the 390 m terrain mesh.
// The height cache is shared by all flights and filled only along the route.
const cell = 390 / 254,
  samples = new Float32Array(255 * 255).fill(NaN)
function height(i, j) {
  const k = i + 255 * j
  if (Number.isNaN(samples[k])) samples[k] = mountain(i * cell - 195, j * cell - 195)
  return samples[k]
}
export function ground(x, z) {
  if (x * x + (z + 9) ** 2 < 43 * 43) return 0
  const a = min(253.999, max(0, (x + 195) / cell)),
    b = min(253.999, max(0, (z + 195) / cell))
  const i = floor(a),
    j = floor(b),
    u = a - i,
    v = b - j
  return max(
    0,
    u + v <= 1
      ? height(i, j) * (1 - u - v) + height(i + 1, j) * u + height(i, j + 1) * v
      : height(i + 1, j + 1) * (u + v - 1) + height(i + 1, j) * (1 - v) + height(i, j + 1) * (1 - u),
  )
}
export const clearPad = (s, x, z) => s.platform && hypot(s.goal.x - x, s.goal.z - z) < 12
let forest
const bin = (x, z) => floor(x / 12) + 50 * floor(z / 12)
function nearby(s, x, z) {
  const key = bin(x, z)
  if (s.airSector !== key) {
    if (!forest) {
      forest = new Map()
      forestLayout(seedRandom(8261), (j, n, x, y, z, h) => {
        const k = bin(x, z)
        if (!forest.has(k)) forest.set(k, [])
        forest.get(k).push({ x, z, base: y - 0.505, h, top: y + h - 0.505 })
      })
    }
    s.airSector = key
    s.trees = []
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const entries = forest.get(key + i + j * 50)
        if (entries) for (const t of entries) if (!clearPad(s, t.x, t.z)) s.trees.push(t)
      }
  }
  return s.trees
}
export function skidFloor(s, q) {
  if (!s.platform) return 0
  let top = 0
  const c = cos(s.cargoYaw),
    t = sin(s.cargoYaw)
  if (!s.loaded) return ground(q.x, q.z)
  for (const a of [-1, 0, 1])
    for (const b of [-1, 0, 1]) {
      top = max(top, ground(q.x + 1.15 * a * c + 0.77 * b * t, q.z - 1.15 * a * t + 0.77 * b * c))
    }
  return top
}
export function alpineContact(s, head) {
  if (!s.platform || hypot(head.x, head.z + 9) < 29) return false
  const c = cos(s.heading),
    t = sin(s.heading),
    u = sin(s.bank),
    v = sin(s.airPitch),
    cb = cos(s.bank),
    cp = cos(s.airPitch)
  function hit(part, o) {
    s.contact = { part, object: o, p: head }
    return true
  }
  const ridge = { tag: 'Mountain slope' },
    pine = { tag: 'Pine canopy' }
  // Rotate in the same YXZ order as the airframe. Include the low side
  // of a banked disc as well as the wheel, tail and centre stations.
  function probe(x, y, z, r, part) {
    const dx = x * cb - y * u,
      dy = x * u + y * cb,
      dz = dy * v + z * cp
    const X = head.x + dx * c + dz * t,
      Z = head.z + dz * c - dx * t,
      Y = head.y + dy * cp - z * v
    if (Y - r < ground(X, Z)) return hit(part, ridge)
    if (Y - r < 26)
      for (const tree of trees) {
        if (Y > tree.top + r || abs(X - tree.x) > r + 2.8) continue
        if (hypot(X - tree.x, Z - tree.z) < r + max(0.13, (tree.top - Y) * 0.22)) return hit(part, pine)
      }
    return false
  }
  const trees = head.y < 33 ? nearby(s, head.x, head.z) : []
  const alt = head.y - ground(head.x, head.z)
  if (alt < 35) {
    if (
      probe(0, -1.47, -4.91, 0.34, 'Nose wheel') ||
      probe(0, 0.12, -5.8, 0.68, 'Nose') ||
      probe(0, 0.82, -2, 1.36, 'Fuselage') ||
      probe(0, 1.74, 8.9, 0.68, 'Tail boom') ||
      probe(0.85, 3.45, 13.5, 2.02, 'Tail rotor')
    )
      return true
    for (const side of [-1, 1]) if (probe(side * 2.61, -1.47, 1.04, 0.434, 'Landing gear')) return true
    for (let i = 0; i < 32; i++) {
      const theta = (i * PI) / 16
      for (const d of [10.51, 8.6, 6.6, 4.6, 2.6])
        if (probe(d * cos(theta), 3.52, d * sin(theta), 0.53, 'Rotor disc')) return true
    }
  }
  return false
}
export function cableContact(s, head, hook) {
  const dx = hook.x - head.x,
    dz = hook.z - head.z,
    dy = hook.y - head.y
  // The steel line has its own radius, independent of cargo dimensions.
  for (const o of s.solids) {
    if (hook.y > o.h + 0.04 || head.y < (o.bottom || 0)) continue
    let lo = 0,
      hi = 1
    for (const [p, v, r] of [
      [head.x - o.x, dx, o.w / 2 + 0.04],
      [head.z - o.z, dz, o.d / 2 + 0.04],
      [head.y - (o.h + (o.bottom || 0)) * 0.5, dy, (o.h - (o.bottom || 0)) * 0.5],
    ]) {
      if (abs(v) < 1e-7) {
        if (abs(p) > r) lo = 2
        continue
      }
      const a = (-r - p) / v,
        b = (r - p) / v
      lo = max(lo, min(a, b))
      hi = min(hi, max(a, b))
    }
    if (lo < hi) return o.tag
  }
  if (!s.platform) return ''
  if (hook.y < 27 && hypot(hook.x, hook.z + 9) > 44) {
    for (const tree of nearby(s, hook.x, hook.z)) {
      if (hook.y > tree.top + 1.9) continue
      const w = s.loaded ? 1.18 : 0.18
      if (hypot(hook.x - tree.x, hook.z - tree.z) < w + max(0.16, (tree.top - hook.y + 1.9) * 0.21))
        return 'Pine canopy'
    }
  }
  const steps = Math.ceil(hypot(dx, dz) * 1.3)
  for (let i = 1; i < steps; i++) {
    const t = i / steps
    if (head.y + t * dy < ground(head.x + dx * t, head.z + dz * t) + 0.04) return 'Mountain slope'
  }
  return ''
}
