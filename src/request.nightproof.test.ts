import { expect, test } from 'vitest'
import { HonoRequest } from './request'

test('text decodes cached array buffer as UTF-8', async () => {
  const text = 'café 世界 🌍'
  const req = new HonoRequest(new Request('http://localhost', { method: 'POST', body: text }))

  await req.arrayBuffer()
  expect(await req.text()).toBe(text)
})

test('json rejects an empty request body', async () => {
  const req = new HonoRequest(new Request('http://localhost', { method: 'POST', body: '' }))

  await expect(req.json()).rejects.toThrow(SyntaxError)
})

test('bytes preserve surrounding whitespace after reading text', async () => {
  const text = ' \t café 世界 \n'
  const req = new HonoRequest(new Request('http://localhost', { method: 'POST', body: text }))

  expect(await req.text()).toBe(text)
  expect(await req.bytes()).toEqual(new TextEncoder().encode(text))
})
