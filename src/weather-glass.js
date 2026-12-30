// Heavy-machine glass is a single transparent batch per moving body. These
// local metre coordinates follow the glass when the cab slews or steers.
// Only one surface of a double-sided, thin window carries beads.
function paneMaterial(original, uniforms) {
  const pane = original.clone()
  pane.customProgramCacheKey = () => 'yardshift-glass'
  pane.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader =
      'varying vec3 paneCoord;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        paneCoord = vec3(abs(normal.x) > abs(normal.z) ? position.z : position.x,position.y,abs(normal.y));
      `,
      )
    shader.fragmentShader =
      /* glsl */ `
      varying vec3 paneCoord;
      uniform sampler2D grains;
      uniform float wet, elapsed, cab;
    ` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        /* glsl */ `
        if (wet > .01 && cab > .5 && paneCoord.z < .6 && gl_FrontFacing) {
          vec2 coord = paneCoord.xy * 23.;
          vec4 seed = texture2D(grains, (floor(coord)+.5)/128., -8.);
          float age = fract(seed.z + elapsed * (.12 + .19 * seed.w));
          float opacity = smoothstep(.0,.12,age) * (1. - smoothstep(.76,.99,age));
          vec2 offset = fract(coord) - (.18 + .64 * seed.xy);
          float slide = smoothstep(.47,.99,age) * seed.y;
          offset.y = (offset.y + .43 * slide) * (1. - .48 * slide);
          float radius = .042 + .075 * seed.w * seed.w;
          float dist = length(offset);
          float aa = max(.011,.52 * fwidth(coord.x));
          float bead = 1. - smoothstep(radius-aa,radius+aa,dist);
          bead *= opacity * wet * (1.-smoothstep(.035,.11,aa));
          vec2 glint = (offset/radius - vec2(.24,-.43));
          float spark = exp(-dot(glint,glint)*5.);
          float rim = smoothstep(radius*.58,radius,dist);
          vec3 lens = vec3(.018,.038,.055) + vec3(.63,.78,.91) * (2.3*spark + .29*rim);
          outgoingLight = mix(outgoingLight,lens,bead);
          diffuseColor.a += (.21 + .32 * spark) * bead;
        }
        #include <opaque_fragment>
      `,
      )
  }
  return pane
}

// Give resetCamera the live copies so normal cab/exterior opacity switching
// remains intact. Dispose just the copies, never the shared vehicle resources.
export function cabGlass(view, uniforms) {
  const original = view.windows
  if (!original?.size) return () => {}
  const copies = new Map(),
    meshes = new Map()
  for (const material of original) copies.set(material, paneMaterial(material, uniforms))
  view.model.root.traverse((mesh) => {
    if (!copies.has(mesh.material)) return
    meshes.set(mesh, mesh.material)
    mesh.material = copies.get(mesh.material)
  })
  view.windows = new Set(copies.values())
  return () => {
    for (const [mesh, material] of meshes) mesh.material = material
    view.windows = original
    for (const pane of copies.values()) pane.dispose()
  }
}
