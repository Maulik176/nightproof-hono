import { JSDOM } from 'jsdom'
import { expect, it, vi } from 'vitest'
import { clearCache, script, title } from './components'

it('keeps the first document title active when attaching the ref to a later existing title', () => {
  const dom = new JSDOM('<head><title>Primary</title><title>Secondary</title></head>')
  vi.stubGlobal('document', dom.window.document)
  try {
    const secondary = document.head.querySelectorAll('title')[1]
    const portal = title({ children: 'Secondary' }) as unknown as {
      props: { children: { props: { ref: (element: HTMLTitleElement) => void } } }
    }
    portal.props.children.props.ref(secondary)
    expect(document.title).toBe('Primary')
  } finally {
    vi.unstubAllGlobals()
    dom.window.close()
  }
})

it('rejects the render-blocking promise when a script fails to load', async () => {
  const dom = new JSDOM('<head></head>')
  vi.stubGlobal('document', dom.window.document)
  clearCache()
  try {
    let pending: unknown
    try {
      script({ src: '/required.js', async: true, blocking: 'render' })
    } catch (error) {
      pending = error
    }
    expect(pending).toBeInstanceOf(Promise)
    const failure = new dom.window.Event('error')
    document.head.querySelector('script')!.dispatchEvent(failure)
    await expect(pending).rejects.toBe(failure)
  } finally {
    clearCache()
    vi.unstubAllGlobals()
    dom.window.close()
  }
})
