import { expect, it, vi } from 'vitest'
import { checkUserAgentEquals, env, getRuntimeKey } from '.'
import { Hono } from '../../hono'

it('reads a property directly from explicitly selected workerd bindings', async () => {
  const app = new Hono<{ Bindings: { TOKEN: string } }>()
  app.get('/token', (c) => c.json({ token: env(c, 'workerd').TOKEN }))

  const res = await app.request('/token', {}, { TOKEN: 'binding value' })
  expect(await res.json()).toEqual({ token: 'binding value' })
})

it('uses explicitly selected workerd bindings instead of the detected runtime', async () => {
  const app = new Hono<{ Bindings: { MY_VAR: string } }>()
  app.get('/var', (c) => c.json(env(c, 'workerd')))

  const res = await app.request('/var', {}, { MY_VAR: 'workerd binding' })
  expect(await res.json()).toEqual({ MY_VAR: 'workerd binding' })
})

it('returns Cloudflare bindings when the workerd runtime is detected', async () => {
  vi.stubGlobal('navigator', { userAgent: 'Cloudflare-Workers' })
  try {
    const binding = { marker: 'worker resource' }
    const app = new Hono<{ Bindings: { RESOURCE: typeof binding } }>()
    app.get('/var', (c) => c.json({ sameBinding: env(c).RESOURCE === binding }))

    const res = await app.request('/var', {}, { RESOURCE: binding })
    expect(await res.json()).toEqual({ sameBinding: true })
  } finally {
    vi.unstubAllGlobals()
  }
})

it('matches versioned runtime user agents by their platform prefix', () => {
  vi.stubGlobal('navigator', { userAgent: 'Node.js/22' })
  try {
    expect(checkUserAgentEquals('Node.js')).toBe(true)
    expect(checkUserAgentEquals('Deno')).toBe(false)
  } finally {
    vi.unstubAllGlobals()
  }
})

it('does not detect unrelated Cloudflare user agents as Workers', () => {
  vi.stubGlobal('navigator', { userAgent: 'Cloudflare-Other/1.0' })
  vi.stubGlobal('EdgeRuntime', undefined)
  vi.stubGlobal('fastly', undefined)
  vi.stubGlobal('process', undefined)
  try {
    expect(getRuntimeKey()).toBe('other')
    vi.stubGlobal('navigator', { userAgent: 'Cloudflare-Workers/1.0' })
    expect(getRuntimeKey()).toBe('workerd')
  } finally {
    vi.unstubAllGlobals()
  }
})

it('detects older Node without a supported navigator user agent', () => {
  vi.stubGlobal('navigator', undefined)
  vi.stubGlobal('EdgeRuntime', undefined)
  vi.stubGlobal('fastly', undefined)
  vi.stubGlobal('process', { release: { name: 'node' } })
  try {
    expect(getRuntimeKey()).toBe('node')
  } finally {
    vi.unstubAllGlobals()
  }
})

it('detects a string Edge Runtime marker before the Node fallback', () => {
  vi.stubGlobal('navigator', { userAgent: 'Unknown' })
  vi.stubGlobal('EdgeRuntime', 'edge-runtime')
  try {
    expect(getRuntimeKey()).toBe('edge-light')
  } finally {
    vi.unstubAllGlobals()
  }
})

it('detects Fastly only when its global marker is present', () => {
  vi.stubGlobal('navigator', { userAgent: 'Unknown' })
  vi.stubGlobal('EdgeRuntime', undefined)
  vi.stubGlobal('fastly', {})
  try {
    expect(getRuntimeKey()).toBe('fastly')
    vi.stubGlobal('fastly', undefined)
    expect(getRuntimeKey()).toBe('node')
  } finally {
    vi.unstubAllGlobals()
  }
})

it('exposes Node process environment variables instead of request bindings', async () => {
  const key = 'HONO_NIGHTPROOF_NODE_ENV_TEST'
  const previous = process.env[key]
  process.env[key] = 'node process value'
  try {
    const app = new Hono<{ Bindings: Record<string, string> }>()
    app.get('/var', (c) => c.json({ value: env(c, 'node')[key] }))

    const res = await app.request('/var', {}, { [key]: 'request binding' })
    expect(await res.json()).toEqual({ value: 'node process value' })
  } finally {
    if (previous === undefined) {
      delete process.env[key]
    } else {
      process.env[key] = previous
    }
  }
})

it('uses process environment rather than request bindings for Ant', async () => {
  const app = new Hono<{ Bindings: { MY_VAR: string } }>()
  app.get('/var', (c) => c.json({ sameEnv: env(c, 'ant') === process.env }))

  const res = await app.request('/var', {}, { MY_VAR: 'ant binding' })
  expect(await res.json()).toEqual({ sameEnv: true })
})

it('exposes process environment variables for Edge Runtime instead of request bindings', async () => {
  const key = 'HONO_NIGHTPROOF_EDGE_ENV_TEST'
  const previous = process.env[key]
  process.env[key] = 'edge process value'
  try {
    const app = new Hono<{ Bindings: Record<string, string> }>()
    app.get('/var', (c) => c.json({ value: env(c, 'edge-light')[key] }))

    const res = await app.request('/var', {}, { [key]: 'request binding' })
    expect(await res.json()).toEqual({ value: 'edge process value' })
  } finally {
    if (previous === undefined) {
      delete process.env[key]
    } else {
      process.env[key] = previous
    }
  }
})

it('exposes configured Deno environment variables instead of request bindings', async () => {
  vi.stubGlobal('Deno', { env: { toObject: () => ({ MY_VAR: 'deno value' }) } })
  try {
    const app = new Hono<{ Bindings: { MY_VAR: string } }>()
    app.get('/var', (c) => c.json(env(c, 'deno')))

    const res = await app.request('/var', {}, { MY_VAR: 'request binding' })
    expect(await res.json()).toEqual({ MY_VAR: 'deno value' })
  } finally {
    vi.unstubAllGlobals()
  }
})

it('returns an empty environment for Fastly despite request bindings', async () => {
  const app = new Hono<{ Bindings: { MY_VAR: string } }>()
  app.get('/var', (c) => c.json(env(c, 'fastly')))

  const res = await app.request('/var', {}, { MY_VAR: 'fastly binding' })
  expect(await res.json()).toEqual({})
})

it('returns an empty environment for other runtimes despite process variables and bindings', async () => {
  const key = 'HONO_NIGHTPROOF_OTHER_ENV_TEST'
  const previous = process.env[key]
  process.env[key] = 'process value'
  try {
    const app = new Hono<{ Bindings: Record<string, string> }>()
    app.get('/var', (c) => c.json(env(c, 'other')))

    const res = await app.request('/var', {}, { [key]: 'request binding' })
    expect(await res.json()).toEqual({})
  } finally {
    if (previous === undefined) {
      delete process.env[key]
    } else {
      process.env[key] = previous
    }
  }
})

it('uses process environment rather than request bindings for Bun', async () => {
  const app = new Hono<{ Bindings: { MY_VAR: string } }>()
  app.get('/var', (c) => c.json({ sameEnv: env(c, 'bun') === process.env }))

  const res = await app.request('/var', {}, { MY_VAR: 'bun binding' })
  expect(await res.json()).toEqual({ sameEnv: true })
})
