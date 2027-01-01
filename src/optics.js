import * as T from 'three'

export function optics(view) {
  const { scene, renderer: r } = view
  const lamp = new T.SpotLight(0xfff2db, 0, 25, 0.56, 0.61, 1.67)
  scene.add(lamp, lamp.target)
  // Render the rear camera to a small screen, reusing its last frame between
  // captures. Flip horizontal UVs so a left-side hazard stays on the left.
  const mirror = new T.Scene()
  const eye = new T.PerspectiveCamera(41, 3, 0.07, 142)
  const screen = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 4)
  screen.position.z = 1
  const target = new T.WebGLRenderTarget(432, 144)
  target.samples = Math.min(4, r.capabilities?.maxSamples || 0)
  const panel = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({ map: target.texture, side: T.DoubleSide }),
  )
  panel.scale.x = -1
  mirror.add(panel)
  const box = document.createElement('div')
  box.id = 'rearscreen'
  box.hidden = true
  box.innerHTML = '<span>REAR</span>'
  document.getElementById('hud').append(box)
  let lastWeather,
    last = -1,
    active = false
  return {
    before(s) {
      const m = s.m
      lamp.intensity = 0
      if (s.lights) {
        const yaw =
          s.yaw + (m.pivot || m.kind === 'excavator' ? s.slew : m.id === 'terra' ? s.steer * 0.76 : 0)
        const forward = m.pivot
          ? 0.3
          : m.heel
            ? m.heel + 0.1
            : ['tipper', 'mixer'].includes(m.kind)
              ? m.length * 0.475
              : m.kind === 'excavator'
                ? 1.63
                : 1.02
        const y = m.cab[1] + 0.37
        const offset = m.kind === 'excavator' ? m.cab[0] : 0
        lamp.position.set(
          s.x - Math.sin(yaw) * forward + Math.cos(yaw) * offset,
          y,
          s.z - Math.cos(yaw) * forward - Math.sin(yaw) * offset,
        )
        if (m.access) {
          const bearing = s.slew + s.yaw
          lamp.position.set(
            s.tool.x - Math.sin(bearing) * 0.47,
            s.tool.y + 1.06,
            s.tool.z - Math.cos(bearing) * 0.47,
          )
          lamp.target.position.set(
            s.tool.x - Math.sin(bearing) * 4,
            s.tool.y + 0.81,
            s.tool.z - Math.cos(bearing) * 4,
          )
        } else if (m.pivot) {
          if (m.project) {
            lamp.position.set(s.hook.x, s.hook.y + 0.52, s.hook.z + 0.65)
            lamp.target.position.set(s.hook.x, s.hook.y - s.project.rigHeight, s.hook.z)
          } else if (m.kind === 'gantry') lamp.position.set(s.head.x, s.head.y - 0.14, s.head.z)
          if (!m.project) lamp.target.position.copy(s.hook)
        } else
          lamp.target.position.set(
            s.x - Math.sin(yaw) * (forward + 4),
            0,
            s.z - Math.cos(yaw) * (forward + 4),
          )
        lamp.intensity = m.pivot ? 540 : m.heel ? 62 : m.kind === 'excavator' ? 112 : 188
      }
      const visible = view.mode === 1 && !m.pivot && !m.access && !view.backwards && innerWidth > 690
      box.hidden = !visible
      if (!visible) {
        active = false
        return
      }
      if (active && lastWeather === s.weather && s.time >= last && s.time - last < 0.094) return
      const width = view.opt.quality === 'Ultra' ? 864 : view.opt.quality === 'High' ? 648 : 432
      if (target.width !== width) target.setSize(width, width / 3)
      active = true
      last = s.time
      lastWeather = s.weather
      const a = s.yaw,
        z = m.length / 2 + 0.11
      eye.position.set(s.x + Math.sin(a) * z, m.cab[1] * 0.85, s.z + Math.cos(a) * z)
      eye.rotation.set(-0.28, a + Math.PI, 0, 'YXZ')
      const flag = r.shadowMap.needsUpdate
      r.shadowMap.needsUpdate = false
      r.setRenderTarget(target)
      r.render(scene, eye)
      r.setRenderTarget(null)
      r.shadowMap.needsUpdate = flag
    },
    after() {
      if (!active) return
      const width = Math.min(272, Math.floor((innerWidth * 0.224) / 3) * 3)
      const h = width / 3,
        x = (innerWidth - width) / 2,
        top = innerHeight < 540 ? 58 : innerWidth < 900 ? 76 : 88
      box.style.cssText = 'top:' + top + 'px;left:' + x + 'px;width:' + width + 'px;height:' + h + 'px'
      r.setViewport(x, innerHeight - top - h, width, h)
      r.setScissor(x, innerHeight - top - h, width, h)
      r.setScissorTest(true)
      r.render(mirror, screen)
      r.setScissorTest(false)
      r.setViewport(0, 0, innerWidth, innerHeight)
    },
    dispose() {
      box.remove()
      target.dispose()
      panel.geometry.dispose()
      panel.material.dispose()
      lamp.dispose()
    },
  }
}
