import { formed } from './formed.js'
// A longitudinal sleeve with open bore, internal surfaces and annular end plates.
// Coordinate origin is the inboard end. Negative Z points to the head.
export function sleeve(parent, label, paint, width, height, length, wall, bevel = 0.04, z = 0) {
  const ring = (shrink, end) => {
    const x = width / 2 - shrink,
      y = height / 2 - shrink
    const b = Math.max(0.002, Math.min(x * 0.65, y * 0.65, bevel - shrink * 0.56))
    return [
      [x - b, y],
      [-x + b, y],
      [-x, y - b],
      [-x, -y + b],
      [-x + b, -y],
      [x - b, -y],
      [x, -y + b],
      [x, y - b],
    ].map(([a, b]) => [a, b, z - end])
  }
  return formed(
    parent,
    label,
    paint,
    [ring(0, 0), ring(0, length), ring(wall, length), ring(wall, 0), ring(0, 0)],
    { endsOpen: true },
  )
}
