import { JSDOM } from 'jsdom'
import { expect, it, vi } from 'vitest'
import { createElement, render, useState } from '.'

it('calls onDoubleClick when a browser dblclick event is dispatched', () => {
  const dom = new JSDOM('<html><body><div id="root"></div></body></html>')
  vi.stubGlobal('document', dom.window.document)
  vi.stubGlobal('HTMLElement', dom.window.HTMLElement)
  vi.stubGlobal('SVGElement', dom.window.SVGElement)
  vi.stubGlobal('Text', dom.window.Text)

  try {
    const root = document.getElementById('root') as HTMLElement
    const onDoubleClick = vi.fn()
    render(createElement('button', { onDoubleClick }), root)
    const button = root.querySelector('button') as HTMLButtonElement
    const event = new dom.window.MouseEvent('dblclick', { bubbles: true })

    button.dispatchEvent(event)
    expect(onDoubleClick).toHaveBeenCalledTimes(1)
    expect(onDoubleClick).toHaveBeenCalledWith(event)
  } finally {
    vi.unstubAllGlobals()
    dom.window.close()
  }
})

it('removes a camel-cased SVG presentation attribute on rerender', async () => {
  const dom = new JSDOM('<html><body><div id="root"></div></body></html>')
  vi.stubGlobal('document', dom.window.document)
  vi.stubGlobal('HTMLElement', dom.window.HTMLElement)
  vi.stubGlobal('SVGElement', dom.window.SVGElement)
  vi.stubGlobal('Text', dom.window.Text)

  try {
    const root = document.getElementById('root') as HTMLElement
    let removeStrokeWidth = () => {}
    const App = () => {
      const [showStrokeWidth, setShowStrokeWidth] = useState(true)
      removeStrokeWidth = () => setShowStrokeWidth(false)
      return createElement(
        'svg',
        null,
        createElement('path', showStrokeWidth ? { strokeWidth: 4 } : {})
      )
    }
    render(createElement(App, {}), root)
    const path = root.querySelector('path') as SVGPathElement
    expect(path.getAttribute('stroke-width')).toBe('4')

    removeStrokeWidth()
    await Promise.resolve()
    expect(path.hasAttribute('stroke-width')).toBe(false)
  } finally {
    vi.unstubAllGlobals()
    dom.window.close()
  }
})

it('calls a text input onChange for each input event while typing', () => {
  const dom = new JSDOM('<html><body><div id="root"></div></body></html>')
  vi.stubGlobal('document', dom.window.document)
  vi.stubGlobal('HTMLElement', dom.window.HTMLElement)
  vi.stubGlobal('SVGElement', dom.window.SVGElement)
  vi.stubGlobal('Text', dom.window.Text)

  try {
    const root = document.getElementById('root') as HTMLElement
    const onChange = vi.fn()
    render(createElement('input', { type: 'text', onChange }), root)
    const input = root.querySelector('input') as HTMLInputElement

    input.value = 'a'
    input.dispatchEvent(new dom.window.Event('input', { bubbles: true }))
    expect(onChange).toHaveBeenCalledTimes(1)

    input.value = 'ab'
    input.dispatchEvent(new dom.window.Event('input', { bubbles: true }))
    expect(onChange).toHaveBeenCalledTimes(2)
  } finally {
    vi.unstubAllGlobals()
    dom.window.close()
  }
})
