import { expect, it } from 'vitest'
import { getSignedCookie, setSignedCookie } from '.'
import { Hono } from '../../hono'

it('returns an empty object when reading all signed cookies without a Cookie header', async () => {
  const app = new Hono()
  app.get('/', async (c) => {
    const cookies = await getSignedCookie(c, 'secret lucky charm')
    return c.json(cookies)
  })

  const res = await app.request('/')
  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({})
})

it('retains multiple signed cookies in one response', async () => {
  const app = new Hono()
  app.get('/', async (c) => {
    await setSignedCookie(c, 'first', 'one', 'secret lucky charm')
    await setSignedCookie(c, 'second', 'two', 'secret lucky charm')
    return c.text('cookies')
  })

  const res = await app.request('/')
  const header = res.headers.get('Set-Cookie')
  expect(header).toContain('first=')
  expect(header).toContain('second=')
})
