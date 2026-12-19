import { expect, it } from 'vitest'
import { basicAuth } from '.'
import { Hono } from '../../hono'

it('challenges unauthenticated clients with the default realm', async () => {
  const app = new Hono()
  app.use('/*', basicAuth({ username: 'hono-user', password: 'hono-password' }))
  app.get('/', (c) => c.text('auth'))

  const res = await app.request('/')
  expect(res.status).toBe(401)
  expect(res.headers.get('WWW-Authenticate')).toBe('Basic realm="Secure Area"')
})

it('includes the configured challenge with an object unauthorized message', async () => {
  const app = new Hono()
  app.use(
    '/*',
    basicAuth({
      username: 'hono-user',
      password: 'hono-password',
      realm: 'Members',
      invalidUserMessage: { message: 'Credentials required' },
    })
  )
  app.get('/', (c) => c.text('auth'))

  const res = await app.request('/')
  expect(res.status).toBe(401)
  expect(res.headers.get('Content-Type')).toMatch('application/json')
  expect(res.headers.get('WWW-Authenticate')).toBe('Basic realm="Members"')
  expect(await res.json()).toEqual({ message: 'Credentials required' })
})

it('accepts credentials approved by an asynchronous verifier', async () => {
  const app = new Hono()
  app.use(
    '/*',
    basicAuth({
      verifyUser: async (username, password) =>
        username === 'hono-user' && password === 'hono-password',
    })
  )
  app.get('/', (c) => c.text('auth'))

  const credential = Buffer.from('hono-user:hono-password').toString('base64')
  const res = await app.request('/', {
    headers: { Authorization: `Basic ${credential}` },
  })

  expect(res.status).toBe(200)
  expect(await res.text()).toBe('auth')
})

it('authenticates a user with an empty password', async () => {
  const app = new Hono()
  app.use('/*', basicAuth({ username: 'hono-user', password: '' }))
  app.get('/', (c) => c.text('auth'))

  const credential = Buffer.from('hono-user:').toString('base64')
  const res = await app.request('/', {
    headers: { Authorization: `Basic ${credential}` },
  })

  expect(res.status).toBe(200)
  expect(await res.text()).toBe('auth')
})

it('treats usernames as case-sensitive', async () => {
  const app = new Hono()
  app.use('/*', basicAuth({ username: 'Hono-User', password: 'hono-password' }))
  app.get('/', (c) => c.text('auth'))

  const matchingCredential = Buffer.from('Hono-User:hono-password').toString('base64')
  const matchingRes = await app.request('/', {
    headers: { Authorization: `Basic ${matchingCredential}` },
  })
  expect(matchingRes.status).toBe(200)

  const differentCaseCredential = Buffer.from('hono-user:hono-password').toString('base64')
  const differentCaseRes = await app.request('/', {
    headers: { Authorization: `Basic ${differentCaseCredential}` },
  })
  expect(differentCaseRes.status).toBe(401)
})

it('requires password whitespace to match exactly', async () => {
  const app = new Hono()
  app.use('/*', basicAuth({ username: 'hono-user', password: 'hono-password' }))
  app.get('/', (c) => c.text('auth'))

  for (const [password, status] of [
    ['hono-password', 200],
    [' hono-password', 401],
    ['hono-password ', 401],
  ] as const) {
    const credential = Buffer.from(`hono-user:${password}`).toString('base64')
    const res = await app.request('/', {
      headers: { Authorization: `Basic ${credential}` },
    })
    expect(res.status).toBe(status)
  }
})

it('checks primary credentials before an identical additional user', async () => {
  const app = new Hono()
  let additionalUsernameReads = 0
  app.use(
    '/*',
    basicAuth(
      { username: 'hono-user', password: 'hono-password' },
      {
        get username() {
          additionalUsernameReads++
          return 'hono-user'
        },
        password: 'hono-password',
      }
    )
  )
  app.get('/', (c) => c.text('auth'))
  additionalUsernameReads = 0

  const credential = Buffer.from('hono-user:hono-password').toString('base64')
  const res = await app.request('/', {
    headers: { Authorization: `Basic ${credential}` },
  })

  expect(res.status).toBe(200)
  expect(additionalUsernameReads).toBe(0)
})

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
