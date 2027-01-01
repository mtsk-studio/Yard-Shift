import * as T from 'three'
import { layer, randomSequence } from './surface-layer.js'
import { craneHeight, dist } from './sim.js'

const { abs, cos, sin, min, max, hypot } = Math

// Aggregate five scales of seeded noise once. The red channel is an eroded
// plume, green a pinprick of grit/water. Both have a transparent gutter.
function cloudMask(n) {
  const samples = new Uint8Array(n * n * 4),
    rng = randomSequence(709)
  const field = new Float32Array(n * n)
  for (let step = 4; step <= n / 2; step *= 2) {
    const side = step + 1,
      knots = Float32Array.from({ length: side * side }, rng)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const u = (x * step) / n,
          v = (y * step) / n,
          a = u % 1,
          b = v % 1
        const k = Math.floor(v) * side + Math.floor(u)
        const lo = knots[k] * (1 - a) + knots[k + 1] * a,
          hi = knots[k + side] * (1 - a) + knots[k + side + 1] * a
        field[y * n + x] += (((1 - b) * lo + b * hi - 0.5) * 1.7) / Math.sqrt(step)
      }
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x,
        noise = field[i],
        r = hypot(((x + 0.5) * 2) / n - 1, ((y + 0.5) * 2) / n - 1)
      const alpha = max(0, 1 - r * r) ** 2
      samples[4 * i] = 255 * min(1, max(0, 0.84 + noise * 1.68) * alpha)
      samples[4 * i + 1] = 255 * min(1, max(0, (0.76 + noise * 0.19 - r) * 7))
    }
  return new T.DataTexture(samples, n, n)
}

export function debris(root, s, low) {
  const rng = randomSequence(177),
    m = s.m
  const capacity = m.pivot ? 36 : low ? 60 : 152
  const { data, mesh, geometry } = layer(
    root,
    'Drifting fines and ballistic spray',
    capacity,
    { aCenter: 4, aForm: 4, aColor: 4 },
    cloudMask(low || m.pivot ? 64 : 128),
    `
      attribute vec4 aCenter; // XYZ in world metres, radius in metres
      attribute vec4 aForm;   // cos and sin of roll, aspect ratio, chip mask
      attribute vec4 aColor;  // linear colour and opacity
      varying vec4 paint;
      varying vec4 sampleAt;
      void main() {
        vec4 eye=modelViewMatrix*vec4(aCenter.xyz,1.);
        vec2 p=position.xy*aCenter.w;
        p.x*=aForm.z;
        vec2 offset=mat2(aForm.x,aForm.y,-aForm.y,aForm.x)*p;
        eye.xy+=offset;
        float height=aCenter.y+dot(offset,viewMatrix[1].xy);
        sampleAt=vec4(position.xy*.5+.5,aForm.w,height);
        paint=vec4(aColor.rgb,aColor.a*smoothstep(.23,.92,-eye.z));
        gl_Position=projectionMatrix*eye;
      }
    `,
    `
      uniform sampler2D mask;
      varying vec4 paint;
      varying vec4 sampleAt;
      void main() {
        vec2 opacity=texture2D(mask,sampleAt.xy).rg;
        float edge=smoothstep(.0,.073,sampleAt.w);
        float alpha=mix(opacity.r,opacity.g,sampleAt.z)*paint.a*edge;
        gl_FragColor=vec4(paint.rgb,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  )
  mesh.renderOrder = 2
  // All slots and draw buffers live for one session. Inactive particles cost
  // no fill. The only time-dependent integration uses seconds, m/s and m/s².
  const pool = Array.from({ length: capacity }, () => ({}))
  const impacts = new Set()
  let live = 0,
    rolling = 0,
    transfer = 0,
    crossing = 0,
    lastFill = s.fill,
    lastY = s.hook?.y
  function eject(x, z, vx, vz, energy, wet, chip, floor = 0) {
    if (live >= capacity) return
    const p = pool[live++]
    const mist = rng() < wet
    const size = 0.61 + rng() * 0.66
    const speed = chip ? 1 : 0.33
    p.x = x
    p.z = z
    p.floor = floor
    p.y = floor + (chip ? 0.066 : 0.098)
    p.vx = (vx + (rng() - 0.5) * energy) * speed
    p.vz = (vz + (rng() - 0.5) * energy) * speed
    p.vy = chip ? (1.1 + rng() * 1.66) * energy : (0.24 + 0.53 * rng()) * energy
    p.life = chip ? 0.86 : (mist ? 0.68 : 1.43) * size
    p.age = 0
    p.chip = chip
    p.mist = mist
    p.size = size * (chip ? (mist ? 0.049 : 0.029) : mist ? 0.51 : 0.85)
    p.arc = (rng() - 0.5) * (mist && chip ? 1.06 : 6.28)
    p.spin = (rng() - 0.5) * (chip && !mist ? 12 : 1.42)
    const shade = (0.56 + rng() * 0.59) * (chip && !mist ? 0.23 : 1)
    p.r = (mist ? 0.7 : 0.367) * shade
    p.g = (mist ? 0.79 : 0.213) * shade
    p.b = (mist ? 0.88 : 0.098) * shade
    p.alpha = chip
      ? mist
        ? 0.73
        : 0.86
      : (0.4 + rng() * 0.19) * min(1, 0.53 + energy * 0.43) * (low ? 1.22 : 1)
  }

  function implement(dt, wet) {
    if (m.pivot) {
      // A suspended load only kicks up fines when its feet reach the deck.
      const deck = s.deck && dist(s.hook, s.goal) < 2.56 ? s.deck : 0
      const floor = deck + craneHeight
      if (s.loaded && lastY > floor + 0.014 && s.hook.y <= floor + 0.014) {
        for (let i = 0; i < (low ? 9 : 18); i++) {
          const a = rng() * Math.PI * 2,
            x = cos(a),
            z = sin(a)
          eject(s.hook.x + x * 1.03, s.hook.z + z * 0.66, x * 2, z * 2, 1.22, wet, i % 4 === 0, deck)
        }
      }
      lastY = s.hook.y
      return
    }
    const blade = m.kind === 'dozer',
      drum = m.kind === 'roller'
    const gather = s.fill - lastFill > 0 && !s.unloading
    lastFill = s.fill
    const rate = blade
      ? (s.displaced || 0) * max(0, s.speed) * 20
      : drum
        ? s.vibration * min(1.4, abs(s.speed)) * 11
        : gather
          ? s.clay
            ? min(55, s.clay.cutRate * (s.clay.sand ? 154 : 81))
            : 24
          : min(2, s.spill) * 31
    transfer += dt * rate * (low ? 0.57 : 1)
    const ang = s.yaw + (drum ? s.steer * 0.78 : s.clay ? s.slew : 0)
    while (transfer >= 1) {
      transfer--
      const x =
        (rng() < 0.5 ? -1 : 1) *
        (blade ? 1.38 + rng() * 0.43 : drum ? 1.02 : rng() * (s.clay ? s.clay.width * 0.5 : 0.83))
      const z = blade ? -0.27 : (rng() - 0.5) * 0.46
      eject(
        s.tool.x + x * cos(ang) + z * sin(ang),
        s.tool.z - x * sin(ang) + z * cos(ang),
        x * cos(ang) - sin(ang) * 0.5,
        -x * sin(ang) - cos(ang) * 0.5,
        s.clay ? 0.45 + min(0.72, s.clay.cutRate * 2) : 1.18,
        s.clay && !s.clay.sand ? 0.8 : wet * 0.32,
        rng() < 0.42,
        s.hopper && s.unloading ? 0.72 : s.clay && gather ? s.tool.y : 0,
      )
    }
  }

  // The truck crossing the haul road and newly toppled cones disturb the
  // same loose material. Reuse the wheel pool so a busy crossing stays bounded.
  function roadside(dt, wet) {
    const road = s.traffic
    if (road?.active && road.speed > 0.15) {
      crossing += dt * road.speed * (low ? 2.3 : 4.8) * (1 + wet)
      while (crossing >= 1) {
        crossing--
        const x = road.x + (rng() < 0.5 ? 2.95 : -3)
        const side = rng() < 0.5 ? 1 : -1
        eject(x, road.z + side * 1.13, -1.22, side * (0.55 + rng()), 0.92, wet, rng() < 0.24 + 0.42 * wet)
      }
    }
    if (s.coneCount > impacts.size)
      for (const cone of s.cones) {
        if (!cone.struck || impacts.has(cone)) continue
        impacts.add(cone)
        const energy = min(1.31, 0.61 + 0.16 * hypot(cone.vx, cone.vz))
        for (let i = 0; i < (low ? 4 : 9); i++) {
          eject(
            cone.x,
            cone.z,
            cone.vx * 0.39 + rng() - 0.5,
            cone.vz * 0.39 + rng() - 0.5,
            energy,
            wet,
            i % 2 === 0,
          )
        }
      }
  }

  return function animate(dt, wheels, slip, load, wet) {
    const wx = s.wind?.x || 0,
      wz = s.wind?.z || 0
    const speed = abs(s.speed),
      soil = s.surface === 'soil' || !!s.clay,
      gravel = s.surface === 'gravel'
    const activity = min(6, speed + abs(s.turn) * 1.25)
    if (wheels && activity > 0.05) {
      const dust = soil ? 10 : gravel ? 7.6 : s.surface === 'steel' ? 0.13 : 2.6
      const rate = (dust * (1 - wet) + wet * 18) * (1 + 0.33 * load + slip * 0.98)
      rolling += dt * activity * rate * (low ? 0.51 : 1)
      while (rolling >= 1) {
        rolling--
        const p = wheels[Math.floor(rng() * wheels.length)]
        if (!p.pitch) continue
        const direction = Math.sign(s.speed + s.turn * p.x) || 1
        const c = cos(s.yaw),
          sn = sin(s.yaw)
        const side = Math.sign(p.x)
        const trailing = p.half * 0.44
        const x = p.cx + side * p.half * c * 0.86 + direction * sn * trailing
        const z = p.cz - side * p.half * sn * 0.86 + direction * c * trailing
        const chip = rng() < 0.31 + 0.45 * wet
        const lateral = side * (0.48 + wet * 1.1 + rng() * 0.63)
        const kick = direction * (0.27 + speed * 0.31 + slip)
        const energy = min(1.63, 0.33 + activity * 0.165 + load * 0.28 + slip * 0.52)
        eject(x, z, lateral * c + kick * sn, -lateral * sn + kick * c, energy, wet, chip)
      }
    }
    if (wheels) roadside(dt, wet)
    implement(dt, wet)
    if (!live) return
    const a = data.array
    for (let i = 0; i < live;) {
      const p = pool[i]
      p.age += dt
      const fraction = p.age / p.life
      if (p.chip) {
        p.y += dt * (p.vy - 4.905 * dt)
        p.vy -= 9.81 * dt
        if (p.y < p.floor + 0.016 && !p.mist && p.vy < -1.22) {
          p.y = p.floor + 0.017
          p.vy *= -0.29
          p.vx *= 0.54
          p.vz *= 0.54
        }
      } else {
        const drag = dt * (p.mist ? 1.62 : 0.92)
        p.vx += (wx * 0.46 - p.vx) * drag
        p.vz += (wz * 0.46 - p.vz) * drag
        p.vy -= p.vy * dt * 0.81
        p.y += dt * p.vy
      }
      if (fraction >= 1 || p.y < p.floor + 0.016) {
        pool[i] = pool[--live]
        pool[live] = p
        continue
      }
      p.x += p.vx * dt
      p.z += p.vz * dt
      p.arc += p.spin * dt
      const k = i * data.stride
      a[k] = p.x
      a[k + 1] = p.y
      a[k + 2] = p.z
      a[k + 3] = p.chip ? p.size : p.size * (0.32 + fraction * 1.91)
      a[k + 4] = cos(p.arc)
      a[k + 5] = sin(p.arc)
      a[k + 6] = p.chip ? (p.mist ? 0.34 : 0.8) : 1.26
      a[k + 7] = p.chip ? 1 : 0
      a[k + 8] = p.r
      a[k + 9] = p.g
      a[k + 10] = p.b
      a[k + 11] =
        p.alpha * (p.chip ? min(1, 4 * (1 - fraction)) : min(1, fraction * 8) * (1 - fraction) ** 1.43)
      i++
    }
    mesh.visible = !!live
    geometry.instanceCount = live
    if (live) {
      data.clearUpdateRanges()
      data.addUpdateRange(0, live * data.stride)
      data.needsUpdate = true
    }
  }
}

// A corrugated earth wedge. The changing cross-section follows forward travel,
// so the cut pauses with the tracks. Lift or reverse leaves the last pile in place.
export function windrow(root, s, low) {
  const n = low ? 24 : 56,
    rows = low ? 7 : 13
  const rng = randomSequence(3929)
  const geo = new T.PlaneGeometry(1, 1, n, rows)
  const pos = geo.attributes.position
  pos.setUsage(T.DynamicDrawUsage)
  const colors = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
  geo.setAttribute('color', colors)
  const ridge = new Float32Array(pos.count)
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) * 2,
      v = 0.5 - pos.getY(i)
    const grit = rng()
    const edge = min(1, (1 - abs(u)) * 5.4)
    const d = (0.71 + grit * 0.46) * (0.48 + 0.52 * sin(Math.PI * v)) * (0.67 + 0.33 * edge)
    colors.setXYZ(i, 0.283 * d, 0.136 * d, 0.052 * d)
    const toe = 1.13 + 0.102 * cos(8 * u) + rng() * 0.068
    const curve = 0.87 + 0.13 * edge
    pos.setXYZ(i, u * (1.98 - 0.24 * v ** 3) + (rng() - 0.5) * 0.058, 0, 0.143 - v * toe * curve)
    ridge[i] =
      edge *
      sin(v * Math.PI) ** 0.79 *
      (0.62 + 0.42 * cos(u * 1.41)) *
      (0.88 + grit * 0.2 + 0.088 * sin(u * 9))
  }
  const grains = new Uint8Array(128 * 128 * 4)
  for (let i = 0; i < grains.length; i += 4) {
    const grey = rng() < 0.15 ? 40 + rng() * 105 : 130 + rng() * 125
    grains[i] = grains[i + 1] = grains[i + 2] = grey
    grains[i + 3] = 255
  }
  const aggregate = new T.DataTexture(grains, 128, 128)
  aggregate.wrapS = aggregate.wrapT = T.RepeatWrapping
  aggregate.repeat.set(3, 1)
  aggregate.magFilter = T.LinearFilter
  aggregate.minFilter = T.LinearMipmapLinearFilter
  aggregate.generateMipmaps = aggregate.needsUpdate = true
  const soil = new T.MeshStandardMaterial({
    map: aggregate,
    bumpMap: low ? null : aggregate,
    bumpScale: 0.004,
    vertexColors: true,
    roughness: 1,
    flatShading: true,
    side: T.DoubleSide,
  })
  const bank = new T.Mesh(geo, soil)
  bank.name = 'Blade windrow'
  bank.frustumCulled = bank.visible = false
  bank.receiveShadow = true
  root.add(bank)
  let phase = 0
  return function grade(dt) {
    const working = s.lift < 0.16 && s.displaced > 0.01 && s.speed > 0.08
    if (!working) {
      if (bank.visible) bank.scale.y = max(0.67, bank.scale.y - dt * 0.64)
      return
    }
    const amount = min(1, s.displaced)
    bank.visible = true
    bank.position.set(s.tool.x, 0, s.tool.z)
    bank.rotation.y = s.yaw
    bank.scale.set(0.91 + 0.09 * amount, 1, 0.43 + 0.57 * amount)
    phase = (phase + dt * s.speed * 8) % (Math.PI * 2)
    const h = 0.63 * Math.sqrt(amount)
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        z = pos.getZ(i)
      const roll = 0.092 * sin(z * 13 + phase + x * 5) + 0.043 * cos(21 * x - phase * 2 + z * 11)
      pos.setY(i, ridge[i] * h * (1 + roll) - 0.008)
    }
    pos.needsUpdate = true
  }
}
