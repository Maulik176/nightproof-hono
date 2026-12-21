import { expect, it } from 'vitest'
import { ensureWithinOutDir } from './utils'

it('rejects a file path equal to the output directory', () => {
  expect(() => ensureWithinOutDir('/dist', '/dist')).toThrow('Path traversal detected')
})

it('rejects different UNC shares on the same server even when normalized paths coincide', () => {
  expect(() =>
    ensureWithinOutDir('//server/share/../other/out', '//server/other/out/index.html')
  ).toThrow('Path traversal detected')
})
