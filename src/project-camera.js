import { cabMount } from './crane-cab.js'
import { climbLift } from './installation.js'
const { abs, cos, sin, max, min, atan2, hypot } = Math
export function projectCamera(v) {
  const { s, look, camera: c, mode, zoom } = v,
    p = s.project,
    w = p.wind,
    b = s.hook,
    l = p.load
  const scale = max(1, (w ? 0.8 : 0.77) / c.aspect)
  let angle = v.az,
    pitch = v.el,
    d,
    fov = 43
  if (mode === 8) {
    const mount = cabMount(w),
      co = cos(s.slew),
      si = sin(s.slew)
    look.set(mount.x * co + mount.z * si, (w ? 0 : s.head.y) + mount.y + 1.28, mount.z * co - mount.x * si)
    // Look along the feed tray while the spare mast is parked alongside the cab.
    angle += s.slew - (w ? 2.25 : 2.29 + 0.53 * (1 - p.insert))
    pitch += 0.175
    d = (w ? 7.2 : 6.83) * max(1, 1.04 / c.aspect)
  } else if (mode === 7) {
    // Keep the two end connections, pin faces or blade index in frame.
    const portrait = c.aspect < 0.85
    const fit = max(1, 0.97 / c.aspect)
    if (s.event) {
      const wide = p.failed?.topple || p.failed?.towerHit
      if (wide) {
        look.set(-5, 55, -p.setback * 0.55)
        angle += 1.19
        pitch += 0.23
        d = 229 * scale
      } else {
        look.set(l.x, l.y + 1, l.z)
        angle += 0.4
        pitch += 0.21
        d = (w ? 48 : 22) * fit
      }
    } else if (!s.phase) {
      look.set(-3.2, 76.9 + p.jack * 0.44, 0)
      angle += -0.34
      pitch += 0.09
      d = 23.7 * fit
    } else if (s.phase === 1 || (s.phase === 2 && l.y < (w ? 9 : 10))) {
      look.set(b.x, b.y - p.rigHeight * 0.52, b.z)
      angle += p.yaw + (w ? 0.48 : -0.51)
      pitch += 0.22
      d = (w ? 23 : 12.6) * fit
    } else if (s.phase >= 4 || (s.phase === 3 && p.hookError < 3 && abs(p.yGap) < 5)) {
      if (w) {
        look.set(l.x - p.offset * cos(p.yaw), l.y, l.z + p.offset * sin(p.yaw))
        angle += 0.77 + p.yaw
        pitch += 0.17
        d = 9.45 * fit
      } else {
        look.set(l.x, l.y + 1.15, l.z)
        angle += -0.31
        pitch += 0.48
        d = 13.3 * fit
      }
    } else {
      look.set(b.x, b.y - p.rigHeight * 0.53, b.z)
      if (w) {
        angle += 0.22
        pitch += 0.28
        d = 55 * fit
      } else {
        angle += -0.34
        pitch += 0.37
        d = 26 * fit
      }
    }
    if (portrait) look.y -= d * (s.phase < 3 ? 0.046 : 0.012)
  } else if (mode === 0) {
    look.set(w ? 7 : 3, w ? 73 : 49, w ? -23 : -12)
    angle = v.yawOffset
    pitch = v.pitch
    d = (w ? 245 : 165) * scale
  } else if (mode === 1) {
    // Settle back in the seat on narrow screens. The instrument stays on
    // its physical bracket and the line remains visible between the pedals.
    const portrait = max(0, min(1, (0.97 - c.aspect) / 0.49))
    const mount = cabMount(w),
      x = mount.x + (w ? 0.096 : 0.074) * portrait,
      z = mount.z - 0.122 + (w ? 0.169 : 0.019) * portrait
    c.position.set(
      x * cos(s.slew) + z * sin(s.slew),
      (w ? 0 : s.head.y) + mount.y + mount.eye,
      z * cos(s.slew) - x * sin(s.slew),
    )
    const dx = b.x - c.position.x,
      dz = b.z - c.position.z
    angle = atan2(dx, dz) - angle
    const sight = atan2(b.y - c.position.y - p.rigHeight * 0.44, hypot(dx, dz))
    const down = w ? 0 : max(0, min(1, -sight))
    angle -= portrait * (0.178 + 0.227 * down)
    pitch += sight * 0.82 - (w ? 0.077 : 0.048) + portrait * 0.135 * down
    look.set(sin(angle) * cos(pitch), sin(pitch), cos(angle) * cos(pitch)).add(c.position)
    fov = Math.min(107, (76 + portrait * 30) * Math.sqrt(zoom))
  } else if (mode === 2) {
    look.set(w ? 7 : 0, min(s.head.y, b.y), w ? -24 : -15)
    pitch += 1.56
    d = (w ? 146 : 107) * scale
  } else if (mode === 3) {
    look.set(b.x, b.y - p.rigHeight * 0.55, b.z)
    // Watch from the outboard side so the lattice and mast stay behind the rig.
    angle += w ? Math.PI - 0.37 : 0.46
    pitch += 0.31
    d = (w ? 26 : 18) * scale
  } else if (mode === 4) {
    look.set(w ? 0 : -2, w ? 8 : 76 + climbLift(p) * 0.5, 0)
    angle += w ? s.slew - 2.21 : -0.92
    pitch += w ? 0.23 : 0.22
    d = (w ? 36 : 28) * scale
  } else if (mode === 5) {
    look.set(s.head.x, s.head.y - 1, s.head.z)
    angle += s.slew + 1.14
    pitch += 0.29
    d = (w ? 23 : 15) * scale
  } else {
    // Follow the mating end, not the centre of gravity.
    look.set(l.x - p.offset * cos(p.yaw), l.y, l.z + p.offset * sin(p.yaw))
    angle += p.yaw + (w ? 0.68 : -0.63)
    pitch += 0.29
    d = (w ? 10 : 5.5) * scale
  }
  if (mode !== 1) {
    pitch = max(0.046, min(1.568, pitch))
    d *= zoom
    // Ease work-view changes without interpolating through the roof.
    if (mode === 7 && v.watching && v.watching.session === s) {
      const dt = Math.max(0, Math.min(0.1, s.time - v.watching.time))
      const k = 1 - Math.exp(-dt * 5.2)
      if (dt) {
        angle =
          v.watching.angle + Math.atan2(sin(angle - v.watching.angle), cos(angle - v.watching.angle)) * k
        pitch = v.watching.pitch + (pitch - v.watching.pitch) * k
        d = v.watching.d + (d - v.watching.d) * k
        look.lerp(v.watching.look, 1 - k)
      }
    }
    if (mode === 7) {
      const track = (v.watching ??= { look: look.clone() })
      track.look.copy(look)
      track.time = s.time
      track.angle = angle
      track.pitch = pitch
      track.d = d
      track.session = s
    }
    c.position.set(
      look.x + d * sin(angle) * cos(pitch),
      look.y + d * sin(pitch),
      look.z + d * cos(angle) * cos(pitch),
    )
  }
  c.lookAt(look)
  const near = mode === 0 || mode === 2 ? 1.35 : mode === 7 ? 0.32 : mode === 1 ? 0.043 : 0.1
  if (c.fov !== fov || c.near !== near) {
    c.near = near
    c.fov = fov
    c.updateProjectionMatrix()
  }
  c.updateMatrixWorld()
}
