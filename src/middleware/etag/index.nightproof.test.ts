import { expect, it } from 'vitest'
import { etag } from '.'
import { Hono } from '../../hono'

it('generates an ETag for a successful 201 response', async () => {
  const app = new Hono()
  app.use('/etag/*', etag())
  app.get('/etag/created', (c) => c.text('Hono is hot', 201))

  const res = await app.request('http://localhost/etag/created')
  expect(res.status).toBe(201)
  expect(res.headers.get('ETag')).toBe('"d104fafdb380655dab607c9bddc4d4982037afa1"')
  expect(await res.text()).toBe('Hono is hot')
})
