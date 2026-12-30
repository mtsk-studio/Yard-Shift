import * as T from 'three'

// Low-frequency radiance for the renderer's automatic PMREM pass. This is
// generated locally, including the reflected roofline, without a scene capture.
export function yardEnvironment(rig, sun) {
  const width = 256,
    height = 128
  const pixels = new Uint16Array(width * height * 4)
  const zenith = new T.Color(rig.zenith),
    haze = new T.Color(rig.horizon)
  const ground = new T.Color(rig.bounce).multiplyScalar(0.26)
  const key = new T.Color(rig.sun),
    color = new T.Color(),
    highlight = new T.Color()
  const half = T.DataUtils.toHalfFloat
  for (let x = 0; x < width; x++) {
    const a = ((x + 0.5) / width - 0.5) * 2 * Math.PI
    const sunXZ = Math.cos(a) * sun.x + Math.sin(a) * sun.z
    const block = Math.floor(x / 7)
    const roof = 0.1 + 0.23 * Math.sin(block * 22.36) ** 2
    for (let y = 0; y < height; y++) {
      const b = ((y + 0.5) / height - 0.5) * Math.PI
      const up = Math.sin(b)
      const facing = Math.max(0, sunXZ * Math.cos(b) + sun.y * up)
      if (up < 0) color.copy(ground)
      else if (up < roof) color.copy(haze).multiplyScalar(0.19 + 0.11 * (block % 3) + 0.16 * (y % 2))
      else {
        color.copy(haze).lerp(zenith, Math.sqrt(up)).multiplyScalar(1.72)
        // Keep the disc broad and restrained here. Direct light supplies
        // the sharp highlight, and is the only light casting shadows.
        color.add(highlight.copy(key).multiplyScalar(rig.glow * (1.8 * facing ** 10 + 10 * facing ** 210)))
      }
      const i = (y * width + x) * 4
      pixels[i] = half(color.r)
      pixels[i + 1] = half(color.g)
      pixels[i + 2] = half(color.b)
      pixels[i + 3] = half(1)
    }
  }
  const map = new T.DataTexture(pixels, width, height, T.RGBAFormat, T.HalfFloatType)
  map.mapping = T.EquirectangularReflectionMapping
  map.minFilter = map.magFilter = T.LinearFilter
  map.colorSpace = T.LinearSRGBColorSpace
  map.needsUpdate = true
  return map
}

// One small random field shared by the two cloud decks and the water film.
export function noiseMap() {
  const bytes = new Uint8Array(128 * 128 * 4)
  let seed = 1713
  for (let i = 0; i < bytes.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    bytes[i] = seed >>> 24
  }
  const map = new T.DataTexture(bytes, 128, 128)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return map
}

export function cloudDome(uniforms) {
  const material = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    fog: false,
    side: T.BackSide,
    toneMapped: false,
    vertexShader: /* glsl */ `
      varying vec3 ray;
      void main() {
        ray = position;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
        gl_Position.z = gl_Position.w * .999999;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D grains;
      uniform vec3 horizon, zenith, sunDir, keyColor, cloudColor;
      uniform float glow, coverage;
      uniform vec2 cloudShift;
      varying vec3 ray;
      float deck(vec2 p) {
        mat2 turn = mat2(1.55,1.36,-1.36,1.55);
        float f = texture2D(grains,p).r * .45;
        p = turn * p;
        f += texture2D(grains,p).g * .27;
        p = turn * p;
        f += texture2D(grains,p).b * .15;
        p = turn * p;
        f += texture2D(grains,p).a * .085;
        return f + texture2D(grains,turn * p).r * .045;
      }
      void main() {
        vec3 dir = normalize(ray);
        float y = max(dir.y,0.);
        float mu = max(dot(dir,sunDir),0.);
        vec3 sky = mix(horizon,zenith,1. - exp(-4.5*y));
        vec2 p = (dir.xz / (y + .105) - cloudShift) * vec2(.042,.062) + vec2(.23,.66);
        float bank = deck(p);
        float vapor = deck(p*.42 + .31);
        float cover = smoothstep(.54,.73,bank + coverage + .26*(vapor-.5));
        float scatter = smoothstep(0.,.26,y);
        sky = mix(sky,cloudColor,scatter * smoothstep(.46,.85,vapor) * .32);
        vec3 cloud = cloudColor * (1.19 - .47 * smoothstep(.56,.84,bank));
        cloud *= .82 + .4 * vapor;
        sky = mix(sky,cloud,scatter * cover);
        float disk = smoothstep(.999936,.999984,mu);
        float halo = .31 * pow(mu,8.) + .63 * pow(mu,75.) + 1.8 * pow(mu,1300.);
        sky += keyColor * glow * (halo + disk * 15.) * (1. - .83*cover);
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }
    `,
  })
  const mesh = new T.Mesh(new T.SphereGeometry(1, 32, 16), material)
  mesh.name = 'Yard · cloud layers'
  mesh.frustumCulled = false
  // Draw behind opaque geometry, letting early depth tests reject hidden sky.
  mesh.renderOrder = 1000
  return mesh
}

export function rainfall(uniforms, mobile) {
  const count = mobile ? 1500 : 3600
  const data = new Float32Array(count * 6)
  let seed = 616
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < count; i++) {
    const x = random(),
      y = random(),
      z = random()
    data.set([x, y, z, x, y, z], i * 6)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(data, 3))
  const lines = new T.LineSegments(
    geometry,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      vertexShader: /* glsl */ `
      uniform float elapsed, rainSpan, cab;
      uniform vec2 drift, wind;
      varying float alpha;
      void main() {
        // World-anchored drops wrap at the edge of a camera-centred volume.
        // Near clipping is eased to keep the inside of an enclosed cab dry.
        float tail = float(gl_VertexID % 2);
        float speed = 6.6 + position.x * 2.3;
        vec3 box = vec3(rainSpan,16.,rainSpan);
        vec3 center = vec3(cameraPosition.x,max(8.,cameraPosition.y),cameraPosition.z);
        vec3 pt = position * box + vec3(drift.x,-speed * elapsed,drift.y);
        vec3 rel = mod(pt - center + box*.5,box) - box*.5;
        float edge = 1. - smoothstep(.39,.50,max(abs(rel.x),abs(rel.z))/rainSpan);
        edge *= 1. - smoothstep(.46,.5,abs(rel.y)/box.y);
        pt = rel + center;
        float d = distance(pt,cameraPosition);
        alpha = smoothstep(.8+cab,2.+cab,d) * edge * (.18+.14*position.z);
        alpha *= (1.-.93*tail) * smoothstep(.02,.18,pt.y);
        pt -= vec3(wind.x,-speed,wind.y) * tail * (.019+.012*position.y);
        gl_Position = projectionMatrix * viewMatrix * vec4(pt,1.);
      }
    `,
      fragmentShader: /* glsl */ `
      varying float alpha;
      void main() {
        gl_FragColor = vec4(.72,.85,1.,alpha);
        #include <colorspace_fragment>
      }
    `,
    }),
  )
  lines.name = 'Yard · wind-driven rain'
  lines.frustumCulled = false
  lines.renderOrder = 12
  return lines
}

// A soft scatter lobe in front of each existing five-lamp bank. Geometry
// follows the inward-facing luminaires. The pool on the slab shares lamps.
export function mastGlow(uniforms) {
  const mesh = new T.InstancedMesh(
    new T.PlaneGeometry(7, 4.2),
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      transparent: true,
      toneMapped: false,
      blending: T.AdditiveBlending,
      vertexShader: /* glsl */ `
      varying vec2 delta;
      void main() {
        delta = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.);
      }
    `,
      fragmentShader: /* glsl */ `
      varying vec2 delta;
      uniform float lamps;
      void main() {
        vec2 q=vec2(max(0.,abs(delta.x)-1.38),delta.y);
        float falloff = dot(q,q);
        float halo = .62*exp(-falloff*13.) + .18*exp(-falloff*1.18);
        gl_FragColor = vec4(.72,.86,1.,lamps*halo);
        #include <colorspace_fragment>
      }
    `,
    }),
    4,
  )
  let i = 0
  const matrix = new T.Matrix4()
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      matrix.makeRotationY(z > 0 ? Math.PI : 0).setPosition(x * 29.38, 12.4, z * 36.42)
      mesh.setMatrixAt(i++, matrix)
    }
  mesh.name = 'Yard · mast spill'
  return mesh
}
