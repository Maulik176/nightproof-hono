import { expect, it, vi } from 'vitest'
import { Hono } from '../../hono'
import { toSSG } from './ssg'

it('saves responses with an unknown MIME type using the html extension', async () => {
  const app = new Hono()
  app.get('/unknown', (c) => c.body('unknown content', 200, { 'Content-Type': 'text/x-unrecognized-nightproof' }))
  const fsMock = {
    writeFile: vi.fn(() => Promise.resolve()),
    mkdir: vi.fn(() => Promise.resolve()),
  }

  const result = await toSSG(app, fsMock, { dir: './static' })

  expect(result.success).toBe(true)
  expect(result.files).toStrictEqual(['static/unknown.html'])
  expect(fsMock.writeFile).toHaveBeenCalledWith('static/unknown.html', 'unknown content')
})

it('forwards an authorization header added by a request hook to the generated page', async () => {
  const app = new Hono()
  app.get('/protected', (c) =>
    c.req.header('authorization') === 'Bearer build-token'
      ? c.text('private content')
      : c.text('unauthorized', 401)
  )
  const fsMock = {
    writeFile: vi.fn(() => Promise.resolve()),
    mkdir: vi.fn(() => Promise.resolve()),
  }

  const result = await toSSG(app, fsMock, {
    plugins: [
      {
        beforeRequestHook: (req) => {
          req.headers.set('authorization', 'Bearer build-token')
          return req
        },
      },
    ],
  })

  expect(result.success).toBe(true)
  expect(result.files).toStrictEqual(['static/protected.txt'])
  expect(fsMock.writeFile).toHaveBeenCalledWith('static/protected.txt', 'private content')
})

it('passes replacement requests between before-request plugins when generating content', async () => {
  const app = new Hono()
  app.get('/headers', (c) => c.text(`${c.req.header('x-first')}:${c.req.header('x-second')}`))
  const fsMock = {
    writeFile: vi.fn(() => Promise.resolve()),
    mkdir: vi.fn(() => Promise.resolve()),
  }

  const result = await toSSG(app, fsMock, {
    plugins: [
      {
        beforeRequestHook: (req) => {
          const replacement = new Request(req)
          replacement.headers.set('x-first', 'first')
          return replacement
        },
      },
      {
        beforeRequestHook: (req) => {
          const replacement = new Request(req)
          replacement.headers.set('x-second', req.headers.get('x-first') ?? 'missing')
          return replacement
        },
      },
    ],
  })

  expect(result.success).toBe(true)
  expect(result.files).toStrictEqual(['static/headers.txt'])
  expect(fsMock.writeFile).toHaveBeenCalledWith('static/headers.txt', 'first:first')
})
