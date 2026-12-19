import { expect, it } from 'vitest'
import { jsx } from './jsx-runtime'
import { renderToReadableStream, Suspense } from './streaming'

it('streams nested asynchronous fallback content', async () => {
  let resolveOuter!: (value: string) => void
  let resolveInner!: (value: string) => void
  const outer = new Promise<string>((resolve) => (resolveOuter = resolve))
  const inner = new Promise<string>((resolve) => (resolveInner = resolve))
  const Inner = async () => await inner
  const Outer = async () => await outer
  const fallback = jsx(Suspense, { fallback: 'inner loading', children: jsx(Inner, {}) })
  const node = jsx(Suspense, { fallback, children: jsx(Outer, {}) })
  const reader = renderToReadableStream(node).getReader()
  const decoder = new TextDecoder()
  const first = await reader.read()

  resolveInner('nested fallback resolved')
  resolveOuter('outer resolved')
  let html = decoder.decode(first.value)
  for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
    html += decoder.decode(chunk.value)
  }

  expect(html).toContain('inner loading')
  expect(html).toContain('nested fallback resolved')
  expect(html).toContain('outer resolved')
})
