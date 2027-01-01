import * as T from 'three'
import { group, black, steel, ink, chrome, light, orange, sides } from './kit.js'
import { panels } from './crane-steel.js'

// Cab floor datum relative to the slewing frame. +X right, -Z forward.
// The view uses exactly these same pivots, including the mast climb stroke.
const tower = { x: -2.7, y: -1.044, z: -3.56, eye: 1.64, half: 0.91 }
const crawler = { x: -4.42, y: 5.19, z: -4.94, eye: 1.67, half: 1.02 }
export const cabMount = (wind) => (wind ? crawler : tower)
const gray = 0x45555c,
  trim = 0x121c22,
  ivory = 0xdde2dc,
  blue = 0x1e5263,
  gold = 0xffb529

// The rear equipment bays use parallax-correct box projection. The shelf
// lips occlude the recessed back panel when viewed through the side door.
// Seat, armrests, control columns and display remain real foreground meshes.
function interiorMap(parent, half) {
  const geom = new T.PlaneGeometry(half * 2 - 0.18, 1.65)
  const mat = new T.ShaderMaterial({
    uniforms: { widthM: { value: half * 2 - 0.18 } },
    vertexShader: `
    varying vec3 sight;
    varying vec2 st;
    void main(){
      vec4 w=modelMatrix*vec4(position,1.);
      sight=(w.xyz-cameraPosition)*mat3(modelMatrix);
      st=uv;
      gl_Position=projectionMatrix*viewMatrix*w;
    }`,
    fragmentShader: `
    varying vec3 sight;
    varying vec2 st;
    uniform float widthM;
    float pad(vec2 p,vec2 r){return 1.-smoothstep(-.005,.005,max(abs(p.x)-r.x,abs(p.y)-r.y));}
    void main(){
      vec2 grid=st*vec2(3.,3.);
      vec2 p=fract(grid)-.5;
      vec2 ray=sight.xy/vec2(widthM,1.65)*3./max(.01,-sight.z);
      vec2 exitT=(.485-sign(ray)*p)/max(abs(ray),vec2(.0001));
      float d=min(.18,min(exitT.x,exitT.y));
      vec2 q=p+ray*d;
      float wall=step(.179,d);
      vec3 back=mix(vec3(.038,.054,.064),vec3(.27,.316,.319),step(1.,grid.y));
      vec3 rack=back*(.65+.25*q.y);
      rack=mix(rack,vec3(.019,.034,.043),pad(q-vec2(0.,.12),vec2(.39,.195)));
      float band=step(.56,fract((q.x+.5)*10.));
      rack+=pad(q-vec2(0.,.105),vec2(.35,.16))*mix(vec3(.11,.15,.17),vec3(.52,.44,.27),band);
      rack=mix(rack,vec3(.04,.058,.065),pad(q+vec2(0.,.195),vec2(.275,.049)));
      rack=mix(rack,vec3(.32,.42,.45),pad(q+vec2(0.,.176),vec2(.191,.019)));
      vec3 panel=mix(vec3(.066,.099,.118)*(.82-d*2.),rack,wall);
      panel*=.46+.54*smoothstep(.0,.14,.5-max(abs(q.x),abs(q.y)));
      gl_FragColor=vec4(mix(vec3(.014,.025,.029),panel,pad(p,vec2(.472))),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
  mat.color = new T.Color(gray)
  const lining = new T.Mesh(geom, mat)
  lining.name = 'Mapped utility bays'
  lining.rotation.y = Math.PI
  lining.position.set(0, 1.24, 1.065)
  parent.add(lining)
}

function windows(g, w, profile, wind) {
  const verts = []
  function face(a, b, c, d) {
    verts.push(...a, ...b, ...c, ...a, ...c, ...d)
  }
  for (const s of sides) {
    const v = profile.map(([z, y]) => [s * w, y, z])
    for (let i = 1; i < v.length - 1; i++) verts.push(...v[0], ...v[i], ...v[i + 1])
  }
  for (let n = 0; n < 3; n++) {
    const [z, y] = profile[n],
      [z2, y2] = profile[n + 1]
    face([w, y, z], [-w, y, z], [-w, y2, z2], [w, y2, z2])
  }
  if (wind) face([-0.705, 2.486, -0.985], [0.705, 2.486, -0.985], [0.705, 2.486, 0.4], [-0.705, 2.486, 0.4])
  else face([-0.706, 0.133, -1.352], [0.706, 0.133, -1.352], [0.706, 0.133, -0.46], [-0.706, 0.133, -0.46])
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.computeVertexNormals()
  const pane = new T.MeshStandardMaterial({
    color: 0x92c8da,
    roughness: 0.16,
    metalness: 0.18,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    opacity: 0.26,
  })
  pane.forceSinglePass = true
  const glass = new T.Mesh(geo, pane)
  glass.renderOrder = 2
  glass.name = 'Operator enclosure / glass'
  g.add(glass)
}

function display(g, wind) {
  const pod = group(
    g,
    'Load moment display',
    wind ? 0.565 : 0.495,
    wind ? 1.407 : 0.959,
    wind ? -0.942 : -0.88,
  )
  pod.rotation.y = -0.48
  pod.rotation.x = wind ? -0.26 : -0.6
  const geometry = new T.PlaneGeometry(0.352, 0.236)
  const surface = new T.MeshBasicMaterial({ color: 0x1d555b, toneMapped: false })
  const screen = new T.Mesh(geometry, surface)
  screen.position.z = 0.034
  screen.name = 'Live radius, hook and utilisation'
  pod.add(screen)
  const canvas = globalThis.document?.createElement?.('canvas')
  if (!canvas?.getContext) return { pod, refresh: () => {} }
  canvas.width = 256
  canvas.height = 160
  const ctx = canvas.getContext('2d')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  surface.map = map
  surface.color.setHex(0xffffff)
  let last = '',
    next = -1
  const refresh = (s) => {
    if (s.time < next && next - s.time < 0.21) return
    next = s.time + 0.2
    const use = Math.round(100 * s.usage),
      radius = Math.hypot(s.head.x, s.head.z).toFixed(1),
      hook = s.hook.y.toFixed(1)
    const key = [use, radius, hook].join()
    if (key === last) return
    last = key
    const color = use >= 100 ? '#ff6558' : use > 85 ? '#ffbf36' : '#41e6ac'
    ctx.fillStyle = '#101d28'
    ctx.fillRect(0, 0, 256, 160)
    ctx.fillStyle = '#215065'
    ctx.fillRect(0, 0, 256, 31)
    ctx.font = 'bold 17px monospace'
    ctx.fillStyle = '#f0faf5'
    ctx.fillText(wind ? 'APEX    LC 700' : 'HIGHLINE   TC 550', 10, 22)
    ctx.fillStyle = color
    ctx.font = 'bold 38px monospace'
    ctx.fillText(use + '%', 10, 77)
    ctx.fillStyle = '#41505b'
    ctx.fillRect(113, 53, 130, 17)
    ctx.fillStyle = color
    ctx.fillRect(113, 53, Math.min(130, 1.3 * use), 17)
    ctx.fillStyle = '#ccedf9'
    ctx.font = 'bold 22px monospace'
    ctx.fillText('RADIUS ' + radius + ' m', 11, 112)
    ctx.fillText('HOOK   ' + hook + ' m', 11, 144)
    map.needsUpdate = true
  }
  return { pod, refresh }
}

function furnishings(k, cab, half, wind, metal) {
  const { box, shaft, tube } = k
  const { stamp } = metal
  interiorMap(cab, half)
  // Rear bulkhead and overhead electrical panel.
  box(cab, gray, 0, 1.238, 1.27, 2 * half - 0.084, 2.22, 0.092)
  box(cab, ivory, 0, 2.239, 0.946, 2 * half - 0.12, 0.247, 0.399)
  for (let j = 0; j < 19; j++) box(cab, ink, (j - 9) * 0.065, 2.239, 0.742, 0.041, 0.111, 0.024)
  for (const a of sides) box(cab, ivory, a * (half - 0.092), 1.2, 1.135, 0.115, 2.16, 0.22)
  // Seat rails, damped suspension, back shell, separate bolsters and headrest.
  for (const a of sides) box(cab, steel, a * 0.24, 0.185, 0.24, 0.085, 0.099, 0.96)
  shaft(cab, black, 0, 0.365, 0.23, 0.393, 0.36, 'y')
  for (let i = 0; i < 5; i++) shaft(cab, gray, 0, 0.26 + 0.059 * i, 0.23, 0.429, 0.033, 'y')
  stamp(
    ink,
    0,
    0.69,
    [
      [-0.18, 0.513],
      [-0.16, 0.663],
      [0.47, 0.659],
      [0.57, 0.513],
    ],
    0.026,
  )
  stamp(
    0x436173,
    0,
    0.574,
    [
      [-0.18, 0.643],
      [-0.14, 0.767],
      [0.036, 0.78],
      [0.427, 0.721],
      [0.49, 0.633],
    ],
    0.03,
  )
  stamp(
    ink,
    0,
    0.587,
    [
      [0.351, 0.695],
      [0.463, 1.411],
      [0.58, 1.49],
      [0.676, 1.414],
      [0.549, 0.69],
    ],
    0.038,
  )
  stamp(
    0x577687,
    0,
    0.482,
    [
      [0.307, 0.793],
      [0.421, 1.4],
      [0.488, 1.392],
      [0.39, 0.72],
    ],
    0.023,
  )
  for (const a of sides) {
    stamp(
      0x253a47,
      a * 0.275,
      0.111,
      [
        [0.224, 0.775],
        [0.315, 1.32],
        [0.466, 1.39],
        [0.391, 0.726],
      ],
      0.024,
    )
    shaft(cab, chrome, a * 0.107, 1.5, 0.547, 0.028, 0.214, 'y')
  }
  stamp(
    trim,
    0,
    0.412,
    [
      [0.424, 1.537],
      [0.46, 1.736],
      [0.596, 1.756],
      [0.642, 1.558],
    ],
    0.033,
  )
  const sticks = []
  for (const a of sides) {
    const x = 0.421 * a
    stamp(
      steel,
      x,
      0.18,
      [
        [-0.616, 0.566],
        [-0.56, 0.921],
        [0.308, 0.95],
        [0.354, 0.826],
        [0.068, 0.61],
      ],
      0.017,
    )
    stamp(ink, x, 0.193, [
      [-0.625, 0.892],
      [-0.601, 0.985],
      [-0.182, 1.001],
      [-0.091, 0.937],
      [0.292, 0.941],
      [0.31, 0.89],
    ])
    box(cab, black, x, 0.994, 0.097, 0.173, 0.089, 0.374)
    const stick = group(cab, 'Joystick ' + (a < 0 ? 'left' : 'right'), x, 1.017, -0.354)
    for (let i = 0; i < 3; i++) shaft(cab, black, x, 1.006 + i * 0.018, -0.354, 0.135 - i * 0.017, 0.022, 'y')
    shaft(stick, chrome, 0, 0.09, 0, 0.036, 0.157, 'y')
    shaft(stick, trim, 0, 0.189, 0.007, 0.069, 0.133, 'y')
    shaft(stick, a < 0 ? gold : orange, 0, 0.264, 0.007, 0.064, 0.027, 'y')
    box(stick, black, 0.024 * a, 0.202, 0.031, 0.052, 0.067, 0.061)
    sticks.push(stick)
    for (let i = 0; i < 3; i++)
      shaft(cab, [orange, light, 0x09a587][i], x + a * 0.057, 1.01, -0.545 + i * 0.051, 0.033, 0.028, 'y')
    // Narrow tread pedals leave the central downward sightline open.
    tube(cab, steel, [a * 0.331, 0.179, -0.414], [a * 0.331, 0.337, -0.62], 0.046)
    box(cab, black, a * 0.331, 0.351, -0.617, 0.149, 0.045, 0.223, 0.59)
    for (let i = -2; i <= 2; i++)
      box(cab, chrome, a * 0.331, 0.375 - i * 0.021, -0.604 + i * 0.032, 0.134, 0.009, 0.013, 0.59)
  }
  const { pod, refresh } = display(cab, wind)
  tube(cab, ink, [0.63, 0.183, -0.688], [pod.position.x, pod.position.y, pod.position.z], 0.034)
  box(pod, black, 0, 0, 0, 0.402, 0.294, 0.064)
  for (let j = 0; j < 6; j++)
    box(pod, j === 0 ? gold : chrome, -0.146 + 0.058 * j, -0.129, 0.034, 0.04, 0.012, 0.008)
  // A stowed extinguisher, straps and valve, on the far side of the door.
  shaft(cab, 0xb22f22, -half + 0.171, 0.588, 0.851, 0.186, 0.67, 'y')
  for (const y of [0.38, 0.78]) shaft(cab, ink, -half + 0.171, y, 0.851, 0.204, 0.04, 'y')
  shaft(cab, chrome, -half + 0.171, 0.96, 0.851, 0.065, 0.096, 'y')
  box(cab, black, -half + 0.118, 1.013, 0.851, 0.171, 0.024, 0.046)
  return (s) => {
    const a = s.project
    sticks[0].rotation.z = Math.max(-0.32, Math.min(0.32, (s.slewV || 0) * 5))
    sticks[0].rotation.x = Math.max(-0.3, Math.min(0.3, wind ? (s.boomV || 0) * 31 : (s.extV || 0) * 0.18))
    sticks[1].rotation.x = Math.max(-0.32, Math.min(0.32, (s.lineV || 0) * 0.2))
    sticks[1].rotation.z = (a.turn || 0) * 1.9
    refresh(s)
  }
}

export function craneCab(k, frame, paint, wind) {
  const { x, y, z, half: w } = cabMount(wind)
  const cab = group(frame, wind ? 'Apex · panoramic roof cab' : 'Highline · floor view cab', x, y, z)
  const { box, shaft, tube, nut } = k
  const metal = panels(cab, 'Formed bodywork, seat and trim')
  const { stamp } = metal
  const lip = wind ? -1.491 : -1.598,
    brow = wind ? -1.336 : -1.485
  const profile = [
    [-1.35, 0.15],
    [lip, 0.6],
    [brow, 2.17],
    [-0.985, 2.486],
    [1.013, 2.486],
    [1.169, 2.17],
    [1.169, 0.15],
  ]
  windows(cab, w - 0.025, profile, wind)
  // The forward section of the tower cab floor is glazed right through.
  box(cab, trim, 0, 0.068, wind ? -0.015 : 0.426, 2 * w, 0.134, wind ? 2.66 : 1.769)
  for (const a of sides) {
    box(cab, steel, (a * (w + 0.713)) / 2, 0.07, -0.907, w - 0.71, 0.134, 0.904)
    box(cab, ink, a * (w - 0.041), 1.271, 1.134, 0.076, 2.31, 0.242)
    box(cab, paint, a * (w - 0.057), 1.256, 1.218, 0.118, 2.312, 0.184)
    box(cab, ink, a * (w - 0.042), 1.43, 0.339, 0.065, 2.033, 0.085)
    box(cab, paint, a * w, 1.429, 0.352, 0.043, 2.045, 0.041)
    // Opening edge, sills, weatherstrip and corner posts.
    for (let i = 0; i < profile.length - 1; i++) {
      const [z1, y1] = profile[i],
        [z2, y2] = profile[i + 1]
      tube(cab, trim, [a * (w - 0.026), y1, z1], [a * (w - 0.026), y2, z2], i < 3 ? 0.127 : 0.106)
      tube(cab, i === 1 ? ivory : paint, [a * (w + 0.013), y1, z1], [a * (w + 0.013), y2, z2], 0.082)
    }
    stamp(
      paint,
      a * (w - 0.024),
      0.104,
      [
        [-1.322, 0.091],
        [lip + 0.01, 0.582],
        [-0.97, wind ? 0.74 : 0.52],
        [0.458, 0.714],
        [1.222, 0.704],
        [1.239, 0.063],
      ],
      0.017,
    )
    stamp(
      ink,
      a * (w + 0.034),
      0.016,
      [
        [-1.276, 0.167],
        [lip + 0.158, 0.458],
        [-0.875, 0.48],
        [0.048, 0.549],
        [0.048, 0.269],
      ],
      0.006,
    )
    stamp(
      gray,
      a * (w - 0.022),
      0.096,
      [
        [0.939, 0.707],
        [1.019, 2.475],
        [1.199, 2.411],
        [1.278, 0.7],
      ],
      0.01,
    )
    for (let j = 0; j < 5; j++) box(cab, ink, a * (w + 0.046), 0.222 + j * 0.074, 0.75, 0.025, 0.033, 0.62)
    box(cab, steel, a * (w + 0.043), 0.484, 0.199, 0.046, 0.264, 0.105)
    box(cab, ink, a * (w + 0.051), 1.45, 0.34, 0.034, 1.351, 0.033)
    for (let i = 0; i < 3; i++)
      box(cab, ivory, a * (w + 0.049), 0.361, -1.138 + 0.119 * i, 0.024, 0.135, 0.051, 0.296)
    box(cab, light, a * (w + 0.049), 0.405, -0.48, 0.024, 0.047, 0.477, 0.083)
    box(cab, orange, a * (w + 0.049), 0.341, -0.336, 0.024, 0.041, 0.212, 0.083)
    box(cab, ivory, a * (w + 0.082), 0.5, 0.197, 0.045, 0.177, 0.045)
    for (const v of [-1.191, -0.212, 0.138, 1.135]) nut(cab, a * (w + 0.025), 0.134, v, 'x', a, 0.039)
    for (const v of [0.796, 2.086]) {
      shaft(cab, chrome, a * (w + 0.025), v, 0.355, 0.068, 0.195, 'y')
      shaft(cab, black, a * (w + 0.025), v, 0.355, 0.075, 0.021, 'y')
    }
    // Rear grab handles and swept mirror stalks.
    box(cab, ink, a * (w + 0.024), 1.475, 0.714, 0.034, 0.103, 0.103)
    tube(cab, chrome, [a * (w + 0.144), 0.607, 0.714], [a * (w + 0.144), 1.483, 0.714], 0.037)
    for (const height of [0.607, 1.483])
      tube(cab, chrome, [a * (w + 0.144), height, 0.714], [a * (w - 0.03), height, 0.714], 0.037)
    tube(cab, steel, [a * w, 1.942, brow - 0.018], [a * (w + 0.247), 1.886, brow - 0.18], 0.032)
    box(cab, ink, a * (w + 0.247), 1.777, brow - 0.185, 0.202, 0.317, 0.069, 0, -0.47 * a)
    box(cab, chrome, a * (w + 0.224), 1.777, brow - 0.149, 0.178, 0.284, 0.018, 0, -0.47 * a)
    // Corner work lamps and amber marker.
    box(cab, ink, a * (w - 0.175), 2.322, -1.294, 0.284, 0.132, 0.153, 0.12)
    box(cab, ivory, a * (w - 0.175), 2.321, -1.378, 0.247, 0.093, 0.023, 0.12)
    for (let j = 0; j < 4; j++)
      box(cab, chrome, a * (w - 0.262 + 0.058 * j), 2.32, -1.393, 0.012, 0.09, 0.014, 0.12)
    box(cab, orange, a * (w - 0.053), 0.575, lip - 0.047, 0.138, 0.076, 0.056)
    box(cab, ink, a * (w - 0.04), 0.18, -0.012, 0.102, 0.082, 2.604)
    if (wind) box(cab, trim, (a * (w + 0.71)) / 2, 2.48, -0.297, w - 0.71, 0.119, 1.423)
  }
  for (const [z1, y1] of [profile[0], profile[3]]) shaft(cab, black, 0, y1, z1, 0.11, 2 * w)
  if (wind) {
    stamp(
      paint,
      0,
      2 * w + 0.045,
      [
        [-1.344, 0.08],
        [-1.49, 0.56],
        [-1.351, 0.591],
        [-1.171, 0.16],
      ],
      0.022,
    )
    box(cab, trim, 0, 0.331, -1.443, 1.36, 0.224, 0.087, -0.291)
    for (let i = 0; i < 4; i++)
      box(cab, chrome, 0, 0.251 + 0.052 * i, -1.474 - 0.015 * i, 1.266, 0.017, 0.025, -0.291)
  } else {
    box(cab, paint, 0, 0.104, -1.352, 2 * w, 0.106, 0.125)
    for (const a of sides) box(cab, trim, 0.715 * a, 0.14, -0.88, 0.032, 0.049, 0.877)
  }
  // Shaped roof visor, roof hatch, air conditioning and beacon.
  stamp(
    trim,
    0,
    2 * w + 0.11,
    [
      [-1.423, 2.34],
      [-1.067, 2.539],
      [-0.935, 2.548],
      [-0.944, 2.464],
    ],
    0.013,
  )
  stamp(
    paint,
    0,
    2 * w + 0.136,
    [
      [-1.438, 2.433],
      [-1.023, 2.568],
      [-0.921, 2.574],
      [-0.945, 2.525],
    ],
    0.014,
  )
  const front = wind ? 0.424 : -0.962
  stamp(
    ivory,
    0,
    2 * w + 0.073,
    [
      [front, 2.459],
      [front, 2.56],
      [1.158, 2.56],
      [1.36, 2.365],
      [1.211, 2.297],
      [1.065, 2.437],
    ],
    0.019,
  )
  stamp(
    steel,
    0,
    1.28,
    [
      [0.499, 2.556],
      [0.626, 2.702],
      [1.145, 2.696],
      [1.193, 2.555],
    ],
    0.021,
  )
  for (let j = 0; j < 12; j++) box(cab, ink, (j - 5.5) * 0.088, 2.715, 0.909, 0.04, 0.017, 0.376)
  for (const a of sides) {
    box(cab, paint, a * (w - 0.052), 2.53, -0.22, 0.189, 0.057, 1.612)
    tube(cab, ink, [a * (w - 0.176), 2.579, -0.828], [a * (w - 0.176), 2.579, 0.406], 0.037)
  }
  shaft(cab, black, -0.742, 2.608, 0.982, 0.18, 0.081, 'y')
  shaft(cab, orange, -0.742, 2.707, 0.982, 0.155, 0.137, 'y')
  shaft(cab, gold, -0.742, 2.777, 0.982, 0.128, 0.026, 'y')
  shaft(cab, ink, 0.763, 2.939, 0.908, 0.025, 0.762, 'y')
  const furnishingsUpdate = furnishings(k, cab, w, wind, metal)
  metal.finish()
  const mount = group(cab, 'Windscreen drive', 0, 0.609, lip - 0.058)
  mount.rotation.x = Math.atan2(brow - lip, 1.57)
  shaft(mount, steel, 0, 0, 0, 0.108, 0.069, 'z')
  const arm = group(mount, 'Pantograph wiper', 0, 0, -0.035)
  for (const dx of [-0.021, 0.021]) tube(arm, ink, [dx, 0, 0], [dx, 0.862, 0], 0.018)
  const blade = group(arm, 'Wiper blade', 0, 0.848, 0)
  box(blade, trim, 0, 0, 0.016, 0.024, 0.744, 0.037)
  return (s) => {
    furnishingsUpdate(s)
    const wet = s.weather === 'rain' || s.weather === 'squall'
    arm.rotation.z = wet ? 1.032 * Math.cos(s.time * (s.weather === 'squall' ? 5.65 : 3.63)) : 1.032
    blade.rotation.z = -arm.rotation.z * 0.78
  }
}
