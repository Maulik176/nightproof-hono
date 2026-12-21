import { expect, test } from 'vitest'
import { Hono } from '../hono'
import { mount } from '../middleware/mount'
import { getPath } from './url'

test('forwards a slashless path rewritten from multiple trailing slashes', async () => {
  const app = new Hono({ getPath: (req) => getPath(req).replace(/\/+$/, '') })
  app.all('/mount/*', mount((req) => new Response(new URL(req.url).pathname)))

  const res = await app.request('/mount/hello//')
  expect(res.status).toBe(200)
  expect(await res.text()).toBe('/hello')
})
