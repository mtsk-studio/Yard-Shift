import * as T from 'three'

// Keep the slab's existing paint, tracks, aggregate bump, light and shadow
// evaluation. Customise only the floor material and return the original on exit.
export function shadeFloor(mesh, indoor, uniforms) {
  if (!mesh) return () => {}
  const original = mesh.material
  const material = original.clone()
  mesh.material = material
  material.customProgramCacheKey = () => (indoor ? 'yardshift-roof' : 'yardshift-apron')
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader =
      'varying vec2 slab;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nslab = (modelMatrix * vec4(transformed,1.)).xz;',
      )
    shader.fragmentShader =
      /* glsl */ `
      varying vec2 slab;
      uniform vec3 sunDir;
      uniform float wet, elapsed, lamps, skylights, detail;
      uniform sampler2D grains, staticShade;
    ` + shader.fragmentShader
    if (!indoor) {
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', wetApron)
    }
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <aomap_fragment>',
      '#include <aomap_fragment>\n' + farShadows + (indoor ? roof : floodlights),
    )
  }
  return () => {
    mesh.material = original
    material.dispose()
  }
}

const wetApron = /* glsl */ `
  #include <normal_fragment_maps>
  if (wet > .001) {
    // Patches of water collect in depressions on three spatial scales.
    vec2 p = slab * vec2(.0037,.0062);
    float basin = texture2D(grains,p).r * .56
        + texture2D(grains,p.yx*3.4).g * .27
        + texture2D(grains,p*13.4).a * .13
        + texture2D(grains,p*57.).b * .04;
    float pool = wet * smoothstep(.514,.598,basin);
    diffuseColor.rgb *= 1. - .34 * wet - .29 * pool;
    roughnessFactor = mix(roughnessFactor, .51 - .13 * basin, wet);
    roughnessFactor = mix(roughnessFactor, .137, pool);
    normal = normalize(mix(normal, nonPerturbedNormal, .78 * pool));
    // The first ring of a drop perturbs the reflected sky. Fade below
    // pixel size to prevent aliasing at crane and overhead distances.
    if (detail > .5) {
      vec2 cell = slab * 2.4;
      vec3 seed = texture2D(grains,(floor(cell)+.5)/128.,-8.).rgb;
      vec2 dp = fract(cell) - (.29 + .42*seed.xy);
      float r = length(dp);
      float phase = fract(elapsed * 1.82 + seed.z);
      float ring = 1. - smoothstep(.005,.044,abs(r - .28 * phase));
      ring *= (1. - phase) * pool * (1.-smoothstep(5.,17.,length(vViewPosition)));
      normal = normalize(normal + mat3(viewMatrix) * vec3(dp.x,0.,dp.y) * ring * 1.6);
      totalEmissiveRadiance += vec3(.12,.16,.19) * ring;
    }
  }
`

// Broad pools from the corner masts. Non-shadowing, as the fixtures are
// outside the moving shadow camera for almost all playable viewpoints.
const floodlights = /* glsl */ `
  vec2 lightOffset = (abs(slab) - vec2(28.,31.)) * vec2(.12,.088);
  float pool = exp(-dot(lightOffset,lightOffset));
  reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.78,.84,1.) * lamps * pool;
`

const roof = /* glsl */ `
  // Roof windows run along z, in four banks. Project along the key light
  // through the trusses. Modulate only direct illumination so rack shadows
  // are respected. Rows of high bays are centred at x = -10, 0 and 10 m.
  vec2 ceiling = slab + 11.8 * sunDir.xz / sunDir.y;
  float x = abs(ceiling.x);
  float slit = min(abs(x-4.),abs(x-15.));
  float light = 1. - smoothstep(.85,2.15,slit);
  light *= smoothstep(.0,.55,abs(mod(ceiling.y+3.,6.)-3.));
  light *= 1. - smoothstep(22.,24.,abs(ceiling.y));
  float windowGain = mix(.55,1.25,light);
  reflectedLight.directDiffuse *= mix(1.,windowGain,skylights);
  reflectedLight.directSpecular *= mix(1.,windowGain,skylights);
  vec2 delta = vec2(min(abs(slab.x),abs(abs(slab.x)-10.)),mod(slab.y,6.)-3.);
  float falloff = exp(-dot(delta,delta)*.097);
  reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1.,.92,.75) * lamps * falloff;
`

// The tightly cropped PCF map follows the vehicle. Retain the silhouette of
// the distant static structures beyond it, also on Low without PCF. This
// texture is redrawn only when the sun changes, never by another render pass.
const farShadows = /* glsl */ `
  float occlusion = texture2D(staticShade,vMapUv).r;
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    vec2 edge = abs(vDirectionalShadowCoord[0].xy * 2. - 1.);
    occlusion *= smoothstep(.82,.995,max(edge.x,edge.y));
  #endif
  reflectedLight.directDiffuse *= 1. - .94 * occlusion;
  reflectedLight.directSpecular *= 1. - .94 * occlusion;
`

export function groundProjection(world, slab, small) {
  const canvas = document.createElement('canvas')
  const size = small ? 384 : 768
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d', { alpha: false })
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.NoColorSpace
  const matrix = new T.Matrix4()
  const faces = [
    [0, 1, 3, 2],
    [4, 5, 7, 6],
    [0, 1, 5, 4],
    [2, 3, 7, 6],
    [0, 2, 6, 4],
    [1, 3, 7, 5],
  ]
  const corners = Array.from({ length: 8 }, () => new T.Vector3())
  function project(sun) {
    if (!slab) return
    const { width, height } = slab.geometry.parameters
    ctx.setTransform(size / width, 0, 0, size / height, size / 2, size / 2)
    ctx.fillStyle = '#000'
    ctx.fillRect(-width / 2, -height / 2, width, height)
    ctx.fillStyle = '#fff'
    world.traverse((mesh) => {
      if (!mesh.isInstancedMesh || !mesh.castShadow || !mesh.visible) return
      if (!mesh.geometry.isBufferGeometry) return
      // The world's structural batches use unit box and cylinder primitives.
      // Use the same bounding prism for pipe stacks at this scale.
      if (!['BoxGeometry', 'CylinderGeometry'].includes(mesh.geometry.type)) return
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix)
        for (let j = 0; j < 8; j++) {
          const p = corners[j]
          p.set((j & 1) - 0.5, ((j >> 1) & 1) - 0.5, ((j >> 2) & 1) - 0.5).applyMatrix4(matrix)
          p.addScaledVector(sun, -p.y / sun.y)
        }
        for (const face of faces) {
          ctx.beginPath()
          for (const k of face) ctx.lineTo(corners[k].x, corners[k].z)
          ctx.fill()
        }
      }
    })
    texture.needsUpdate = true
  }
  return { texture, project }
}
