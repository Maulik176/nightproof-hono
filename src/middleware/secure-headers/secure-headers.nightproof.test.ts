import { expect, it } from 'vitest'
import { secureHeaders } from '.'
import { Hono } from '../../hono'

it('does not set a cross-origin embedder policy by default', async () => {
  const app = new Hono()
  app.use('*', secureHeaders())
  app.get('/test', (ctx) => ctx.text('test'))

  const res = await app.request('/test')
  expect(res.status).toBe(200)
  expect(res.headers.get('Cross-Origin-Embedder-Policy')).toBeNull()
})
