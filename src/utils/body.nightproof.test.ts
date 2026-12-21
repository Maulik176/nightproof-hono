import { expect, test } from 'vitest'
import { HonoRequest } from '../request'
import { parseBody } from './body'

test('parses cached form data after a Hono request has consumed its body', async () => {
  const data = new FormData()
  data.append('message', 'hello')
  data.append('message', 'again')
  const request = new HonoRequest(new Request('https://localhost/form', { method: 'POST', body: data }))

  const formData = await request.formData()
  expect(formData.getAll('message')).toEqual(['hello', 'again'])
  formData.append('message', 'later')
  expect(await parseBody(request, { all: true })).toEqual({ message: ['hello', 'again', 'later'] })
})

test('reuses parsed file objects when reading form data after parseBody', async () => {
  const data = new FormData()
  data.append('file', new File(['hello'], 'hello.txt', { type: 'text/plain' }))
  const request = new HonoRequest(new Request('https://localhost/form', { method: 'POST', body: data }))

  const parsed = await parseBody(request)
  const formData = await request.formData()
  expect(parsed.file).toBeInstanceOf(File)
  expect(formData.get('file')).toBe(parsed.file)
})
