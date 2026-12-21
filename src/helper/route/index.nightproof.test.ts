import { expect, it } from 'vitest'
import { basePath, routePath } from '.'
import { Hono } from '../../hono'

it('uses the first matched route for index zero in a later handler', async () => {
  const app = new Hono()
  app.use('*', async (_c, next) => {
    await next()
  })
  app.get('/posts/:id', (c) => c.json({ current: routePath(c), first: routePath(c, 0) }))

  const res = await app.request('/posts/123')
  expect(await res.json()).toEqual({ current: '/posts/:id', first: '/*' })
})

it('retains the cached base path for a route index when the request path changes', async () => {
  const app = new Hono()
  const subApp = new Hono()
  subApp.get('/posts', (c) => {
    const first = basePath(c, 0)
    c.req.path = '/changed/posts'
    return c.json({ first, repeated: basePath(c, 0) })
  })
  app.route('/:sub', subApp)

  const res = await app.request('/original/posts')
  expect(await res.json()).toEqual({ first: '/original', repeated: '/original' })
})
