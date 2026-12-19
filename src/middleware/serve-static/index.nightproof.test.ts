import { expect, it } from 'vitest'
import { serveStatic } from '.'
import { Hono } from '../../hono'

it('rewrites each requested filename before resolving it under the root', async () => {
  const app = new Hono().use(
    '*',
    serveStatic({
      root: './public',
      rewriteRequestPath: (path) => path.replace('/assets/', '/files/'),
      getContent: async (path) => {
        if (path === 'public/files/first.txt') {
          return 'first file'
        }
        if (path === 'public/files/second.txt') {
          return 'second file'
        }
        return null
      },
    })
  )

  for (const [path, content] of [
    ['/assets/first.txt', 'first file'],
    ['/assets/second.txt', 'second file'],
  ]) {
    const res = await app.request(path)
    expect(res.status).toBe(200)
    expect(await res.text()).toBe(content)
  }
})

it('preserves the status and headers of a content provider response', async () => {
  const app = new Hono().use(
    '*',
    serveStatic({
      getContent: async () =>
        new Response('partial content', {
          status: 206,
          headers: { 'Content-Type': 'text/plain', 'X-Provider': 'static' },
        }),
    })
  )

  const res = await app.request('/file.txt')
  expect(res.status).toBe(206)
  expect(res.headers.get('Content-Type')).toBe('text/plain')
  expect(res.headers.get('X-Provider')).toBe('static')
  expect(await res.text()).toBe('partial content')
})

it('preserves an existing Vary header when serving precompressed content', async () => {
  const app = new Hono()
  app.use('*', async (c, next) => {
    c.header('Vary', 'Accept-Language')
    await next()
  })
  app.use(
    '*',
    serveStatic({
      precompressed: true,
      getContent: async (path) => {
        if (path === 'file.txt') {
          return 'original content'
        }
        if (path === 'file.txt.gz') {
          return 'compressed content'
        }
        return null
      },
    })
  )

  const res = await app.request('/file.txt', { headers: { 'Accept-Encoding': 'gzip' } })
  expect(res.status).toBe(200)
  expect(res.headers.get('Content-Encoding')).toBe('gzip')
  expect(await res.text()).toBe('compressed content')
  expect(res.headers.get('Vary')?.split(',').map((value) => value.trim().toLowerCase())).toEqual(
    expect.arrayContaining(['accept-language', 'accept-encoding'])
  )
})

it('serves the configured fixed file for different request paths', async () => {
  const app = new Hono().use(
    '*',
    serveStatic({
      root: './public',
      path: 'fixed.html',
      getContent: async (path) => {
        if (path === 'public/fixed.html') {
          return 'fixed content'
        }
        if (path === 'public/other.html') {
          return 'other content'
        }
        return null
      },
    })
  )

  for (const path of ['/other.html', '/missing.html']) {
    const res = await app.request(path)
    expect(res.status).toBe(200)
    expect(await res.text()).toBe('fixed content')
  }
})
