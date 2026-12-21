import { expect, it } from 'vitest'
import { RegExpRouter } from './router'

it('keeps wildcard handlers off routes with a different initial character', () => {
  const router = new RegExpRouter<string>()
  router.add('GET', 'a/*', 'wildcard')
  router.add('GET', 'b/item', 'other')

  expect(router.match('GET', 'a/item')[0].map(([handler]) => handler)).toEqual(['wildcard'])
  expect(router.match('GET', 'b/item')[0].map(([handler]) => handler)).toEqual(['other'])
})
