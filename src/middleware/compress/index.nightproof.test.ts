import { expect, it } from 'vitest'
import { compress } from '.'
import { Hono } from '../../hono'

it('honors an explicit gzip rejection over an accepted wildcard', async () => {
  const app = new Hono()
  app.use('*', compress({ encoding: 'gzip' }))
  app.get('/large', (c) => c.text('a'.repeat(1024)))

  const res = await app.request('/large', {
    headers: { 'Accept-Encoding': 'gzip;q=0, *;q=1' },
  })
  expect(res.headers.get('Content-Encoding')).toBeNull()
  expect(await res.text()).toBe('a'.repeat(1024))
})

it('compresses a small known-length response when threshold is zero', async () => {
  const app = new Hono()
  app.use('*', compress({ threshold: 0 }))
  app.get('/small', (c) => {
    c.header('Content-Length', '5')
    return c.text('small')
  })

  const res = await app.request('/small', { headers: { 'Accept-Encoding': 'gzip' } })
  expect(res.headers.get('Content-Encoding')).toBe('gzip')
  expect(res.headers.get('Content-Length')).toBeNull()
  const decompressed = res.body!.pipeThrough(new DecompressionStream('gzip'))
  expect(await new Response(decompressed).text()).toBe('small')
})
