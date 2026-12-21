import { expect, it } from 'vitest'
import { JSDOM } from 'jsdom'
import { jsx, memo, renderUntrustedObject } from './base'
import { render, useState } from './dom'

it('serializes zero and empty string style values alongside other declarations', () => {
  const element = jsx('div', { style: { opacity: 0, color: '', zIndex: 0 } })

  expect(element.toString()).toBe('<div style="opacity:0;color:;z-index:0"></div>')
})

it('updates memoized content when an optional prop is added and removed', async () => {
  const dom = new JSDOM('<div id="root"></div>')
  const previous = {
    document: globalThis.document,
    HTMLElement: globalThis.HTMLElement,
    SVGElement: globalThis.SVGElement,
    Text: globalThis.Text,
    DOMException: globalThis.DOMException,
  }
  Object.assign(globalThis, {
    document: dom.window.document,
    HTMLElement: dom.window.HTMLElement,
    SVGElement: dom.window.SVGElement,
    Text: dom.window.Text,
    DOMException: dom.window.DOMException,
  })
  try {
    const root = document.getElementById('root') as HTMLElement
    const Component = memo(({ label }: { label?: string }) => jsx('span', { children: label ?? 'missing' }))
    const App = () => {
      const [present, setPresent] = useState(false)
      return jsx('div', {
        children: [
          jsx(Component, present ? { label: 'present' } : {}),
          jsx('button', { onClick: () => setPresent(!present), children: 'toggle' }),
        ],
      })
    }
    render(jsx(App, {}), root)
    expect(root.innerHTML).toBe('<div><span>missing</span><button>toggle</button></div>')
    root.querySelector('button')?.click()
    await Promise.resolve()
    expect(root.innerHTML).toBe('<div><span>present</span><button>toggle</button></div>')
    root.querySelector('button')?.click()
    await Promise.resolve()
    expect(root.innerHTML).toBe('<div><span>missing</span><button>toggle</button></div>')
  } finally {
    Object.assign(globalThis, previous)
    dom.window.close()
  }
})

it('preserves surrounding whitespace when rendering untrusted object values', async () => {
  const object = { toString: () => '  <b>value</b>  ' }
  const asyncObject = { toString: async () => '  <b>value</b>  ' }

  for (const value of [object, asyncObject]) {
    expect(String(await renderUntrustedObject(value))).toBe('  &lt;b&gt;value&lt;/b&gt;  ')
  }
})
