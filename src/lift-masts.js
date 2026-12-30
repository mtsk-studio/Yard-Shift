import { sleeve } from './sleeves.js'
import * as T from 'three'
import { Parts, pivot, forkhead, dark, black, metal, bright, amber, pair } from './lift-parts.js'

const { sin, cos, atan2, max, sqrt, hypot } = Math

// The carriage datum coincides with the top of the forks at their heels, so the
// game and the rendering code use the same load centre for every attachment.
export function mast(root, spec) {
  const { heel, maxLift, maxReach = 0, color } = spec
  const tilt = pivot(root, 'Tilting mast', 0, 0.32, -heel)
  const stack = pivot(tilt, 'Crosshead', 0, -0.23, 0)
  const carriage = pivot(stack, 'Carriage')
  const shift = forkhead(carriage, ['flt-vector', 'flt-scout', 'flt-extend'].includes(spec.id))

  const links = maxReach > 1 ? 2 : maxReach ? 1 : 0
  const spacing = links * 0.142
  const updateTilt = tiltGear(root, tilt, spec, spacing)
  const stations = links ? 3 : maxLift >= 3.8 ? 3 : 2
  const H = Math.max(1.93, maxLift / stations + 0.54)
  const sliders = []
  const hoist = chain(stack, H, spacing)
  const sheaves = pivot(tilt, 'Lift sprockets')
  const pulleys = new Parts(sheaves)
  for (let i = 0; i < stations; i++) {
    const track = i / (stations - 1)
    const z = (links ? 0.434 : 0.352) + spacing - 0.088 * track
    const x = links
      ? 0.386 - 0.147 * track
      : spec.id === 'flt-axis'
        ? 0.371 - 0.115 * track
        : 0.416 - 0.13 * track
    const stage = pivot(
      tilt,
      'Mast stage ' + (i + 1),
      0,
      i === 0 && spec.id === 'flt-terra' ? -0.234 : -0.24,
      z,
    )
    const p = new Parts(stage)
    sliders.push(stage)
    for (const side of pair) {
      // Rolled channel uprights, longitudinal wear strips and hydraulic cylinders.
      p.box(dark, side * x, H / 2, 0, 0.065, H, 0.115, 0.008)
      for (const face of pair) p.box(0x3e4e5b, side * x, H / 2, 0.064 * face, 0.092, H, 0.024, 0.003)
      p.box(metal, side * (x - 0.027), H / 2, 0.078, 0.018, H * 0.975, 0.005)
      if (i === 0) {
        const u = side * (x + 0.058)
        p.cylinder(black, u, H * 0.46, 0.024, 0.037, H * 0.895)
        for (const y of [0.092, H * 0.858, H * 0.905]) {
          p.cylinder(metal, u, y, 0.024, 0.044, 0.048)
          p.box(dark, u - side * 0.032, y, 0.024, 0.081, 0.047, 0.057)
          p.cylinder(bright, u, y, 0.075, 0.012, 0.043, 'z', 6)
        }
        p.hose(
          black,
          [
            [u, 0.15, 0.062],
            [u, 0.172, 0.124],
            [u - side * 0.125, 0.212, 0.149],
            [side * 0.249, 0.235, 0.115],
            [side * 0.228, 0.275, 0.105],
            [side * 0.228, 0.412, 0.083],
          ],
          0.012,
        )
        p.cylinder(metal, u, 0.15, 0.078, 0.019, 0.054, 'z', 8)
        p.box(color, side * x, H * 0.787, 0.079, 0.071, 0.43, 0.01)
        for (let j = 1; j < 5; j++)
          p.box(black, side * x, H * 0.787 - 0.225 + j * 0.089, 0.085, 0.07, 0.035, 0.004, 0, 0, 0.47)
      }
      for (const y of [0.071, H - 0.072]) {
        p.cylinder(black, side * x, y, 0, 0.052, 0.105, 'x')
        p.cylinder(metal, side * x, y, 0, 0.035, 0.113, 'x')
        p.cylinder(bright, side * x, y, 0, 0.022, 0.127, 'x', 6)
        for (const sign of pair) p.cylinder(bright, side * x, y, sign * 0.082, 0.014, 0.014, 'z', 6)
      }
      // The lift cylinders nest concentrically on each side of the rails.
      if (i > 0) {
        const u = side * 0.523,
          sz = 0.376 + spacing - z
        p.cylinder(i === 1 ? metal : bright, u, H * 0.488, sz, i === 1 ? 0.028 : 0.02, H * 0.924)
        p.cylinder(black, u, H * 0.921, sz, i === 1 ? 0.035 : 0.027, 0.046)
        if (i === stations - 1) {
          p.rod(dark, [u, H * 0.951, sz], [side * x, H - 0.075, 0], 0.035)
          p.cylinder(metal, u, H * 0.951, sz, 0.034, 0.081, 'x')
        }
      }
      if (i === stations - 1) {
        const px = side * 0.219
        pulleys.cylinder(black, px, 0, 0, 0.071, 0.057, 'x', 24)
        for (const sign of pair) pulleys.cylinder(metal, px + sign * 0.026, 0, 0, 0.08, 0.011, 'x', 24)
        pulleys.cylinder(bright, px, 0, 0, 0.03, 0.087, 'x', 12)
        for (let j = 0; j < 6; j++) {
          const a = (j * Math.PI) / 3
          pulleys.cylinder(dark, px, 0.05 * cos(a), 0.05 * sin(a), 0.012, 0.066, 'x', 8)
        }
        p.box(black, px, H * 0.5, 0.067, 0.029, H - 0.084, 0.019)
        for (const k of pair) {
          const hx = side * (0.152 + k * 0.013)
          p.hose(
            black,
            [
              [hx, 0.131, 0.083],
              [hx, H - 0.101, 0.083],
              [hx, H - 0.024, 0.058],
              [hx, H - 0.014, 0],
              [hx, H - 0.028, -0.055],
              [hx, H - 0.091, -0.08],
              [hx, 0.131, -0.08],
            ],
            0.011,
          )
          for (const y of [0.156, H - 0.14]) p.cylinder(metal, hx, y, 0.083, 0.014, 0.049, 'y', 8)
        }
      }
    }
    for (const y of [0.068, H - 0.069]) p.box(dark, 0, y, 0, x * 2 + 0.05, 0.1, 0.092, 0.007)
    p.finish('Rolled channels and cross ties', 0.56, 0.41)
  }
  pulleys.finish('Hoist chain sprockets')
  const stay = new Parts(stack)
  for (const side of pair) {
    stay.box(dark, side * 0.254, 0.35, 0.167 + spacing, 0.095, 0.593, 0.094, 0.01)
    for (const y of [0.084, 0.56]) stay.cylinder(metal, side * 0.268, y, 0.223 + spacing, 0.061, 0.068, 'x')
  }
  for (const y of [0.109, 0.575]) stay.box(dark, 0, y, 0.176 + spacing, 0.632, 0.085, 0.094, 0.008)
  for (const side of pair) {
    const x = side * 0.219
    stay.cylinder(metal, x, 0.152, 0.176 + spacing, 0.025, 0.11)
    stay.cylinder(bright, x, 0.204, 0.176 + spacing, 0.028, 0.029, 'y', 6)
    stay.hose(
      black,
      [
        [side * 0.143, 0.112, 0.192 + spacing],
        [side * 0.119, 0.177, 0.125 + spacing],
        [side * 0.137, 0.3, 0.145 + spacing],
        [side * 0.161, 0.322, 0.17 + spacing],
      ],
      0.011,
    )
    for (const y of [0.084, 0.56])
      stay.cylinder(bright, side * 0.268, y, 0.223 + spacing, 0.031, 0.098, 'x', 6)
  }
  stay.finish('Roller guides')

  const mechanisms = []
  if (links) {
    const L = maxReach / links + 0.209
    // The X-link rollers run in steel slots on the load plate and crosshead.
    for (const parent of [stack, carriage]) {
      const p = new Parts(parent)
      const z = parent === stack ? 0.24 + spacing : 0.24
      for (const k of pair) {
        p.box(dark, k * 0.408, L * 0.5 + 0.124, z, 0.044, L + 0.116, 0.096, 0.009)
        p.box(metal, k * 0.43, L * 0.5 + 0.124, z, 0.007, L + 0.029, 0.027)
        for (const end of [0.086, L + 0.141]) {
          p.cylinder(black, k * 0.403, end, z, 0.04, 0.077, 'x')
          p.cylinder(bright, k * 0.403, end, z, 0.02, 0.086, 'x', 6)
        }
        p.box(dark, k * 0.341, 0.154, z, 0.124, 0.089, 0.069, 0.006)
        p.box(dark, k * 0.341, 0.55, z, 0.124, 0.089, 0.069, 0.006)
      }
      p.finish('Pantograph guide channels')
    }
    for (let i = 0; i < links; i++) {
      const pairArms = []
      for (const direction of pair) {
        const arm = pivot(stack, 'Reach rocker')
        const plank = new Parts(arm)
        for (const side of pair) {
          const x = side * (0.351 + direction * 0.031)
          plank.box(color, x, L / 2, 0, 0.056, L, 0.082, 0.015)
          plank.box(black, x + side * 0.029, L / 2, 0, 0.003, L * 0.66, 0.027)
          for (const h of [0, L * 0.5, L]) {
            plank.cylinder(dark, x, h, 0, 0.054, 0.069, 'x')
            plank.cylinder(bright, x, h, 0, 0.032, 0.079, 'x')
          }
        }
        plank.finish('Pantograph linkage')
        pairArms.push(arm)
      }
      mechanisms.push((reach) => {
        const d = (spacing + reach) / links
        const rise = sqrt(max(0, L * L - d * d))
        for (let k = 0; k < 2; k++) {
          const arm = pairArms[k]
          arm.position.set(0, 0.12, 0.24 + spacing - (i + k) * d)
          arm.rotation.x = (k ? 1 : -1) * atan2(d, rise)
        }
      })
    }
  }
  return (s) => {
    shift(s)
    const extension = s.reach || 0
    tilt.rotation.x = s.tilt
    updateTilt(s.tilt)
    stack.position.y = s.height - 0.32
    // Reach along the ground plane, compensating for mast tilt in local coordinates.
    carriage.position.z = -extension * cos(s.tilt)
    carriage.position.y = -extension * sin(s.tilt)
    // Keep the chain wheels above the carriage cross tie at full stroke.
    const extra = (Math.max(0, 0.79 - (H - maxLift / stations)) * s.height) / maxLift
    for (let i = 1; i < stations; i++)
      sliders[i].position.y = -0.24 + (s.height * i) / stations + (extra * i) / (stations - 1)
    const high = sliders[stations - 1].position.y + H - 0.066
    sheaves.position.set(0, high, 0.264 + spacing)
    sheaves.rotation.x = -s.height / (stations * 0.073)
    hoist(high - stack.position.y - 0.201)
    for (const f of mechanisms) f(extension)
  }
}

// The booms share a target position but have independent overlaps. Telescoping
// follows the actual pivot-to-pin length while the coupler keeps the forks level.
export function boom(root, spec, decal) {
  const carriage = pivot(root, 'Quick coupler')
  const shift = forkhead(carriage)
  const bracket = new Parts(carriage)
  for (const side of pair) {
    bracket.box(dark, side * 0.323, 0.545, 0.278, 0.089, 0.896, 0.156, 0.013)
    bracket.cylinder(metal, side * 0.323, 0.975, 0.366, 0.099, 0.116, 'x')
    bracket.cylinder(bright, side * 0.323, 0.975, 0.366, 0.047, 0.149, 'x')
  }
  bracket.cylinder(dark, 0.016, 0.975, 0.366, 0.088, 0.716, 'x')
  bracket.finish('Coupler pivot')
  const hinge = pivot(root, 'Luffing pivot', 0.086, 1.716, 1.63)
  const out = new Parts(hinge)
  out.cylinder(dark, 0, 0, 0, 0.22, 0.52, 'x')
  out.cylinder(metal, 0, 0, 0, 0.124, 0.58, 'x')
  sleeve(hinge, 'Handler outer tube', spec.color, 0.423, 0.502, 2.935, 0.012, 0.035)
  for (const k of pair) {
    out.box(black, 0.138 * k, 0.255, -1.495, 0.024, 0.028, 2.596)
    out.cylinder(metal, 0.138 * k, 0.265, -0.99, 0.024, 1.735, 'z')
    decal(hinge, 0.214 * k, 0, -1.628, k * Math.PI * 0.5, 0.981)
  }
  sleeve(hinge, 'Handler wear ring', dark, 0.463, 0.532, 0.211, 0.032, 0.048, -2.79)
  for (const side of pair) {
    for (let i = 0; i < 4; i++) {
      const z = -0.44 - i * 0.741
      out.box(black, side * 0.139, 0.273, z, 0.071, 0.041, 0.046, 0.006)
      out.cylinder(bright, side * 0.139, 0.296, z, 0.012, 0.014, 'y', 6)
    }
    out.hose(
      black,
      [
        [side * 0.131, 0.262, -0.158],
        [side * 0.211, 0.314, -0.196],
        [side * 0.275, 0.178, -0.192],
        [side * 0.285, 0.1, -0.095],
      ],
      0.018,
    )
    for (const y of [-0.174, 0, 0.174]) out.cylinder(bright, side * 0.238, y, -2.89, 0.021, 0.032, 'x', 6)
    for (let j = 0; j < 5; j++)
      out.box(amber, side * 0.214, 0, -2.701 + j * 0.097, 0.009, 0.311, 0.052, 0, -0.338)
  }
  out.finish('Outer boom and hose rails')
  const sleeves = []
  for (let i = 0; i < 2; i++) {
    const section = pivot(hinge, 'Telescope ' + (i + 1))
    const p = new Parts(section)
    sleeve(
      section,
      'Handler sleeve',
      i ? metal : dark,
      0.37 - 0.082 * i,
      0.416 - 0.067 * i,
      2.63,
      0.011,
      0.024,
      2.6,
    )
    sleeve(
      section,
      'Guide collar',
      i ? dark : spec.color,
      0.391 - 0.081 * i,
      0.438 - 0.066 * i,
      0.14,
      0.022,
      0.03,
      0.13,
    )
    for (const side of pair) {
      for (const y of [-0.151, 0.151]) {
        p.box(bright, side * (0.185 - 0.041 * i), y * 0.88, 1.095, 0.009, 0.037, 2.168)
        p.cylinder(metal, side * (0.195 - 0.04 * i), y, 0.051, 0.022, 0.024, 'x', 6)
      }
      p.cylinder(black, side * (0.137 - 0.027 * i), 0.192 - 0.032 * i, 1.067, 0.019, 2.043, 'z')
    }
    p.finish('Nested boom section')
    sleeves.push(section)
  }
  const jack = pivot(root, 'Boom hydraulic', 0.086, 0.699, 0.51)
  const ram = new Parts(jack)
  ram.cylinder(black, 0, 0.23, 0, 0.102, 0.47)
  ram.cylinder(metal, 0, 0.461, 0, 0.115, 0.054)
  ram.cylinder(bright, 0, 0.72, 0, 0.069, 0.56)
  for (const y of [0.037, 0.404]) {
    ram.cylinder(metal, 0, y, 0, 0.112, 0.024)
    ram.cylinder(bright, 0, y, 0.114, 0.058, 0.031, 'z', 6)
  }
  ram.hose(
    black,
    [
      [0, 0.04, 0.133],
      [0, 0.095, 0.179],
      [0, 0.243, 0.16],
      [0, 0.38, 0.163],
      [0, 0.401, 0.135],
    ],
    0.017,
  )
  ram.finish('Hydraulic lift', 0.66, 0.34)
  return (s) => {
    shift(s)
    const a = s.tilt,
      dh = s.height - 0.32
    const z = -spec.heel - (s.reach || 0) + dh * sin(a)
    const y = 0.32 + dh * cos(a)
    carriage.position.set(0, y, z)
    carriage.rotation.x = a
    const drop = y + 0.975 * cos(a) - 0.366 * sin(a) - hinge.position.y
    const run = hinge.position.z - z - 0.366 * cos(a) - 0.975 * sin(a)
    const length = hypot(run, drop),
      elevation = atan2(drop, run)
    hinge.rotation.x = elevation
    sleeves[0].position.z = -(length + 2.96) * 0.5
    sleeves[1].position.z = -length
    const rise = 1.017 + 1.81 * sin(elevation)
    const stretch = 1.12 - 1.81 * cos(elevation)
    jack.rotation.x = atan2(stretch, rise)
    jack.scale.y = hypot(stretch, rise)
  }
}

// A fixed-pitch chain pays out from the carriage. Expose only the links
// between its anchor and the top wheel rather than stretching the link pitch.
function chain(stack, H, spacing) {
  const chain = new Parts(stack)
  const pitch = 0.047
  const count = Math.ceil(H / pitch)
  for (let i = 0; i < count; i++) {
    for (const side of pair) {
      const x = side * 0.219,
        y = 0.201 + (i + 0.5) * pitch,
        z = 0.176 + spacing
      for (const k of pair)
        chain.box(i % 2 ? dark : metal, x + k * (i % 2 ? 0.011 : 0.015), y, z, 0.006, pitch + 0.006, 0.023)
      chain.cylinder(black, x, y - pitch * 0.5, z, 0.011, 0.038, 'x', 8)
    }
  }
  const mesh = chain.finish('Twin roller lift chains', 0.68, 0.34)
  const stride = mesh.geometry.attributes.position.count / count
  return (length) => mesh.geometry.setDrawRange(0, Math.max(0, Math.round(length / pitch)) * stride)
}

// Fixed trunnions join the lower mast to the chassis. The angular position of
// the upper clevis sets cylinder bearing and the exposed length of the rods.
function tiltGear(root, tilt, spec, spacing) {
  const heavy = spec.width > 1.8
  const tipH = heavy ? 0.622 : 0.429,
    tipZ = 0.424 + spacing
  const rear = tipZ + (heavy ? 0.735 : 0.353),
    y = heavy ? 0.817 : 0.446
  const mount = new Parts(root),
    bracket = new Parts(tilt)
  const housing = pivot(root, 'Tilt cylinders', 0, y, rear - spec.heel)
  const shell = new Parts(housing)
  const pistons = pivot(housing, 'Tilt piston rods')
  const rod = new Parts(pistons)
  const barrel = heavy ? 0.442 : 0.219
  for (const k of pair) {
    const x = k * (spacing ? 0.441 : 0.39)
    mount.box(dark, k * 0.322, 0.32, tipZ - spec.heel + 0.109, 0.142, 0.141, 0.397, 0.022)
    mount.cylinder(metal, k * 0.377, 0.32, tipZ - spec.heel, 0.078, 0.155, 'x')
    bracket.box(black, k * 0.424, 0, tipZ - 0.041, 0.095, 0.187, 0.179, 0.016)
    bracket.cylinder(bright, k * 0.463, 0, tipZ, 0.037, 0.078, 'x', 6)
    bracket.box(dark, k * 0.423, tipH, tipZ, 0.111, 0.125, 0.126, 0.012)
    bracket.cylinder(metal, x, tipH, tipZ, 0.056, 0.165, 'x')
    bracket.cylinder(bright, k * 0.48, tipH, tipZ, 0.027, 0.022, 'x', 6)
    mount.box(dark, x, y - 0.108, rear - spec.heel, 0.116, 0.269, 0.127, 0.014)
    shell.cylinder(black, x, 0, 0, 0.064, 0.154, 'x')
    shell.cylinder(bright, x, 0, 0, 0.034, 0.165, 'x', 6)
    shell.cylinder(dark, x, barrel * 0.5, 0, 0.048, barrel)
    shell.cylinder(metal, x, barrel, 0, 0.055, 0.037)
    shell.hose(
      black,
      [
        [x, 0.043, 0.035],
        [x, 0.056, 0.083],
        [x, barrel * 0.63, 0.09],
        [x, barrel * 0.8, 0.037],
      ],
      0.009,
    )
    rod.cylinder(bright, x, 0.5, 0, 0.027, 1)
  }
  shell.finish('Tilt ram barrels')
  rod.finish('Chromed tilt piston pair', 0.78, 0.29)
  mount.finish('Fixed mast trunnions')
  bracket.finish('Mast tilt clevises')
  return (a) => {
    const dy = 0.32 + tipH * cos(a) - tipZ * sin(a) - y
    const dz = tipH * sin(a) + tipZ * cos(a) - rear
    housing.rotation.x = atan2(dz, dy)
    pistons.scale.y = hypot(dy, dz)
  }
}
