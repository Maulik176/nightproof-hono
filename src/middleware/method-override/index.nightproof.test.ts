import { expect, it } from 'vitest'
import { Hono } from '../../hono'
import { methodOverride } from './index'

it('preserves filters and pagination when overriding the method by query', async () => {
  const app = new Hono()
  app.use('/posts', methodOverride({ app, query: '_method' }))
  app.delete('/posts', (c) =>
    c.json({
      method: c.req.method,
      override: c.req.query('_method') ?? null,
      filter: c.req.query('filter'),
      page: c.req.query('page'),
    })
  )

  const res = await app.request('/posts?filter=published&_method=delete&page=2', {
    method: 'POST',
  })
  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({
    method: 'DELETE',
    override: null,
    filter: 'published',
    page: '2',
  })
})
