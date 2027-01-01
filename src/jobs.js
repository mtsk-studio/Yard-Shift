// Extended shifts append to the original numbered exercises. Existing records keep their keys.
import { ridgePad } from './ridge-pad.js'
import { challenge, challengeStart } from './challenges.js'
import { accessPose, articulated } from './access.js'
import { attachment } from './heavy-kinematics.js'

const { sin, cos, hypot, abs, min, max, PI } = Math
const rad = PI / 180
const point = (x, z, y = 0) => ({ x, z, y })
const gap = (a, b) => hypot(a.x - b.x, a.z - b.z)
export const jobStart = (m) =>
  m.project ? 10 : m.access ? 2 : m.rig ? 3 : m.heel ? (m.variant === 'jack' ? 6 : 7) : 5
export const climates = ['day', 'day', 'dusk', 'day', 'rain', 'dusk', 'day', 'rain', 'day', 'dusk']
const isStrip = (m) => m.kind === 'dozer' || m.kind === 'roller'
const flatbed = (m) => m.heel && m.maxLift >= 1.42 && m.variant !== 'jack'
const jobNames = {
  freight: [
    'Eastbound freight',
    'Weighbridge stop',
    'Blind corner',
    'North loop',
    'Wet chicane',
    'Night dispatch',
    'Switchback run',
    'Last collection',
  ],
  crane: [
    'Clear the stock',
    'Long radius',
    'Return swing',
    'Two elevations',
    'Rain window',
    'Dusk handover',
    'Across the yard',
    'Blind side landing',
  ],
  rail: [
    'Runway crossing',
    'Far aisle',
    'Return traverse',
    'Two elevations',
    'Diagonal transfer',
    'Night shift',
    'Double traverse',
    'Last girder',
  ],
  sea: [
    'Pier transfer',
    'Outer berth',
    'Return swing',
    'Harbour approach',
    'Rain at the quay',
    'Evening tides',
    'Wide transfer',
    'Last sailing',
  ],
  air: [
    'Valley crossing',
    'Ridge supply',
    'Return flight',
    'Climb and descend',
    'Rain corridor',
    'Dusk delivery',
    'Mountain circuit',
    'Valley relay',
  ],
  access: [
    'Twin fittings',
    'West panel row',
    'Upper gallery',
    'Three landings',
    'Wet service bay',
    'Evening rounds',
    'Alternating bays',
    'Full facade',
  ],
  dig: [
    'Twin cuts',
    'West spoil skip',
    'Outer bank',
    'Deep pockets',
    'Wet trench',
    'Dusk excavation',
    'Split face',
    'Final clearance',
    'Parallel trenches',
    'Dogleg drainage',
  ],
  strip: [
    'Twin lanes',
    'Offset return',
    'Centre strip',
    'Boundary lines',
    'Wet formation',
    'Split section',
    'Cross-yard return',
    'Full roadbed',
  ],
}
const group = (m) =>
  m.access
    ? 'access'
    : m.rig === 'air'
      ? 'air'
      : m.rig === 'float'
        ? 'sea'
        : m.kind === 'gantry'
          ? 'rail'
          : m.pivot
            ? 'crane'
            : m.kind === 'excavator'
              ? 'dig'
              : isStrip(m)
                ? 'strip'
                : 'freight'
export function jobSite(m, n) {
  if (m.access) return n % 2 ? 'terminal' : 'facade'
  if (m.rig) return m.rig === 'air' ? 'airfield' : m.rig === 'float' ? 'port' : 'works'
  if (m.pivot) return 'rigging'
  if (m.kind === 'excavator') return 'mud'
  return isStrip(m) ? 'roadbed' : 'transfer'
}
// Waypoints are chassis centres. A stop is a timed standstill, a signal also needs a horn.
// Keep approaches long enough for the largest articulated truck to straighten its rear axle.
const roads = [
  {
    start: 0,
    via: [
      [0, 12],
      [5, 1],
      [10, -9],
    ],
    end: [10, -25],
    blocks: [
      [-4, -12],
      [17, 4],
    ],
    brief: 'Change lanes around the freight stacks.',
  },
  {
    start: -13,
    via: [
      [-13, 13],
      [-9, 4],
      [0, 0, 'stop'],
      [9, -4],
      [13, -13],
    ],
    end: [13, -25],
    blocks: [
      [-13, -9],
      [13, 9],
    ],
    brief: 'Cross the yard and stop on the weighbridge.',
  },
  {
    start: 15,
    via: [
      [15, 12],
      [12, 3],
      [2, 0, 'signal'],
      [-7, -3],
      [-10, -13],
    ],
    end: [-10, -24],
    blocks: [
      [14, -9],
      [-11, 9],
      [1, 10],
    ],
    brief: 'Stop and sound the horn at the blind corner.',
  },
  {
    start: -13,
    via: [
      [-13, 8],
      [-13, -12],
      [-8, -22],
      [0, -25, 'stop'],
      [9, -21],
      [13, -12],
      [13, 5],
    ],
    end: [13, 21],
    blocks: [
      [0, 9],
      [0, 1],
      [0, -7],
    ],
    brief: 'Make a wide U-turn around the centre island. Stop at the far end.',
  },
  {
    start: 0,
    via: [
      [0, 15],
      [-6, 5],
      [-10, 0, 'stop'],
      [-3, -8],
      [5, -13],
    ],
    end: [6, -26],
    blocks: [
      [6, 3],
      [-16, -13],
    ],
    brief: 'Thread the wet bends and pause in the west bay.',
  },
  {
    start: 14,
    via: [
      [14, 14],
      [8, 4],
      [0, 1, 'signal'],
      [-11, 1],
      [-18, -6],
      [-18, -16],
    ],
    end: [-18, -26],
    blocks: [
      [14, -10],
      [-12, 11],
      [1, -10],
    ],
    brief: 'Cross two aisles. Stop and sound the horn at the junction.',
  },
  {
    start: -14,
    via: [
      [-14, 11],
      [-9, 1],
      [1, -3, 'stop'],
      [10, -7],
      [14, -16],
      [9, -25],
      [0, -27],
      [-11, -23],
      [-15, -13],
    ],
    end: [-15, -1],
    blocks: [
      [0, -15],
      [14, 6],
    ],
    brief: 'Clear the scale, circle the island and return along the west lane.',
  },
  {
    start: -21,
    via: [
      [-21, 15],
      [-16, 7],
      [-10, 5, 'signal'],
      [-4, 2],
      [0, -4],
    ],
    end: [0, -22],
    blocks: [
      [-20, -7],
      [3, 15],
      [12, -2],
    ],
    brief: 'Signal at dispatch and line up in the centre lane.',
  },
]
const lanes = [
  [-3, 3],
  [5, -5],
  [0, 5, -5],
  [-8, 8],
  [-6, 0, 6],
  [7, -7, 0],
  [-9, 3, -3, 9],
  [9, -9, 3, -3, 0],
]
const cuts = [
  [0, 0.31],
  [0.29, -0.29],
  [-0.34, 0.35, 0],
  [0, -0.37, 0.36],
  [0.32, 0, -0.33],
  [-0.24, 0.23, 0],
  [0.41, -0.4, 0.14, -0.15],
  [-0.42, 0.43, -0.14, 0.15],
]
// The sequence is the work order, not a suggested path. The operator chooses the line between points.
const fixtures = [
  [
    [0, 0.33],
    [0, 0.64],
  ],
  [
    [-4, 0.58],
    [-4, 0.32],
  ],
  [
    [3, 0.44],
    [3, 0.72],
    [3, 0.57],
  ],
  [
    [-5, 0.46],
    [0, 0.65],
    [5, 0.32],
  ],
  [
    [3, 0.69],
    [-3, 0.41],
    [-3, 0.63],
  ],
  [
    [-4, 0.33],
    [-4, 0.61],
    [4, 0.67],
    [4, 0.42],
  ],
  [
    [5, 0.48],
    [-5, 0.68],
    [5, 0.73],
    [-5, 0.36],
  ],
  [
    [-5, 0.63],
    [-5, 0.35],
    [0, 0.72],
    [5, 0.42],
    [5, 0.67],
  ],
]
// Last coordinate is the landing point. Other coordinates have a minimum hook height in metres.
const flights = [
  [
    [0, -14, 6],
    [7, -16],
  ],
  [
    [-6, -18, 9],
    [2, -24, 11],
    [9, -26],
  ],
  [
    [1, -12, 7],
    [6, -6, 8],
    [4, 2],
  ],
  [
    [-4, -20, 12],
    [6, -20, 9],
    [9, -9],
  ],
  [
    [-1, -4, 8],
    [-6, 1, 6],
    [4, 4],
  ],
  [
    [2, -16, 8],
    [10, -22, 11],
    [4, -27],
  ],
  [
    [-6, -20, 12],
    [1, -26, 13],
    [10, -19, 10],
    [8, -5],
  ],
  [
    [-1, -4, 7],
    [8, -7, 10],
    [8, -21, 13],
    [0, -26, 9],
    [-6, -19],
  ],
]
const traverses = [
  [
    [0, 9],
    [5, 9],
  ],
  [
    [-3.8, 13],
    [1, 14],
    [5, 14],
  ],
  [
    [1, 9],
    [3, 6],
    [-2, 6],
  ],
  [
    [-1, 6],
    [3, 7],
    [4, 12],
  ],
  [
    [-1, 12],
    [3, 10],
    [5, 6],
  ],
  [
    [-4, 6],
    [0, 6],
    [4, 10],
    [2, 14],
  ],
  [
    [0, 12],
    [5, 12],
    [5, 6],
    [-4, 6],
  ],
  [
    [-4, 13],
    [4, 13],
    [4, 6],
    [-1, 6],
    [1, 10],
  ],
]
// Angle and radius factor relative to the actual rig. No boom gets a fictional extension.
const swings = [
  [
    [-30, 1],
    [-63, 1],
  ],
  [
    [27, 1],
    [54, 1.08],
    [74, 1.11],
  ],
  [
    [-28, 1.06],
    [14, 1],
    [61, 0.94],
  ],
  [
    [32, 0.97],
    [64, 0.94],
    [86, 1.04],
  ],
  [
    [-22, 1.04],
    [-52, 0.95],
    [-83, 0.98],
  ],
  [
    [24, 1],
    [50, 1.09],
    [76, 1],
    [91, 0.94],
  ],
  [
    [-24, 1.06],
    [20, 1],
    [57, 0.95],
    [82, 1.06],
  ],
  [
    [32, 1],
    [8, 1.08],
    [-29, 1.04],
    [-58, 0.96],
    [-91, 1],
  ],
]
const challengesPerMachine = 10
export const shiftCount = (m) => jobNames[group(m)].length + challengesPerMachine
export function shiftList(m) {
  const g = group(m)
  return jobNames[g]
    .map((title, i) => {
      let text
      if (g === 'freight') {
        const verb = m.heel
          ? 'Collect the pallet.'
          : m.kind === 'loader'
            ? 'Fill the bucket.'
            : m.kind === 'mixer'
              ? 'Reverse the mixer.'
              : 'Haul the aggregate.'
        const end = m.heel
          ? i === 7 && flatbed(m)
            ? 'Load the flatbed'
            : 'Deliver to B'
          : m.kind === 'mixer'
            ? 'Pour and stow'
            : m.kind === 'loader'
              ? 'Empty the bucket'
              : 'Tip and lower'
        text = verb + ' ' + roads[i].brief + ' ' + end + ', then park.'
      } else if (g === 'dig' && i >= 8)
        text =
          (i === 8
            ? 'Cut two parallel trenches, three sections each.'
            : 'Follow two dogleg trenches, four sections each.') +
          ' Work from far to near. Fill at least 60% on each mark and tip into the skip.'
      else if (g === 'dig')
        text =
          'Cut ' +
          cuts[i].length +
          ' marked pockets of clay. Swing ' +
          (i % 2 ? 'left' : 'right') +
          ' and empty each bucket into the skip.'
      else if (g === 'strip')
        text =
          (m.kind === 'roller' ? 'Compact ' : 'Grade ') +
          lanes[i].length +
          ' strips in sequence. Return to the approach between passes.'
      else if (g === 'access')
        text =
          'Inspect ' +
          fixtures[i].length +
          ' fittings across ' +
          new Set(fixtures[i].map((f) => f[0])).size +
          ' base position' +
          (i < 3 ? '' : 's') +
          '. Hold at each target, then fold and stow.'
      else {
        const count = (g === 'air' ? flights : g === 'rail' ? traverses : swings)[i].length - 1
        const verb =
          g === 'air'
            ? 'Fly the sling'
            : g === 'sea'
              ? 'Slew between berths'
              : m.rig === 'tandem'
                ? 'Balance both hoists'
                : g === 'rail'
                  ? 'Traverse the shop'
                  : 'Slew and adjust radius'
        text =
          verb +
          ' through ' +
          count +
          ' clearance ' +
          (count === 1 ? 'gate' : 'gates') +
          '. ' +
          (i > 1 ? 'Steady the load at HOLD. ' : '') +
          'Land ' +
          (g === 'crane' && i % 2 ? 'on the raised deck.' : 'on B.')
      }
      return [title, text]
    })
    .concat(
      Array.from({ length: challengesPerMachine }, (_, index) => {
        const t = challenge(m, g, index)
        return [t.title, t.brief]
      }),
    )
}
export function initJob(s, i) {
  const m = s.m,
    type = group(m)
  const index = i - challengeStart(m),
    task = index >= 0 ? challenge(m, type, index) : null
  s.job = {
    i,
    type,
    task,
    weather: task?.weather ?? climates[i],
    gates: [],
    blocks: [],
    next: 0,
    hold: 0,
    round: 0,
    rounds: 1,
    delivered: false,
    signal: false,
    fraction: task?.fraction ?? [0.32, 0.46, 0.4, 0.5, 0.42, 0.55, 0.5, 0.57, 0.21, 0.19][i],
  }
  s.title = task?.title ?? jobNames[type][i]
  s.weather = s.job.weather
  s.cones = []
  const j = s.job
  if (type === 'freight') {
    // Long articulated dump trucks need a wider sweep through the wet west bend.
    const road =
      task?.road ??
      (i === 4 && m.kind === 'tipper' && m.drive === 'articulated'
        ? {
            ...roads[i],
            via: [
              [0, 15],
              [-5, 6],
              [-7, 0, 'stop'],
              [-4, -9],
              [3, -15],
            ],
            end: [7, -25],
          }
        : roads[i])
    const returnTrip = task ? road.returnTrip : i === 3 || i === 6,
      dir = returnTrip ? -1 : 1
    s.x = road.start
    s.z = 30
    s.source = { ...point(s.x, 21), yaw: 0 }
    s.goal = point(...road.end)
    if (m.kind === 'mixer') {
      // A deployed chute reaches 6.22 m behind the chassis. Aim along the final lane,
      // including the southbound return on shifts four and seven.
      j.alignment = point(s.goal.x, s.goal.z + dir * 6.22)
      s.goal.x += task?.chute ?? [0, 0.85, -0.7, 0.5, -0.86, 1.21, 0.93, 0][i]
    }
    s.radius = m.heel
      ? task
        ? index < 5
          ? 0.72
          : 0.58
        : [1.2, 1, 0.87, 0.9, 0.85, 0.72, 0.79, 0.62][i]
      : m.kind === 'mixer'
        ? 0.83
        : m.kind === 'tipper'
          ? 1.8
          : 1.65
    if (i === 7 && flatbed(m)) {
      s.flatbed = true
      s.shelf = 1.18
      s.goal = point(0, -11.25, s.shelf)
      s.radius = 0.32
      s.steps[2] = 'Load the waiting flatbed'
    }
    const wide = m.width > 2.5 || m.length > 6
    j.gates = road.via.map(([x, z, action]) => ({
      ...point(x, z),
      r: (wide ? 3.65 : 2.7) - (i >= 4 ? 0.3 : 0),
      action,
    }))
    j.start = point(s.x, s.z)
    const at = [j.start, ...j.gates, s.goal]
    j.gates.forEach((g, k) => {
      const a = at[k],
        b = at[k + 2]
      g.yaw = Math.atan2(a.x - b.x, a.z - b.z)
      const width = max(
        2.5,
        m.width * 0.5 + m.length * 0.16 + (i < 3 ? 1.65 : 1.15) + (wide && i === 4 ? 0.8 : 0),
      )
      for (const side of [-1, 1])
        s.cones.push({
          x: g.x + side * width * cos(g.yaw),
          z: g.z - side * width * sin(g.yaw),
          vx: 0,
          vz: 0,
          tilt: 0,
          spin: 0,
          yaw: 0,
          struck: false,
        })
    })
    j.plates = j.gates.filter((g) => g.action === 'stop')
    j.blocks = road.blocks.map(([x, z]) => ({ x, z, w: 2.64, d: 6.2, h: 2.65, tag: 'Freight container' }))
    for (const x of [-28, 28])
      for (const z of [-24, -12, 0, 12, 24])
        j.blocks.push({ x, z, w: 2.64, d: 6.2, h: 2.65, tag: 'Freight container' })
    // Clear the delivery face before parking. Dumpers drive through, mixers pull away.
    j.park = point(road.end[0], s.goal.z + dir * (m.kind === 'tipper' ? -9.5 : m.kind === 'mixer' ? 14 : 11))
    j.park.r = wide ? 2.85 : 2.2
    if (m.kind === 'tipper') j.park.z = max(-33.7, min(33.7, j.park.z))
    if (m.heel) s.updateFork()
    else s.updateTool()
  } else if (type === 'access') {
    const sites = task?.stations ?? fixtures[i]
    j.rounds = sites.length
    j.fraction = task?.fraction ?? 0.32 + i * 0.043
    const folded = articulated(m)
    j.stations = sites.map(([base, lift], k) => {
      const extension = m.boom ? 0.22 + ((k + i) % 3) * 0.115 : m.scissor ? 0.24 + ((i + k) % 3) * 0.24 : 0
      const elbow = folded ? 0.18 + lift * 0.5 : 0
      const slew = m.boom
        ? base === 0
          ? k % 2
            ? -0.24
            : 0.2
          : Math.sign(base) * (0.14 + 0.035 * min(7, i))
        : 0
      const [x, y, z] = accessPose(m, { lift, extension, elbow, slew }).tip
      return { base: point(base, 1.8), goal: point(x + base, z + 1.8, y), lift, extension, elbow, slew }
    })
    j.wall = Math.min(-2.7, ...j.stations.map((t) => t.goal.z - 1.55), accessPose(m, {}).tip[2] + 0.25)
    s.x = j.stations[0].base.x
    s.z = 16
    setStation(s)
  } else if (type === 'strip') {
    j.strips = task?.strips ?? lanes[i]
    j.rounds = j.strips.length
    s.x = j.strips[0]
    s.z = 14
    s.radius = task?.tolerance ?? (i < 4 ? 1.42 : 1.08)
    s.source = point(s.x, 0)
    s.goal = point(s.x, -12)
    s.updateTool()
  } else if (type === 'dig') {
    const sand = s.clay.sand
    j.fraction = task?.fraction ?? [0.26, 0.31, 0.33, 0.35, 0.29, 0.32, 0.24, 0.28, 0.21, 0.19][i]
    j.swing =
      (i % 2 ? 1 : -1) * (task?.swing ?? [1.42, 1.5, 1.72, 1.87, 2.18, 2.13, 2.38, 2.47, 2.22, 2.42][i])
    const [x, , z] = attachment(m, { lift: 0.68, curl: 0.78, slew: j.swing }).tip
    s.goal = point(s.x + x, s.z + z, 0.77)
    const mark = (slew, stick = 0, path = 0, section = 0) => {
      const [x, , z] = attachment(m, { lift: 0.085, curl: 0.22, slew, stick }).tip
      return { ...point(s.x + x, s.z + z, sand ? 1.14 : 0.55), slew, stick, path, section }
    }
    if (sand) {
      const parallel = i === 8
      const reaches = task?.reaches ?? (parallel ? [0.49, 0.035, -0.49] : [0.55, 0.19, -0.19, -0.58])
      j.cuts = [1, -1].flatMap((sign, index) =>
        reaches.map((stick, k) => {
          const [x, , z] = attachment(m, { lift: 0.085, curl: 0.22, stick }).tip
          const lateral = sign * (task?.offsets[k] ?? (parallel ? 1.01 : [1.56, 1.16, 0.78, 0.79][k]))
          const slew = Math.atan2(x, -z) + Math.asin(lateral / hypot(x, z))
          return mark(slew, stick, index + 1, k + 1)
        }),
      )
      s.steps[0] = 'Dig the marked section'
    } else j.cuts = cuts[i].map((a) => mark(a))
    j.rounds = j.cuts.length
    s.source = j.cuts[0]
    s.radius = i > 5 ? 1.12 : 1.34
  } else {
    const air = type === 'air',
      rail = type === 'rail',
      sea = type === 'sea'
    const radius = hypot(s.head.x, s.head.z)
    const marks = air
      ? (task?.marks ?? flights[i]).map((p) => point(...p))
      : rail
        ? (task?.marks ?? traverses[i]).map(([x, d]) => point(x, -d))
        : (task?.marks ?? swings[i]).map(([a, f]) =>
            point(-sin(a * rad) * radius * f, -cos(a * rad) * radius * f),
          )
    s.goal = marks.pop()
    if (type === 'crane' && i % 2) s.goal.y = s.deck = 0.86
    if (sea) s.berths = [{ ...s.source }, { ...s.goal }]
    j.gates = marks.map((p, k) => ({
      ...p,
      y: air ? p.y : sea ? 5.2 + (k % 2) * 0.8 : min(s.head.y - 2, 3.45 + ((k + i) % 3) * 0.64),
      r: air ? 2.45 : rail ? 1.11 : sea ? 1.68 : min(1.52, radius * 0.147),
      action: i > 1 && (k === marks.length - 1 || (task && k === 1)) ? 'steady' : null,
    }))
    if (type === 'crane' || type === 'rail') {
      for (const g of j.gates) {
        if (gap(g, s.goal) < 4.8 || gap(g, s.source) < 4.5 || j.blocks.some((b) => gap(g, b) < 3.2)) continue
        if (m.rig === 'tandem' && (abs(g.x - s.goal.x) < 2.4 || abs(g.x - s.source.x) < 2.4)) continue
        j.blocks.push({ x: g.x, z: g.z, h: 1.06, w: 2.42, d: 1.42, tag: 'Steel stock' })
      }
    }
    s.radius = air || sea ? 1.36 : i > 4 ? 0.88 : 1.08
    if (m.rig === 'tandem' && i > 2) s.trim = (i % 2 ? 1 : -1) * 0.32
    if (air) s.steps[2] = 'Fly to the landing pad'
    if (air && task) ridgePad(s)
    if (sea) s.steps[2] = 'Move to the receiving berth'
  }
}

function setStation(s) {
  const t = s.job.stations[s.job.round]
  s.source = t.base
  s.goal = t.goal
  s.targetLift = t.lift
  s.targetReach = t.extension
  s.targetSlew = t.slew
  s.targetBend = t.elbow
  s.updateTool()
}
export function advanceJob(s) {
  const j = s.job
  if (j.park) {
    if (!j.delivered) {
      j.delivered = true
      j.unload = { ...s.tool }
      s.alertEnd = 0
    }
    return false
  }
  if (j.cuts && !s.clay.qualified) {
    s.unloading = false
    s.clay.volume = s.clay.marked = s.fill = 0
    s.phase = 0
    s.warn('Partial delivery · Repeat the marked cut')
    return false
  }
  if (j.round + 1 >= j.rounds) return true
  j.round++
  s.phase = 0
  s.alertEnd = 0
  if (j.type === 'access') {
    s.inspected = s.dwell = 0
    setStation(s)
  } else if (j.type === 'strip') {
    s.passes = s.density = s.peakCompaction = 0
    s.source = point(j.strips[j.round], 0)
    s.goal = point(s.source.x, -12)
    j.approach = { ...point(s.source.x, 12), r: 3 }
  } else if (j.type === 'dig') {
    s.unloading = false
    s.clay.volume = s.clay.marked = 0
    s.fill = 0
    s.clay.credit = 0
    s.source = j.cuts[j.round]
  }
  return false
}
export function checkpoint(s) {
  const j = s.job
  if (!j || s.done) return null
  if (j.delivered) return j.park
  if (j.approach) return j.approach
  return s.loaded ? j.gates[j.next] : null
}
export const cleared = (s) => !s.job || s.job.next === s.job.gates.length
export function gateDistance(s, g) {
  return gap(s.m.pivot ? s.hook : s, g)
}
export function updateJob(s, dt, k) {
  const j = s.job,
    g = checkpoint(s)
  if (!g || s.done || s.event) {
    j.signal = false
    j.hold = 0
    return
  }
  const inside = gateDistance(s, g) <= g.r
  if (j.delivered) {
    const stowed = s.m.heel
      ? s.height < 0.3 && s.reach < 0.05
      : s.m.kind === 'loader'
        ? s.lift < 0.31 && s.curl < 0.25
        : s.lift < 0.025
    if (inside && stowed && !s.loaded && abs(s.speed) < 0.06 && s.parked) s.complete()
    return
  }
  if (j.approach) {
    if (inside && (s.m.kind === 'roller' ? !s.vibrate : s.lift > 0.16)) j.approach = null
    return
  }
  if (j.task && inside && g.action === 'slow') {
    j.zonePeak = max(j.zonePeak || 0, abs(s.speed))
    if (abs(s.speed) > 1.2 && !g.fast) {
      g.fast = true
      s.warn('Speed zone · Enter at 4.3 km/h or below', true)
    }
  }
  const crane = s.m.pivot
  const clear = crane
    ? s.hook.y >= g.y && abs(s.trim) < 0.19
    : s.m.heel
      ? s.height < 0.61 && s.reach < 0.18
      : s.m.kind === 'loader'
        ? s.lift < 0.51
        : s.lift < 0.04
  const stop = abs(s.speed) < 0.1
  if (inside && stop && (k.KeyB || s.hornTime > 0) && g.action === 'signal') j.signal = true
  if (!inside) j.signal = false
  const stable =
    g.action === 'steady'
      ? s.swing < (j.task ? 3 : 4) && hypot(s.vx, s.vz) < 0.34
      : g.action === 'slow'
        ? abs(s.speed) <= 1.2 && abs(s.speed) > 0.06
        : !g.action || stop
  j.hold = inside && clear && stable ? j.hold + dt : 0
  if (j.hold >= (g.action ? (j.task?.dwell ?? 0.72) : dt) && (g.action !== 'signal' || j.signal)) {
    j.hold = 0
    j.signal = false
    j.next++
    s.alertEnd = 0
  }
}
export function gateLabel(s, g) {
  if (s.job.delivered) return 'Park in P · Set brake'
  if (s.job.approach) return 'Return to the approach'
  const count = s.job.next + 1 + ' / ' + s.job.gates.length
  return (
    ({ slow: 'Creep ≤ 4.3 km/h', stop: 'Weigh in', signal: 'Stop & sound horn', steady: 'Settle load' }[
      g.action
    ] || 'Gate') +
    ' · ' +
    count +
    (s.m.pivot ? ' · ≥' + (Math.ceil(10 * g.y) / 10).toFixed(1) + ' m' : '')
  )
}
export function airVector(s, g) {
  const x = g.x - s.hook.x,
    z = g.z - s.hook.z
  const right = x * cos(s.heading) - z * sin(s.heading),
    ahead = -z * cos(s.heading) - x * sin(s.heading)
  const fmt = (d) => (abs(d) < 2 ? Math.round(abs(d) * 100) + ' cm' : abs(d).toFixed(1) + ' m')
  return (right > 0 ? 'Right ' : 'Left ') + fmt(right) + ' · ' + (ahead > 0 ? 'Fwd ' : 'Back ') + fmt(ahead)
}
export function gateHint(s, g, touch) {
  const d = gateDistance(s, g)
  const left = d.toFixed(1) + ' m · '
  if (s.job.delivered) {
    if (s.m.kind === 'loader' && (s.lift >= 0.31 || s.curl >= 0.25)) return 'Lower and curl the bucket back.'
    if (s.m.heel && (s.height >= 0.3 || s.reach >= 0.05)) return 'Lower and retract the forks.'
    if (s.parked && d > g.r) return touch ? 'Release Park.' : 'Release the parking brake (K).'
    return d > g.r
      ? left + 'Move the chassis to P.'
      : 'Stop and set ' + (touch ? 'Aux → Park.' : 'the parking brake (K).')
  }
  if (s.parked) return touch ? 'Release Park.' : 'Release the parking brake (K).'
  if (s.job.approach) return left + 'Return with the tool off or raised.'
  if (s.m.pivot) {
    if (abs(s.trim) > 0.18) return 'Level hoist B with ' + (touch ? 'Aux.' : 'U / I.')
    if (s.m.rig === 'air' && s.head.y < g.y + 3.6)
      return 'Climb with ' + (touch ? 'Up' : 'W') + ' for sling clearance.'
    if (s.hook.y < g.y)
      return 'Hoist to ' + (Math.ceil(10 * g.y) / 10).toFixed(1) + ' m · Now ' + s.hook.y.toFixed(1) + ' m'
    if (d <= g.r && g.action === 'steady')
      return s.job.hold > 0
        ? 'Hold · ' + max(0, (s.job.task?.dwell ?? 0.72) - s.job.hold).toFixed(1) + ' s'
        : 'Hold still until sway settles.'
    if (s.platform) return airVector(s, g) + ' · Hook ≥ ' + g.y + ' m'
    if (s.m.kind !== 'gantry') {
      const delta = Math.atan2(-g.x, -g.z) - Math.atan2(-s.head.x, -s.head.z)
      const a = Math.atan2(sin(delta), cos(delta)) / rad
      const r = hypot(g.x, g.z)
      if (abs(a) > 4)
        return (a > 0 ? 'Left ' : 'Right ') + Math.round(abs(a)) + '° · Radius ' + r.toFixed(1) + ' m'
      const offset = hypot(s.head.x, s.head.z) - r
      if (abs(offset) > 0.4)
        return (
          (offset > 0 ? 'Bring in ' : 'Move out ') +
          abs(offset).toFixed(1) +
          ' m · Radius ' +
          r.toFixed(1) +
          ' m'
        )
      return 'Hold steady over the gate.'
    }
    return left + (s.m.rig === 'air' ? 'Fly the sling through the ring.' : 'Line up the hook with the ring.')
  }
  if (s.m.heel && (s.height >= 0.61 || s.reach >= 0.18)) return 'Lower and retract for travel.'
  if (s.m.kind === 'loader' && s.lift >= 0.51) return 'Lower the bucket for travel.'
  if (g.action === 'slow') return left + 'Keep moving below 4.3 km/h.'
  if (d <= g.r && g.action)
    return g.action === 'signal' && !s.job.signal
      ? 'Stop and sound ' + (touch ? 'the horn.' : 'the horn (B).')
      : 'Hold still for a moment.'
  return left + (s.m.kind === 'mixer' ? 'Reverse through the marker.' : 'Move the chassis through the ring.')
}
