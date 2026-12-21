import { expect, it } from 'vitest'
import { buildInitParams } from './prepared-router'

it('retains the detail parameter when a shorter wildcard expansion is indexed last', () => {
  const path = '/:base/foo{:bar}*?/more/:detail?'
  const [, routes] = buildInitParams({ paths: [path] })

  expect(routes[path][0][1]).toEqual({ base: expect.any(Number), detail: expect.any(Number) })
})
