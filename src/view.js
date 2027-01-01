import { projectSite, projectWorld } from './project-sites.js'
import { projectWind } from './installation.js'
import { projectCamera } from './project-camera.js'
import { createWeather } from './weather.js'
import { createSurfaceFX } from './surface-fx.js'
import { outside } from './conditions.js'
import { optics } from './optics.js'
import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { updateRacks } from './rack-view.js'
import { modelFor } from './models.js'
import { siteFor } from './worksites.js'
import { createWorld } from './world.js'
import { Session, clamp, rad, local } from './sim.js'
import { createLift } from './lifts.js'
import { createHeavy } from './heavy.js'
import { deckPoint } from './lift-motion.js'
import { prepareGround, seatRig } from './ground-contact.js'
import { createProps } from './props.js'

function remove(root) {
  if (!root) return
  root.removeFromParent()
  const dispose = new Set()
  root.traverse((o) => {
    if (o.isInstancedMesh || o.isReflector) dispose.add(o)
    if (o.geometry) dispose.add(o.geometry)
    if (o.material)
      for (const m of [o.material].flat()) {
        dispose.add(m)
        for (const v of Object.values(m)) if (v?.isTexture) dispose.add(v)
      }
  })
  for (const obj of dispose) obj.dispose()
}

const nextPaint = () => new Promise((resolve) => requestAnimationFrame(resolve))
// Give input and the loading view a turn between CPU build stages, without
// requiring another screen refresh after every stage.
const yieldBuild = () => globalThis.scheduler?.yield?.() ?? new Promise((resolve) => setTimeout(resolve, 0))
export class View {
  constructor(canvas, opt) {
    this.opt = opt
    const mobile = matchMedia('(pointer:coarse)').matches
    this.mobile = mobile
    const renderer = (this.renderer = new T.WebGLRenderer({
      canvas,
      // WebGL fixes sample coverage at context creation, before the operator
      // can switch from Auto to High or Ultra (including on touch screens).
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    }))
    const gl = renderer.getContext?.()
    this.msaa = gl?.getParameter?.(gl.SAMPLES) || 0
    this.maxEdge = Math.min(8192, gl?.getParameter?.(gl.MAX_RENDERBUFFER_SIZE) || 4096)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.shadowMap.autoUpdate = false
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.0
    const scene = (this.scene = new T.Scene())
    const pmrem = new T.PMREMGenerator(renderer),
      room = new RoomEnvironment()
    this.environment = pmrem.fromScene(room, 0.045)
    scene.environment = this.environment.texture
    pmrem.dispose()
    room.dispose()
    this.camera = new T.PerspectiveCamera(46, 1, 0.055, 320)
    this.look = new T.Vector3()
    this.tmp = new T.Vector3()
    this.fallBounds = new T.Box3()
    this.preFall = new T.Vector3()
    this.preAim = new T.Quaternion()
    this.pivotPoint = new T.Vector3()
    this.rollAxis = new T.Vector3()
    this.rollRotation = new T.Quaternion()
    this.shift = new T.Vector3()
    this.fallSize = new T.Vector3()
    this.sky = new T.HemisphereLight(0xd7ebff, 0xc9bdb2, 1.36)
    const sun = (this.sun = new T.DirectionalLight(0xfff0d9, 2.35))
    sun.castShadow = true
    const sh = sun.shadow
    sh.mapSize.setScalar(mobile ? 1024 : 1536)
    sh.normalBias = 0.018
    sh.bias = -0.00016
    sh.radius = 2.2
    scene.add(this.sky, sun, sun.target)
    this.samples = []
    this.ratio = mobile ? 0.88 : 1
    this.optics = optics(this)
    this.resetCamera()
    this.resize()
  }
  clearEnvironment() {
    this.atmosphere?.dispose()
    remove(this.atmosphere?.root)
    remove(this.groundFX?.root)
    this.atmosphere = this.groundFX = null
  }
  setWeather(mode) {
    const s = this.s
    if (s.project?.weatherLock) mode = s.weatherStart
    s.weather = ['day', 'dusk', 'rain', 'wind', 'squall'].includes(mode) ? mode : 'day'
    s.lights = s.weather !== 'day' && s.weather !== 'wind'
    outside(s, 0)
    if (s.project) projectWind(s)
    this.renderer.shadowMap.needsUpdate = true
  }
  async load(m, level = 0, lab = null) {
    this.clearEnvironment()
    const kind = siteFor(m, level)
    const change = m !== this.s?.m
    if (change) {
      const model = await modelFor(m)
      remove(this.model?.root)
      this.model = model
      this.scene.add(model.root)
      prepareGround(model.root)
      await yieldBuild()
      this.windows = new Set()
      if (!m.heel)
        model.root.traverse((o) => {
          if (o.name.endsWith(' / glass') && o.material) this.windows.add(o.material)
        })
    }
    if (kind !== this.kind) {
      const world = m.project ? projectWorld(m) : createWorld(kind)
      remove(this.world?.root)
      this.world = world
      this.kind = kind
      this.scene.add(world.root)
      this.scene.background = new T.Color(world.background)
      this.scene.fog = world.fog
      const indoor = kind === 'warehouse'
      this.sun.intensity = indoor ? 2.32 : 2.46
      this.sky.intensity = indoor ? 1.19 : 1.17
      this.scene.environmentIntensity = indoor ? 0.36 : 0.44
      await yieldBuild()
    }
    this.camera.near = m.project ? 0.155 : 0.055
    this.camera.far = m.project ? 1300 : 320
    this.camera.updateProjectionMatrix()
    const span = m.project
        ? m.project === 'wind'
          ? 96
          : 63
        : m.rig === 'air'
          ? 33
          : m.rig === 'float'
            ? 24
            : m.pivot
              ? 19
              : m.heel
                ? 8
                : 12,
      cam = this.sun.shadow.camera
    Object.assign(cam, {
      left: -span,
      right: span,
      top: span,
      bottom: -span,
      near: 0.4,
      far: m.project ? 430 : 90,
    })
    cam.updateProjectionMatrix()
    this.s = new Session(m, this.world, level, lab, this.opt.helper !== false)
    this.setWeather(this.s.weatherStart ?? this.s.job?.weather ?? this.opt.weather)
    this.atmosphere = createWeather(this)
    this.groundFX = m.project
      ? { root: new T.Group(), update() {} }
      : createSurfaceFX(this.s, this.mobile || this.opt.quality === 'Low')
    this.scene.add(this.atmosphere.root, this.groundFX.root)
    remove(this.props?.root)
    this.props = m.project ? projectSite(this.s) : createProps(this.s)
    this.hall =
      this.s.place === 'works'
        ? [-1, 1].map((side) => this.props.root.getObjectByName('Bridge wall ' + side))
        : null
    this.hallRoof = this.hall ? this.props.root.getObjectByName('Bridge roof') : null
    this.scene.add(this.props.root)
    this.renderer.shadowMap.needsUpdate = true
    this.fallDistance = 0
    this.resetCamera(this.s.project ? 7 : 0)
    this.shadowTime = undefined
    this.samples.length = 0
    this.recoverFrames = this.cooldown = 0
    await yieldBuild()
    // Keep the cover in place for shader linking and the first shadow/texture pass.
    this.pose(0)
    this.props.update()
    this.follow(0)
    if (this.renderer.extensions.has('KHR_parallel_shader_compile')) {
      await this.renderer.compileAsync(this.scene, this.camera)
    } else this.renderer.compile(this.scene, this.camera)
    this.draw(0)
    await nextPaint()
    return this.s
  }
  resetCamera(mode = 0) {
    this.watching = null
    this.mode = mode
    this.zoom = 1
    this.az = this.el = 0
    for (const pane of this.windows || [])
      pane.opacity =
        mode === 1 || (mode === 6 && this.s?.m.rig === 'float')
          ? 0.092
          : this.s?.m.rig === 'float' || this.s?.m.rig === 'air'
            ? 0.64
            : 0.275
    this.orbit = false
    this.distance = 0
    this.yawOffset =
      this.s?.m.rig === 'air'
        ? 2.16
        : this.s?.m.rig === 'float'
          ? 1.98
          : this.s?.m.pivot
            ? 1.04
            : this.s?.m.access
              ? 1.241
              : 0.81
    this.pitch = this.s?.m.rig === 'air' ? 0.078 : this.s?.m.rig === 'float' ? 0.318 : 0.31
    if (this.s?.project) {
      this.yawOffset = this.s.project.wind ? 0.45 : -1.86
      this.pitch = this.s.project.wind ? 0.17 : 0.24
    }
    this.active = false
  }
  get name() {
    if (this.s?.project)
      return [
        'Site',
        'Cab',
        'Plan',
        'Hook',
        this.s.project.wind ? 'Carrier' : 'Climber',
        'Head',
        this.s.project.wind ? 'Flange' : 'Bearing',
        'Work view',
        'Cab detail',
      ][this.mode]
    return [
      this.orbit ? 'Orbit' : this.s?.m.pivot ? 'Site' : 'Chase',
      'Cab',
      'Overhead',
      this.s?.m.pivot ? 'Hook' : 'Tool',
      'Frame',
      'Cab detail',
      this.s?.m.rig === 'float' ? 'Bridge' : this.s?.m.rig === 'air' ? 'Sling camera' : 'Attachment',
    ][this.mode]
  }
  resize() {
    const w = innerWidth,
      h = innerHeight
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    const q = this.opt.quality
    const ultra = q === 'Ultra'
    const enhanced = ultra || q === 'High'
    const pixels = Math.max(1, w * h)
    // Multisampling covers silhouettes. Supersampling also filters the fine
    // detail within triangles, including cables and distant hazard stripes.
    // Work in CSS pixels so a 1x monitor gets a real quality increase.
    const budget = ultra ? (this.mobile ? 5200000 : 10000000) : this.mobile ? 3200000 : 5500000
    const native = Math.max(1, devicePixelRatio)
    const preferred = ultra ? Math.max(2, native * 1.35) : Math.max(this.msaa > 1 ? 1.5 : 1.75, native * 1.08)
    const ratio = enhanced
      ? Math.min(preferred, Math.max(1, Math.sqrt(budget / pixels)))
      : q === 'Low'
        ? 0.74
        : Math.min(this.mobile ? 1.55 : 1.32, native, Math.sqrt((this.mobile ? 1250000 : 2300000) / pixels)) *
          this.ratio
    const target = Math.min(ratio, this.maxEdge / Math.max(w, h))
    const buffer = this.renderer.domElement
    if (this.renderer.getPixelRatio() !== target) {
      // Render at the new scale and size with a single drawing-buffer allocation.
      this.renderer.setDrawingBufferSize(w, h, target)
    }
    if (buffer.width !== Math.floor(w * target) || buffer.height !== Math.floor(h * target))
      this.renderer.setSize(w, h, false)
    this.sun.castShadow = q !== 'Low'
    const mapSize = Math.min(
      this.maxEdge,
      ultra && !this.mobile ? 3072 : enhanced ? 2048 : this.mobile ? 1024 : 1536,
    )
    if (this.sun.shadow.mapSize.x !== mapSize) {
      const shadow = this.sun.shadow
      shadow.map?.dispose()
      shadow.map = null
      shadow.mapSize.setScalar(mapSize)
    }
    this.renderer.shadowMap.needsUpdate = true
    this.samples.length = 0
  }
  profile(dt) {
    // Use a short window to find a sustainable resolution once. Long gaps
    // when the browser suspends a tab are not GPU timings.
    if (this.opt.quality !== 'Auto' || dt <= 0 || dt > 0.24) return
    const samples = this.samples
    samples.push(dt)
    if (samples.length < 32) return
    samples.sort((a, b) => a - b)
    const typical = samples[16],
      slow = samples[25]
    samples.length = 0
    this.recoverFrames = typical < 0.018 && slow < 0.022 ? (this.recoverFrames || 0) + 32 : 0
    if (this.cooldown > 0) {
      this.cooldown--
      return
    }
    if ((typical > 0.029 || slow > 0.044) && this.ratio > 0.63) {
      const factor = Math.sqrt(0.022 / Math.max(typical, slow * 0.63))
      this.ratio = Math.max(0.62, Math.min(this.ratio - 0.085, this.ratio * factor))
      this.cooldown = 2
      this.resize()
    } else if (this.recoverFrames >= 384 && this.ratio < 1) {
      this.recoverFrames = 0
      this.ratio = Math.min(1, this.ratio + 0.07)
      this.cooldown = 4
      this.resize()
    }
  }
  rotate(dx, dy) {
    if (!this.mode) {
      this.orbit = true
      this.yawOffset -= dx * 0.006
      this.pitch = clamp(this.pitch + dy * 0.005, 0.045, 1.44)
    } else {
      this.az -= dx * 0.006
      this.el = clamp(this.el + dy * 0.005, -1.15, 1.18)
    }
  }
  zoomBy(mult) {
    const limit = this.s?.project && this.mode === 8 ? 0.44 : this.mode >= 4 ? 0.36 : 0.58
    this.zoom = clamp(this.zoom * mult, limit, this.mode >= 4 ? 2.25 : 1.75)
  }
  follow(dt) {
    if (this.s.project) return projectCamera(this)
    const { s, camera: c, look } = this,
      m = s.m,
      portrait = c.aspect < 0.93
    const compact = innerHeight < 530 && this.mobile,
      scale = Math.max(1, Math.min(1.72, 0.83 / c.aspect)),
      cab = this.mode === 1
    const headYaw = s.yaw + (m.pivot || m.access || m.kind === 'excavator' ? s.slew : 0)
    if (this.backwards) this.active = true
    if (Math.abs(s.speed) > 0.07 || Math.abs(s.slewV) > 0.01) this.active = true
    let fov = portrait ? 54 : 44
    const air = m.rig === 'air',
      ship = m.rig === 'float'
    const relative = (x, y, z) =>
      new T.Vector3(x, y, z).applyEuler(new T.Euler(s.airPitch, s.heading, s.bank, 'YXZ')).add(s.head)
    const marine = (x, y, z) =>
      new T.Vector3(
        ...deckPoint(
          s,
          x * Math.cos(s.slew) + z * Math.sin(s.slew),
          y,
          -x * Math.sin(s.slew) + z * Math.cos(s.slew),
        ),
      )
    if (this.mode === 6 && (air || ship)) {
      if (ship) {
        c.position.set(...deckPoint(s, -1.61, 5.108, 9.851))
        look.set(
          ...deckPoint(
            s,
            -1.61 - 12 * Math.sin(this.az + 0.4),
            4.03 + this.el * 10,
            9.851 - 12 * Math.cos(this.az + 0.4),
          ),
        )
        c.lookAt(look)
        fov = 78 * Math.sqrt(this.zoom)
      } else {
        c.position.copy(relative(0, 0.06, -1.719))
        look.copy(s.hook)
        look.x += 3 * this.az
        look.y += this.el * 2.6 - 0.65
        c.up.set(-Math.sin(s.heading), 0, -Math.cos(s.heading))
        c.lookAt(look)
        fov =
          (s.platform ? Math.min(72, Math.max(11, (portrait ? 485 : 265) / s.rope)) : 57) *
          Math.sqrt(this.zoom)
      }
    } else if ((air || ship) && cab) {
      c.position.copy(air ? relative(-0.427, 1.285, -4.316) : marine(1.978, 5.28, -0.553))
      look.copy(
        air
          ? relative(-0.427 - 9 * Math.sin(this.az), -0.661 + this.el * 7, -4.65 - 9 * Math.cos(this.az))
          : marine(1.97 - 9 * Math.sin(this.az), 3.18 + this.el * 7, -0.93 - 9 * Math.cos(this.az)),
      )
      c.lookAt(look)
      fov = (portrait ? 83 : 72) * Math.sqrt(this.zoom)
    } else if ((air || ship) && this.mode >= 4 && this.mode !== 6) {
      const detail = this.mode === 5
      look.copy(
        air
          ? relative(0, detail ? 0.63 : 1.59, detail ? -4.37 : 2.05)
          : detail
            ? marine(1.88, 4.798, -0.68)
            : new T.Vector3(0, 5.5, 4.35),
      )
      const yaw = (air ? s.heading : detail ? s.slew : 0) + this.az + (detail ? 2.242 : air ? 1.84 : 1.18)
      const dist = (detail ? 6.2 : air ? 21.7 : 29.2) * scale * this.zoom,
        pitch = (detail ? 0.19 : 0.24) + this.el
      c.position.set(
        look.x + dist * Math.cos(pitch) * Math.sin(yaw),
        Math.max(0.32, look.y + dist * Math.sin(pitch)),
        look.z + dist * Math.cos(pitch) * Math.cos(yaw),
      )
      c.lookAt(look)
    } else if (this.mode >= 4) {
      const isCab = this.mode === 5,
        tool = this.mode === 6
      const heading = headYaw + (m.id === 'terra' ? s.steer * 0.76 : 0)
      let length, angle
      if (isCab) {
        look.copy(
          local(
            { ...s, yaw: heading },
            m.cab[0],
            -m.cab[2] + (m.kind === 'gantry' ? s.extension : 0),
            m.cab[1] - 0.238,
          ),
        )
        if (m.access) look.set(s.tool.x, s.tool.y + 0.719, s.tool.z)
        if (m.variant === 'picker') look.y += s.height - 0.09
        length = m.access ? (m.scissor ? 4.5 : 2.79) : m.heel ? 2.61 : 3.63
        angle = heading - 2.14
      } else if (tool) {
        look.copy(s.origin)
        if (m.pivot) look.y += 0.34
        else if (m.heel) look.y += 0.46
        else look.y += ['tipper', 'mixer'].includes(m.kind) ? 0.21 : 0.61
        length = m.pivot ? 2.6 : m.heel ? 3.2 : ['tipper', 'mixer'].includes(m.kind) ? 6.8 : 4.85
        angle = headYaw + (['tipper', 'mixer'].includes(m.kind) ? 0.58 : m.pivot ? -2.74 : -2.08)
      } else {
        const base = m.kind === 'tower' || m.id === 'kestrel'
        look.copy(
          local(
            s,
            0,
            0,
            m.heel
              ? 0.97
              : base
                ? 2.1
                : m.kind === 'gantry'
                  ? 3.7
                  : m.pivot
                    ? m.pivot * 0.79
                    : m.cab[1] * 0.59,
          ),
        )
        length = m.heel
          ? Math.max(4.35, m.length * 1.5)
          : m.kind === 'gantry'
            ? 28
            : base
              ? 8
              : m.kind === 'excavator'
                ? 9.88
                : Math.max(6.2, m.length * 1.29)
        angle = s.yaw - (m.id === 'flt-orion' ? 2.55 : 2.16)
      }
      const yaw = angle + this.az,
        pitch = clamp(0.22 + this.el, -0.61, 1.44)
      const requested = length * this.zoom * scale
      const d = m.heel ? Math.min(requested, this.limitCamera(look, yaw, pitch, requested)) : requested
      c.position.set(
        look.x + d * Math.sin(yaw) * Math.cos(pitch),
        Math.max(0.16, look.y + d * Math.sin(pitch)),
        look.z + d * Math.cos(yaw) * Math.cos(pitch),
      )
      c.lookAt(look)
      fov = portrait ? 58 : 43
    } else if (cab) {
      const pos = local(
        { ...s, yaw: headYaw + (m.id === 'terra' ? s.steer * 0.76 : 0) },
        m.cab[0],
        -m.cab[2] + (m.kind === 'gantry' ? s.extension : 0),
        m.cab[1],
      )
      c.position.copy(pos)
      if (m.access)
        c.position.set(
          s.tool.x + 0.091 * Math.sin(headYaw),
          s.tool.y + 1.52,
          s.tool.z + 0.091 * Math.cos(headYaw),
        )
      if (m.variant === 'picker') {
        c.position.y += s.height - 0.09
        const offset = (s.height - 0.32) * Math.sin(s.tilt)
        c.position.x += Math.sin(s.yaw) * offset
        c.position.z += Math.cos(s.yaw) * offset
      }
      if (m.rig === 'air') c.position.set(s.head.x - 0.38, s.head.y + 1.69, s.head.z - 2.8)
      c.position.y += s.suspension + s.vibration * 0.004 * Math.sin(84 * s.time)
      let pitch = m.pivot ? -0.7 : m.access ? -0.342 : -0.22
      if (m.pivot && !this.az && !this.el) {
        look.copy(s.hook)
        c.lookAt(look)
      } else
        c.rotation.set(
          pitch + this.el,
          headYaw + (m.id === 'terra' ? s.steer * 0.76 : 0) + this.az + (this.backwards ? Math.PI : 0),
          0,
          'YXZ',
        )
      c.rotateX(s.pitch * 0.65)
      c.rotateZ(s.roll * 0.75)
      fov = (portrait ? 84 : 72) * Math.sqrt(this.zoom)
    } else if (this.mode === 2) {
      const center = air
        ? { x: s.head.x, y: 0, z: s.head.z }
        : m.pivot
          ? { x: 0, y: 0, z: -4 }
          : local(s, 0, 1.55)
      look.copy(center)
      const h = m.pivot
        ? Math.max(30, m.pivot + m.maxExt + 6, air ? s.head.y + 23 : 0)
        : m.heel
          ? Math.min(10.98, 10.1 * this.zoom)
          : m.access
            ? Math.max(18 * this.zoom, s.tool.y + 5.12)
            : 18 * this.zoom
      c.position.copy(look)
      c.position.y = h
      c.rotation.set(-Math.PI / 2, (m.pivot ? 0 : s.yaw) + this.az, 0, 'YXZ')
      fov = (m.pivot ? 56 : 66) * scale ** 0.4 * (m.heel ? Math.sqrt(this.zoom) : 1)
    } else if (this.mode === 3) {
      const p = m.pivot ? s.hook : s.origin
      const a = headYaw + this.az + (['tipper', 'mixer'].includes(m.kind) ? Math.PI - 0.62 : 1.29)
      look.copy(p)
      look.y = ['tipper', 'mixer'].includes(m.kind) ? 0.45 : Math.max(0.26, p.y)
      const d =
        (m.pivot ? 6.3 : m.heel ? 3.2 : ['tipper', 'mixer'].includes(m.kind) ? 7 : 5.5) * scale * this.zoom
      c.position.set(
        p.x + d * Math.sin(a),
        look.y + d * clamp((['tipper', 'mixer'].includes(m.kind) ? 0.71 : 0.52) + this.el, 0.09, 1.65),
        p.z + d * Math.cos(a),
      )
      c.lookAt(look)
    } else {
      const ease = 1 - Math.exp(-dt * 2.55)
      if (this.active && !this.orbit && !m.pivot && (!s.clay || Math.abs(s.speed) > 0.07)) {
        this.yawOffset +=
          ((m.access
            ? 1.18
            : m.kind === 'excavator'
              ? 0.82
              : ['tipper', 'mixer'].includes(m.kind)
                ? 0.54
                : 0.23) -
            this.yawOffset) *
          ease
        this.pitch += (0.51 - this.pitch) * ease
      }
      const angle = !this.orbit && portrait && !m.pivot ? Math.min(0.364, this.yawOffset) : this.yawOffset
      let yaw = s.yaw + angle + (this.backwards ? Math.PI : 0),
        pitch = this.pitch
      let size = Math.max(m.length * 0.55, m.width * 0.97, m.cab[1] * 0.92)
      let distance =
        (m.heel ? Math.max(6.72, 3.42 * size) : Math.max(size * 3.25, m.kind === 'excavator' ? 10.7 : 6.2)) *
        scale *
        this.zoom *
        (m.id === 'pallet' ? 0.746 : 1)
      const focus =
        (this.backwards ? -1 : 1) *
        (m.heel
          ? portrait
            ? 1.24
            : 0.95
          : ['tipper', 'mixer'].includes(m.kind)
            ? -0.32
            : m.kind === 'excavator'
              ? 1.15
              : 0.62)
      look.copy(local(s, 0, focus, m.heel ? 0.99 : m.cab[1] * 0.52))
      if (m.pivot) {
        const span = Math.max(10.5, Math.hypot(s.head.x, s.head.z), s.head.y, m.kind === 'gantry' ? 16 : 0)
        look.set(s.head.x * 0.35, s.head.y * (m.kind === 'tower' ? 0.59 : 0.46), s.head.z * 0.41)
        yaw += s.slew
        distance =
          span *
          (m.kind === 'tower' ? 2.75 : m.kind === 'gantry' ? 2.04 : 2.22) *
          Math.max(1, scale * (m.kind === 'gantry' ? 1.15 : 0.86)) *
          this.zoom
      }
      if (s.place === 'works' && !this.orbit) {
        yaw = 0.48
        pitch = 0.36
        look.z = s.head.z * 0.86
        distance = 24.9 * this.zoom * scale
      }
      if (m.rig === 'air') {
        look.set(
          s.head.x,
          s.platform ? (s.head.y + s.hook.y) * 0.5 + 0.32 : s.head.y * 0.55 + 2.58,
          s.head.z + 1.28,
        )
        distance = Math.max(33.6, s.platform ? 1.89 * s.rope : 1.99 * s.head.y) * this.zoom * scale
        look.y += Math.min(1.58, Math.hypot(s.bank, s.airPitch) * 4.11)
        if (!this.orbit) yaw += s.heading
      }
      if (m.rig === 'float') {
        look.set(s.head.x * 0.27, Math.max(5.6, s.head.y * 0.389), 3.86 + s.head.z * 0.235)
        distance = Math.max(40.2, s.head.y * 2.22) * this.zoom * scale
        yaw -= s.slew * 0.78
      }
      if (m.access) {
        look.set(
          s.x * 0.5 + s.tool.x * 0.5,
          Math.max(1.13, s.tool.y * 0.5 + 0.574),
          s.z * 0.5 + s.tool.z * 0.5,
        )
        distance =
          Math.max(
            m.boom ? m.length * 1.67 : m.scissor ? m.length * 1.89 : 4.08,
            Math.hypot(s.tool.x - s.x, s.tool.z - s.z) * 1.129 + (s.tool.y + 1.52) * 1.693,
            m.style === 'spider'
              ? 8.1
              : m.style === 'trailer'
                ? 9.62
                : m.style === 'knuckle'
                  ? 8.65
                  : m.style === 'truck'
                    ? 12.87
                    : 0,
          ) *
          this.zoom *
          scale
      }
      // Follow the raised work envelope continuously. Keep low-travel framing
      // and the operator's zoom multiplier when a load comes back down.
      let raised = 0
      if (m.heel && !s.rackFailure && !s.event) {
        raised = s.height + (s.loaded ? 1.45 : 1.15)
        look.y = Math.max(look.y, 0.484 * raised)
        const reach = s.reach || 0
        look.x -= Math.sin(s.yaw) * reach * 0.47
        look.z -= Math.cos(s.yaw) * reach * 0.47
        distance = Math.max(distance, (1.733 * raised + 0.26 * reach) * this.zoom * scale)
      } else if (!m.pivot && !m.access && !s.event && ['tipper', 'loader', 'excavator'].includes(m.kind)) {
        const extent =
          m.kind === 'tipper'
            ? { granite: 5.1, terra: 6.05, quarry: 6.25 }[m.id] * Math.sin(0.95 * s.lift) + m.cab[1] * 1.05
            : m.kind === 'excavator'
              ? 1.92 + 4.6 * Math.sin(0.44 + 0.72 * s.lift)
              : s.tool.y + 1.53
        // Anchor the camera to the carrier throughout the digging stroke.
        // Reframe gradually only when the elbow rises beyond the work view.
        const envelope = s.clay ? Math.max(5.1, extent) : extent
        look.y = Math.max(look.y, envelope * 0.49)
        distance = Math.max(distance, (envelope * 1.55 + m.length * 0.39) * this.zoom * scale)
      }
      if (m.heel && this.active && !this.orbit && !portrait)
        distance *= 1 + Math.max(0, this.pitch - 0.31) * 0.45
      if (portrait && this.mobile && this.mode === 0) {
        // Reserve space above the touch controls on short phones and portrait tablets.
        const clearance = Math.max(
          clamp((720 - innerHeight) / 140, 0, 1),
          clamp((c.aspect - 0.54) / 0.2, 0, 1),
        )
        distance *= 1 + 0.17 * clearance
        look.y -= distance * 0.024 * clearance
      }
      if (compact) {
        distance *= 1.13
        look.y -= distance * (air ? 0.009 : ship ? 0.019 : 0.044)
      }
      // Keep the default chase sightline inside the dispatch opening.
      if (
        s.place === 'dispatch' &&
        !this.orbit &&
        !this.backwards &&
        Math.abs(s.x) < 2.95 &&
        s.z < 1 &&
        s.z > -13
      ) {
        yaw = s.yaw + Math.min(angle, 0.32)
        pitch = Math.max(pitch, 0.46)
      }
      if (s.crash) {
        const point = s.crash.other || s.crash.skid
        const span = Math.hypot(s.x - point.x, s.z - point.z)
        look.set((s.x + point.x) * 0.5, Math.max(0.88, point.y * 0.5 + 0.55), (s.z + point.z) * 0.5)
        distance = Math.max(distance, (span * 0.7 + 5.8) * scale)
      } else if (s.event && !m.pivot && s.tipAngle > 0.015) {
        // The normal camera tracks the tool as if upright. During a roll the
        // actual cab, platform and mast now lie to one side of that point.
        const root = this.model.root
        // Once controls stop, track a fixed point in the rolling body.
        // Recomputing world-axis bounds inflated the frame mid-roll.
        if (!this.fallDistance) {
          this.fallBounds.setFromObject(root)
          this.fallCenter = this.fallBounds.getCenter(new T.Vector3())
          root.worldToLocal(this.fallCenter)
          this.fallDistance = Math.max(4.4, this.fallBounds.getSize(this.fallSize).length() * 1.37)
        }
        look.copy(this.fallCenter).applyQuaternion(root.quaternion).add(root.position)
        distance = this.fallDistance * this.zoom * scale
      } else if (s.event && m.heel && (s.drop || s.loose)) {
        const p = s.source
        look.lerp(p, 0.42)
        distance = Math.max(distance, (s.height + 1.2) * 1.78 * scale)
      }
      if (m.heel && !s.rackFailure) {
        distance = this.limitCamera(look, yaw, pitch, distance)
        if (raised > 2.15)
          fov = Math.min(78, Math.max(fov, (Math.atan2(0.65 * raised * this.zoom, distance) * 360) / Math.PI))
      }
      c.position.set(
        look.x + distance * Math.sin(yaw) * Math.cos(pitch),
        look.y + distance * Math.sin(pitch),
        look.z + distance * Math.cos(yaw) * Math.cos(pitch),
      )
      c.lookAt(look)
    }
    if (s.event && this.preFall && s.incidentTime < 0.44) {
      const u = s.incidentTime / 0.44
      const fade = 1 - u * u * (3 - 2 * u)
      c.position.lerp(this.preFall, fade)
      c.quaternion.slerp(this.preAim, fade)
    }
    if (s.event && s.lastImpact !== undefined && this.mode === 0) {
      const t = s.incidentTime - s.lastImpact
      if (t >= 0 && t < 0.44) {
        const kick = Math.exp(-t * 10) * Math.min(1, s.impact)
        c.position.y += 0.064 * kick * Math.sin(t * 89)
        c.rotateZ(0.007 * kick * Math.sin(t * 76))
      }
    }
    if (c.fov !== fov) {
      c.fov = fov
      c.updateProjectionMatrix()
    }
    c.updateMatrixWorld()
  }
  limitCamera(o, yaw, pitch, d) {
    const nx = Math.sin(yaw) * Math.cos(pitch),
      nz = Math.cos(yaw) * Math.cos(pitch)
    const { bounds } = this.world
    const obstacles = this.s.solids || this.world.obstacles
    let max = Math.min(
      d,
      pitch > 0 ? ((this.s.place === 'dispatch' && o.z > -5 ? 6.78 : 11) - o.y) / Math.sin(pitch) : Infinity,
      (bounds.x - 0.25 - Math.sign(nx) * o.x) / Math.max(0.001, Math.abs(nx)),
      (bounds.z - 0.25 - Math.sign(nz) * o.z) / Math.max(0.001, Math.abs(nz)),
    )
    for (const p of obstacles) {
      if (this.s.crash && p.crossing) continue
      const l = (p.x - p.w * 0.5 - 0.16 - o.x) / (nx || 0.00001),
        r = (p.x + p.w * 0.5 + 0.16 - o.x) / (nx || 0.00001)
      const a = (p.z - p.d * 0.5 - 0.16 - o.z) / (nz || 0.00001),
        b = (p.z + p.d * 0.5 + 0.16 - o.z) / (nz || 0.00001)
      const t = Math.max(Math.min(l, r), Math.min(a, b))
      if (
        t > 0.1 &&
        t <= Math.min(Math.max(l, r), Math.max(a, b)) &&
        o.y + t * Math.sin(pitch) < (p.h ?? 9) + 0.35
      )
        max = Math.min(max, t)
    }
    return Math.max(1.5, max)
  }
  pose(dt) {
    if (this.s.project) return this.model.update(this.s, dt)
    const { s } = this
    // Tyres, tracks and forks share the contact plane. Suspension moves the cab camera.
    this.model.root.position.set(s.x, 0, s.z)
    this.model.root.rotation.set(0, s.yaw, 0, 'YXZ')
    const unit = this.model.root
    if (s.event && !s.seenEvent) {
      s.seenEvent = true
      this.preFall ??= new T.Vector3()
      this.preAim ??= new T.Quaternion()
      this.preFall.copy(this.camera.position)
      this.preAim.copy(this.camera.quaternion)
      this.fallDistance = 0
      this.backwards = false
      this.resetCamera(0)
      this.yawOffset = (s.m.pivot ? 1.21 : 1.09) * (s.tipDir[0] > 0 ? 1 : -1)
      this.zoom = 1.23
      if (!s.m.pivot) {
        this.zoom = 1.04
        this.pitch = s.m.heel ? 0.58 : 0.65
        // Look out from the working lane instead of through perimeter trees.
        this.yawOffset = s.m.heel
          ? Math.abs(s.x) > 1.4
            ? Math.atan2(-s.x, 2.3) - s.yaw
            : (s.crash ? 0.97 : 0.235) * (s.tipDir[0] > 0 ? 1 : -1)
          : Math.atan2(-s.x, -s.z) - s.yaw + 0.38
      }
      this.orbit = true
    }
    if (s.crash) {
      this.model.update(s, dt)
      unit.position.copy(s.crash.driver)
      unit.quaternion.copy(s.crash.driver.q)
      return
    }
    if (s.tipAngle > 0) {
      const [x, z] = s.tipDir
      const pivot = this.pivotPoint.set(x * s.pivotDistance, 0, z * s.pivotDistance)
      const fall = this.rollRotation.setFromAxisAngle(this.rollAxis.set(z, 0, -x), s.tipAngle)
      this.shift.copy(pivot).applyQuaternion(fall)
      unit.position.add(pivot.sub(this.shift).applyQuaternion(unit.quaternion))
      unit.quaternion.multiply(fall)
    }
    this.model.update(s, dt)
    s.groundRise = seatRig(unit, s)
  }
  draw(dt) {
    const { s, renderer: r, sun } = this
    this.pose(dt)
    this.props.update()
    updateRacks(s)
    const px = Math.round((s.m.rig === 'air' ? s.head.x : s.x) * 4) / 4,
      pz = Math.round((s.m.rig === 'air' ? s.head.z : s.z) * 4) / 4
    sun.target.position.set(
      px,
      s.project ? (s.project.wind ? 63 : 43) : s.platform ? Math.round((s.head.y + s.hook.y) * 2) / 4 : 0,
      s.project ? -12 : pz,
    )
    sun.position.set(px - 15, 32, pz - 9)
    const idleLift =
      s.project &&
      !s.event &&
      !s.pump &&
      !s.project.held &&
      !s.project.opening &&
      s.project.speed < 0.035 &&
      Math.abs(s.lineV) < 0.015
    const rate = idleLift
      ? 6
      : this.opt.quality === 'High' || this.opt.quality === 'Ultra'
        ? 60
        : this.mobile || this.ratio < 0.86
          ? 15
          : s.event
            ? 30
            : 24
    if (this.shadowTime === undefined || s.time - this.shadowTime >= 1 / rate || !dt) {
      r.shadowMap.needsUpdate = true
      this.shadowTime = s.time
    }
    this.camera.up.set(this.mode === 1 ? 0 : -Math.sin(s.slope), this.mode === 1 ? 1 : Math.cos(s.slope), 0)
    this.follow(dt)
    if (this.hall) {
      const pos = this.camera.position
      this.hall[0].visible = pos.x > -12.35
      this.hall[1].visible = pos.x < 12.35
      this.hallRoof.visible = pos.y < 14.24
    }
    this.atmosphere.update(dt)
    this.groundFX.update(dt)
    this.optics.before(s)
    r.render(this.scene, this.camera)
    this.optics.after()
  }
  project(p, h) {
    const v = this.tmp.set(p.x, h, p.z).project(this.camera)
    return { x: (v.x + 1) * innerWidth * 0.5, y: (1 - v.y) * innerHeight * 0.5, behind: v.z > 1 }
  }
  dispose() {
    this.clearEnvironment()
    remove(this.world?.root)
    remove(this.model?.root)
    remove(this.props?.root)
    this.optics.dispose()
    this.environment.dispose()
    this.sun.shadow.dispose()
    this.renderer.dispose()
  }
}
