import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { group, steel, black, light, chrome, gold, ink, sides } from './kit.js'
import { stoneBatch, label, beam, tube, torus, lantern, formed } from './formed.js'
import { seedRandom } from './alpine.js'
const { cos, sin, PI } = Math
// World-space surface coordinates are metres. Time in seconds, roughness
// multipliers dimensionless. Reflection texture contains linear scene colour.
const ocean = {
  name: 'Estuary',
  uniforms: {
    tDiffuse: { value: null },
    color: { value: null },
    textureMatrix: { value: null },
    seconds: { value: 0 },
    waves: { value: 1 },
    storm: { value: 0 },
    dusk: { value: 0 },
    berthA: { value: new T.Vector2() },
    berthB: { value: new T.Vector2() },
    lightLevel: { value: 1 },
    sunDirection: { value: new T.Vector3(-0.55, 0.71, -0.44) },
  },
  vertexShader: `
 uniform mat4 textureMatrix;
 uniform float seconds,waves;
 varying vec4 reflected;
 varying vec3 wp;
 void main(){
  reflected=textureMatrix*vec4(position,1.);
  wp=(modelMatrix*vec4(position,1.)).xyz;
  vec2 p=wp.xz;
  float t=seconds;
  float h=.061*sin(dot(p,vec2(.14,.19))+.96*t)+.038*sin(dot(p,vec2(-.225,.149))+1.33*t)+.024*cos(dot(p,vec2(.72,.22))-1.98*t)+.014*sin(dot(p,vec2(-.5,1.5))-2.48*t);
  wp.y+=h*waves;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`,
  fragmentShader: `
 // Water created with Undavell by MTSK Studio - https://github.com/mtsk-studio/undavell
 // Adapted passage.js optics and facet visibility for Yard Shift's planar camera.
 // World xz in metres. Weather, wetness and illumination are supplied by tide().
 uniform float seconds,waves,lightLevel,storm,dusk;
 uniform sampler2D tDiffuse;
 uniform vec3 sunDirection;
 uniform vec2 berthA,berthB;
 varying vec3 wp;
 varying vec4 reflected;
 const float ior=1.333, fresnelPower=4.35,mirrorWarp=.83,glintLimit=.155;
 float waterFresnel(float facing,float powerScale){
   float ratio=(ior-1.)/(ior+1.);
   float base=ior==1.333?.0204:ratio*ratio;
   return base+(1.-base)*pow(clamp(1.-facing,.0,1.),fresnelPower*powerScale);
 }
 vec3 mirrorRay(vec3 v,vec3 n){
   vec3 normal=normalize(vec3(n.x*mirrorWarp,max(.001,n.y),n.z*mirrorWarp));
   return reflect(-v,normal);
 }
 float limitGlint(float highlight){
   return highlight/(1.+glintLimit*max(.0,highlight));
 }
 float hash21(vec2 st){
   vec3 p=fract(st.xyx*vec3(.1031,.1030,.0973));
   p+=dot(p,p.yzx+33.33);
   return fract((p.x+p.y)*p.z);
 }
 float field(vec2 p){
   vec2 cell=floor(p),t=fract(p);t=t*t*(3.-2.*t);
   return mix(mix(hash21(cell),hash21(cell+vec2(1.,0.)),t.x),
     mix(hash21(cell+vec2(0.,1.)),hash21(cell+1.),t.x),t.y);
 }
 float boxDistance(vec2 p,vec2 span){
   vec2 d=abs(p)-span;
   return length(max(d,vec2(0.)))+min(max(d.x,d.y),0.);
 }
 vec2 ripple(vec2 p,float t,float footprint){
   vec2 d=vec2(.00854,.01159)*cos(dot(p,vec2(.14,.19))+.96*t)+vec2(-.00855,.00566)*cos(dot(p,vec2(-.225,.149))+1.33*t);
   d-=vec2(.01728,.00528)*sin(dot(p,vec2(.72,.22))-1.98*t);
   d+=vec2(-.007,.021)*cos(dot(p,vec2(-.5,1.5))-2.48*t);
   vec2 w=p+.22*sin(p.yx*1.39-.45*t)+.17*field(p*.73+t*.08);
   float broad=1.-smoothstep(.08,.46,footprint);
   d+=broad*.019*vec2(cos(dot(w,vec2(2.6,4.73))-4.1*t),sin(dot(w,vec2(3.64,-4.86))+4.7*t));
   float fine=1.-smoothstep(.017,.135,footprint);
   vec2 u=w+.052*sin(w.yx*9.2-2.*t);
   d+=fine*.018*vec2(sin(dot(u,vec2(11.51,8.86))+6.37*t),cos(dot(u,vec2(12.1,-17.9))-7.5*t));
   d+=fine*.012*vec2(cos(dot(u,vec2(22.5,-29.6))+10.*t),sin(dot(u,vec2(15.81,28.74))+9.*t));
   if(storm>.1&&fine>.01){
     vec2 cell=p*2.62,q=fract(cell)-.5;
     float age=fract(t*1.22+hash21(floor(cell)));
     float r=length(q),ring=r-age*.47;
     d+=fine*.088*q/max(.03,r)*sin(ring*58.)*(1.-age)*exp(-abs(ring)*21.);
   }
   return d;
 }
 void main(){
   vec3 eye=cameraPosition-wp;
   float dist=length(eye);
   vec3 v=eye/max(.001,dist);
   vec2 p=wp.xz;
   float footprint=length(fwidth(p));
   float hull=boxDistance(p-vec2(0.,6.),vec2(4.52,9.27))-.76;
   float pontoon=min(boxDistance(p-berthA,vec2(2.92,2.61)),boxDistance(p-berthB,vec2(2.92,2.61)))-.23;
   float edge=min(hull,pontoon);
   float swash=field(p*1.66+vec2(.2,-.23)*seconds);
   float crest=field(p*5.87-seconds*.233);
   vec2 d=ripple(p,seconds,footprint)*waves;
   d+=vec2(.027,.016)*cos(9.*edge-2.7*seconds+3.*swash)*exp(-abs(edge)*1.25);
   vec3 n=normalize(vec3(-d.x,1.,-d.y));
   vec3 r=mirrorRay(v,n);
   float facing=clamp(dot(n,v),0.,1.);
   float fresnel=waterFresnel(mix(facing,max(.0,v.y),.17),.984);
   float sigma=.037+.083*smoothstep(.06,.45,footprint);
   float visibility=.15+.85*smoothstep(-.16-sigma,.105+sigma,r.y)*smoothstep(-.05-sigma,.108+sigma,facing);
   fresnel*=visibility;
   vec2 uv=reflected.xy/max(.00001,reflected.w);
   // Orient surface distortion in the camera frame. Suppress leakage across
   // the waterline and filter adjacent rays in the existing reflection buffer.
   vec3 rayShift=mat3(viewMatrix)*(r-vec3(-v.x,v.y,-v.z));
   vec2 offset=vec2(rayShift.x,-rayShift.y)*vec2(.162,.28);
   offset*=mix(.19,.97,smoothstep(0.,2.8,edge))*(1.-.53*smoothstep(.07,.4,footprint));
   vec2 q=uv+offset;
   float bounds=min(min(q.x,q.y),min(1.-q.x,1.-q.y));
   float horizon=1.-smoothstep(.0,.54,max(.0,r.y));
   vec3 sky=mix(vec3(.17,.42,.66),vec3(.74,.857,.932),horizon);
   sky=mix(sky,mix(vec3(.18,.23,.392),vec3(1.05,.587,.322),horizon),dusk);
   sky=mix(sky,vec3(.385,.51,.59),storm)*lightLevel;
   vec2 safe=clamp(q,.004,.996);
   vec3 ref=texture2D(tDiffuse,safe).rgb;
   #ifndef MOBILE_HARBOUR
   vec2 blur=vec2(.0012,.0024)*(.31+min(1.,footprint*2.1)+storm*.6);
   ref=.54*ref+.23*(texture2D(tDiffuse,safe+blur).rgb+texture2D(tDiffuse,safe-blur).rgb);
   #endif
   ref=mix(sky,ref,smoothstep(.0,.053,bounds));
   float tide=field(p*.078+seconds*.006)+.28*field(p*.41-.015*seconds);
   vec3 water=mix(vec3(.005,.039,.061),vec3(.011,.144,.157),clamp(.14+tide*.46+facing*.29,0.,1.));
   water*=mix(.24,1.,smoothstep(-.25,3.4,edge))*lightLevel;
   float reflectance=clamp(.196+.91*fresnel+.085*(1.-facing),0.,.98);
   vec3 col=mix(water,ref,reflectance);
   float spec=clamp(dot(normalize(sunDirection),r),0.,1.);
   float pulse=limitGlint(pow(spec,662.)*10.6+.43*pow(spec,31.));
   col+=mix(vec3(1.,.91,.76),vec3(1.,.48,.17),dusk)*pulse*lightLevel*(1.-storm*.76);
   float foam=1.-smoothstep(.014,.52,abs(edge+.36*(swash-.5)+.061*sin(seconds*2.3+3.*crest)));
   foam*=smoothstep(.24,.83,crest*.66+swash*.55)*(1.-smoothstep(.073,.51,footprint));
   col=mix(col,vec3(.72,.846,.81)*lightLevel,foam*.8);
   col=mix(col,sky,smoothstep(63.,182.,dist)*.72);
   gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`,
}
function tide(root, s) {
  const small = typeof innerWidth !== 'undefined' && innerWidth < 940
  const sea = new Reflector(new T.PlaneGeometry(390, 390, 196, 196), {
    textureWidth: small ? 512 : 1024,
    textureHeight: small ? 320 : 640,
    multisample: 0,
    shader: ocean,
    clipBias: 0.001,
  })
  sea.name = 'Harbour reflection'
  sea.rotation.x = -PI / 2
  sea.position.y = -0.415
  root.add(sea)
  const u = sea.material.uniforms
  if (small) sea.material.defines = { ...sea.material.defines, MOBILE_HARBOUR: 1 }
  u.berthA.value.set(s.berths[0].x, s.berths[0].z)
  u.berthB.value.set(s.berths[1].x, s.berths[1].z)
  const render = sea.onBeforeRender
  let last = -1
  const lastEye = new T.Vector3(),
    lastView = new T.Quaternion()
  sea.onBeforeRender = function (renderer, scene, camera) {
    if (camera.position.y <= -0.416) return
    if (
      small &&
      s.time > last &&
      s.time - last < 0.055 &&
      lastEye.distanceToSquared(camera.position) < 0.0025 &&
      lastView.angleTo(camera.quaternion) < 0.006
    )
      return
    lastEye.copy(camera.position)
    lastView.copy(camera.quaternion)
    last = s.time
    render.call(this, renderer, scene, camera)
  }
  return () => {
    u.seconds.value = s.time
    u.storm.value = Number(s.weather === 'rain')
    u.dusk.value = Number(s.weather === 'dusk')
    u.sunDirection.value.set(-15, u.dusk.value ? 11 : 32, -9).normalize()
    u.waves.value = s.weather === 'rain' ? 1.54 : s.weather === 'dusk' ? 1.26 : 1
    u.lightLevel.value = s.weather === 'rain' ? 0.59 : s.weather === 'dusk' ? 0.51 : 1
  }
}
function berths(k, p, s) {
  const { box, cyl } = k
  for (const [i, point] of s.berths.entries()) {
    const g = group(p, 'Transfer berth', point.x, 0, point.z)
    const border = [
      [-2.91, -2.86],
      [2.91, -2.86],
      [3.152, -2.615],
      [3.152, 2.615],
      [2.91, 2.86],
      [-2.91, 2.86],
      [-3.152, 2.615],
      [-3.152, -2.615],
    ]
    const row = (h, w) => border.map(([x, z]) => [x * w, h, z * w])
    formed(g, 'Pontoon berth', 0x193548, [row(-1, 0.883), row(-0.23, 1), row(-0.11, 1)])
    formed(g, 'Deck coping', 0xc29360, [row(-0.11, 1), row(-0.07, 1)])
    for (let j = -13; j <= 13; j++)
      box(
        g,
        0x716352 + 0x020101 * ((j + 13) % 4),
        0,
        -0.035,
        j * 0.204,
        Math.abs(j) > 12 ? 5.9 : 6.24,
        0.069,
        0.198,
      )
    for (const a of sides) {
      for (let j = -2; j <= 2; j++) torus(g, black, a * 3.202, -0.241, j * 1.169, 0.294, 0.096)
      for (const b of sides) {
        cyl(g, steel, a * 2.807, -0.775, b * 2.356, 0.175, 2.316)
        cyl(g, gold, a * 2.807, 0.385, b * 2.356, 0.205, 0.141)
      }
      box(g, gold, 0, 0.004, a * 2.72, 5.67, 0.008, 0.084)
    }
  }
}
function dock(root, k) {
  const { cyl, box, bar } = k,
    rand = seedRandom(172)
  const quay = group(root, 'Container terminal', 0, 0, -48)
  box(quay, 0x736d66, 0, -0.36, -12.5, 163, 2.69, 25)
  box(quay, 0xaca598, 0, 0.991, -12.5, 163, 0.137, 25.18)
  for (let j = -22; j < 23; j++) {
    box(quay, ink, j * 3.6, 0.248, 0.215, 0.461, 1.894, 0.432)
    cyl(quay, gold, j * 3.6, 1.311, -0.81, 0.174, 0.547)
    cyl(quay, ink, j * 3.6, 1.56, -0.81, 0.219, 0.096)
    for (let l = 0; l < 2 + Math.floor(rand() * 3); l++) {
      const x = j * 3.6,
        y = 2.367 + 2.621 * l,
        z = -16.5
      const c = [0x297182, 0x355476, 0xa24629, 0xd5b445, 0x747986][Math.floor(rand() * 5)]
      box(quay, c, x, y, z, 2.613, 2.58, 11.76)
      box(quay, ink, x, y, z + 5.886, 2.442, 2.425, 0.066)
      for (const a of sides) {
        box(quay, c, x + a * 0.59, y, z + 5.933, 1.16, 2.35, 0.072)
        for (let j = 0; j < 2; j++) cyl(quay, chrome, x + a * (0.267 + j * 0.478), y, z + 5.985, 0.036, 2.36)
      }
    }
  }
  for (const x of [-58, -23, 28, 61]) {
    const g = group(quay, 'Ship to shore', x, 0, -5)
    for (const a of sides) {
      for (const b of sides) {
        bar(g, 0xb34825, [a * 4.5, 1, b * 3.34], [a * 2.65, 17, b * 1.77], 0.81, 0.91)
        bar(g, 0xc65c34, [a * 4.46, 2, b * 3.29], [a * 2.71, 9, -b * 2.45], 0.25)
        box(g, steel, a * 4.58, 1.68, b * 3.37, 1.59, 1.241, 1.84)
      }
      box(g, 0xe2c9a2, a * 2.74, 17, 2, 0.64, 1.15, 33.6)
      bar(g, 0xbf552d, [a * 2.69, 17, -4], [a * 2.32, 25, 1], 0.514)
      bar(g, 0xbf552d, [a * 2.69, 17, 4], [a * 2.32, 25, 1], 0.514)
      for (const v of [-14, -9, 12, 18.65]) beam(k, g, ink, [a * 2.32, 25, 1], [a * 2.74, 17, v], 0.075)
      for (const v of [8, 9.3]) beam(k, g, ink, [a * 1.16, 17, v], [a * 1.16, 8.91, v], 0.054)
    }
    for (let i = -14; i < 20; i += 2) box(g, steel, 0, 16.6, i, 5.68, 0.257, 0.312)
    box(g, 0xf4a72c, 0, 8.93, 8.65, 3.63, 0.642, 1.852)
    box(g, light, 0, 18.23, -8, 5.64, 2.14, 5.862)
    box(g, ink, 0, 16.341, 8.72, 4.693, 0.838, 1.96)
  }
  for (const a of sides) {
    const coast = group(root, 'Outer harbour', a * 117, -0.04, 0)
    // Distant skyline broken up by chimneys, gantries, pipework and a breakwater.
    box(coast, steel, 0, -0.04, 0, 39, 2.3, 184)
    for (let j = 0; j < 28; j++) {
      const h = 4 + rand() ** 2 * 21,
        z = j * 6.39 - 89,
        w = 6 + 5 * rand()
      const x = a * rand() * 13
      box(coast, [0x48565d, 0x748586, 0x48585e, 0x7d8180][j % 4], x, h / 2, z, w, h, 5.9)
      for (let n = 0; n < h - 2; n += 2.1) {
        box(coast, 0x303e4c, x - w * 0.5 * a, 1.74 + n, z, 0.113, 1.341, 5.79)
      }
      for (let n = 0; n < 6; n++)
        box(coast, 0x8f9190, x - (w * 0.5 + 0.035) * a, h * 0.54, z - 2.59 + n, 0.128, h * 0.915, 0.127)
      box(coast, steel, x, h + 0.12, z, w + 0.37, 0.268, 6.14)
      box(coast, 0x83939c, x + 0.61, h + 0.68, z + 0.6, 1.81, 1.06, 2.58)
    }
    const yard = group(root, 'Tank farm', a * 89, 0, 0)
    box(yard, 0x645e53, 0, -0.306, 0, 21, 2.38, 119)
    box(yard, chrome, 0, 0.902, 0, 21.67, 0.266, 119.4)
    for (let i = 0; i < 40; i++) {
      box(yard, ink, -a * 10.72, 0.12, -59 + i * 3, 0.491, 1.84, 0.69)
      cyl(yard, chrome, -a * 10.13, 1.47, i * 3 - 59, 0.111, 0.86)
    }
    for (let i = 0; i < 9; i++) {
      const z = i * 9.79 - 48,
        r = 3.33 + rand() * 0.5,
        h = 7.42 + rand() * 3.53
      cyl(yard, 0xadb8b8, 0, h / 2 + 1, z, r, h)
      for (let j = 0; j < 6; j++) cyl(yard, chrome, 0, 1 + (j * h) / 6, z, r + 0.034, 0.089)
      cyl(yard, i % 3 ? 0x326475 : 0xb5412a, 0, h + 0.27, z, r + 0.06, 0.75)
      cyl(yard, chrome, 0, h + 1, z, r + 0.101, 0.24)
      k.egg(yard, light, 0, h + 1.07, z, 2 * r, 1.49, 2 * r)
      for (let j = 0; j < 13; j++) {
        const u0 = (j * 2 * PI) / 13,
          u1 = ((j + 1) * 2 * PI) / 13
        const x = r * cos(u0),
          v = z + r * sin(u0)
        cyl(yard, steel, x, h + 1.52, v, 0.045, 0.89)
        beam(k, yard, steel, [x, h + 1.985, v], [r * cos(u1), h + 1.985, z + r * sin(u1)], 0.066)
      }
      for (const b of sides)
        tube(
          k,
          yard,
          steel,
          0.127,
          [0, h + 1.83, z + b * 0.419],
          [-a * (r + 0.263), h + 1.83, z + b * 0.419],
          [-a * (r + 0.263), 1.53, z + b * 0.419],
          [-a * 7, 1.53, z + b * 0.419],
        )
      for (let j = 0; j < Math.round(h * 2); j++)
        box(yard, chrome, -a * (r + 0.21), 1 + j * 0.51, z, 0.249, 0.067, 0.84)
      label(yard, 'T  0' + (i + 1), '#153845', -a * (r + 0.057), h * 0.66, z, 2.46, 0.91, (-a * PI) / 2)
    }
    for (let i = 0; i < 5; i++) {
      const x = -a * (5.183 + i * 0.537)
      beam(k, yard, i % 2 ? 0xba7434 : steel, [x, 2.413, -55], [x, 2.413, 54], 0.304)
    }
    for (let j = 0; j < 20; j++) box(yard, steel, -a * 6.23, 1.615, -54 + j * 5.5, 3.21, 1.55, 0.269)
    for (let j = 0; j < 5; j++) {
      const x = 3.83 * a,
        z = -43 + j * 17.39,
        h = 17 + rand() * 9
      cyl(yard, steel, x, h / 2, z, 0.841, h)
      for (let i = 0; i < 5; i++) cyl(yard, i % 2 ? light : 0xc74c32, x, h - 1 - i * 2, z, 0.868, 2)
      cyl(yard, ink, x, h + 0.157, z, 0.791, 0.274)
    }
  }
  stoneBatch(root, 590, rand, () => [
    rand() * 166 - 83,
    0.04,
    59 + rand() * 5,
    1 + rand() * 1.9,
    0.65 + rand() * 1.31,
    0.8 + rand() * 1.89,
  ])
  for (const a of sides) {
    const b = group(root, 'Breakwater beacon', a * 30, 0, 60)
    cyl(b, steel, 0, 1, 0, 2.381, 2.1)
    for (let i = 0; i < 7; i++)
      cyl(b, i % 2 ? 0xe45535 : light, 0, 2.693 + i * 1.346, 0, 1.61 - i * 0.113, 1.358)
    cyl(b, ink, 0, 11.5, 0, 1.786, 0.216)
    cyl(b, 0xe7ad3b, 0, 12.08, 0, 0.746, 1.097)
    cyl(b, 0xbd261b, 0, 12.71, 0, 1.051, 0.221)
    k.egg(b, 0xbd261b, 0, 12.859, 0, 2.106, 1.233, 2.106)
  }
  for (const [x, z] of [
    [-34, -19],
    [35, -21],
    [-26, 19],
    [23, 32],
  ]) {
    const shade = x > 0 ? 0xb43428 : 0x2b8968
    cyl(root, shade, x, -0.188, z, 0.418, 0.55)
    cyl(root, shade, x, 0.63, z, 0.134, 1.56)
    cyl(root, light, x, 0.584, z, 0.149, 0.369)
    lantern(root, x > 0 ? 0xff300d : 0x25ed88, x, 1.496, z, 0.12)
  }
}
export function harbour(g, k, s) {
  berths(k, g, s)
  dock(g, k)
  return tide(g, s)
}
