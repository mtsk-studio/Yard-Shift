import { cabGlass } from './weather-glass.js'
import * as T from 'three'
import { cloudDome, mastGlow, noiseMap, rainfall, yardEnvironment } from './weather-sky.js'
import { shadeFloor, groundProjection } from './weather-floor.js'

// Sun vectors point from the subject towards the light. Horizon colours are
// display-referred, shared by the dome and Three's post-tonemap distance fog.
const yard = {
  day: {
    name: 'South yard · clear morning',
    direction: [-22, 26, -13],
    sun: 0xffedd1,
    key: 3.32,
    sky: 0xc0dcff,
    bounce: 0xc6a985,
    fill: 1.06,
    environment: 0.49,
    exposure: 1,
    horizon: 0xdfe7ea,
    zenith: 0x417fbb,
    cloud: 0xfffefa,
    glow: 0.95,
    coverage: -0.024,
    haze: 0.0097,
    penumbra: 1.7,
    lamps: 0,
  },
  dusk: {
    name: 'South yard · last light',
    direction: [-29, 9, -16],
    sun: 0xffad61,
    key: 3.44,
    sky: 0xa5c9ff,
    bounce: 0xbda396,
    fill: 0.9,
    environment: 0.37,
    exposure: 1.05,
    horizon: 0xe9ba96,
    zenith: 0x354f80,
    cloud: 0xf4ae87,
    glow: 1.42,
    coverage: 0.017,
    haze: 0.0114,
    penumbra: 2.1,
    lamps: 1,
  },
  rain: {
    name: 'South yard · passing front',
    direction: [-16, 26, -14],
    sun: 0xe5f2ff,
    key: 0.83,
    sky: 0xd7eaff,
    bounce: 0xaaaab0,
    fill: 1.48,
    environment: 0.56,
    exposure: 0.97,
    horizon: 0xb0c1ce,
    zenith: 0x8a99a8,
    cloud: 0x74879a,
    glow: 0.045,
    coverage: 0.29,
    haze: 0.016,
    penumbra: 4.6,
    lamps: 0.64,
  },
}

const warehouse = {
  day: {
    name: 'Dispatch · roof daylight',
    direction: [-13, 32, -8],
    sun: 0xffedd3,
    key: 2.86,
    sky: 0xd3e8ff,
    bounce: 0xaaa4a2,
    fill: 1.07,
    environment: 0.35,
    exposure: 1,
    horizon: 0xb4c3ce,
    range: 76,
    penumbra: 2.15,
    lamps: 0.24,
    skylights: 1,
    window: 0xffffff,
    shaft: 0.079,
  },
  dusk: {
    name: 'Dispatch · evening shift',
    direction: [-26, 15, -9],
    sun: 0xffab68,
    key: 2.09,
    sky: 0x98c1ff,
    bounce: 0xb89981,
    fill: 0.82,
    environment: 0.25,
    exposure: 0.91,
    horizon: 0xbd9783,
    range: 62,
    penumbra: 2.65,
    lamps: 0.78,
    skylights: 0.72,
    window: 0xffb078,
    shaft: 0.048,
  },
  rain: {
    name: 'Dispatch · overcast',
    direction: [-9, 32, -5],
    sun: 0xd0e1f6,
    key: 1.37,
    sky: 0xc7dfff,
    bounce: 0xaca7a0,
    fill: 0.98,
    environment: 0.29,
    exposure: 0.91,
    horizon: 0x94a9bb,
    range: 67,
    penumbra: 3.2,
    lamps: 0.64,
    skylights: 0.17,
    window: 0x9eb4cf,
    shaft: 0.011,
  },
}

function roofWindows(world) {
  const glass = world.getObjectByName('Graphics · glazing panel')?.material
  const shafts = world.getObjectByName('Clerestory · scattering')?.material
  const panels = world.getObjectByName('Structure · flat box')
  const saved = {
    color: glass?.color.clone(),
    opacity: shafts?.opacity,
    shaftColor: shafts?.color.clone(),
    tints: panels?.instanceColor?.array.slice(),
  }
  const matrix = new T.Matrix4(),
    color = new T.Color(),
    tint = new T.Color()
  return {
    apply(rig) {
      glass?.color.setHex(rig.window)
      if (shafts) {
        shafts.opacity = rig.shaft
        shafts.color.setHex(rig.sun)
      }
      if (!saved.tints) return
      // Only the roof glazing changes. The high-bay luminaires below it
      // share this batch and must stay white after sunset.
      tint.setHex(rig.window)
      for (let i = 0; i < panels.count; i++) {
        panels.getMatrixAt(i, matrix)
        if (Math.abs(matrix.elements[13] - 11.81) < 0.02) {
          panels.setColorAt(i, color.fromArray(saved.tints, i * 3).multiply(tint))
        }
      }
      panels.instanceColor.needsUpdate = true
    },
    restore() {
      glass?.color.copy(saved.color)
      if (shafts) {
        shafts.opacity = saved.opacity
        shafts.color.copy(saved.shaftColor)
      }
      if (saved.tints) {
        panels.instanceColor.array.set(saved.tints)
        panels.instanceColor.needsUpdate = true
      }
    },
  }
}

export function createWeather(view) {
  const { scene, renderer, sky, sun, world, mobile } = view
  const indoor = view.kind === 'warehouse'
  const root = new T.Group()
  const dome = world.root.getObjectByName('Mid-morning · sky')
  const original = {
    background: scene.background,
    fog: scene.fog,
    environment: scene.environment,
    intensity: scene.environmentIntensity,
    exposure: renderer.toneMappingExposure,
    dome: dome?.visible,
    sun: sun.color.clone(),
    key: sun.intensity,
    origin: sun.position.clone(),
    target: sun.target.position.clone(),
    sky: sky.color.clone(),
    bounce: sky.groundColor.clone(),
    fill: sky.intensity,
    radius: sun.shadow.radius,
    normalBias: sun.shadow.normalBias,
  }
  const u = {
    sunDir: { value: new T.Vector3() },
    keyColor: { value: new T.Color() },
    horizon: { value: new T.Color() },
    zenith: { value: new T.Color() },
    cloudColor: { value: new T.Color() },
    glow: { value: 0 },
    coverage: { value: 0 },
    grains: { value: indoor ? null : noiseMap() },
    elapsed: { value: 0 },
    wind: { value: new T.Vector2() },
    drift: { value: new T.Vector2() },
    cloudShift: { value: new T.Vector2() },
    wet: { value: 0 },
    detail: { value: 0 },
    rainSpan: { value: mobile ? 23 : 30 },
    cab: { value: 0 },
    lamps: { value: 0 },
    skylights: { value: 0 },
  }
  const floor = world.root.getObjectByName(indoor ? 'Warehouse · sealed concrete' : 'Yard · poured apron')
  const projection = groundProjection(world.root, floor, mobile)
  u.staticShade = { value: projection.texture }
  const undoFloor = shadeFloor(floor, indoor, u)
  const undoGlass = indoor ? null : cabGlass(view, u)
  const windows = indoor ? roofWindows(world.root) : null
  const glow = indoor ? null : mastGlow(u)
  const rain = indoor ? null : rainfall(u, mobile)
  if (!indoor) {
    if (dome) dome.visible = false
    root.add(cloudDome(u), rain, glow)
  }
  const horizontal = new T.Vector3(),
    vertical = new T.Vector3()
  const maps = new Map()
  let active
  function apply(mode) {
    const rig = (indoor ? warehouse : yard)[mode]
    active = mode
    root.name = rig.name
    u.sunDir.value.set(...rig.direction).normalize()
    horizontal.set(u.sunDir.value.z, 0, -u.sunDir.value.x).normalize()
    vertical.crossVectors(u.sunDir.value, horizontal)
    projection.project(u.sunDir.value)
    u.keyColor.value.setHex(rig.sun)
    u.horizon.value.setHex(rig.horizon)
    u.lamps.value = rig.lamps
    sky.color.setHex(rig.sky)
    sky.groundColor.setHex(rig.bounce)
    sky.intensity = rig.fill
    sun.color.copy(u.keyColor.value)
    sun.intensity = rig.key
    sun.shadow.radius = rig.penumbra
    sun.shadow.normalBias = mode === 'dusk' ? 0.013 : 0.017
    renderer.shadowMap.needsUpdate = true
    renderer.toneMappingExposure = rig.exposure
    scene.environmentIntensity = rig.environment
    scene.background = u.horizon.value
    if (indoor) {
      scene.fog = new T.Fog(rig.horizon, 10, rig.range)
      u.skylights.value = rig.skylights
      windows.apply(rig)
    } else {
      scene.fog = new T.FogExp2(
        rig.horizon,
        rig.haze *
          (view.s.project ? 0.155 : view.kind === 'airfield' ? 0.615 : view.kind === 'port' ? 0.583 : 1),
      )
      u.zenith.value.setHex(rig.zenith)
      u.cloudColor.value.setHex(rig.cloud)
      u.glow.value = rig.glow
      u.coverage.value = rig.coverage
      if (!maps.has(mode)) maps.set(mode, yardEnvironment(rig, u.sunDir.value))
      scene.environment = maps.get(mode)
      glow.visible = !view.s.project && rig.lamps > 0
      rain.visible = mode === 'rain'
    }
  }
  return {
    root,
    update(dt = 0) {
      const { s } = view
      const mode =
        s.weather === 'squall' ? 'rain' : s.weather === 'dusk' || s.weather === 'rain' ? s.weather : 'day'
      if (mode !== active) apply(mode)
      // Keep the view's machine-specific orthographic shadow bounds and
      // moving target. Scale the light distance with the project shadow frustum.
      const target = sun.target.position
      if (sun.castShadow) {
        // A whole shadow texel in light space keeps fixed edges stable when
        // the vehicle advances between updates of its moving shadow camera.
        const { camera, mapSize } = sun.shadow
        const pitch = (camera.right - camera.left) / mapSize.x
        const x = target.dot(horizontal),
          y = target.dot(vertical)
        target.addScaledVector(horizontal, Math.round(x / pitch) * pitch - x)
        target.addScaledVector(vertical, Math.round(y / pitch) * pitch - y)
      }
      sun.position.copy(target).addScaledVector(u.sunDir.value, view.s.project ? 195 : 40)
      if (indoor) return
      // Sky coordinates are scaled by the approximate cloud-base height.
      // Keep the field still on calm shifts and whenever the simulation pauses.
      u.wind.value.set(s.wind?.x || 0, s.wind?.z || 0)
      u.cloudShift.value.addScaledVector(u.wind.value, dt / (s.project ? 240 : 620))
      if (!rain.visible) {
        u.wet.value = 0
        return
      }
      const low = view.opt.quality === 'Low'
      u.wet.value = s.wetness ?? 1
      u.detail.value = !low && !mobile ? 1 : 0
      u.elapsed.value += dt
      u.wind.value.multiplyScalar(0.69)
      u.drift.value.addScaledVector(u.wind.value, dt)
      u.cab.value = view.mode === 1 ? 1.5 : 0
      const n = rain.geometry.attributes.position.count
      rain.geometry.setDrawRange(0, low ? Math.floor(n * 0.3) * 2 : n)
    },
    dispose() {
      undoGlass?.()
      undoFloor()
      projection.texture.dispose()
      windows?.restore()
      if (dome) dome.visible = original.dome
      scene.background = original.background
      scene.fog = original.fog
      scene.environment = original.environment
      scene.environmentIntensity = original.intensity
      renderer.toneMappingExposure = original.exposure
      sky.color.copy(original.sky)
      sky.groundColor.copy(original.bounce)
      sky.intensity = original.fill
      sun.color.copy(original.sun)
      sun.intensity = original.key
      sun.position.copy(original.origin)
      sun.target.position.copy(original.target)
      sun.shadow.radius = original.radius
      sun.shadow.normalBias = original.normalBias
      renderer.shadowMap.needsUpdate = true
      for (const map of maps.values()) map.dispose()
      u.grains.value?.dispose()
    },
  }
}
