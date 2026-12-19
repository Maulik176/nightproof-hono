import { expect, it, vi } from 'vitest'
import { ipRestriction } from '.'
import * as ipaddr from '../../utils/ipaddr'
import { Hono } from '../../hono'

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
