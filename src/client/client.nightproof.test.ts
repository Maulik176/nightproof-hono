import { expect, it } from 'vitest'
import { getCookie } from '../helper/cookie'
import { Hono } from '../hono'
import { validator } from '../validator'
import { hc } from './client'

it('preserves leading and trailing spaces in scalar form values', async () => {
  const app = new Hono().post(
    '/',
    validator('form', () => ({}) as { value: string }),
    async (c) => {
      const body = await c.req.parseBody()
      return c.json({ value: body['value'] })
    }
  )
  const client = hc<typeof app>('', { fetch: app.request })

  const res = await client.index.$post({ form: { value: '  hello world  ' } })

  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({ value: '  hello world  ' })
})

it('sends JSON bodies with DELETE requests', async () => {
  const app = new Hono().delete(
    '/',
    validator('json', (value: { reason: string }) => value),
    (c) => c.json(c.req.valid('json'))
  )
  const client = hc<typeof app>('', { fetch: app.request })

  const res = await client.index.$delete({ json: { reason: 'no longer needed' } })

  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({ reason: 'no longer needed' })
})

it('round trips special characters in client cookie values', async () => {
  const app = new Hono().get(
    '/',
    validator('cookie', () => ({}) as { value: string }),
    (c) => c.json({ value: getCookie(c, 'value') })
  )
  const client = hc<typeof app>('', { fetch: app.request })
  const value = 'hello world; 100% & café'

  const res = await client.index.$get({ cookie: { value } })

  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({ value })
})
