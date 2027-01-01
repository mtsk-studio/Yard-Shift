// Input adapters share normalised axis demands with the keyboard and the
// fixed-step solver. Releasing every pointer always returns the stick to neutral.
import { clamp } from './sim.js'
const dead = (v, threshold = 0.105) => {
  v = Number.isFinite(v) ? v : 0
  const x = clamp((Math.abs(v) - threshold) / (1 - threshold), 0, 1)
  return Math.sign(v) * x * (0.53 + 0.47 * x)
}
function pair(out, names, value) {
  const [neg, pos] = names.split(' ')
  if (value < 0) out['Key' + neg] = -value
  if (value > 0) out['Key' + pos] = value
}
export function analogue(m, x, y) {
  const out = {}
  pair(out, 'A D', dead(x))
  pair(out, m.pivot && m.rig !== 'air' && m.kind !== 'boom' ? 'E Q' : 'W S', dead(y))
  return out
}
export function gamepad(m, pad) {
  if (!pad || pad.mapping !== 'standard') return {}
  const button = (i) => pad.buttons[i]?.pressed,
    axes = pad.axes
  const out = analogue(m, axes[0], axes[1])
  const vert = m.pivot && m.rig !== 'air' && m.kind !== 'boom' ? 'R F' : 'E Q'
  if (m.kind !== 'roller') pair(out, vert, dead(axes[3]))
  if (m.project) pair(out, 'Z X', dead(axes[2]))
  else if (m.pivot && (m.kind === 'boom' || m.rig === 'air') && m.maxExt > m.minExt)
    pair(out, 'F R', dead(axes[2]))
  else if (!m.pivot && !['roller', 'tipper'].includes(m.kind)) pair(out, 'Z X', dead(axes[2]))
  if (m.project === 'wind' || m.access || m.maxReach || m.kind === 'excavator' || m.kind === 'mixer')
    pair(out, 'F R', (pad.buttons[7]?.value || 0) - (pad.buttons[6]?.value || 0))
  if (m.access || m.rig === 'air' || m.rig === 'tandem' || (m.heel && m.id !== 'titan'))
    pair(out, 'U I', +!!button(15) - +!!button(14))
  if (m.kind === 'excavator') pair(out, 'U I', +!!button(12) - +!!button(13) || +!!button(15) - +!!button(14))
  if (m.heel && m.id !== 'titan') pair(out, 'Y O', +!!button(12) - +!!button(13))
  if (button(3) && m.legs) out.KeyG = 1
  if (button(3) && m.pivot) out.KeyJ = 1
  if (button(2) && m.variant === 'crab') out.KeyJ = 1
  if (button(4)) out.ShiftLeft = 1
  if (button(5) || button(1)) out.Space = 1
  if (button(0)) out[m.pivot ? 'KeyG' : 'KeyB'] = 1
  if (button(2) && m.kind === 'roller') out.KeyF = 1
  if (button(3) && m.kind === 'roller') out.KeyJ = 1
  return out
}
export function thumbstick() {
  let id = null,
    el = null,
    x = 0,
    y = 0
  const update = (e) => {
    if (e.pointerId !== id) return
    const b = el.getBoundingClientRect()
    const u = (e.clientX - b.x - b.width * 0.5) / (0.375 * b.width),
      v = (e.clientY - b.y - b.height * 0.5) / (0.375 * b.height)
    const len = Math.max(1, Math.hypot(u, v))
    x = u / len
    y = v / len
    el.firstElementChild.style.transform =
      'translate(' + x * b.width * 0.292 + 'px,' + y * b.height * 0.292 + 'px)'
  }
  const clear = () => {
    x = y = 0
    if (el) el.firstElementChild.style.transform = ''
    id = el = null
  }
  return {
    start(e) {
      const target = e.target.closest('#stick')
      if (!target) return false
      if (id !== null) return true
      id = e.pointerId
      el = target
      e.preventDefault()
      el.setPointerCapture(e.pointerId)
      update(e)
      return true
    },
    update,
    clear,
    end(e) {
      if (e.pointerId === id) clear()
    },
    read(m) {
      return id === null ? null : analogue(m, x, y)
    },
  }
}
