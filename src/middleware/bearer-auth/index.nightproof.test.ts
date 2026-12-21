import { expect, it, vi } from 'vitest'
import { bearerAuth } from '.'
import { Hono } from '../../hono'

it('rejects trailing invalid token characters before verification', async () => {
  const app = new Hono()
  const verifyToken = vi.fn(() => true)
  app.use('/auth/*', bearerAuth({ verifyToken }))
  app.get('/auth/*', (c) => c.text('auth'))

  const res = await app.request('http://localhost/auth/page', {
    headers: { Authorization: 'Bearer valid-token!' },
  })

  expect(res.status).toBe(400)
  expect(verifyToken).not.toHaveBeenCalled()
})

it('preserves token casing for custom verification', async () => {
  const app = new Hono()
  const expected = 'AbC123'
  const verifyToken = vi.fn((token: string) => token === expected)
  app.use('/auth/*', bearerAuth({ verifyToken }))
  app.get('/auth/*', (c) => c.text('auth'))

  const res = await app.request('http://localhost/auth/page', {
    headers: { Authorization: `Bearer ${expected}` },
  })

  expect(verifyToken).toHaveBeenCalledWith(expected, expect.anything())
  expect(res.status).toBe(200)
  expect(await res.text()).toBe('auth')
})
