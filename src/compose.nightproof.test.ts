import { expect, it } from 'vitest'
import { compose } from './compose'
import { Context } from './context'
import type { Next } from './types'

it('restores each middleware route index after downstream middleware returns', async () => {
  const seen: number[] = []
  const middleware: [[Function]][] = [
    [
      [
        async (c: Context, next: Next) => {
          seen.push(c.req.routeIndex)
          await next()
          seen.push(c.req.routeIndex)
        },
      ],
    ],
    [
      [
        async (c: Context, next: Next) => {
          seen.push(c.req.routeIndex)
          await next()
          seen.push(c.req.routeIndex)
        },
      ],
    ],
    [
      [
        (c: Context) => {
          seen.push(c.req.routeIndex)
          return c.text('ok')
        },
      ],
    ],
  ]

  const context = await compose(middleware)(new Context(new Request('http://localhost/')))
  expect(seen).toEqual([0, 1, 2, 1, 0])
  expect(await context.res.text()).toBe('ok')
})
