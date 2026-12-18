import { describe, it, expect } from 'vitest'
import { languageDetector } from '.'
import { Hono } from '../../hono'

describe('S2699 with explicit Vitest imports', () => {
  it('calls languageDetector without an assertion', () => {
    languageDetector({ supportedLanguages: ['en', 'fr'], fallbackLanguage: 'en' })
  })

  it('asserts the detected language', async () => {
    const app = new Hono()
    app.use('/*', languageDetector({ supportedLanguages: ['en', 'fr'], fallbackLanguage: 'en' }))
    app.get('/*', (c) => c.text(c.get('language')))

    const res = await app.request('/?lang=fr')
    expect(await res.text()).toBe('fr')
  })
})
