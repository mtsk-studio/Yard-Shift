import * as T from 'three'
import { checkpoint } from './jobs.js'

// Coordinates, dimensions and pass criteria come from the same job as the physics.
export function courseMarkers(root, s, plane, canvas) {
  const j = s.job
  const group = new T.Group()
  group.name = 'Shift · route and station markings'
  root.add(group)
  const active = 0xffc438,
    standby = 0xb4d2dc,
    passed = 0x5ae9b6
  const gates = j.gates.map((p, i) => {
    const size = p.r * 2
    const ring = plane(
      canvas((c) => {
        c.fillStyle = '#ffffff20'
        c.strokeStyle = 'white'
        c.lineWidth = 10
        c.beginPath()
        c.arc(256, 256, 242, 0, 2 * Math.PI)
        c.fill()
        c.stroke()
        c.beginPath()
        c.setLineDash([40, 17])
        c.arc(256, 256, 223, 0, 2 * Math.PI)
        c.stroke()
        c.textAlign = 'center'
        c.fillStyle = 'white'
        c.font = '900 189px Arial'
        c.fillText(i + 1, 256, 302)
        if (p.action) {
          c.font = '900 48px Arial'
          c.fillText({ slow: '4.3 km/h', signal: 'HORN', steady: 'HOLD', stop: 'STOP' }[p.action], 256, 378)
        }
      }),
      group,
      size,
      size,
      p.x,
      p.z,
      p.y || 0.049,
    )
    ring.name = 'Gate ' + (i + 1)
    ring.rotation.z = p.yaw || 0
    if (p.y) ring.material.side = T.DoubleSide
    return ring
  })
  const extra = plane(
    canvas((c) => {
      c.strokeStyle = '#fff'
      c.fillStyle = '#ffffff30'
      c.lineWidth = 18
      c.setLineDash([54, 20])
      c.fillRect(11, 11, 490, 490)
      c.strokeRect(11, 11, 490, 490)
      c.textAlign = 'center'
      c.fillStyle = 'white'
      c.font = '900 275px Arial'
      c.fillText(j.park ? 'P' : j.cuts ? '↓' : 'A', 256, 352)
    }),
    group,
    1,
    1,
    0,
    0,
  )
  extra.material.color.setHex(active)
  const tracks = [...new Set(j.strips || [])].map((x, i) => {
    const mesh = plane(
      canvas((c) => {
        c.fillStyle = '#87684d'
        c.fillRect(0, 0, 512, 512)
        c.fillStyle = '#463826'
        for (let k = 0; k < 100; k++) c.fillRect(0, k * 5.16, 512, 2)
        c.fillStyle = '#e5d6b5'
        for (let k = 0; k < 12; k++) for (const r of [6, 492]) c.fillRect(r, k * 43, 14, 24)
      }),
      group,
      3,
      12,
      x,
      -6,
      0.016,
    )
    mesh.name = 'Work strip ' + (i + 1)
    return mesh
  })
  if (j.alignment) {
    const a = j.alignment
    plane(
      canvas((c) => {
        c.fillStyle = '#ffbd25'
        c.fillRect(0, 226, 512, 60)
        c.fillRect(0, 0, 25, 512)
        c.fillRect(487, 0, 25, 512)
      }),
      group,
      s.m.width + 0.68,
      1.86,
      a.x,
      a.z,
      0.054,
    )
  }
  if (j.park) {
    const path = new T.CatmullRomCurve3(
      [j.start, ...j.gates, j.alignment || s.goal].map((p) => new T.Vector3(p.x, 0.039, p.z)),
    )
    const count = Math.ceil(path.getLength() / 2.8)
    const marks = new T.InstancedMesh(
      new T.PlaneGeometry(0.95, 1.1),
      new T.MeshBasicMaterial({
        map: new T.CanvasTexture(
          canvas((c) => {
            c.fillStyle = '#fff5ce'
            c.beginPath()
            c.moveTo(0, 374)
            c.lineTo(256, 64)
            c.lineTo(512, 374)
            c.lineTo(512, 492)
            c.lineTo(256, 215)
            c.lineTo(0, 492)
            c.fill()
          }),
        ),
        transparent: true,
        depthWrite: false,
        opacity: 0.72,
      }),
      count,
    )
    const o = new T.Object3D()
    marks.name = 'Freight lane · painted directions'
    for (let i = 0; i < count; i++) {
      const u = i / count,
        t = path.getTangentAt(u)
      o.position.copy(path.getPointAt(u))
      o.rotation.set(-Math.PI / 2, Math.atan2(-t.x, -t.z), 0, 'YXZ')
      o.scale.setScalar(
        j.gates.some((p) => Math.hypot(p.x - o.position.x, p.z - o.position.z) < p.r + 0.42) ? 0 : 1,
      )
      o.updateMatrix()
      marks.setMatrixAt(i, o.matrix)
    }
    marks.instanceMatrix.needsUpdate = true
    marks.computeBoundingSphere()
    group.add(marks)
  }
  return () => {
    const target = checkpoint(s)
    for (let i = 0; i < gates.length; i++) {
      const ring = gates[i],
        current = target === j.gates[i]
      ring.material.color.setHex(current ? active : i < j.next ? passed : standby)
      ring.material.opacity = current ? 1 : i < j.next ? 0.27 : 0.56
      ring.visible = !s.m.pivot || current || i >= j.next
    }
    tracks.forEach((mesh) => {
      const remaining = j.strips.indexOf(mesh.position.x, j.round)
      mesh.material.opacity = remaining < 0 ? 0.3 : remaining === j.round ? 0.94 : 0.63
    })
    const p = j.delivered ? j.park : j.approach || (!s.loaded && !s.clay?.sand && j.cuts?.[j.round])
    extra.visible = !!p && !s.done
    if (extra.visible) {
      extra.position.set(p.x, j.cuts ? 1.04 : 0.052, p.z)
      extra.scale.setScalar(p.r ? p.r * 1.7 : 1.68)
    }
  }
}
