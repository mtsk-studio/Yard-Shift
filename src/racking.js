// Rack members are world-space oriented boxes. The row envelope is only
// a broad phase, so a low fork can enter below a beam or between posts.
const { abs, min, max, sin, cos } = Math
export const rackDrills = [
  [
    'Right-angle putaway',
    'Collect the pallet, turn right into the cross aisle and put it in the one open rack bay. Reverse clear before lowering.',
  ],
  [
    'Reverse out and slot',
    'Back out of the pickup pocket with a low load. Turn left, square up beside stored cartons and place in the narrow empty bay.',
  ],
]
export const rackCount = (m) => (m.heel && m.maxLift >= 1.6 ? rackDrills.length : 0)
export function rackPractice(s, id) {
  const reverse = id === 1,
    side = reverse ? -1 : 1
  s.bay = { side, reverse, backed: 0 }
  s.shelf = reverse ? 1.21 : 0.96
  s.radius = reverse ? 0.11 : 0.16
  // Leave the rear counterweight room to swing on long-wheelbase trucks.
  const lock = (s.m.steerMax * Math.PI) / 180
  const radius = s.m.wheelbase / (s.m.variant === 'artic' ? 2 * Math.tan(0.38 * lock) : Math.tan(lock))
  const approach = (reverse ? 1.2 : 2.39 - s.m.heel + s.m.wheelbase * 0.5) - radius
  // The counterweight of a large handler swings toward the opposite row.
  s.x = s.source.x = min(0, reverse ? approach : max(-3.03, approach))
  s.source.z = reverse ? 1.8 : 0
  s.z = s.source.z + 7.6
  s.goal = { x: side * 4.92, z: reverse ? 10.7 : -9.45, y: s.shelf, yaw: (-side * Math.PI) / 2 }
  s.cones = s.cones.filter((o) => abs(o.z - s.goal.z) > 3 && abs(o.x - s.x) > s.m.width * 0.5 + 0.54)
  s.steps = [
    'Enter both pallet pockets',
    'Stop and lift clear',
    reverse ? 'Reverse out · Turn left to B' : 'Turn right · Place in rack B',
    'Back out and lower the forks',
  ]
  s.mass = Math.round((s.m.capacity * (reverse ? 0.49 : 0.39)) / 10) * 10
  s.updateFork()
}
// Across the opening and normal to its face. Positive depth is the aisle.
export function deckPoint(s, p) {
  const dx = p.x - s.goal.x,
    dz = p.z - s.goal.z
  return s.bay ? { x: s.bay.side * dz, z: -s.bay.side * dx } : { x: dx, z: dz }
}
export function inBay(s, p) {
  const q = deckPoint(s, p)
  return (
    abs(q.x) < s.radius &&
    abs(q.z) < 0.108 &&
    cos(p.yaw - s.goal.yaw) > 0.9945 &&
    (!s.bay.reverse || s.bay.backed >= 2.4)
  )
}
export function bayHint(s) {
  const { side, reverse, backed } = s.bay
  const q = deckPoint(s, s.source)
  if (reverse && backed < 2.4)
    return 'Keep low. Check behind and reverse ' + (2.4 - backed).toFixed(1) + ' m clear.'
  if (abs(q.x) > 2.5) return 'Carry low · Turn ' + (side > 0 ? 'right' : 'left') + ' toward bay B.'
  if (cos(s.fork.yaw - s.goal.yaw) < 0.9945) return 'Square the forks to the rack · Allow for rear swing.'
  if (abs(q.x) > s.radius)
    return 'Shift ' + (q.x > 0 ? 'left' : 'right') + ' ' + Math.round(abs(q.x) * 100) + ' cm along the rack.'
  if (q.z > 1.85) return 'Approach B slowly with the load low.'
  if (s.near) return 'Stop, level and lower onto the supports.'
  if (s.height < s.shelf + 0.15 || s.height > s.shelf + 0.49)
    return 'Stop · Set forks to ' + (s.shelf + 0.23).toFixed(2) + ' m.'
  return (q.z > 0 ? 'Creep forward ' : 'Reverse ') + Math.round(abs(q.z) * 100) + ' cm to centre the load.'
}

export function shelfModel(s) {
  const yaw = s.goal.yaw || 0,
    c = cos(yaw),
    t = sin(yaw)
  const narrow = s.bay?.reverse,
    legs = ['flt-scout', 'flt-vector', 'flt-extend'].includes(s.m.id)
  const space = s.bay ? max(narrow ? 1.58 : 1.77, legs ? s.m.width + 0.37 : 0) : 2.9
  const members = []
  function part(tag, x, y, z, w, h, d, finish, pry = false) {
    members.push({
      tag,
      x: s.goal.x + c * x + t * z,
      z: s.goal.z + c * z - t * x,
      bottom: y - h / 2,
      h: y + h / 2,
      w,
      d,
      yaw,
      finish,
      pry,
    })
  }
  // The two adjacent bays share a pair of upright columns.
  const bays = narrow ? [0, space] : [0]
  const posts = narrow ? [-0.5, 0.5, 1.5] : [-0.5, 0.5]
  const top = 3.31
  for (const ix of posts) {
    const x = ix * space
    for (const side of [-1, 1]) {
      part('Shelf upright', x, top / 2, side * 0.51, 0.104, top, 0.11, 'frame')
      part('Upright guard', x, 0.19, side * 0.51, 0.146, 0.38, 0.176, 'yellow')
      part('Anchor plate', x, 0.018, side * 0.51, 0.21, 0.036, 0.22, 'steel')
    }
    for (const height of [0.46, 1.54, 2.65]) part('Side rail', x, height, 0, 0.083, 0.08, 1.02, 'frame')
  }
  for (const ix of bays) {
    const x = ix * space
    for (const side of [-1, 1]) {
      part('Shelf beam', x, s.shelf - 0.088, 0.51 * side, space, 0.156, 0.091, 'beam', true)
      part('Shelf beam', x, 3.055, 0.51 * side, space, 0.145, 0.09, 'beam', true)
    }
    part('Shelf deck', x, s.shelf - 0.036, 0, space - 0.09, 0.072, 1.14, 'steel', true)
    if (s.bay) part('Back stop', x, s.shelf + 0.18, -0.786, space, 0.13, 0.062, 'yellow')
    if (ix) {
      part('Timber skid', x, s.shelf + 0.073, 0, 1.23, 0.146, 1.12, 'wood')
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          for (let layer = 0; layer < 2; layer++)
            part(
              'Stored carton',
              x + a * 0.29,
              s.shelf + 0.377 + layer * 0.463,
              b * 0.275,
              0.565,
              0.455,
              0.533,
              'carton',
            )
    }
  }
  const mid = narrow ? space / 2 : 0
  const shelf = {
    x: s.goal.x + c * mid,
    z: s.goal.z - t * mid,
    w: abs(c) * space * bays.length + abs(t) * 1.7 + 0.25,
    d: abs(t) * space * bays.length + abs(c) * 1.7 + 0.25,
    h: top,
    tag: 'Racking',
    members,
    stand: true,
    yawAxis: yaw,
    half: 0.55,
    count: narrow ? 1 : 0,
    slots: [],
  }
  s.displayShelf = shelf
  s.solids.push(shelf)
  if (narrow) {
    s.pickStop = { x: s.source.x, z: s.source.z - 1.16, w: 3.95, d: 0.52, h: 1.38, tag: 'Pickup barrier' }
    s.solids.push(s.pickStop)
  }
}

// Preserve the geometry of the beam face even when one tine is a few mm
// higher than the other. Check the actual overlap of each tilted tine.
export function forkBearing(s, beam, sat) {
  const f = s.fork,
    c = cos(f.yaw),
    t = sin(f.yaw)
  let count = 0,
    depth = 0
  for (const side of [-1, 1]) {
    let covered = 0
    for (let n = 0; n < 16; n++) {
      const x = s.forkSpacing * 0.5 * side,
        z = -0.58 + (n + 0.5) * 0.071
      const q = { x: f.x + x * c - z * t, z: f.z - x * t - z * c }
      if (sat(q, 0.107, 0.071, beam, f.yaw)) covered += 0.071
    }
    if (covered) {
      count++
      depth += covered
    }
  }
  return count * 0.5 * min(1, depth / max(1, count) / 0.065)
}
