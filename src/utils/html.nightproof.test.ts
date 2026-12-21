import { expect, test } from 'vitest'
import { escapeToBuffer, HtmlEscapedCallbackPhase, raw, resolveCallbackSync, stringBufferToString } from './html'
import type { StringBuffer } from './html'

test('escapes an apostrophe when it is the only special character', () => {
  const buffer: StringBuffer = ['']
  escapeToBuffer("O'Reilly", buffer)
  expect(buffer[0]).toBe('O&#39;Reilly')
})

test('uses the stringify phase when resolving synchronous callbacks', () => {
  const value = raw('Hello', [({ phase, buffer }) => {
    if (phase === HtmlEscapedCallbackPhase.Stringify && buffer) {
      buffer[0] += ' world'
    }
    return undefined
  }])

  expect(resolveCallbackSync(value)).toBe('Hello world')
})

test('preserves fractional numbers in asynchronous interpolations', async () => {
  const buffer = ['</p>', Promise.resolve(1.75), '<p>'] as unknown as StringBuffer
  const result = await stringBufferToString(buffer, undefined)
  expect(result.toString()).toBe('<p>1.75</p>')
})
