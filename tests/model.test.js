import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import validator from 'gltf-validator'
import { lifts } from '../src/lifts.js'
import { cranes, trucks } from '../src/heavy.js'
test('Original TITAN T30 asset integrity and glTF validation', async () => {
  const bytes = readFileSync('public/lifts/titan.glb')
  assert.equal(
    createHash('sha256').update(bytes).digest('hex'),
    '9324843756b8e3e3c10362994384eb2019789513f09448b424d262e6dd8c0af8',
  )
  const report = await validator.validateBytes(bytes)
  assert.equal(report.issues.numErrors, 0)
  assert.equal(report.issues.numWarnings, 0)
})
test('Every machine has a local preview', () => {
  for (const m of [...lifts, ...cranes, ...trucks]) {
    const image = readFileSync('public/fleet/' + m.id + '.webp')
    assert.equal(image.subarray(8, 12).toString(), 'WEBP')
  }
})
