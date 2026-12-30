import * as T from 'three'
import { ink, black, chrome, sides } from './kit.js'
// Instrument faces are rendered in the actual cab, separate from HUD readouts.
export function instruments(p, k, air) {
  if (typeof document === 'undefined') return () => {}
  const x = air ? -0.646 : 1.961,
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
  panel.name = 'Live lift instruments'
  p.add(panel)
  panel.position.set(x, y, z)
  panel.rotation.x = -0.245
  k.box(p, ink, x, y, z - 0.079, w + 0.072, h + 0.065, 0.125, -0.245)
  for (const side of sides)
    for (let j = 0; j < 8; j++)
      k.cyl(
        p,
        j === 5 ? 0xe68a23 : chrome,
        x + side * w * 0.455,
        y - 0.114 + j * 0.032,
        z + 0.006,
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
    if (air) {
      panel(0, 'ROTOR', Math.round(181 * s.rotorSpeed), 'rpm', s.rotorSpeed * 0.835)
      panel(1, 'POWER', Math.round(100 * s.airPower), '%', s.airPower)
      panel(2, 'HEIGHT', s.head.y.toFixed(1), 'm', s.head.y / 40)
    } else {
      panel(0, 'RADIUS', Math.hypot(s.head.x, s.head.z).toFixed(1), 'm', Math.hypot(s.head.x, s.head.z) / 24)
      panel(1, 'LOAD', Math.round(s.usage * 100), '%', s.usage)
      panel(2, 'HEEL', ((s.list * 180) / Math.PI).toFixed(1), 'deg', Math.abs(s.list) * 5)
    }
    map.needsUpdate = true
  }
}
