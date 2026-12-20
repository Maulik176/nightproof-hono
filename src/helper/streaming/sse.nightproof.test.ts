import { expect, it } from 'vitest'
import { streamSSE } from '.'
import { Context } from '../../context'

it('preserves leading and trailing whitespace on each SSE data line', async () => {
  const c = new Context(new Request('http://localhost/'))
  const res = streamSSE(c, async (stream) => {
    await stream.writeSSE({ data: '  first  \n\tsecond\t\n   ' })
  })

  expect(await res.text()).toBe('data:   first  \ndata: \tsecond\t\ndata:    \n\n')
})
