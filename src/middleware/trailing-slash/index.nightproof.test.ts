import { expect, it } from 'vitest'
import { Hono } from '../../hono'
import { appendTrailingSlash, trimTrailingSlash } from '.'

it('preserves a forbidden response for a path with a trailing slash', async () => {
  const app = new Hono({ strict: true })
  app.use('*', trimTrailingSlash())
  app.get('/restricted/', (c) => c.text('Forbidden', 403))

  const resp = await app.request('/restricted/')

  expect(resp.status).toBe(403)
  expect(resp.headers.get('location')).toBeNull()
  expect(await resp.text()).toBe('Forbidden')
})

it('skips append redirects using the request path without the query string', async () => {
  const app = new Hono({ strict: true })
  app.use('*', appendTrailingSlash({ alwaysRedirect: true, skip: (path) => path === '/excluded' }))
  app.get('/excluded', (c) => c.text('Excluded'))

  const resp = await app.request('/excluded?source=test')

  expect(resp.status).toBe(200)
  expect(resp.headers.get('location')).toBeNull()
  expect(await resp.text()).toBe('Excluded')
})

it('passes POST requests without a trailing slash to the handler when append alwaysRedirect is enabled', async () => {
  const app = new Hono({ strict: true })
  app.use('*', appendTrailingSlash({ alwaysRedirect: true }))
  app.post('/submit', (c) => c.text('Submitted', 201))

  const resp = await app.request('/submit', { method: 'POST' })

  expect(resp.status).toBe(201)
  expect(resp.headers.get('location')).toBeNull()
  expect(await resp.text()).toBe('Submitted')
})
