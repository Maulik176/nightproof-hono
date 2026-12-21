import { expect, it } from 'vitest'
import { buildSearchParams } from './utils'

it('Should preserve leading and trailing spaces in scalar query values', () => {
  const searchParams = buildSearchParams({ value: '  hello world  ' })
  expect(searchParams.get('value')).toBe('  hello world  ')
  expect(searchParams.toString()).toBe('value=++hello+world++')
})
