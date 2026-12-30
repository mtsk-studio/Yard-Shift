import * as T from 'three'
import { layer, randomSequence } from './surface-layer.js'
import { debris, windrow } from './surface-debris.js'

const { abs, cos, sin, min, max, hypot } = Math
const saturate = (x) => max(0, min(1, x))

// Local X and Z of contact centres measured from the chassis datum, in metres.
// The drum and articulated front axles follow the forward frame.
function contacts(m) {
  const { id, width, wheelbase: wb } = m
  const patches = []
  function axle(x, z, w, pitch) {
    for (const side of x ? [-1, 1] : [0])
      patches.push({
        x: x * side,
        z,
        half: w / 2,
        pitch,
        phase: 0,
        split: m.drive === 'articulated' && z < 0,
      })
  }
  const narrow = ['flt-scout', 'flt-extend', 'flt-vector'].includes(id)
  if (id === 'titan') {
    axle(0.488, -0.75, 0.24, 0.092)
    axle(0.457, 0.89, 0.2, 0.084)
  } else if (narrow) {
    const walk = id === 'flt-scout'
    const rear = m.length - m.heel - (walk ? 0.159 : 0.213)
    axle(width / 2 - 0.092, rear - wb, 0.154, 0.068)
    if (id !== 'flt-vector') axle(width / 2 - 0.092, rear - wb + 0.221, 0.147, 0.064)
    if (walk) {
      axle(0, rear, 0.194, 0.085)
      axle(0.437, rear + 0.048, 0.097, 0.06)
    } else axle(0.429, rear, 0.16, 0.081)
  } else if (id === 'flt-orion') {
    for (const end of [-1, 1]) axle(width / 2 - 0.233, (end * wb) / 2, 0.432, 0.155)
  } else if (m.heel) {
    const twin = id === 'flt-atlas'
    const fw = twin ? 0.265 : id === 'flt-terra' ? 0.388 : 0.211
    const rw = twin || id === 'flt-terra' ? 0.338 : 0.19
    const x = (width - fw - 0.031) / 2
    axle(x, 0.035 - wb / 2, fw, fw * 0.43)
    if (twin) axle(x - fw - 0.025, 0.035 - wb / 2, fw, fw * 0.43)
    if (id === 'flt-metro') axle(0.093, 0.035 + wb / 2, 0.174, 0.08)
    else axle((width - rw - 0.051) / 2, 0.035 + wb / 2, rw, rw * 0.46)
  } else if (m.access) {
    if (m.style === 'spider') {
      axle(0.566, 1.06, 0.32, 0.09)
      for (const p of patches) p.belt = true
    } else
      for (const z of m.style === 'trailer' ? [0] : [-wb * 0.5, wb * 0.5])
        axle(width * 0.417, z, min(width * 0.18, 0.27), 0.098)
  } else if (id === 'bobtail' || id === 'strata' || id === 'ridge') {
    const small = id === 'bobtail'
    // The last shoe releases at half the straight section of the belt.
    const end = small ? 1.09 : id === 'ridge' ? 1.545 : 1.675
    axle(small ? 0.76 : id === 'ridge' ? 1.06 : 1.14, end, small ? 0.39 : 0.69, small ? 0.122 : 0.192)
    for (const p of patches) p.belt = true
    if (id === 'ridge') axle(0, -2.89, 3.54, 0)
  } else {
    // Heavy-rigs tyre widths, lug pitch (wheel circumference / lug count), axle stations.
    const [w, pitch, ...stations] = {
      mixer: [0.392, 0.111, -3.05, -1.78, 1.61, 2.96],
      granite: [0.358, 0.105, -2.44, 1.23, 2.56],
      terra: [0.68, 0.226, -2.83, 1.53, 3.35],
      quarry: [0.78, 0.274, -2.72, 2.19],
      forge: [0.61, 0.226, -1.65, 1.5],
      lynx: [0.32, 0.109, -0.72, 0.55],
      cobalt: [0.57, 0.149, -1.4, 1.4],
      stride: [0.61, 0.206, 1.7],
    }[id]
    for (const z of stations) {
      const x = width * 0.483 - w / 2
      axle(x, z, w, pitch)
      if (z > 0 && (id === 'mixer' || id === 'granite' || id === 'quarry')) axle(x - w - 0.048, z, w, pitch)
    }
    if (id === 'stride') axle(0, -1.54, 2.027, 0)
  }
  return patches
}

// R rolling footprint, G locked or scrubbing rubber, B graded or rolled soil.
// Four pitches share a repeat so the granular breakup varies between lugs.
function treadMask(m, low) {
  const w = low ? 64 : 128,
    h = w * 2
  const pixels = new Uint8Array(w * h * 4),
    rng = randomSequence(338)
  const belts = ['ridge', 'strata', 'bobtail'].includes(m.id)
  const rib = (m.heel && !['flt-terra', 'flt-orion'].includes(m.id)) || m.id === 'mixer' || m.id === 'granite'
  for (let i = 0; i < w; i++) {
    const x = ((i + 0.5) / w) * 2 - 1,
      r = abs(x),
      stripe = rng()
    for (let j = 0; j < h; j++) {
      const y = ((j + 0.5) * 4) / h
      const grain = rng() * 0.34 + stripe * 0.14
      const wear = 0.55 * sin(27 * x + Math.PI * y) + 0.45 * cos(15 * x - Math.PI * 2 * y)
      const edge = saturate((1 - r) * 9 - rng() * 0.61 + 0.3 * wear)
      const phase =
        y +
        0.026 * wear +
        (rng() - 0.5) * 0.056 -
        (belts ? 0 : r * (rib ? 0.18 : 0.74)) +
        (x > 0 && !belts ? 0.23 : 0)
      const tooth = abs(phase - Math.round(phase))
      const ribGap = abs(r * 2.8 - Math.round(r * 2.8))
      const block = belts
        ? tooth < 0.13
          ? 0.84
          : tooth < 0.39
            ? 0.32
            : 0.05
        : rib
          ? ribGap > 0.085 && (r < 0.62 || tooth < 0.35)
            ? 0.68
            : 0.14
          : tooth < 0.26 && (r > 0.064 || x > 0)
            ? 0.81
            : 0.11
      const k = (j * w + i) * 4
      pixels[k] = 255 * edge * saturate(block + grain - 0.12 + 0.093 * wear)
      pixels[k + 1] = 255 * edge * (0.5 + grain)
      pixels[k + 2] = 255 * edge * (0.57 + grain * 0.58 + (r > 0.93 ? 0.11 : 0))
      pixels[k + 3] = 255
    }
  }
  const map = new T.DataTexture(pixels, w, h)
  map.wrapT = T.RepeatWrapping
  map.anisotropy = low ? 1 : 4
  return map
}

function trails(root, s, low) {
  const m = s.m,
    tyres = contacts(m)
  const capacity = (low ? 104 : 216) * tyres.length
  const { mesh, data, material, geometry } = layer(
    root,
    'Wheel and implement impressions',
    capacity,
    { aStart: 4, aEnd: 4, aPattern: 4, aTint: 2 },
    treadMask(m, low),
    `
      attribute vec4 aStart, aEnd; // centre XZ and half-width vector
      attribute vec4 aPattern;     // first/last V in turns, slip and flat-tool weight
      attribute vec2 aTint;        // opacity and earth tint (0..1)
      uniform vec2 ring;           // next write index, number of slots
      varying vec4 imprint;
      varying vec2 tint;
      void main() {
        float t=position.y*.5+.5;
        vec4 axle=mix(aStart,aEnd,t);
        vec2 xz=axle.xy+position.x*axle.zw;
        vec4 eye=modelViewMatrix*vec4(xz.x,.012,xz.y,1.);
        float age=mod(ring.x-float(gl_InstanceID)-1.+ring.y,ring.y)/ring.y;
        float opacity=(1.-smoothstep(.80,1.,age))*(1.-smoothstep(17.,46.,-eye.z));
        imprint=vec4(position.x*.5+.5,mix(aPattern.x,aPattern.y,t),aPattern.zw);
        tint=vec2(aTint.x*opacity,aTint.y);
        gl_Position=projectionMatrix*eye;
      }
    `,
    `
      uniform sampler2D mask;
      varying vec4 imprint;
      varying vec2 tint;
      void main() {
        vec3 profile=texture2D(mask,imprint.xy).rgb;
        float mark=mix(mix(profile.r,profile.g,imprint.z),profile.b,imprint.w);
        vec3 ink=mix(vec3(.018,.014,.011),vec3(.155,.088,.042),tint.y);
        gl_FragColor=vec4(ink,tint.x*mark);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  )
  mesh.renderOrder = -1
  const ring = new T.Vector2(0, capacity)
  material.uniforms.ring = { value: ring }
  let next = 0,
    dirty = 0
  data.onUpload(() => {
    dirty = 0
  })
  return function trace(slip, load, wet) {
    const start = next
    const soil = s.surface === 'soil',
      loose = soil || s.surface === 'gravel'
    const art = s.yaw + s.steer * (m.kind === 'roller' ? 0.78 : 0.76)
    for (const p of tyres) {
      if (p.belt) {
        // Opposite belt directions during a pivot. Switching the active end
        // spans >2 metres, so the discontinuity guard below starts a new strip.
        const linear = s.speed + s.turn * p.x
        if (abs(linear) > 0.01) p.z = Math.sign(linear) * abs(p.z)
      }
      const angle = p.split ? art : s.yaw,
        c = cos(angle),
        sn = sin(angle)
      const x = s.x + c * p.x + sn * p.z,
        z = s.z - sn * p.x + c * p.z
      const dx = x - (p.cx ?? x),
        dz = z - (p.cz ?? z),
        d = hypot(dx, dz)
      const implement = !p.pitch
      const blade = implement && m.kind === 'dozer'
      const half = p.half
      let rx = c * half,
        rz = -sn * half
      if (p.cx !== undefined && d < (low ? 0.245 : 0.145)) continue
      if (p.cx !== undefined && d < 1 && (!blade || (s.lift < 0.16 && s.speed > 0))) {
        const sign = dx * sn + dz * c > 0 ? -1 : 1
        if (!implement && m.drive !== 'skid') {
          // Follow the actual swept arc, including inside/outside steering and reverse.
          rx = (-sign * dz * half) / d
          rz = (sign * dx * half) / d
        }
        const phase = p.phase + (sign * d) / ((p.pitch || 0.53) * 4)
        const worked = blade ? s.displaced || 0 : s.density || 0
        const base = s.surface === 'steel' ? (m.heel ? 0.032 : 0.067) : m.heel ? 0.059 : loose ? 0.264 : 0.147
        const pressure = implement
          ? blade
            ? 0.41 + 0.28 * worked
            : 0.17 + 0.28 * s.vibration + 0.24 * worked
          : min(0.66, base * (1 + load * 0.43) + (m.heel ? 0.18 : 0.34) * slip + 0.142 * wet)
        const earth = implement ? 1 : loose ? 0.43 : 0
        const i = next * data.stride,
          a = data.array
        a[i] = p.cx
        a[i + 1] = p.cz
        a[i + 2] = p.rx
        a[i + 3] = p.rz
        a[i + 4] = x
        a[i + 5] = z
        a[i + 6] = rx
        a[i + 7] = rz
        a[i + 8] = p.phase
        a[i + 9] = phase
        a[i + 10] = slip
        a[i + 11] = implement ? 1 : 0
        a[i + 12] = pressure
        a[i + 13] = earth
        p.phase = phase - Math.floor(phase)
        next = (next + 1) % capacity
        geometry.instanceCount = min(capacity, geometry.instanceCount + 1)
      }
      p.cx = x
      p.cz = z
      p.rx = rx
      p.rz = rz
    }
    if (next !== start) {
      mesh.visible = true
      ring.x = next
      // Several updates can precede one render. Accumulate at most two ring
      // spans, even when the view is hidden or the rear camera renders first.
      dirty = min(capacity, dirty + ((next - start + capacity) % capacity))
      const first = (next - dirty + capacity) % capacity
      const tail = min(capacity - first, dirty)
      data.clearUpdateRanges()
      data.addUpdateRange(first * data.stride, tail * data.stride)
      if (dirty > tail) data.addUpdateRange(0, (dirty - tail) * data.stride)
      data.needsUpdate = true
    }
    return tyres
  }
}

export function createSurfaceFX(s, low = false) {
  const root = new T.Group()
  root.name = 'Ground interaction'
  const trace = s.m.pivot ? null : trails(root, s, low)
  const spray = s.m.heel ? null : debris(root, s, low)
  const grade = s.m.kind === 'dozer' ? windrow(root, s, low) : null
  trace?.(0, 0, 0)
  function update(dt) {
    if (!(dt > 0)) return
    dt = min(dt, 0.1)
    const wet = saturate(s.wetness || 0)
    const load = saturate(((s.fill || 0) * s.mass) / s.m.capacity)
    const scrub = abs(s.turn) * (s.m.drive === 'skid' ? 0.79 : 0.14)
    const brake = s.braking ? min(0.46, abs(s.acceleration) * 0.117) : 0
    const slip = saturate((s.slip || 0) + scrub + brake)
    const wheels = trace?.(slip, load, wet)
    spray?.(dt, wheels, slip, load, wet)
    grade?.(dt)
  }
  return { root, update }
}
