import { expect, it, vi } from 'vitest'
import { methodNotAllowed } from '.'
import { Hono } from '../../hono'

it('returns 405 for an unsupported method on a mixed-case route', async () => {
  const app = new Hono()
  app.use(methodNotAllowed({ app }))
  app.get('/MixedCase', (c) => c.text('GET'))

  const res = await app.request('/MixedCase', { method: 'POST' })

  expect(res.status).toBe(405)
  expect(res.headers.get('Allow')).toBe('GET, HEAD')
})

it('reuses the route lookup for repeated missing paths', async () => {
  const app = new Hono()
  app.use(methodNotAllowed({ app }))
  app.get('/resource', (c) => c.text('GET'))

  const first = await app.request('/missing', { method: 'POST' })
  expect(first.status).toBe(404)

  const iterateRoutes = vi.spyOn(app.routes, Symbol.iterator)
  try {
    const second = await app.request('/missing', { method: 'POST' })
    expect(second.status).toBe(404)
    expect(second.headers.has('Allow')).toBe(false)
    expect(iterateRoutes).not.toHaveBeenCalled()
  } finally {
    iterateRoutes.mockRestore()
  }
})
