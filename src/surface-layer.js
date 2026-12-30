import * as T from 'three'

// Instances always use world metres (+Y up). One streamed buffer, one mipmapped
// mask read per fragment. Keep the texture on the material for View.remove.
export function layer(root, name, capacity, fields, map, vertexShader, fragmentShader) {
  const geometry = new T.InstancedBufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  const stride = Object.values(fields).reduce((a, b) => a + b, 0)
  const data = new T.InstancedInterleavedBuffer(new Float32Array(stride * capacity), stride)
  data.setUsage(T.DynamicDrawUsage)
  let offset = 0
  for (const [key, size] of Object.entries(fields)) {
    geometry.setAttribute(key, new T.InterleavedBufferAttribute(data, size, offset))
    offset += size
  }
  geometry.instanceCount = 0
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  const material = new T.ShaderMaterial({
    uniforms: { mask: { value: map } },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
  })
  material.surfaceMap = map
  const mesh = new T.Mesh(geometry, material)
  mesh.name = name
  mesh.frustumCulled = mesh.visible = false
  root.add(mesh)
  return { data, mesh, material, geometry }
}

export function randomSequence(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
