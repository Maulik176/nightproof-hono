import { JSDOM } from 'jsdom'
import { expect, it, vi } from 'vitest'
import { createCssContext } from './css'

it('applies interpolated color and width to an element', () => {
  const dom = new JSDOM('<html><head><style id="interpolated-values"></style></head><body><p>Text</p></body></html>')
  const previousDocument = global.document
  global.document = dom.window.document

  try {
    const { css } = createCssContext({ id: 'interpolated-values' })
    const color = 'red'
    const width = 42
    const target = document.querySelector('p') as HTMLElement
    target.className = String(css`color: ${color}; width: ${width}px;`)
    const style = dom.window.getComputedStyle(target)
    expect(style.color).toBe('rgb(255, 0, 0)')
    expect(style.width).toBe('42px')
  } finally {
    global.document = previousDocument
    dom.window.close()
  }
})

it('inserts interpolated keyframe values into the animation rule', () => {
  const dom = new JSDOM('<html><head><style id="animated-values"></style></head><body><p>Text</p></body></html>')
  const previousDocument = global.document
  global.document = dom.window.document

  try {
    const { css, keyframes } = createCssContext({ id: 'animated-values' })
    const start = 0.2
    const end = 0.8
    const animation = keyframes`from { opacity: ${start}; } to { opacity: ${end}; }`
    const target = document.querySelector('p') as HTMLElement
    target.className = String(css`animation: ${animation} 1s;`)
    const rules = document.querySelector('style')?.sheet?.cssRules
    const keyframeRule = Array.from(rules ?? []).find((rule) => rule.cssText.startsWith('@keyframes'))
    expect(keyframeRule?.cssText).toContain('opacity: 0.2')
    expect(keyframeRule?.cssText).toContain('opacity: 0.8')
  } finally {
    global.document = previousDocument
    dom.window.close()
  }
})

it('applies styles from both classes combined with cx', () => {
  const dom = new JSDOM('<html><head><style id="combined-classes"></style></head><body><p>Text</p></body></html>')
  const previousDocument = global.document
  global.document = dom.window.document

  try {
    const { css, cx } = createCssContext({ id: 'combined-classes' })
    const color = css`color: red;`
    const width = css`width: 42px;`
    const target = document.querySelector('p') as HTMLElement
    target.className = String(cx(color, width))
    const style = dom.window.getComputedStyle(target)
    expect(style.color).toBe('rgb(255, 0, 0)')
    expect(style.width).toBe('42px')
  } finally {
    global.document = previousDocument
    dom.window.close()
  }
})

it('rejects deferred insertion when the style element is still missing', async () => {
  const dom = new JSDOM('<html><head></head><body></body></html>')
  const previousDocument = global.document
  global.document = dom.window.document
  const resolved = Promise.resolve()
  let insertion: Promise<unknown> | undefined
  const resolve = vi.spyOn(Promise, 'resolve').mockReturnValueOnce({
    then: (callback: () => void) => {
      insertion = resolved.then(callback)
      return insertion
    },
  } as Promise<void>)

  try {
    const { css } = createCssContext({ id: 'missing-deferred-style' })
    String(css`color: red;`)
    resolve.mockRestore()
    expect(insertion).toBeDefined()
    await expect(insertion).rejects.toThrow('style sheet not found')
  } finally {
    resolve.mockRestore()
    global.document = previousDocument
    dom.window.close()
  }
})

it('applies global rules after a quoted escape immediately before the closing quote', () => {
  const dom = new JSDOM('<html><head><style id="escaped-string"></style></head><body></body></html>')
  const previousDocument = global.document
  global.document = dom.window.document

  try {
    const { css } = createCssContext({ id: 'escaped-string' })
    String(css`
      :-hono-global {
        .first::before { content: "a\\b"; }
        .second { color: red; }
      }
    `)
    const rules = document.querySelector('style')?.sheet?.cssRules
    expect(rules).toHaveLength(2)
    expect(rules?.[1].cssText).toContain('color: red')
  } finally {
    global.document = previousDocument
    dom.window.close()
  }
})

it('applies a later global rule after ordinary double-quoted content', () => {
  const dom = new JSDOM('<html><head><style id="quoted-content"></style></head><body><p class="target">Text</p></body></html>')
  const previousDocument = global.document
  global.document = dom.window.document

  try {
    const { css } = createCssContext({ id: 'quoted-content' })
    String(css`
      :-hono-global {
        .first::before { content: "hello"; }
        .target { color: red; }
      }
    `)
    const target = document.querySelector('.target') as HTMLElement
    expect(dom.window.getComputedStyle(target).color).toBe('rgb(255, 0, 0)')
  } finally {
    global.document = previousDocument
    dom.window.close()
  }
})

it('retains the second context styles when the first style element is removed', () => {
  const dom = new JSDOM('<html><head><style id="first-context"></style><style id="second-context"></style></head><body><p>Text</p></body></html>')
  const previousDocument = global.document
  global.document = dom.window.document

  try {
    const first = createCssContext({ id: 'first-context' })
    const second = createCssContext({ id: 'second-context' })
    String(first.css`color: blue;`)
    const target = document.querySelector('p') as HTMLElement
    target.className = String(second.css`color: red;`)
    document.querySelector('#first-context')?.remove()
    expect(dom.window.getComputedStyle(target).color).toBe('rgb(255, 0, 0)')
  } finally {
    global.document = previousDocument
    dom.window.close()
  }
})

it('keeps global rules containing double-quoted closing braces', () => {
  const dom = new JSDOM('<html><head><style id="quoted-braces"></style></head><body></body></html>')
  const previousDocument = global.document
  global.document = dom.window.document

  try {
    const { css } = createCssContext({ id: 'quoted-braces' })
    String(css`
      :-hono-global {
        .first::before { content: "}"; }
        .second { color: red; }
      }
    `)
    const rules = document.querySelector('style')?.sheet?.cssRules
    expect(rules).toHaveLength(2)
    expect(rules?.[0].cssText).toContain('content: "}"')
    expect(rules?.[1].cssText).toContain('color: red')
  } finally {
    global.document = previousDocument
    dom.window.close()
  }
})
