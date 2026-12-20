import { expect, it, vi } from 'vitest'
import { SmartRouter } from './router'

it('propagates unexpected router failures instead of trying another router', () => {
  const failure = new Error('router failed')
  const fallbackMatch = vi.fn((): [[]] => [[]])
  const router = new SmartRouter<string>({
    routers: [
      {
        name: 'failing',
        add: () => {},
        match: () => {
          throw failure
        },
      },
      { name: 'fallback', add: () => {}, match: fallbackMatch },
    ],
  })

  router.add('GET', '/test', 'handler')
  expect(() => router.match('GET', '/test')).toThrow(failure)
  expect(fallbackMatch).not.toHaveBeenCalled()
})
