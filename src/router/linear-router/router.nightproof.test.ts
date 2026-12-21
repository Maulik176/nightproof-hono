import { expect, it } from 'vitest'
import { LinearRouter } from './router'

it('keeps regex parameter character classes case-sensitive', () => {
  const router = new LinearRouter<string>()
  router.add('GET', '/:code{[A-Z]+}', 'handler')

  expect(router.match('GET', '/ABC')[0]).toEqual([['handler', { code: 'ABC' }]])
  expect(router.match('GET', '/abc')[0]).toEqual([])
  expect(router.match('GET', '/AbC')[0]).toEqual([])
})
