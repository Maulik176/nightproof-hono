import { expect, it, vi } from 'vitest'
import { ipRestriction } from '.'
import * as ipaddr from '../../utils/ipaddr'
import { Hono } from '../../hono'
import { HTTPException } from '../../http-exception'

it('passes the rejected client address to the allow-list error handler', async () => {
  const app = new Hono()
  const onError = vi.fn((remote: { addr: string; type: 'IPv4' | 'IPv6' | undefined }) =>
    new Response(remote.addr, { status: 403 })
  )
  app.use('*', ipRestriction(() => '192.0.2.42', { allowList: ['192.0.2.1'] }, onError))
  app.get('/', (c) => c.text('OK'))

  const res = await app.request('/')
  expect(res.status).toBe(403)
  expect(await res.text()).toBe('192.0.2.42')
  expect(onError).toHaveBeenCalledWith({ addr: '192.0.2.42', type: 'IPv4' }, expect.anything())
})

it('passes the denied client address to the deny-list error handler', async () => {
  const app = new Hono()
  const onError = vi.fn((remote: { addr: string; type: 'IPv4' | 'IPv6' | undefined }) =>
    new Response(remote.addr, { status: 403 })
  )
  app.use('*', ipRestriction(() => '192.0.2.42', { denyList: ['192.0.2.42'] }, onError))
  app.get('/', (c) => c.text('OK'))

  const res = await app.request('/')
  expect(res.status).toBe(403)
  expect(await res.text()).toBe('192.0.2.42')
  expect(onError).toHaveBeenCalledWith({ addr: '192.0.2.42', type: 'IPv4' }, expect.anything())
})

it('forbids requests when the connection has no client address', async () => {
  const app = new Hono()
  const handler = vi.fn((c) => c.text('OK'))
  app.use('*', ipRestriction(() => ({ remote: {} }), { denyList: ['192.0.2.1'] }))
  app.get('/', handler)

  const res = await app.request('/')
  expect(res.status).toBe(403)
  expect(await res.text()).toBe('Forbidden')
  expect(handler).not.toHaveBeenCalled()
})

it('returns the default forbidden response for a denied client', async () => {
  const app = new Hono()
  app.use('*', ipRestriction(() => '192.0.2.1', { denyList: ['192.0.2.1'] }))
  app.onError((err) => {
    expect(err).toBeInstanceOf(HTTPException)
    return (err as HTTPException).res!
  })
  app.get('/', (c) => c.text('OK'))

  const res = await app.request('/')
  expect(res.status).toBe(403)
  expect(await res.text()).toBe('Forbidden')
})

it('distinguishes reversed IPv4-mapped clients from static IPv4 rules', async () => {
  const app = new Hono<{ Bindings: { ip: string } }>()
  app.use('/allow', ipRestriction((c) => c.env.ip, { allowList: ['192.168.1.10'] }))
  app.use('/deny', ipRestriction((c) => c.env.ip, { denyList: ['192.168.1.10'] }))
  app.get('/allow', (c) => c.text('OK'))
  app.get('/deny', (c) => c.text('OK'))

  expect((await app.request('/allow', {}, { ip: '::ffff:192.168.1.10' })).status).toBe(200)
  expect((await app.request('/allow', {}, { ip: '::ffff:10.1.168.192' })).status).toBe(403)
  expect((await app.request('/deny', {}, { ip: '::ffff:192.168.1.10' })).status).toBe(403)
  expect((await app.request('/deny', {}, { ip: '::ffff:10.1.168.192' })).status).toBe(200)
})

it('does not match an extra IPv6 hextet against a static IPv4 rule', async () => {
  const app = new Hono<{ Bindings: { ip: string } }>()
  app.use('/allow', ipRestriction((c) => c.env.ip, { allowList: ['192.0.2.1'] }))
  app.use('/deny', ipRestriction((c) => c.env.ip, { denyList: ['192.0.2.1'] }))
  app.get('/allow', (c) => c.text('OK'))
  app.get('/deny', (c) => c.text('OK'))

  expect((await app.request('/allow', {}, { ip: '::ffff:0:192.0.2.1' })).status).toBe(403)
  expect((await app.request('/deny', {}, { ip: '::ffff:0:192.0.2.1' })).status).toBe(200)
  expect((await app.request('/allow', {}, { ip: '::ffff:192.0.2.1' })).status).toBe(200)
  expect((await app.request('/deny', {}, { ip: '::ffff:192.0.2.1' })).status).toBe(403)
})

it('does not match the next IPv4 address against a mapped IPv6 static rule', async () => {
  const app = new Hono<{ Bindings: { ip: string } }>()
  app.use('/allow', ipRestriction((c) => c.env.ip, { allowList: ['::ffff:192.168.1.10'] }))
  app.use('/deny', ipRestriction((c) => c.env.ip, { denyList: ['::ffff:192.168.1.10'] }))
  app.get('/allow', (c) => c.text('OK'))
  app.get('/deny', (c) => c.text('OK'))

  expect((await app.request('/allow', {}, { ip: '192.168.1.10' })).status).toBe(200)
  expect((await app.request('/allow', {}, { ip: '192.168.1.11' })).status).toBe(403)
  expect((await app.request('/deny', {}, { ip: '192.168.1.10' })).status).toBe(403)
  expect((await app.request('/deny', {}, { ip: '192.168.1.11' })).status).toBe(200)
})

it('does not match the next IPv4 address against a static IPv4 rule', async () => {
  const app = new Hono<{ Bindings: { ip: string } }>()
  app.use('/allow', ipRestriction((c) => c.env.ip, { allowList: ['192.168.1.10'] }))
  app.use('/deny', ipRestriction((c) => c.env.ip, { denyList: ['192.168.1.10'] }))
  app.get('/allow', (c) => c.text('OK'))
  app.get('/deny', (c) => c.text('OK'))

  expect((await app.request('/allow', {}, { ip: '192.168.1.10' })).status).toBe(200)
  expect((await app.request('/allow', {}, { ip: '192.168.1.11' })).status).toBe(403)
  expect((await app.request('/deny', {}, { ip: '192.168.1.10' })).status).toBe(403)
  expect((await app.request('/deny', {}, { ip: '192.168.1.11' })).status).toBe(200)
})

it('matches mapped IPv6 CIDR rules at their configured boundaries', async () => {
  const app = new Hono<{ Bindings: { ip: string } }>()
  app.use('/subnet', ipRestriction((c) => c.env.ip, { allowList: ['::ffff:192.168.1.0/120'] }))
  app.use('/all', ipRestriction((c) => c.env.ip, { allowList: ['::ffff:0.0.0.0/96'] }))
  app.get('/subnet', (c) => c.text('OK'))
  app.get('/all', (c) => c.text('OK'))

  expect((await app.request('/subnet', {}, { ip: '192.168.1.255' })).status).toBe(200)
  expect((await app.request('/subnet', {}, { ip: '192.168.0.255' })).status).toBe(403)
  expect((await app.request('/subnet', {}, { ip: '::ffff:192.168.2.0' })).status).toBe(403)
  expect((await app.request('/all', {}, { ip: '203.0.113.42' })).status).toBe(200)
})

it('blocks plain IPv4 clients with a mapped IPv6 /96 deny rule', async () => {
  const app = new Hono<{ Bindings: { ip: string } }>()
  app.use('*', ipRestriction((c) => c.env.ip, { denyList: ['::ffff:0.0.0.0/96'] }))
  app.get('/', (c) => c.text('OK'))

  expect((await app.request('/', {}, { ip: '203.0.113.42' })).status).toBe(403)
  expect((await app.request('/', {}, { ip: '2001:db8::1' })).status).toBe(200)
})

it('keeps IPv4 CIDR allow and deny rules within the specified /24', async () => {
  const app = new Hono<{ Bindings: { ip: string } }>()
  app.use('/allow', ipRestriction((c) => c.env.ip, { allowList: ['192.168.2.0/24'] }))
  app.use('/deny', ipRestriction((c) => c.env.ip, { denyList: ['192.168.2.0/24'] }))
  app.get('/allow', (c) => c.text('OK'))
  app.get('/deny', (c) => c.text('OK'))

  expect((await app.request('/allow', {}, { ip: '192.168.2.255' })).status).toBe(200)
  expect((await app.request('/allow', {}, { ip: '192.168.3.0' })).status).toBe(403)
  expect((await app.request('/deny', {}, { ip: '192.168.2.0' })).status).toBe(403)
  expect((await app.request('/deny', {}, { ip: '192.168.3.255' })).status).toBe(200)
})

it('matches all addresses within an IPv6 /64 allow and deny subnet', async () => {
  const app = new Hono<{ Bindings: { ip: string } }>()
  app.use('/allow', ipRestriction((c) => c.env.ip, { allowList: ['2001:db8:1234:5678::1/64'] }))
  app.use('/deny', ipRestriction((c) => c.env.ip, { denyList: ['2001:db8:1234:5678::1/64'] }))
  app.get('/allow', (c) => c.text('OK'))
  app.get('/deny', (c) => c.text('OK'))

  expect((await app.request('/allow', {}, { ip: '2001:db8:1234:5678::2' })).status).toBe(200)
  expect((await app.request('/deny', {}, { ip: '2001:db8:1234:5678::2' })).status).toBe(403)
  expect((await app.request('/allow', {}, { ip: '2001:db8:1234:5679::1' })).status).toBe(403)
  expect((await app.request('/deny', {}, { ip: '2001:db8:1234:5679::1' })).status).toBe(200)
})

it('does not match IPv4 clients against a native IPv6 CIDR', async () => {
  const app = new Hono<{ Bindings: { ip: string } }>()
  app.use('/allow', ipRestriction((c) => c.env.ip, { allowList: ['2001:db8::/32'] }))
  app.use('/deny', ipRestriction((c) => c.env.ip, { denyList: ['2001:db8::/32'] }))
  app.get('/allow', (c) => c.text('OK'))
  app.get('/deny', (c) => c.text('OK'))

  expect((await app.request('/allow', {}, { ip: '192.0.2.1' })).status).toBe(403)
  expect((await app.request('/deny', {}, { ip: '192.0.2.1' })).status).toBe(200)
  expect((await app.request('/allow', {}, { ip: '2001:db8::1' })).status).toBe(200)
  expect((await app.request('/deny', {}, { ip: '2001:db8::1' })).status).toBe(403)
})

it('checks later IPv6 and custom allow rules after an IPv4 CIDR', async () => {
  const app = new Hono<{ Bindings: { ip: string } }>()
  const customRule = vi.fn(({ addr }: { addr: string }) => addr === '2001:db9::1')
  app.use('/cidr', ipRestriction((c) => c.env.ip, { allowList: ['192.168.1.0/24', '2001:db8::/32'] }))
  app.use('/custom', ipRestriction((c) => c.env.ip, { allowList: ['192.168.1.0/24', customRule] }))
  app.get('/cidr', (c) => c.text('OK'))
  app.get('/custom', (c) => c.text('OK'))

  expect((await app.request('/cidr', {}, { ip: '2001:db8::1' })).status).toBe(200)
  expect((await app.request('/cidr', {}, { ip: '2001:db9::1' })).status).toBe(403)
  expect((await app.request('/custom', {}, { ip: '2001:db9::1' })).status).toBe(200)
  expect(customRule).toHaveBeenCalled()
})

it('evaluates custom allow rules in their supplied order', async () => {
  const app = new Hono()
  const calls: string[] = []
  app.use(
    '*',
    ipRestriction(() => '127.0.0.1', {
      allowList: [
        () => {
          calls.push('first')
          return false
        },
        () => {
          calls.push('second')
          return calls.includes('first')
        },
      ],
    })
  )
  app.get('/', (c) => c.text('OK'))

  expect((await app.request('/')).status).toBe(200)
  expect(calls).toEqual(['first', 'second'])
})

it('matches a normalized lowercase IPv6 static rule before converting the request', async () => {
  const app = new Hono()
  const customRule = vi.fn(() => false)
  app.use(
    '*',
    ipRestriction(() => ({ remote: { address: '2001:db8::abcd', addressType: 'IPv6' } }), {
      denyList: ['2001:db8::abcd', customRule],
    })
  )
  app.get('/', (c) => c.text('OK'))

  const convert = vi.spyOn(ipaddr, 'convertIPv6ToBinary')
  try {
    expect((await app.request('/')).status).toBe(403)
    expect(customRule).not.toHaveBeenCalled()
    expect(convert).not.toHaveBeenCalled()
  } finally {
    convert.mockRestore()
  }
})

it('matches a plain IPv4 client against a mapped static deny rule before conversion', async () => {
  const app = new Hono()
  const customRule = vi.fn(() => false)
  app.use(
    '*',
    ipRestriction(() => ({ remote: { address: '192.168.1.10', addressType: 'IPv4' } }), {
      denyList: ['::ffff:192.168.1.10', customRule],
    })
  )
  app.get('/', (c) => c.text('OK'))

  const convert = vi.spyOn(ipaddr, 'convertIPv4ToBinary')
  try {
    expect((await app.request('/')).status).toBe(403)
    expect(customRule).not.toHaveBeenCalled()
    expect(convert).not.toHaveBeenCalled()
  } finally {
    convert.mockRestore()
  }
})

it('short-circuits a static IPv4 allow match before custom predicates', async () => {
  const app = new Hono()
  const customRule = vi.fn(() => false)
  app.use('*', ipRestriction(() => '192.168.1.10', { allowList: ['192.168.1.10', customRule] }))
  app.get('/', (c) => c.text('OK'))

  const convert = vi.spyOn(ipaddr, 'convertIPv4ToBinary').mockReturnValue(0n)
  try {
    expect((await app.request('/')).status).toBe(200)
    expect(customRule).not.toHaveBeenCalled()
  } finally {
    convert.mockRestore()
  }
})

it('short-circuits a static zero IPv4 allow match before custom predicates', async () => {
  const app = new Hono()
  const customRule = vi.fn(() => false)
  app.use('*', ipRestriction(() => '0.0.0.0', { allowList: ['0.0.0.0', customRule] }))
  app.get('/', (c) => c.text('OK'))

  const convert = vi.spyOn(ipaddr, 'convertIPv4ToBinary').mockReturnValue(1n)
  try {
    expect((await app.request('/')).status).toBe(200)
    expect(customRule).not.toHaveBeenCalled()
  } finally {
    convert.mockRestore()
  }
})

it('rejects whitespace surrounding an adapter-provided address', async () => {
  const app = new Hono<{ Bindings: { ip: string } }>()
  app.use('*', ipRestriction((c) => ({ remote: { address: c.env.ip } }), {
    allowList: ['127.0.0.1'],
  }))
  app.get('/', (c) => c.text('OK'))

  expect((await app.request('/', {}, { ip: '127.0.0.1' })).status).toBe(200)
  expect((await app.request('/', {}, { ip: ' 127.0.0.1 ' })).status).toBe(403)
})

it('passes the adapter address type to custom allow rules instead of inferring it', async () => {
  const app = new Hono()
  const customRule = vi.fn(({ type }: { type: 'IPv4' | 'IPv6' | undefined }) => type === 'IPv6')
  app.use(
    '*',
    ipRestriction(() => ({ remote: { address: '192.0.2.1', addressType: 'IPv6' } }), {
      allowList: [customRule],
    })
  )
  app.get('/', (c) => c.text('OK'))

  // Isolate the address-type decision from binary parsing of the deliberately mismatched address.
  const convert = vi.spyOn(ipaddr, 'convertIPv6ToBinary').mockReturnValue(1n)
  try {
    expect((await app.request('/')).status).toBe(200)
    expect(customRule).toHaveBeenCalledWith({ addr: '192.0.2.1', type: 'IPv6' })
  } finally {
    convert.mockRestore()
  }
})

it('validates the address portion of a CIDR rule with an empty prefix', () => {
  const distinctRemoteAddr = vi.spyOn(ipaddr, 'distinctRemoteAddr')
  try {
    expect(() => ipRestriction(() => '127.0.0.1', { allowList: ['192.168.1.1/'] })).toThrow(
      'Invalid rule: 192.168.1.1/'
    )
    expect(distinctRemoteAddr).toHaveBeenCalledWith('192.168.1.1')
  } finally {
    distinctRemoteAddr.mockRestore()
  }
})
