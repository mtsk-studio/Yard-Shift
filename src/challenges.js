// Control points are in site metres except for boom angles (degrees) and
// actuator strokes (normalised). Append only, so previous records keep their IDs.
export const challengeStart = (m) => (m.kind === 'excavator' ? 10 : 8)
export const weather = ['day', 'dusk', 'rain', 'day', 'rain', 'dusk', 'day', 'rain', 'dusk', 'rain']
const weights = [0.51, 0.47, 0.52, 0.54, 0.49, 0.56, 0.53, 0.55, 0.58, 0.57]
const roads = [
  [
    -15,
    [
      [-15, 13, 'slow'],
      [-12, 5],
      [-5, 0, 'signal'],
      [5, -2],
      [13, -7, 'stop'],
      [15, -14],
    ],
    [15, -25],
    [
      [-14, -9],
      [0, 10],
      [14, 7],
    ],
  ],
  [
    14,
    [
      [14, 11, 'signal'],
      [14, -5],
      [10, -16],
      [0, -21, 'stop'],
      [-10, -16],
      [-14, -5, 'slow'],
      [-14, 5],
    ],
    [-14, 22],
    [
      [0, 8],
      [0, 0],
      [0, -8],
    ],
  ],
  [
    0,
    [
      [0, 13, 'stop'],
      [4, 5],
      [12, -2, 'slow'],
      [15, -9, 'signal'],
      [16, -15],
    ],
    [16, -26],
    [
      [-9, 4],
      [3, -11],
      [17, 9],
    ],
  ],
  [
    -18,
    [
      [-18, 11],
      [-14, 2, 'signal'],
      [-4, -2],
      [6, -2, 'slow'],
      [14, -7],
      [16, -14, 'stop'],
    ],
    [16, -26],
    [
      [-18, -11],
      [-4, 10],
      [14, 10],
      [1, -13],
    ],
  ],
  [
    -15,
    [
      [-15, 14, 'slow'],
      [-14, 3, 'signal'],
      [-14, -13],
      [-8, -23],
      [1, -26, 'stop'],
      [11, -22],
      [16, -12],
      [16, 3, 'signal'],
    ],
    [16, 21],
    [
      [0, 12],
      [0, 4],
      [0, -4],
      [0, -12],
    ],
  ],
  [
    16,
    [
      [16, 12, 'stop'],
      [11, 4],
      [3, 1, 'signal'],
      [-6, 0],
      [-14, -5, 'slow'],
      [-16, -14, 'signal'],
    ],
    [-16, -26],
    [
      [15, -9],
      [2, -10],
      [-10, 11],
    ],
  ],
  [
    -17,
    [
      [-17, 11, 'signal'],
      [-16, -3],
      [-11, -15, 'slow'],
      [-2, -19],
      [8, -16, 'stop'],
      [13, -7],
      [12, 1, 'slow'],
    ],
    [12, 21],
    [
      [-3, 8],
      [-3, 0],
      [-3, -7],
      [8, -27],
    ],
  ],
  [
    13,
    [
      [13, 13, 'stop'],
      [8, 5, 'slow'],
      [-2, -1, 'signal'],
      [-11, -6],
      [-14, -14, 'stop'],
    ],
    [-14, -26],
    [
      [12, -9],
      [-12, 8],
      [0, -15],
    ],
  ],
  [
    16,
    [
      [16, 12, 'signal'],
      [16, -2, 'slow'],
      [16, -14],
      [9, -23, 'signal'],
      [-1, -26],
      [-12, -20, 'stop'],
      [-16, -10],
      [-16, 3, 'slow'],
    ],
    [-16, 22],
    [
      [1, 12],
      [1, 4],
      [1, -4],
      [1, -12],
    ],
  ],
  [
    -16,
    [
      [-16, 13, 'stop'],
      [-16, 1, 'signal'],
      [-15, -11, 'slow'],
      [-10, -21],
      [0, -25, 'signal'],
      [11, -20],
      [15, -9, 'stop'],
      [15, 2, 'slow'],
    ],
    [15, 21],
    [
      [0, 15],
      [0, 7],
      [0, -1],
      [0, -9],
      [23, -21],
    ],
  ],
]
const lanes = [
  [-9, -3, 3, 9],
  [8, 0, -8, 4, -4],
  [-12, -6, 0, 6, 12],
  [10, 5, -5, -10, 0],
  [-10, 0, 10, 5, -5],
  [-12, -4, 4, 12, 0, -8],
  [12, 6, 0, -6, -12, 6],
  [-10, 0, 10, -5, 5, 0],
  [0, -6, 6, -12, 12, 0],
  [-12, -4, 4, 12, 8, 0, -8],
]
const stations = [
  [
    [-5, 0.34],
    [-5, 0.65],
    [0, 0.49],
    [5, 0.72],
    [5, 0.42],
  ],
  [
    [5, 0.55],
    [0, 0.34],
    [0, 0.68],
    [-5, 0.46],
    [0, 0.52],
  ],
  [
    [0, 0.68],
    [-5, 0.47],
    [-5, 0.71],
    [0, 0.36],
    [5, 0.64],
  ],
  [
    [-5, 0.73],
    [0, 0.44],
    [5, 0.38],
    [5, 0.72],
    [0, 0.63],
    [-5, 0.42],
  ],
  [
    [5, 0.36],
    [5, 0.71],
    [0, 0.58],
    [-5, 0.69],
    [-5, 0.33],
    [0, 0.4],
  ],
  [
    [0, 0.33],
    [5, 0.52],
    [0, 0.71],
    [-5, 0.43],
    [-5, 0.69],
    [5, 0.39],
  ],
  [
    [5, 0.68],
    [0, 0.51],
    [-5, 0.32],
    [-5, 0.61],
    [0, 0.7],
    [5, 0.43],
  ],
  [
    [-5, 0.52],
    [0, 0.34],
    [5, 0.69],
    [0, 0.71],
    [-5, 0.34],
    [5, 0.51],
  ],
  [
    [0, 0.38],
    [-5, 0.71],
    [0, 0.59],
    [5, 0.38],
    [5, 0.71],
    [0, 0.49],
    [-5, 0.37],
  ],
  [
    [-5, 0.72],
    [-5, 0.35],
    [0, 0.57],
    [5, 0.69],
    [5, 0.39],
    [0, 0.72],
    [-5, 0.49],
  ],
]
// Lateral offsets at successive far-to-near stations on two parallel or diverging trenches.
const trenches = [
  [[0.49, 0.15, -0.18, -0.48], [1.39, 1.18, 0.95, 0.78], 1.92, 0.55],
  [[0.48, 0.14, -0.21, -0.51], [0.76, 0.95, 1.16, 1.32], 2.38, 0.58],
  [[0.5, 0.17, -0.17, -0.44], [1.29, 0.94, 0.91, 1.12], 2.12, 0.62],
  [[0.46, 0.14, -0.16, -0.48], [0.81, 1.19, 1.21, 0.9], 2.23, 0.56],
  [[0.51, 0.18, -0.15, -0.5], [1.42, 1.31, 0.91, 0.84], 2.34, 0.64],
  [[0.5, 0.23, -0.02, -0.27, -0.5], [1.22, 0.95, 0.8, 0.99, 1.22], 2.47, 0.56],
  [[0.51, 0.24, -0.02, -0.26, -0.45], [0.85, 1.12, 1.36, 1.16, 0.97], 2.61, 0.59],
  [[0.5, 0.23, -0.03, -0.25, -0.5], [1.48, 1.22, 0.98, 0.84, 0.8], 2.12, 0.61],
  [[0.52, 0.22, -0.03, -0.26, -0.5], [0.76, 0.84, 1.15, 1.26, 1.3], 2.51, 0.63],
  [[0.51, 0.26, 0, -0.25, -0.5], [1.36, 1.14, 0.81, 1.07, 1.26], 2.69, 0.66],
]
const arcs = [
  [
    [25, 1.05],
    [49, 0.96],
    [70, 1.08],
    [96, 0.99],
  ],
  [
    [-27, 0.95],
    [-55, 1.06],
    [-28, 1.08],
    [8, 0.94],
    [43, 1],
  ],
  [
    [25, 1.08],
    [57, 1.01],
    [83, 0.95],
    [54, 1.06],
    [29, 0.97],
  ],
  [
    [-31, 1.03],
    [-63, 0.96],
    [-89, 1.07],
    [-99, 1],
  ],
  [
    [31, 0.95],
    [4, 1.07],
    [-28, 1.02],
    [-56, 0.96],
    [-88, 1.04],
  ],
  [
    [-22, 1.07],
    [-47, 0.97],
    [-72, 1.08],
    [-44, 1.02],
    [-15, 0.94],
    [16, 1],
  ],
  [
    [24, 1],
    [46, 1.08],
    [69, 0.95],
    [92, 1.06],
    [99, 1],
  ],
  [
    [-26, 1.05],
    [-57, 0.95],
    [-24, 1.07],
    [7, 0.96],
    [37, 1.06],
    [65, 0.98],
  ],
  [
    [-24, 0.95],
    [-49, 1.07],
    [-73, 0.97],
    [-98, 1.05],
    [-68, 1.01],
    [-40, 0.94],
  ],
  [
    [28, 1.07],
    [58, 0.95],
    [32, 1.02],
    [1, 1.08],
    [-29, 0.95],
    [-57, 1.06],
    [-86, 1],
  ],
]
const rail = [
  [
    [-4, 13],
    [1, 13],
    [4, 10],
    [4, 6],
  ],
  [
    [-3, 6],
    [3, 6],
    [5, 10],
    [0, 14],
    [-4, 14],
  ],
  [
    [0, 12],
    [4, 12],
    [4, 6],
    [-2, 6],
    [-2, 10],
  ],
  [
    [-4, 6],
    [1, 6],
    [1, 14],
    [5, 14],
    [5, 9],
  ],
  [
    [-3, 13],
    [4, 13],
    [4, 7],
    [0, 7],
    [0, 12],
    [-5, 12],
  ],
  [
    [0, 6],
    [4, 10],
    [0, 14],
    [-4, 10],
    [-4, 6],
    [4, 6],
  ],
  [
    [-4, 14],
    [5, 14],
    [5, 6],
    [0, 6],
    [0, 12],
    [-4, 12],
  ],
  [
    [-4, 6],
    [4, 6],
    [4, 13],
    [-2, 13],
    [-2, 8],
    [2, 8],
  ],
  [
    [0, 13],
    [4, 10],
    [4, 6],
    [-4, 6],
    [-4, 13],
    [4, 13],
  ],
  [
    [-4, 6],
    [2, 6],
    [5, 10],
    [2, 14],
    [-4, 14],
    [-4, 10],
    [1, 10],
  ],
]
// East, south, minimum hook elevation. The last mark is the trestle.
const air = [
  [
    [-6, -35, 17],
    [10, -61, 28],
    [27, -78, 31],
    [42, -87],
  ],
  [
    [12, 10, 18],
    [30, 32, 28],
    [11, 66, 32],
    [-14, 87],
  ],
  [
    [-22, -30, 24],
    [-51, -47, 35],
    [-76, -33, 41],
    [-99, -55],
  ],
  [
    [19, -30, 25],
    [46, -42, 31],
    [68, -24, 36],
    [78, 14, 44],
    [100, 34],
  ],
  [
    [-18, -49, 27],
    [-60, -65, 43],
    [-39, -93, 47],
    [6, -109, 54],
    [32, -120],
  ],
  [
    [32, -31, 26],
    [63, -66, 42],
    [47, -96, 49],
    [5, -106, 57],
    [-36, -90, 51],
    [-69, -78],
  ],
  [
    [-15, 22, 22],
    [-55, 33, 38],
    [-83, 8, 39],
    [-97, -34, 48],
    [-80, -78, 52],
    [-116, -66],
  ],
  [
    [45, -11, 23],
    [79, 17, 38],
    [51, 58, 46],
    [10, 92, 52],
    [-45, 73, 44],
    [-92, 44, 51],
    [-111, 16],
  ],
  [
    [-9, -40, 21],
    [24, -73, 34],
    [61, -93, 49],
    [88, -67, 51],
    [119, -28, 57],
    [98, 24, 52],
    [68, 72, 55],
    [61, 106],
  ],
  [
    [-33, -19, 24],
    [-74, -39, 42],
    [-62, -90, 55],
    [-18, -120, 58],
    [48, -104, 60],
    [96, -68, 56],
    [115, -16, 62],
    [86, 36, 55],
    [110, 74],
  ],
]
const names = {
  freight: [
    'East gate crossing',
    'West return loop',
    'Wet ramp approach',
    'Two-aisle transfer',
    'North island detour',
    'Late dispatch',
    'Offset return lane',
    'Three-stop dispatch',
    'Perimeter circuit',
    'Storm shift handover',
  ],
  access: [
    'Column checks',
    'Return to centre',
    'Canopy inspection',
    'Service loop',
    'Wet facade',
    'Alternating heights',
    'Two-tier lighting',
    'Cross-bay checks',
    'Night maintenance',
    'Final inspection circuit',
  ],
  strip: [
    'Four-lane formation',
    'Offset infill',
    'Wet shoulder run',
    'Median closure',
    'Outside lanes first',
    'Staggered strips',
    'East lane rework',
    'Central repair',
    'Night return pass',
    'Seven-strip finish',
  ],
  dig: [
    'Tapered drains',
    'Widening outlet',
    'Twin culverts',
    'Offset chambers',
    'Stepped run-off',
    'Five-cut pinch',
    'Island bypass',
    'Collector drains',
    'Diverging channels',
    'Double dogleg cut',
  ],
  crane: [
    'Radius ladder',
    'Reverse swing',
    'Outreach recovery',
    'Far deck turn',
    'Cross-yard relay',
    'Return through centre',
    'South sector lift',
    'Opposite deck',
    'Night reposition',
    'Double reversal',
  ],
  sea: [
    'Quayside sweep',
    'Return to pier',
    'Outer mooring',
    'Stern quarter',
    'Cross-deck passage',
    'Harbour return',
    'Breakwater lift',
    'Outer pier crossover',
    'Dusk salvage',
    'Two-berth relay',
  ],
  rail: [
    'North aisle',
    'Bay crossover',
    'Tooling transfer',
    'Offset landing',
    'Twin work cells',
    'Diagonal traverse',
    'Outer rail loop',
    'Inside return',
    'Night traverse',
    'Seven-point transfer',
  ],
  air: [
    'Ridge approach',
    'Southern pad',
    'High saddle',
    'Valley dogleg',
    'Pass crossing',
    'Northern circuit',
    'Ravine shuttle',
    'Sling return',
    'Dusk extraction',
    'Mountain relay',
  ],
}
export function challenge(m, g, index) {
  const task = { index, title: names[g][index], weather: weather[index], fraction: weights[index] }
  const last = index >= 5
  if (g === 'freight') {
    const [start, via, end, blocks] = roads[index]
    task.road = { start, via, end, blocks, returnTrip: end[1] > 0 }
    task.chute = [0.92, -1.03, 1.13, -0.84, 0.98, -1.19, 1.04, -0.96, 1.22, -1.11][index]
    const move = m.heel
      ? 'Carry low and watch rear swing'
      : m.kind === 'loader'
        ? 'Keep the bucket low through bends'
        : m.kind === 'mixer'
          ? 'Reverse in and aim the chute off centre'
          : 'Allow for the tail and lower the body after tipping'
    task.brief =
      move + '. Clear ' + via.length + ' gates, including the slow zone, horn and scale. Deliver and park.'
  } else if (g === 'access') {
    task.stations = stations[index]
    task.tolerance = last ? 0.38 : 0.44
    task.dwell = last ? 1.8 : 1.4
    task.brief =
      'Hold at ' +
      task.stations.length +
      ' fittings for ' +
      task.dwell +
      ' s each. ' +
      (m.legs
        ? 'Retract supports before moving.'
        : m.boom
          ? 'Fold the boom between bases.'
          : 'Lower before changing bases.') +
      ' Stow after the final check.'
  } else if (g === 'strip') {
    task.strips = lanes[index]
    task.tolerance = last ? 0.74 : 0.91
    task.brief =
      (m.kind === 'roller' ? 'Compact ' : 'Grade ') +
      task.strips.length +
      ' strips in order. Keep within ' +
      task.tolerance +
      ' m of centre. ' +
      (m.kind === 'roller' ? 'Switch vibration off' : 'Raise the blade') +
      ' for return passes.'
  } else if (g === 'dig') {
    const [reaches, offsets, swing, quota] = trenches[index]
    Object.assign(task, { reaches, offsets, swing, quota, tolerance: last ? 0.5 : 0.55 })
    task.brief =
      'Cut two paths of ' +
      reaches.length +
      ' sections. Deliver ' +
      Math.round(quota * 100) +
      '% of a bucket from each mark to the ' +
      (index % 2 ? 'left' : 'right') +
      ' skip. Partial loads count.'
  } else {
    task.marks = g === 'rail' ? rail[index] : g === 'air' ? air[index] : arcs[index]
    task.dwell = last ? 1.45 : 1.1
    if (g === 'air') {
      let x = -3.8,
        z = -9.3,
        distance = 0
      for (const [u, v] of task.marks) {
        distance += Math.hypot(x - u, z - v)
        x = u
        z = v
      }
      task.tolerance = 0.32 - 0.02 * index
      task.brief =
        Math.round(distance) +
        ' m sling route · ' +
        (task.marks.length - 1) +
        ' gates. Heights are minimum hook elevations. Set both skids on the yellow rails at B within ' +
        Math.round(task.tolerance * 100) +
        ' cm. Use the sling camera for final alignment.'
      return task
    }
    const action =
      g === 'sea'
        ? 'Allow for deck motion'
        : m.rig === 'tandem'
          ? 'Level both hoists'
          : g === 'rail'
            ? 'Coordinate bridge and trolley'
            : 'Adjust radius and watch sway'
    task.brief =
      action +
      '. Clear ' +
      (task.marks.length - 1) +
      ' rings, settle at both holds for ' +
      task.dwell +
      ' s and land ' +
      (g === 'crane' && index % 2 ? 'on the raised deck.' : 'on B.')
  }
  return task
}
