import { expect, it, vi } from 'vitest'
import { cache } from '.'
import { Hono } from '../../hono'

it('keeps QUERY responses separate for different representation metadata with long bodies', async () => {
  const entries = new Map<string, Response>()
  vi.stubGlobal('caches', {
    open: async () => ({
      match: async (key: string) => entries.get(key)?.clone(),
      put: async (key: string, response: Response) => {
        entries.set(key, response.clone())
      },
    }),
  })

  try {
    const app = new Hono()
    app.use('*', cache({ cacheName: 'query-metadata', wait: true }))
    app.on('QUERY', '/resource', (c) => c.text(c.req.header('content-language') ?? ''))

    const request = (language: string) =>
      app.request('/resource', {
        method: 'QUERY',
        headers: { 'content-language': language },
        body: 'x'.repeat(512),
      })

    expect(await (await request('en')).text()).toBe('en')
    expect(await (await request('fr')).text()).toBe('fr')
    expect(await (await request('en')).text()).toBe('en')
    expect(entries.size).toBe(2)
  } finally {
    vi.unstubAllGlobals()
  }
})

it('includes the request method in GET and QUERY cache keys with a custom key generator', async () => {
  const keys: string[] = []
  vi.stubGlobal('caches', {
    open: async () => ({
      match: async (key: string) => {
        keys.push(key)
        return undefined
      },
      put: async () => {},
    }),
  })

  try {
    const app = new Hono()
    app.use('*', cache({ cacheName: 'method-keys', keyGenerator: () => 'shared', wait: true }))
    app.get('/resource', (c) => c.text('get'))
    app.on('QUERY', '/resource', (c) => c.text('query'))

    expect(await (await app.request('/resource')).text()).toBe('get')
    expect(await (await app.request('/resource', { method: 'QUERY', body: '{}' })).text()).toBe(
      'query'
    )
    expect(keys).toHaveLength(2)
    expect(keys.map((key) => new URL(key).searchParams.get('__hono_cache_method'))).toEqual([
      'GET',
      'QUERY',
    ])
  } finally {
    vi.unstubAllGlobals()
  }
})
