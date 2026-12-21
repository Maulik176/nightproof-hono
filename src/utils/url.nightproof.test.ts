import { expect, test } from 'vitest'
import { getQueryParam } from './url'

test('returns an empty value for a valueless query parameter before another parameter', () => {
  expect(getQueryParam('http://example.com/?pretty&name=hey', 'pretty')).toBe('')
})
