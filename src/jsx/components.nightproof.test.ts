import { expect, it, vi } from 'vitest'
import { jsx } from './base'
import { childrenToString, ErrorBoundary } from './components'

it('renders array fallback children without comma separators', async () => {
  const Broken = () => {
    throw new Error('broken')
  }
  const html = jsx(ErrorBoundary, { fallback: ['<safe>', jsx('strong', {}, 'retry')] }, jsx(Broken, {}))
  expect(String(await html.toString())).toBe('&lt;safe&gt;<strong>retry</strong>')
})

it('renders nothing for an error boundary without children', async () => {
  const html = jsx(ErrorBoundary, { fallback: 'fallback' })
  expect(String(await html.toString())).toBe('')
})

it('preserves sibling order when a suspended child resolves', async () => {
  let ready = false
  const pending = Promise.resolve().then(() => {
    ready = true
  })
  const Child = () => {
    if (!ready) {
      throw pending
    }
    return 'middle'
  }

  const children = await childrenToString(['first', jsx(Child, {}), 'last'])
  expect((await Promise.all(children)).join('')).toBe('firstmiddlelast')
})

it('retains the leading child across successive suspensions', async () => {
  let firstReady = false
  let secondReady = false
  const firstPending = Promise.resolve().then(() => {
    firstReady = true
  })
  const secondPending = firstPending.then(() => {
    secondReady = true
  })
  const First = () => {
    if (!firstReady) {
      throw firstPending
    }
    return 'middle'
  }
  const Second = () => {
    if (!secondReady) {
      throw secondPending
    }
    return 'last'
  }

  const children = await childrenToString(['first', jsx(First, {}), jsx(Second, {})])
  expect((await Promise.all(children)).join('')).toBe('firstmiddlelast')
})

it('renders the provided value on retry without async local storage', async () => {
  vi.resetModules()
  const { createContext, jsx, useContext } = await import('./index')
  const { childrenToString } = await import('./components')
  const Theme = createContext('light')
  let ready = false
  const pending = Promise.resolve().then(() => {
    ready = true
  })
  const Label = () => {
    if (!ready) {
      throw pending
    }
    return useContext(Theme)
  }
  const Content = async () => (await Promise.all(await childrenToString([jsx(Label, {})]))).join('')

  vi.stubGlobal('process', undefined)
  try {
    const rendered = await jsx(Theme.Provider, { value: 'dark' }, jsx(Content, {})).toString()
    expect(String(rendered)).toBe('dark')
  } finally {
    vi.unstubAllGlobals()
    vi.resetModules()
  }
})
