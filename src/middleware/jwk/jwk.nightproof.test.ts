import { HttpResponse, http } from 'msw'
import { setupServer } from 'msw/node'
import { expect, it } from 'vitest'
import { jwk } from '.'
import { Hono } from '../../hono'
import { Jwt } from '../../utils/jwt'
import * as test_keys from './keys.test.json'

it('authorizes with keys fetched from an asynchronously resolved JWKS URI', async () => {
  const server = setupServer(
    http.get('http://localhost/.well-known/jwks.json', () =>
      HttpResponse.json({ keys: test_keys.public_keys })
    )
  )
  server.listen()
  try {
    const app = new Hono()
    app.use(
      '/auth/*',
      jwk({
        jwks_uri: async (c) => `${new URL(c.req.url).origin}/.well-known/jwks.json`,
        alg: ['RS256'],
      })
    )
    app.get('/auth/*', (c) => c.json(c.get('jwtPayload')))

    const credential = await Jwt.sign({ message: 'hello world' }, test_keys.private_keys[0])
    const res = await app.request('http://localhost/auth/test', {
      headers: { Authorization: `Bearer ${credential}` },
    })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ message: 'hello world' })
  } finally {
    server.close()
  }
})
