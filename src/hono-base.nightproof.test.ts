import { expect, it } from 'vitest'
import { Hono } from './hono'

it('runs pathless middleware in the order supplied to app.use', async () => {
  const app = new Hono()
  const calls: string[] = []

  app.use(
    async (_c, next) => {
      calls.push('first before')
      await next()
      calls.push('first after')
    },
    async (_c, next) => {
      calls.push('second before')
      await next()
      calls.push('second after')
    }
  )
  app.get('/test', (c) => {
    calls.push('handler')
    return c.text('ok')
  })

  const res = await app.request('/test')
  expect(await res.text()).toBe('ok')
  expect(calls).toEqual(['first before', 'second before', 'handler', 'second after', 'first after'])
})
