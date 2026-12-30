import { kit, ink, steel, black, light, chrome, gold, sides } from './kit.js'
import { label, beam, tube, torus } from './formed.js'
// A compressor module on a four-point lifting skid. Geometry sits inside
// the contact volume used by liftingContact; the bridle apex is the hook.
export function moduleLoad(p, air) {
  const k = kit(),
    { box, cyl } = k
  const c = air ? 0xe8af34 : 0x20756e
  for (const a of sides) {
    box(p, ink, 0, 0.083, 0.682 * a, 2.295, 0.158, 0.176)
    box(p, c, 0, 0.176, 0.684 * a, 2.298, 0.061, 0.166)
    box(p, steel, 1.023 * a, 0.126, 0, 0.158, 0.153, 1.458)
    box(p, chrome, 0.427 * a, 0.183, 0, 0.14, 0.096, 1.39)
    box(p, black, 0.674 * a, 0.324, 0, 0.131, 0.349, 0.685)
    for (const j of sides) {
      const x = 1.045 * a,
        z = 0.646 * j
      cyl(p, gold, x, 0.227, z, 0.076, 0.152, 'z')
      beam(k, p, black, [x, 0.23, z], [0, 1.9, 0], 0.028)
      beam(k, p, 0xe79330, [x, 0.23, z], [x * 0.71, 0.708, z * 0.71], 0.049)
      beam(k, p, 0xe79330, [x * 0.167, 1.63, z * 0.167], [0, 1.9, 0], 0.044)
    }
  }
  box(p, steel, 0, 0.225, 0, 1.776, 0.072, 1.265)
  cyl(p, c, -0.248, 0.605, 0, 0.332, 1.108, 'x')
  for (let j = 0; j < 15; j++) cyl(p, c, -0.715 + j * 0.057, 0.605, 0, 0.352, 0.028, 'x')
  for (const x of [-0.786, 0.225]) cyl(p, ink, x, 0.605, 0, 0.35, 0.05, 'x')
  cyl(p, steel, 0.458, 0.605, 0, 0.286, 0.43, 'x')
  cyl(p, light, 0.677, 0.605, 0, 0.314, 0.114, 'x')
  for (const a of sides) {
    cyl(p, chrome, a * 0.811, 0.605, 0, 0.174, 0.135, 'x')
    cyl(p, ink, a * 0.892, 0.605, 0, 0.114, 0.041, 'x')
    for (let j = 0; j < 10; j++)
      cyl(
        p,
        black,
        a * 0.87,
        0.605 + 0.143 * Math.cos(j * 0.628),
        0.143 * Math.sin(j * 0.628),
        0.021,
        0.035,
        'x',
      )
    tube(
      k,
      p,
      chrome,
      0.062,
      [-0.62, 0.54, a * 0.24],
      [-0.62, 0.829, a * 0.276],
      [0.49, 0.829, a * 0.276],
      [0.49, 0.54, a * 0.23],
    )
    box(p, ink, 0, 0.325, a * 0.61, 1.234, 0.205, 0.083)
    label(
      p,
      air ? 'ALPINE   /   09' : 'PORT   /   75',
      '#f8e6cd',
      0,
      0.33,
      0.659 * a,
      1.11,
      0.171,
      a < 0 ? Math.PI : 0,
    )
  }
  k.finish()
}
