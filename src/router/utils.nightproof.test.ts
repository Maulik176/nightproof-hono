import { expect, it } from 'vitest'
import { checkOptionalParameter } from './utils'

it('retains a hyphen-prefixed optional parameter in the expanded route', () => {
  expect(checkOptionalParameter('/assets/file-:name?')).toEqual([
    '/assets',
    '/assets/file-:name',
  ])
})

it('expands an optional parameter embedded in a segment', () => {
  expect(checkOptionalParameter('/file/:name.:ext?')).toEqual([
    '/file',
    '/file/:name.:ext',
  ])
  expect(checkOptionalParameter('/file/prefix:name?')).toEqual([
    '/file',
    '/file/prefix:name',
  ])
})
