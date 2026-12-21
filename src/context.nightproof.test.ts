import { expect, it } from 'vitest'
import { Context } from './context'

it('c.var retains false, zero, and empty string values set on the context', () => {
  const c = new Context(new Request('http://localhost/'))
  c.set('falseValue', false)
  c.set('zeroValue', 0)
  c.set('emptyValue', '')

  expect(c.var).toEqual({ falseValue: false, zeroValue: 0, emptyValue: '' })
})

it('uses an explicit response init status over a previously set context status', () => {
  const c = new Context(new Request('http://localhost/'))
  c.status(404)

  const res = c.body('Hi', { status: 201 })
  expect(res.status).toBe(201)
})
