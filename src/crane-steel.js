import * as T from 'three'
import { group, ink, steel, chrome, orange, sides } from './kit.js'

// Stock sizes in metres. All stock is owned by one movable crane. The
// kit batches equal profiles under the same joint into instanced meshes.
export function fabrication(k) {
  const pipe = new T.CylinderGeometry(0.5, 0.5, 1, 10)
  const bolt = new T.CylinderGeometry(0.5, 0.5, 1, 6)
  const axis = new T.Vector3(),
    up = new T.Vector3(0, 1, 0),
    q = new T.Quaternion(),
    angles = new T.Euler()
  function tube(g, paint, a, b, d, hex = false) {
    axis.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const len = axis.length()
    if (len < 0.0001) return
    angles.setFromQuaternion(q.setFromUnitVectors(up, axis.normalize()))
    k.box(
      g,
      paint,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      d,
      len,
      d,
      angles.x,
      angles.y,
      angles.z,
      hex ? bolt : pipe,
    )
  }
  function shaft(g, color, x, y, z, diameter, length, dir = 'x', hex = false) {
    k.box(
      g,
      color,
      x,
      y,
      z,
      diameter,
      length,
      diameter,
      dir === 'z' ? Math.PI / 2 : 0,
      0,
      dir === 'x' ? Math.PI / 2 : 0,
      hex ? bolt : pipe,
    )
  }
  function nut(g, x, y, z, dir, side, d = 0.09, paint = chrome) {
    const place = (offset, w, h, c, hex) =>
      shaft(
        g,
        c,
        x + (dir === 'x' ? side * offset : 0),
        y + (dir === 'y' ? side * offset : 0),
        z + (dir === 'z' ? side * offset : 0),
        w,
        h,
        dir,
        hex,
      )
    place(0.075 * d, 1.42 * d, 0.16 * d, ink, false)
    place(0.454 * d, d, 0.61 * d, paint, true)
    place(0.83 * d, 0.54 * d, 0.16 * d, steel, false)
  }
  function flange(g, x, y, z, r, side, count = 8) {
    shaft(g, ink, x, y, z, r * 2, 0.07)
    shaft(g, chrome, x + 0.045 * side, y, z, r * 1.8, 0.045)
    shaft(g, steel, x + 0.084 * side, y, z, r * 0.95, 0.065)
    for (let i = 0; i < count; i++) {
      const a = (i * 2 * Math.PI) / count
      nut(g, x + side * 0.067, y + r * 0.69 * Math.cos(a), z + r * 0.69 * Math.sin(a), 'x', side, r * 0.181)
    }
  }
  // Continuous stanchions and return bends, including midrails and kick strip.
  function walk(g, x, y, start, end, width, side, paint) {
    const length = end - start,
      n = Math.ceil(length / 1.45),
      z = (start + end) / 2
    k.box(g, steel, x, y - 0.074, z, width, 0.132, length)
    const edge = x + side * (width / 2 - 0.04)
    k.box(g, paint, edge, y + 0.076, z, 0.044, 0.155, length)
    for (let j = 0; j <= n; j++) {
      const u = start + (length * j) / n
      shaft(g, ink, edge, y + 0.113, u, 0.11, 0.25, 'y')
      shaft(g, paint, edge, y + 0.59, u, 0.048, 1.048, 'y')
      if (j < n) k.box(g, ink, x, y - 0.163, u + 0.23, width + 0.05, 0.075, 0.145)
    }
    for (const h of [0.56, 1.09]) tube(g, paint, [edge, y + h, start], [edge, y + h, end], 0.047)
    for (let j = 0; j < 6; j++)
      k.box(g, chrome, x + (j - 2.5) * width * 0.155, y - 0.001, z, 0.029, 0.02, length)
  }
  return Object.assign(k, { tube, shaft, nut, flange, walk })
}

// Bake the non-repeating pressed panels as a single vertex-colour batch.
// Profiles are drawn as [z,y] in the crane's local side elevation.
export function panels(g, name) {
  const pos = [],
    norm = [],
    rgb = [],
    col = new T.Color()
  function stamp(paint, x, w, path, bevel = 0.016) {
    const shape = new T.Shape()
    path.forEach(([z, y], i) => (i ? shape.lineTo(-z, y) : shape.moveTo(-z, y)))
    shape.closePath()
    const r = Math.min(bevel, w * 0.39)
    const geo = new T.ExtrudeGeometry(shape, {
      depth: w - 2 * r,
      bevelEnabled: r > 0,
      bevelSegments: 1,
      bevelThickness: r,
      bevelSize: r,
      curveSegments: 3,
    })
    geo.translate(0, 0, x - w / 2 + r).rotateY(Math.PI / 2)
    pos.push(...geo.attributes.position.array)
    norm.push(...geo.attributes.normal.array)
    col.setHex(paint)
    for (let i = 0; i < geo.attributes.position.count; i++) rgb.push(col.r, col.g, col.b)
    geo.dispose()
  }
  function finish() {
    const geo = new T.BufferGeometry()
    for (const [n, values] of [
      ['position', pos],
      ['normal', norm],
      ['color', rgb],
    ])
      geo.setAttribute(n, new T.Float32BufferAttribute(values, 3))
    geo.computeBoundingSphere()
    const shell = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.52, metalness: 0.19 }),
    )
    shell.name = name
    shell.castShadow = shell.receiveShadow = true
    g.add(shell)
  }
  return { stamp, finish }
}

export function lattice(k, g, len, w, h, n, paint, tip = false) {
  const step = len / n,
    x = w * 0.5,
    y = h * 0.5,
    crawler = len > 100
  const tube = k.tube,
    d = crawler ? 0.208 : len > 30 ? 0.152 : 0.142,
    brace = d * 0.53
  // A rectangular crawler boom rises from narrow hinge shoes. The last
  // bays converge on the sheave axle instead of ending in open pipes.
  const width = (i) => (crawler && i >= n - 2 ? x - (i - (n - 2)) * 0.16 : x)
  const height = (i) =>
    crawler && i === 0 ? 0.29 : crawler && i === 1 ? y * 0.74 : crawler && i === n ? 0.85 : y
  const pt = (i, a, b) => [a * width(i), b * height(i), -step * i]
  for (let i = 0; i < n; i++) {
    const c = tip && (i >= n - 2 || i % 9 === 5) ? 0xf5f1df : paint
    const join = i > 0 && i % (tip ? 3 : 4) === 0
    const b = i % 2 ? 1 : -1
    for (const a of sides) {
      for (const s of sides) {
        const v = pt(i, a, s)
        tube(g, c, v, pt(i + 1, a, s), d)
        if (join) {
          const [u, r, z] = v
          k.shaft(g, steel, u, r, z, d * 1.4, d * 2.35, 'z')
          k.shaft(g, c, u, r, z, d * 1.61, d * 0.44, 'z')
          k.shaft(g, ink, u, r, z, d * 0.59, d * 1.79)
          k.shaft(g, chrome, u + a * d * 0.955, r, z, d * 0.69, d * 0.18, 'x', true)
        }
      }
      // A single alternating diagonal per face keeps the braces coplanar.
      tube(g, c, pt(i, a, b), pt(i + 1, a, -b), brace)
      tube(g, c, pt(i, b, a), pt(i + 1, -b, a), brace * 0.92)
      if (join || i === 0 || i === n - 1 || i % 2 === 0) {
        tube(g, paint, pt(i, a, 1), pt(i, a, -1), brace)
        tube(g, paint, pt(i, 1, a), pt(i, -1, a), brace)
      }
      if (i === n - 1) {
        tube(g, c, pt(n, a, 1), pt(n, a, -1), d)
        tube(g, c, pt(n, 1, a), pt(n, -1, a), d)
      }
    }
    if (!crawler && len > 30) {
      k.box(g, steel, 0, -y + 0.124, -step * (i + 0.5), 0.65, 0.062, step - 0.014)
      for (const a of sides)
        k.box(g, chrome, a * 0.305, -y + 0.161, -step * (i + 0.5), 0.046, 0.057, step - 0.015)
    }
  }
}

export function mast(k, g, height, count, paint) {
  const h = height / count
  for (const a of sides)
    for (const b of sides) {
      const x = 1.51 * a,
        z = 1.51 * b
      // Box chords with longitudinal weld lips and bolted fishplates.
      k.box(g, paint, x, height / 2, z, 0.221, height, 0.221)
      for (const j of sides) k.box(g, paint, x, height / 2, z + j * 0.109, 0.266, height, 0.036)
      for (let i = 0; i < count; i += 2) {
        const y = i * h + 0.13
        k.box(g, steel, x, y, z, 0.314, 0.26, 0.314)
        k.box(g, paint, x, y + 0.12, z, 0.338, 0.052, 0.338)
        for (const off of sides) {
          k.shaft(g, chrome, x + a * 0.169, y, z + off * 0.086, 0.072, 0.049, 'x', true)
          k.shaft(g, chrome, x + off * 0.086, y, z + b * 0.169, 0.072, 0.049, 'z', true)
        }
      }
    }
  for (let i = 0; i < count; i++) {
    const y = i * h,
      b = i % 2 === 0 ? 1 : -1
    for (const a of sides) {
      k.tube(g, paint, [1.51 * a, y + 0.12, 1.51 * b], [1.51 * a, y + h - 0.1, -1.51 * b], 0.139)
      k.tube(g, paint, [1.51 * b, y + 0.12, 1.51 * a], [-1.51 * b, y + h - 0.1, 1.51 * a], 0.139)
      k.box(g, paint, 0, y + 0.054, 1.51 * a, 2.97, 0.106, 0.146)
      k.box(g, paint, 1.51 * a, y + 0.054, 0, 0.146, 0.106, 2.97)
    }
    if (i % 2 === 0) {
      k.box(g, steel, 0, y + 0.06, 0.89, 2.85, 0.116, 0.94)
      for (let j = -3; j <= 3; j++) k.box(g, chrome, j * 0.348, y + 0.128, 0.89, 0.036, 0.024, 0.92)
    }
  }
  for (const a of sides) k.box(g, steel, a * 0.307, height * 0.5, 0, 0.056, height, 0.057)
  for (let i = 0; i < Math.floor(height / 0.36); i++) k.shaft(g, chrome, 0, 0.182 + i * 0.36, 0, 0.041, 0.6)
}

export function reevingCar(k, frame, car, paint) {
  const { box, shaft, tube, flange, nut } = k
  const blue = 0x18658a
  const plate = panels(car, 'Trolley cheek plates')
  const axles = sides.map((b) => group(car, 'Travel wheel pair', 0, 0.375, 0.735 * b))
  const blocks = sides.map((b) => group(car, 'Trolley rope sheaves', 0, -0.172, 0.365 * b))
  for (const a of sides) {
    // Trolley wheels ride on separate outboard flanges. The bottom chords
    // stay clear of the moving bearings, cheek plates and sheave pack.
    box(frame, steel, a * 1.37, 0.089, -33, 0.252, 0.093, 63)
    box(frame, chrome, a * 1.37, 0.154, -33, 0.128, 0.043, 63)
    for (let i = 1; i <= 25; i++) box(frame, paint, a * 1.244, 0.053, -i * 2.5, 0.482, 0.092, 0.134)
    box(frame, ink, a * 0.481, -0.066, -32.75, 0.045, 0.045, 63.4)
    box(frame, orange, a * 1.378, 0.31, -64.262, 0.272, 0.311, 0.238)
    plate.stamp(
      blue,
      1.559 * a,
      0.125,
      [
        [-1.16, -0.384],
        [-1.16, 0.064],
        [-0.945, 0.543],
        [-0.485, 0.545],
        [-0.289, 0.26],
        [0.289, 0.26],
        [0.485, 0.545],
        [0.945, 0.543],
        [1.16, 0.064],
        [1.16, -0.384],
      ],
      0.023,
    )
    box(car, steel, 0, -0.289, 1.029 * a, 3.032, 0.241, 0.22)
    box(car, ink, 0.691 * a, -0.31, 0, 0.122, 0.24, 2.109)
    for (const b of sides) {
      const axle = axles[b < 0 ? 0 : 1]
      shaft(axle, steel, 1.369 * a, 0, 0, 0.398, 0.182)
      shaft(axle, ink, 1.48 * a, 0, 0, 0.446, 0.049)
      flange(axle, 1.649 * a, 0, 0, 0.195, a, 5)
      shaft(axle, orange, 1.721 * a, 0.143, 0, 0.045, 0.026)
      nut(car, 1.628 * a, -0.26, 0.904 * b, 'x', a, 0.091)
      shaft(car, trimSteel, 1.338 * a, -0.155, 0.65 * b, 0.193, 0.209)
    }
    for (let j = 0; j < 4; j++)
      box(car, j % 2 ? ink : paint, 1.637 * a, -0.097, (j - 1.5) * 0.298, 0.016, 0.31, 0.233, 0.0, 0.0, 0)
    box(car, blue, 0.569 * a, -0.316, 0, 0.09, 0.351, 1.655)
    const pulley = blocks[a < 0 ? 0 : 1]
    shaft(pulley, chrome, 0, 0, 0, 0.156, 1.284)
    for (let j = 0; j < 4; j++) {
      const x = (j - 1.5) * 0.316
      shaft(pulley, ink, x, 0, 0, 0.68, 0.081)
      for (const side of sides) shaft(pulley, steel, x + 0.049 * side, 0, 0, 0.704, 0.025)
      shaft(pulley, orange, x, 0.221, 0, 0.051, 0.136)
    }
    for (const j of sides)
      tube(car, steel, [1.49 * a, -0.311, j * 0.839], [0.665 * a, -0.423, j * 0.471], 0.095)
  }
  plate.finish()
  return (s) => {
    // Both travel axles roll together. Opposed sheaves turn in opposite
    // directions as the line pays out through the centre of the trolley.
    for (let i = 0; i < 2; i++) {
      axles[i].rotation.x = -s.extension / 0.199
      blocks[i].rotation.x = (-sides[i] * s.rope) / 0.34
    }
  }
}
const trimSteel = 0x192732

export function climbingGear(k, base, moving, rails, pins, blue, paint) {
  const { box, tube, shaft, nut, walk } = k
  const rods = []
  for (const side of sides) {
    // Independent lower landing below the section feeder. A moving landing
    // here would sweep through the feeder braces during the jack stroke.
    if (side > 0) walk(moving, 2.611, 71, -2.16, 2.16, 0.941, side, paint)
    else {
      walk(base, -2.78, 68.2, -1.72, 1.72, 0.941, side, paint)
      for (const a of sides) tube(base, blue, [-1.52, 66.31, 1.497 * a], [-3.102, 68.083, 1.497 * a], 0.154)
    }
    for (let i = 0; i < 8; i++) {
      const x = -0.56 - i * 1.088
      shaft(rails, chrome, x, 75.943, 1.35 * side, 0.154, 0.301, 'z')
      box(rails, steel, x, 75.762, 1.35 * side, 0.193, 0.226, 0.364)
    }
    box(rails, orange, -8.589, 76.05, side * 1.35, 0.14, 0.469, 0.351)
    for (const end of sides) {
      const x = side * 2.262,
        z = end * 2.476
      // Four crosshead rams sit outside the guides. Keeping the input
      // channel clear lets the mast section pass between the shoes.
      box(base, blue, x, 65.381, z, 0.604, 0.49, 0.561)
      tube(base, steel, [side * 1.48, 63.64, end * 1.48], [x, 65.38, z], 0.225)
      shaft(base, steel, x, 68.799, z, 0.387, 6.818, 'y')
      for (const y of [65.655, 66.12, 71.809, 72.178]) shaft(base, blue, x, y, z, 0.465, 0.177, 'y')
      tube(base, ink, [x + 0.244 * side, 65.507, z], [x + 0.244 * side, 71.894, z], 0.057)
      for (const y of [65.689, 71.855]) shaft(base, chrome, x + 0.224 * side, y, z, 0.094, 0.154)
      box(moving, blue, x, 75.452, end * 2.351, 0.604, 0.54, 0.814)
      shaft(moving, steel, x + side * 0.263, 75.452, z, 0.269, 0.166)
      nut(moving, x + side * 0.337, 75.452, z, 'x', side, 0.151)
      rods.push({ f: k.link(base, chrome, 0.229, 0.229, true), x, z })
      for (const y of [68.34, 71.99, 75.49]) {
        box(moving, blue, 1.999 * side, y, 2.082 * end, 0.44, 0.468, 0.163)
        for (const h of sides) nut(moving, 1.963 * side, y + 0.116 * h, 2.168 * end, 'z', end, 0.081)
      }
      const pin = pins[side < 0 ? 0 : 1]
      for (const b of sides) nut(pin, side * 1.51, 76, end * 1.51 + 0.33 * b, 'z', b, 0.137)
    }
  }
  return (lift) => {
    for (const { x, z, f } of rods) f([x, 72.183, z], [x, 75.354 + lift, z])
  }
}

export function towerHead(k, top, c) {
  const { box, shaft, tube, nut } = k
  const panelsMade = panels(top, 'Counter-jib ballast and drive housing')
  const { stamp } = panelsMade
  for (let j = 0; j < 7; j++) {
    const z = 14.431 + j * 0.811
    stamp(
      j % 2 ? 0x76818b : 0x879199,
      0,
      4.761,
      [
        [z - 0.362, -2.504],
        [z - 0.263, -2.73],
        [z + 0.263, -2.73],
        [z + 0.362, -2.504],
        [z + 0.362, 1.947],
        [z + 0.247, 2.153],
        [z - 0.247, 2.153],
        [z - 0.362, 1.947],
      ],
      0.017,
    )
    for (const a of sides) {
      box(top, steel, 2.404 * a, -0.74, z, 0.044, 0.4, 0.354)
      nut(top, 2.429 * a, -0.74, z, 'x', a, 0.156)
      box(top, ink, 2.401 * a, 1.788, z, 0.042, 0.185, 0.29)
    }
  }
  for (const a of sides) {
    box(top, 0x14628b, a * 2.486, 0.533, 16.868, 0.269, 1.117, 5.922)
    for (let i = 0; i < 11; i++)
      box(top, i % 2 ? ink : c, a * 2.634, 0.586, 14.532 + 0.473 * i, 0.045, 0.64, 0.324, -0.357)
    box(top, steel, a * 1.727, -0.215, 19.728, 0.242, 4.722, 0.16)
    for (let i = 0; i < 5; i++) nut(top, a * 1.727, -2.232 + 0.96 * i, 19.817, 'z', 1, 0.129)
    // Pendants seat in paired lug plates at the jib connections.
    for (const z of [-22.98, -56.981]) {
      box(top, c, 1.102 * a, 2.973, z, 0.216, 0.411, 0.741)
      shaft(top, steel, 1.12 * a, 3.05, z, 0.203, 0.468)
      nut(top, 1.358 * a, 3.05, z, 'x', a, 0.124)
    }
    for (let j = 0; j < 6; j++) {
      const y = 1.823 + 1.79 * j,
        y2 = y + 1.789
      const v = j % 2 ? 1 : -1
      const leg = (h, b) => [
        a * (1.51 - ((h + 1) * 0.97) / 14),
        h,
        (0.4 * (h + 1)) / 14 + (b * 2.29 * (13 - h)) / 14,
      ]
      tube(top, c, leg(y, v), leg(y2, -v), 0.118)
    }
    shaft(top, steel, a * 0.578, 12.974, 0.4, 0.539, 0.344)
    nut(top, a * 0.76, 12.974, 0.4, 'x', a, 0.268)
    // Cable guides on the top chord pass clear of the trolley travel.
    for (let j = 0; j < 16; j++) {
      const pos = -1.605 - 4.057 * j
      tube(top, steel, [1.108 * a, 2.91, pos], [0.849 * a, 3.607, pos], 0.045)
    }
    tube(top, chrome, [0.849 * a, 3.607, -1.593], [0.849 * a, 3.607, -62.502], 0.047)
    box(top, steel, a * 1.099, 2.22, 17.8, 0.23, 0.56, 0.765)
    shaft(top, ink, a * 1.099, 2.392, 17.8, 0.23, 0.349)
    nut(top, a * 1.277, 2.392, 17.8, 'x', a, 0.115)
    // Route the hoist lines over guide rollers above the drive fairing.
    const x = a * 0.347
    tube(top, ink, [x, 3.306, 9.78], [x, 3.306, 0.14], 0.054)
    tube(top, ink, [x, 3.306, 0.14], [x, 3.158, -3.16], 0.054)
    tube(top, ink, [x, 3.158, -3.16], [x, 3.158, -64.82], 0.054)
    for (const z of [0.14, -3.16, -64.82]) {
      const h = z > 0 ? 3.086 : 2.937
      shaft(top, steel, x, h, z, 0.398, 0.117)
      shaft(top, c, x, h, z, 0.239, 0.201)
      box(top, steel, x + 0.121 * a, h - 0.082, z, 0.042, 0.43, 0.223)
    }
    box(top, steel, a * 1.534, 1.492, 9.78, 0.136, 1.599, 1.048)
    shaft(top, steel, a * 1.556, 2.214, 9.78, 0.556, 0.228)
    nut(top, a * 1.678, 2.214, 9.78, 'x', a, 0.241)
  }
  stamp(
    c,
    0,
    2.727,
    [
      [3.658, 0.846],
      [3.658, 1.796],
      [4.232, 2.141],
      [6.812, 2.141],
      [7.136, 1.866],
      [7.136, 0.846],
    ],
    0.045,
  )
  for (const a of sides)
    for (let j = 0; j < 12; j++) box(top, steel, a * 1.384, 1.427, 4.186 + 0.213 * j, 0.073, 0.626, 0.132)
  panelsMade.finish()
}
