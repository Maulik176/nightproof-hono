import { expect, it } from 'vitest'
import { Hono } from '../../hono'
import { defineHandler } from './define-handler'

it('Should pass transformed cookie validation output to the handler and request', async () => {
  const app = new Hono().get(
    '/',
    defineHandler({
      cookie: (value) => ({ session: value.session.toUpperCase() }),
    })((c, { cookie }) => ({ input: cookie, valid: c.req.valid('cookie') }))
  )

  const res = await app.request('/', { headers: { Cookie: 'session=abc' } })
  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({
    input: { session: 'ABC' },
    valid: { session: 'ABC' },
  })
})

it('Should dot-join nested Standard Schema validation paths', async () => {
  const app = new Hono().get(
    '/',
    defineHandler({
      query: {
        '~standard': {
          validate: () => ({
            issues: [{ message: 'invalid email', path: ['users', { key: 0 }, 'email'] }],
          }),
        },
      },
    })(() => ({ ok: true }))
  )

  const res = await app.request('/')
  expect(res.status).toBe(400)
  expect(await res.json()).toEqual({
    error: 'Validation failed',
    issues: [{ slot: 'query', issues: [{ message: 'invalid email', path: 'users.0.email' }] }],
  })
})
