import { expect, it, vi } from 'vitest'
import { styleObjectForEach } from './utils'

it('notifies the consumer when a style property is set to null', () => {
  const fn = vi.fn()
  styleObjectForEach({ backgroundColor: null, color: 'red' }, fn)
  expect(fn).toBeCalledTimes(2)
  expect(fn).toHaveBeenNthCalledWith(1, 'background-color', null)
  expect(fn).toHaveBeenNthCalledWith(2, 'color', 'red')
})
