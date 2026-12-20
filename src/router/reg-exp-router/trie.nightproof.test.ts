import { expect, it } from 'vitest'
import { Trie } from './trie'

it('preserves constrained patterns next to a parameter containing a marker-like suffix', () => {
  const trie = new Trie()
  trie.insert('/items/:id{[0-9]+}/:name@\\1', false)

  const [regexp] = trie.buildRegExp()
  expect(regexp.test('/items/123/hello@\\1')).toBe(true)
  expect(regexp.test('/items/abc/hello@\\1')).toBe(false)
})

it('assigns consecutive zero-based handler indexes only to dynamic paths', () => {
  const trie = new Trie()
  trie.insert('/static', true)
  trie.insert('/users/:id', false)
  trie.insert('/about', true)
  trie.insert('/posts/:slug', false)

  expect(trie.paths['/static'][0]).toBe(-1)
  expect(trie.paths['/users/:id'][0]).toBe(0)
  expect(trie.paths['/about'][0]).toBe(-1)
  expect(trie.paths['/posts/:slug'][0]).toBe(1)

  const [regexp, indexReplacementMap] = trie.buildRegExp()
  for (const [path, expectedIndex] of [
    ['/users/42', 0],
    ['/posts/hello', 1],
  ] as const) {
    const match = path.match(regexp)!
    const captureIndex = match.findIndex((value, index) => index > 0 && value === '')
    expect(indexReplacementMap[captureIndex]).toBe(expectedIndex)
  }
})
