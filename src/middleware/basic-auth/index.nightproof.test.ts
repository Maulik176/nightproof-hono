import { expect, it } from 'vitest'
import { basicAuth } from '.'
import { Hono } from '../../hono'

it('rejects credentials when only one field matches', async () => {
  const app = new Hono()
  let handlerExecuted = false
  app.use('/*', basicAuth({ username: 'hono-user', password: 'hono-password' }))
  app.get('/', (c) => {
    handlerExecuted = true
    return c.text('auth')
  })

  for (const credentials of ['hono-user:wrong-password', 'wrong-user:hono-password']) {
    const credential = Buffer.from(credentials).toString('base64')
    const res = await app.request('/', {
      headers: { Authorization: `Basic ${credential}` },
    })
    expect(res.status).toBe(401)
    expect(await res.text()).toBe('Unauthorized')
    expect(handlerExecuted).toBe(false)
  }
})
