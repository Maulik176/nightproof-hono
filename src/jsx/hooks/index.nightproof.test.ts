import { JSDOM } from 'jsdom'
import { expect, it, vi } from 'vitest'
import { use, useReducer, useTransition } from '.'
import { ErrorBoundary, render } from '../dom'
import { jsx } from '../jsx-runtime'

it('shows the error boundary for a cached rejected promise', async () => {
  const dom = new JSDOM('<html><body><div id="root"></div></body></html>')
  vi.stubGlobal('document', dom.window.document)
  vi.stubGlobal('HTMLElement', dom.window.HTMLElement)
  vi.stubGlobal('SVGElement', dom.window.SVGElement)
  vi.stubGlobal('Text', dom.window.Text)
  vi.stubGlobal('requestAnimationFrame', (cb: () => void) => setTimeout(cb))

  try {
    let reject!: (reason?: unknown) => void
    const promise = new Promise<string>((_, r) => (reject = r))
    expect(() => use(promise)).toThrow(promise)
    reject(new Error('data failed'))
    await promise.catch(() => {})
    const Data = () => jsx('div', { children: use(promise) ?? 'Missing data' })
    const root = document.getElementById('root') as HTMLElement
    render(
      jsx(ErrorBoundary, {
        fallback: jsx('div', { children: 'Error' }),
        children: jsx(Data, {}),
      }),
      root
    )
    expect(root.textContent).toBe('Error')
  } finally {
    vi.unstubAllGlobals()
    dom.window.close()
  }
})

it('rethrows the original rejection on every cached promise read', async () => {
  const error = new Error('loading failed')
  const promise = Promise.reject<string>(error)
  expect(() => use(promise)).toThrow(promise)
  await promise.catch(() => {})

  for (let i = 0; i < 2; i++) {
    let thrown: unknown
    try {
      use(promise)
    } catch (e) {
      thrown = e
    }
    expect(thrown).toBe(error)
  }
})

it('accumulates reducer actions across successive counter clicks', async () => {
  const dom = new JSDOM('<html><body><div id="root"></div></body></html>')
  vi.stubGlobal('document', dom.window.document)
  vi.stubGlobal('HTMLElement', dom.window.HTMLElement)
  vi.stubGlobal('SVGElement', dom.window.SVGElement)
  vi.stubGlobal('Text', dom.window.Text)
  vi.stubGlobal('requestAnimationFrame', (cb: () => void) => setTimeout(cb))

  try {
    const App = () => {
      const [count, dispatch] = useReducer((state: number, action: number) => state + action, 0)
      return jsx('button', { onClick: () => dispatch(1), children: count })
    }
    const root = document.getElementById('root') as HTMLElement
    render(jsx(App, {}), root)
    expect(root.textContent).toBe('0')
    root.querySelector('button')!.click()
    await Promise.resolve()
    expect(root.textContent).toBe('1')
    root.querySelector('button')!.click()
    await Promise.resolve()
    expect(root.textContent).toBe('2')
  } finally {
    vi.unstubAllGlobals()
    dom.window.close()
  }
})

it('clears the pending indicator when a transition promise remains rejected after catch', async () => {
  const dom = new JSDOM('<html><body><div id="root"></div></body></html>')
  vi.stubGlobal('document', dom.window.document)
  vi.stubGlobal('HTMLElement', dom.window.HTMLElement)
  vi.stubGlobal('SVGElement', dom.window.SVGElement)
  vi.stubGlobal('Text', dom.window.Text)
  vi.stubGlobal('requestAnimationFrame', (cb: () => void) => setTimeout(cb))

  try {
    let reject!: (reason?: unknown) => void
    const promise = new Promise<void>((_, r) => (reject = r))
    // A Promise subclass can return a rejected promise from catch as well.
    promise.catch = (() => promise) as typeof promise.catch
    const App = () => {
      const [pending, start] = useTransition()
      return jsx('button', {
        onClick: () => start(() => promise),
        children: pending ? 'Pending...' : 'Ready',
      })
    }
    const root = document.getElementById('root') as HTMLElement
    render(jsx(App, {}), root)
    expect(root.textContent).toBe('Ready')
    root.querySelector('button')!.click()
    await Promise.resolve()
    expect(root.textContent).toBe('Pending...')
    reject(new Error('transition failed'))
    await new Promise((r) => setTimeout(r, 20))
    expect(root.textContent).toBe('Ready')
  } finally {
    vi.unstubAllGlobals()
    dom.window.close()
  }
})
