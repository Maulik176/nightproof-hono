import { expect, it, vi } from 'vitest'
import { Hono } from '../../hono'
import { setMetric, timing, wrapTime } from '.'

it('measures wrapped asynchronous work through its settlement', async () => {
  let now = 100
  const clock = vi.spyOn(performance, 'now').mockImplementation(() => now)
  try {
    const app = new Hono()
    app.use('*', timing({ total: false }))
    app.get('/', async (c) => {
      const value = await wrapTime(c, 'work', Promise.resolve().then(() => {
        now = 150
        return 'done'
      }))
      return c.text(value)
    })

    const res = await app.request('/')

    expect(await res.text()).toBe('done')
    expect(res.headers.get('server-timing')).toBe('work;dur=50.0')
  } finally {
    clock.mockRestore()
  }
})

it('does not allow cross-origin timing access by default', async () => {
  const app = new Hono()
  app.use('*', timing())
  app.get('/', (c) => c.text('/'))

  const res = await app.request('/', { headers: { Origin: 'https://example.com' } })

  expect(res.status).toBe(200)
  expect(res.headers.get('server-timing')).toContain('total;dur=')
  expect(res.headers.has('timing-allow-origin')).toBe(false)
})

it('separates multiple server timing metrics with commas', async () => {
  const app = new Hono()
  app.use('*', timing({ total: false }))
  app.get('/', (c) => {
    setMetric(c, 'db', 12.3, 'Database')
    setMetric(c, 'cache', 4.5, 'Cache')
    return c.text('/')
  })

  const res = await app.request('/')

  expect(res.status).toBe(200)
  expect(res.headers.get('server-timing')).toBe('db;dur=12.3;desc="Database",cache;dur=4.5;desc="Cache"')
})
