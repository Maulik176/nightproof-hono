import { expect, it, vi } from 'vitest'

it('reuses the supplied render store when resuming without AsyncLocalStorage', async () => {
  vi.resetModules()
  const { createContext, runWithRenderContext, useContext } = await import('./context')
  const theme = createContext('light')
  const store = new WeakMap()
  store.set(theme, ['light', 'dark'])

  vi.stubGlobal('process', undefined)
  try {
    expect(runWithRenderContext(() => useContext(theme), store)).toBe('dark')
  } finally {
    vi.unstubAllGlobals()
    vi.resetModules()
  }
})

it('restores the previous fallback context after a provider child throws', async () => {
  vi.resetModules()
  const { createContext, runWithRenderContext, useContext } = await import('./context')
  const { jsx } = await import('./index')
  const theme = createContext('light')
  const error = new Error('child failed')
  const Child = () => {
    expect(useContext(theme)).toBe('dark')
    throw error
  }

  vi.stubGlobal('process', undefined)
  try {
    runWithRenderContext(() => {
      expect(() => theme.Provider({ value: 'dark', children: jsx(Child, {}) })).toThrow(error)
      expect(useContext(theme)).toBe('light')
    })
  } finally {
    vi.unstubAllGlobals()
    vi.resetModules()
  }
})

it('leaves the default value current in a fallback render store after its provider returns', async () => {
  vi.resetModules()
  const { createContext, runWithRenderContext, useContext } = await import('./context')
  const theme = createContext('light')
  const store = new WeakMap()

  vi.stubGlobal('process', undefined)
  try {
    runWithRenderContext(() => {
      theme.Provider({ value: 'dark', children: 'content' })
      expect(useContext(theme)).toBe('light')
      expect(store.get(theme)?.at(-1)).toBe('light')
    }, store)
  } finally {
    vi.unstubAllGlobals()
    vi.resetModules()
  }
})
