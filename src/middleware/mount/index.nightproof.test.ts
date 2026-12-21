import { expect, it } from 'vitest'
import { mount } from '.'
import { Hono } from '../../hono'

it('passes options object handler results to the mounted application', async () => {
  const app = new Hono()
  app.all(
    '/another-app/*',
    mount((_req, ...params: unknown[]) => new Response(JSON.stringify(params)), {
      optionHandler: (c) => [c.req.header('x-message'), 'second'],
    })
  )

  const res = await app.request('/another-app/hello', {
    headers: { 'x-message': 'custom' },
  })

  expect(res.status).toBe(200)
  expect(await res.json()).toEqual(['custom', 'second'])
})
