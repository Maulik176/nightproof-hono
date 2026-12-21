import { expect, it } from 'vitest'
import { PatternRouter } from './index'

it('matches the shorter optional POST route only for POST', () => {
  const router = new PatternRouter<string>()
  router.add('POST', '/posts/:id?', 'handler')

  const [post] = router.match('POST', '/posts')
  const [get] = router.match('GET', '/posts')
  const [postWithId] = router.match('POST', '/posts/123')

  expect(post).toHaveLength(1)
  expect(post[0][0]).toBe('handler')
  expect(get).toHaveLength(0)
  expect(postWithId).toHaveLength(1)
  expect(postWithId[0][0]).toBe('handler')
})

it('matches literal route paths with case sensitivity', () => {
  const router = new PatternRouter<string>()
  router.add('GET', '/Users', 'handler')

  const [matching] = router.match('GET', '/Users')
  const [differentCase] = router.match('GET', '/users')

  expect(matching).toHaveLength(1)
  expect(matching[0][0]).toBe('handler')
  expect(differentCase).toHaveLength(0)
})
