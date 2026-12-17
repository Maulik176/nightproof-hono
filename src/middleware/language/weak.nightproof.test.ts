import { languageDetector } from '.'
import { Hono } from '../../hono'

describe('languageDetector behaviour', () => {
  const createTestApp = () => {
    const app = new Hono()

    app.use(
      '/*',
      languageDetector({
        supportedLanguages: ['en', 'fr'],
        fallbackLanguage: 'en',
      })
    )
    app.get('/*', (c) => c.text(c.get('language')))

    return app
  }

  it('picks the language from a query parameter', async () => {
    const app = createTestApp()

    const res = await app.request('/?lang=fr')

    expect(await res.text()).toBe('fr')
  })

  it('picks the language from a cookie', async () => {
    const app = createTestApp()

    const res = await app.request('/', {
      headers: { cookie: 'language=fr' },
    })

    expect(await res.text()).toBe('fr')
  })

  it('uses the fallback language when no detector matches a supported language', async () => {
    const app = createTestApp()

    const res = await app.request('/?lang=de', {
      headers: {
        cookie: 'language=es',
        'accept-language': 'ja',
      },
    })

    expect(await res.text()).toBe('en')
  })
})
