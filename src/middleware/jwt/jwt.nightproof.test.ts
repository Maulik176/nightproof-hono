import { expect, it, vi } from 'vitest'
import { jwt, sign } from '.'
import { Hono } from '../../hono'
import { setSignedCookie } from '../../helper/cookie'

it('authenticates a JWT from a case-sensitive cookie name', async () => {
  const token = await sign({ sub: 'user' }, 'a-secret', 'HS256')
  const app = new Hono()
  app.use('/auth/*', jwt({ secret: 'a-secret', alg: 'HS256', cookie: 'AccessToken' }))
  app.get('/auth/*', (c) => c.text('Authorized'))

  const res = await app.request('http://localhost/auth/a', {
    headers: { Cookie: `AccessToken=${token}` },
  })
  expect(res.status).toBe(200)
  expect(await res.text()).toBe('Authorized')
})

it('authenticates an unsigned object-configured JWT cookie with an uppercase name and no prefix', async () => {
  const token = await sign({ sub: 'user' }, 'a-secret', 'HS256')
  const app = new Hono()
  app.use('/auth/*', jwt({
    secret: 'a-secret',
    alg: 'HS256',
    cookie: { key: 'AccessToken' },
  }))
  app.get('/auth/*', (c) => c.json(c.get('jwtPayload')))

  const res = await app.request('http://localhost/auth/a', {
    headers: { Cookie: `AccessToken=${token}` },
  })
  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({ sub: 'user' })
})

it('authenticates an unsigned host-prefixed JWT cookie with an uppercase name', async () => {
  const token = await sign({ sub: 'user' }, 'a-secret', 'HS256')
  const app = new Hono()
  app.use('/auth/*', jwt({
    secret: 'a-secret',
    alg: 'HS256',
    cookie: { key: 'AccessToken', prefixOptions: 'host' },
  }))
  app.get('/auth/*', (c) => c.json(c.get('jwtPayload')))

  const res = await app.request('http://localhost/auth/a', {
    headers: { Cookie: `__Host-AccessToken=${token}` },
  })
  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({ sub: 'user' })
})

it('authenticates a signed JWT cookie with an uppercase name and no prefix', async () => {
  const token = await sign({ sub: 'user' }, 'a-secret', 'HS256')
  const app = new Hono()
  app.get('/cookie', async (c) => {
    await setSignedCookie(c, 'AccessToken', token, 'cookie-secret')
    return c.text('Cookie set')
  })
  app.use('/auth/*', jwt({
    secret: 'a-secret',
    alg: 'HS256',
    cookie: { key: 'AccessToken', secret: 'cookie-secret' },
  }))
  app.get('/auth/*', (c) => c.json(c.get('jwtPayload')))

  const cookieResponse = await app.request('http://localhost/cookie')
  const cookie = cookieResponse.headers.get('Set-Cookie')
  expect(cookie).not.toBeNull()
  const res = await app.request('http://localhost/auth/a', {
    headers: { Cookie: cookie!.split(';')[0] },
  })
  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({ sub: 'user' })
})

it('initializes JWT middleware when importKey exists without exportKey', async () => {
  const importKey = crypto.subtle.importKey.bind(crypto.subtle)
  vi.stubGlobal('crypto', { subtle: { importKey } })

  try {
    const app = new Hono()
    app.use('/auth/*', jwt({ secret: 'a-secret', alg: 'HS256' }))
    app.get('/auth/*', (c) => c.text('Authorized'))

    const res = await app.request('http://localhost/auth/a')
    expect(res.status).toBe(401)
    expect(await res.text()).toBe('Unauthorized')
  } finally {
    vi.unstubAllGlobals()
  }
})
