import { expect, it } from 'vitest'
import { Hono } from '../../hono'
import { cors } from '../../middleware/cors'

it('includes a zero max age in preflight responses', async () => {
  const app = new Hono()
  app.use('/*', cors({ maxAge: 0 }))

  const response = await app.request('/', {
    method: 'OPTIONS',
    headers: { Origin: 'https://example.com', 'Access-Control-Request-Method': 'GET' },
  })

  expect(response.status).toBe(204)
  expect(response.headers.get('Access-Control-Max-Age')).toBe('0')
})

it('does not allow an origin that ends with the configured opaque origin', async () => {
  const app = new Hono()
  app.use('/*', cors({ origin: 'null' }))
  app.get('/', (c) => c.text('ok'))

  const allowed = await app.request('/', { headers: { Origin: 'null' } })
  expect(allowed.headers.get('Access-Control-Allow-Origin')).toBe('null')

  const malicious = await app.request('/', { headers: { Origin: 'https://evilnull' } })
  expect(malicious.status).toBe(200)
  expect(malicious.headers.get('Access-Control-Allow-Origin')).toBeNull()
})
