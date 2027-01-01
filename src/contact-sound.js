// A voice describes one real contact, not the dialog it may eventually cause.
// Make a short strike from the front of a sample, and let harder contacts
// excite the rest of the panel, loose fasteners, stock and surrounding floor.
const { min, max, sqrt, log1p } = Math
export function soundContact(fx, hit, when, pan, distance, slow = 1) {
  const { kind, energy, mass, speed } = hit
  const pitch = max(0.68, min(1.38, (1600 / mass) ** 0.075)) * (0.953 + Math.random() * 0.094) * slow
  const force = min(1, 0.088 + 0.155 * log1p(energy / 72))
  const shock = min(1, max(0, (speed - 1.18) / 2.45)) * min(1, sqrt(energy / 8500))
  const amp = distance * force
  // start and span in seconds of source material, before pitch conversion
  function part(name, level, tune = 1, delay = 0, start = 0, span = Infinity, side = 0) {
    fx.shot(name, amp * level, pitch * tune, when + delay / slow, pan + side, start, span)
  }
  const scatter = (name = 'chain') => {
    part(name, 0.47, 1.08, 0.09, 0, 0.47, -0.27)
    part(name, 0.31, 0.83, 0.27, 0.16, 0.52, 0.31)
  }
  const steel = () => {
    part('beam', 0.56, 0.93, 0, 0, 0.12 + 0.71 * force)
    if (shock > 0.12) part('panel', 0.49 * shock, 0.87, 0.03)
  }
  switch (kind) {
    case 'chassis':
      part(shock > 0.27 ? 'crush' : 'body', 0.93, 0.92, 0, 0, 0.31 + force)
      part('panel', 0.35 * force, 1.14, 0.041)
      if (shock > 0.53) part('body', 0.42, 0.83, 0.045)
      if (shock > 0.18) scatter()
      break
    case 'tyre':
      part('body', 0.39, 0.74, 0, 0, 0.16)
      part('grit', 0.21, 1.15, 0.017, 0.13, 0.12)
      break
    case 'rollover':
      // The cab frame and counterweight hit the hardstand together.
      part('body', 0.98, 0.79, 0, 0, 0.28 + force)
      part('stone', 0.48, 1.08, 0.019, 0, 0.11 + shock * 0.53)
      part('beam', 0.51, 0.77, 0.028, 0, 0.23 + 0.6 * force)
      if (shock > 0.24) {
        part('panel', 0.48, 0.83, 0.103)
        part('drag', 0.28 * shock, 0.78, 0.086, 0.3, 0.68)
        part('bolt', 0.52, 1.23, 0.35, 0, 0.36, 0.29)
      }
      break
    case 'lattice':
    case 'mast':
      part(kind === 'mast' ? 'crush' : 'beam', 0.89, 0.78)
      part('body', 0.87, 0.91, 0.037)
      part('rack', 0.83, 0.8, 0.086, 0, 1.09, -0.25)
      part('panel', 0.66, 1.16, 0.16, 0, 1.4, 0.33)
      if (shock > 0.31) {
        part('stone', 0.69, 0.83, 0.25)
        part(kind === 'mast' ? 'splinter' : 'chain', 0.75, 0.91, 0.46, 0, 0.65, -0.41)
        part('beam', 0.43, 1.12, 0.65, 0, 0.83, 0.46)
      }
      break
    case 'rebound':
      part('panel', 0.32, 1.25, 0, 0.13, 0.32)
      part('bolt', 0.34, 1.11, 0.113)
      break
    case 'rack':
      part('body', 0.73, 0.87)
      part('rack', 0.87, 1.19, 0.031)
      part('boxes', 0.65, 1.17, 0.18, 0, 1.39, -0.4)
      part('wood', 0.48, 1.3, 0.31, 0, 1.55, 0.4)
      break
    case 'masonry':
    case 'ground':
      part('body', 0.74, 0.8, 0, 0, 0.36 + shock * 0.4)
      part('stone', 0.55, 1.1, 0.033)
      if (shock > 0.24) scatter('grit')
      break
    case 'sheet':
      part('panel', 0.82, 1.1, 0, 0, 0.21 + force)
      part('beam', 0.28, 1.2, 0.009)
      if (shock > 0.36) part('rack', 0.55 * shock, 1.16, 0.12)
      break
    case 'setDown':
    case 'fork':
    case 'pallet':
      part('wood', 0.84, 0.9, 0, 0, 0.135 + 0.31 * shock)
      if (kind === 'fork') part('chain', 0.34, 1.06, 0.044)
      if (kind === 'pallet' && shock > 0.12) {
        part('boxes', 0.68, 0.95, 0.04)
        part('splinter', shock * 0.47, 0.81, 0.017)
      }
      break
    case 'carton':
      // A single bouncing carton must not play a whole collapse.
      part('boxes', 0.94, 0.83, 0, Math.random() > 0.5 ? 0.04 : 0.82, 0.22 + Math.random() * 0.12)
      part('wood', 0.39, 1.06, 0.004, 0, 0.115)
      break
    case 'restraint':
      part('snap', 0.74, 1.02)
      part('splinter', 0.65, 0.86, 0.044)
      part('boxes', 0.4, 0.85, 0.115)
      break
    case 'blade':
      part('wood', 0.74, 0.91, 0, 0, 0.35 + shock)
      part('panel', 0.49, 0.7, 0.02)
      if (energy > 62000) {
        part('splinter', 0.71, 0.7, 0.033)
        part('snap', 0.68, 0.81, 0.134)
        scatter('grit')
      }
      break
    case 'girder':
    case 'pipe':
    case 'coil':
    case 'cargo':
    case 'hub':
      steel()
      part('body', 0.6, 1.12, 0.012, 0, 0.16 + 0.76 * shock)
      if (kind === 'pipe' && force > 0.28) {
        part('beam', 0.27, 1.3, 0.042)
        part('chain', 0.42, 0.82, 0.108)
      } else if (kind === 'coil') part('panel', 0.35, 0.74, 0.054)
      if (energy > 62000 && shock > 0.22) part('rack', 0.7, 0.98, 0.099)
      break
    case 'rotorHit':
      part('snap', 0.82)
      part('panel', 0.75, 1.08, 0.014)
      part('splinter', 0.71, 1.13, 0.07)
      scatter()
      break
    case 'cable':
      part('snap', 0.99)
      part('chain', 0.68, 1, 0.04)
      part('beam', 0.42, 1.2, 0.025)
      break
    case 'chain':
    case 'rig':
    case 'unrig':
      part('bolt', 0.98, kind === 'rig' ? 0.84 : 1.04)
      part('chain', 0.78, 1, 0.03)
      break
    case 'pin':
    case 'clamp':
    case 'foot':
    case 'bolt':
      part('latch', 0.86, kind === 'foot' ? 0.7 : 1)
      part('bolt', 0.58, 1, 0.058)
      if (kind === 'clamp') part('panel', 0.5, 0.95, 0.052, 0, 0.35)
      if (kind === 'bolt') part('bolt', 0.49, 1.03, 0.124)
      break
    case 'slip':
      part('drag', 0.54, 0.86, 0, 0.2, 0.49)
      part('chain', 0.47, 1.3, 0.15)
      break
    case 'strain':
    case 'buckle':
      part('groan', 0.66, 1.31, 0, 0, kind === 'strain' ? 1.2 : 2.55)
      if (kind === 'buckle') part('snap', 0.41, 0.86, 0.09)
      break
    case 'splash':
      part('plunge', 0.88, 0.84)
      part('water', 0.84, 1.24, 0.035, 0.68, 1.67)
      part('sand', 0.38, 0.79, 0.17, 0.2, 1.09)
      break
    case 'cone':
      part('boxes', 1.38, 1.11, 0, 0, 0.21)
      part('panel', 0.7, 1.4, 0, 0, 0.092)
      break
    case 'sand':
    case 'soil':
    case 'skip':
      part(
        kind === 'sand' ? 'sand' : kind === 'skip' ? 'grit' : 'wet',
        0.42,
        0.62,
        0,
        0.36 + Math.random(),
        0.163,
      )
      if (kind === 'skip') part('panel', 0.29, 0.78, 0, 0, 0.24)
      else if (kind === 'soil') part('boxes', 0.49, 0.6, 0, 0, 0.17)
      break
    default:
      steel()
  }
}
