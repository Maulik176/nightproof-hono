import { expect, it, vi } from 'vitest'
import { every, some } from '.'
import { Hono } from '../../hono'

it('reports the unsuccessful middleware error when every condition returns false', async () => {
  const app = new Hono()
  const first = vi.fn(() => false)
  const second = vi.fn(() => false)
  const handler = vi.fn((c) => c.text('handler'))

  app.use('/', some(first, second))
  app.get('/', handler)
  app.onError((error, c) => c.text(error.message, 500))

  const res = await app.request('http://localhost/')

  expect(first).toBeCalledTimes(1)
  expect(second).toBeCalledTimes(1)
  expect(handler).not.toBeCalled()
  expect(res.status).toBe(500)
  expect(await res.text()).toBe('No successful middleware found')
})

it('preserves middleware route parameters across every composed handler', async () => {
  const app = new Hono()
  const observed: unknown[] = []

  app.use(
    '/users/:userId',
    every(
      async (c, next) => {
        observed.push(c.req.param())
        await next()
      },
      async (c, next) => {
        observed.push(c.req.param())
        await next()
      }
    )
  )
  app.get('/users/:id', (c) => c.text(c.req.param('id')))

  const res = await app.request('http://localhost/users/123')

  expect(observed).toEqual([{ userId: '123' }, { userId: '123' }])
  expect(await res.text()).toBe('123')
})
