import * as T from 'three'
import { ink, black, chrome, sides } from './kit.js'
// Instrument faces are rendered in the actual cab, separate from HUD readouts.
export function instruments(p, k, air, navigation = false) {
  if (typeof document === 'undefined') return () => {}
  const copilot = air && !navigation ? instruments(p, k, true, true) : null
  const x = navigation ? 0.646 : air ? -0.646 : 1.961,
    y = air ? 0.821 : 4.794,
    z = air ? -5.261 : -1.321
  const w = air ? 0.834 : 0.812,
    h = air ? 0.238 : 0.245
  const face = document.createElement('canvas')
  face.width = 768
  face.height = 240
  const ctx = face.getContext('2d'),
    map = new T.CanvasTexture(face)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const panel = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, toneMapped: false }))
  panel.name = navigation ? 'Sling navigation' : 'Live lift instruments'
  p.add(panel)
  panel.position.set(x, y, z)
  panel.rotation.x = -0.245
  k.box(p, ink, x, y, z - 0.079, w + 0.072, h + 0.065, 0.125, -0.245)
  for (const side of sides)
    for (let j = 0; j < 8; j++)
      k.cyl(
        p,
        j === 5 ? 0xe68a23 : chrome,
        x + side * w * (air ? 0.528 : 0.455),
        y - 0.114 + j * 0.032,
        z + 0.006 - (air ? (j - 3.5) * 0.008 : 0),
        0.011,
        0.063,
        'z',
      )
  let then = -1
  return (s) => {
    if (Math.abs(s.time - then) < 0.11) return
    then = s.time
    ctx.fillStyle = '#0e1519'
    ctx.fillRect(0, 0, 768, 240)
    const panel = (index, name, value, unit, fraction) => {
      const u = 135 + index * 246
      ctx.strokeStyle = '#42525c'
      ctx.lineWidth = 13
      ctx.beginPath()
      ctx.arc(u, 149, 73, -Math.PI, 0)
      ctx.stroke()
      ctx.strokeStyle = fraction > 0.943 ? '#ffad38' : '#48dccc'
      ctx.beginPath()
      ctx.arc(u, 149, 73, -Math.PI, Math.min(1, Math.abs(fraction)) * Math.PI - Math.PI)
      ctx.stroke()
      ctx.textAlign = 'center'
      ctx.fillStyle = '#fcfbf4'
      ctx.font = 'bold 28px Arial'
      ctx.fillText(name, u, 46)
      ctx.font = 'bold 37px Consolas'
      ctx.fillText(value, u, 157)
      ctx.fillStyle = '#b4ccd5'
      ctx.font = '24px Arial'
      ctx.fillText(unit, u, 202)
    }
    if (navigation) {
      const goal = s.loaded ? s.job?.gates[s.job.next] || s.goal : s.source
      const x = goal.x - s.hook.x,
        z = goal.z - s.hook.z
      const distance = Math.hypot(x, z)
      const c = Math.cos(s.heading),
        t = Math.sin(s.heading)
      const dx = x * c - z * t,
        dz = x * t + z * c
      const r = Math.max(0.45, distance * 1.17)
      ctx.lineWidth = 3
      ctx.strokeStyle = '#427283'
      for (const radius of [42, 92]) {
        ctx.beginPath()
        ctx.arc(153, 120, radius, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.fillStyle = '#427283'
      ctx.fillRect(36, 118, 234, 3)
      ctx.fillRect(152, 11, 3, 218)
      ctx.fillStyle = '#ffbc35'
      ctx.beginPath()
      ctx.arc(153 + (dx * 100) / r, 120 + (dz * 100) / r, 12, 0, 2 * Math.PI)
      ctx.fill()
      ctx.textAlign = 'left'
      ctx.font = 'bold 34px Consolas'
      ctx.fillStyle = '#50dfc9'
      ctx.fillText(
        goal === s.source ? 'PICKUP' : goal === s.goal ? 'LANDING B' : 'GATE ' + (s.job.next + 1),
        315,
        52,
      )
      ctx.fillStyle = '#fffbf1'
      ctx.font = 'bold 47px Consolas'
      ctx.fillText(distance.toFixed(2) + ' m', 315, 122)
      ctx.font = 'bold 30px Consolas'
      ctx.fillStyle = '#b7cdd4'
      ctx.fillText('SWAY ' + s.swing.toFixed(1) + '°  ' + s.tension.toFixed(1) + ' kN', 315, 191)
    } else if (air) {
      copilot(s)
      panel(0, 'ROTOR', Math.round(181 * s.rotorSpeed), 'rpm', s.rotorSpeed * 0.835)
      panel(1, 'POWER', Math.round(100 * s.airPower), '%', s.airPower)
      panel(2, 'HEIGHT', s.head.y.toFixed(1), 'm', s.head.y / (s.platform ? 94 : 40))
    } else {
      panel(0, 'RADIUS', Math.hypot(s.head.x, s.head.z).toFixed(1), 'm', Math.hypot(s.head.x, s.head.z) / 24)
      panel(1, 'LOAD', Math.round(s.usage * 100), '%', s.usage)
      panel(2, 'HEEL', ((s.list * 180) / Math.PI).toFixed(1), 'deg', Math.abs(s.list) * 5)
    }
    map.needsUpdate = true
  }
}
