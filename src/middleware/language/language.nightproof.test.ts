import { expect, it } from 'vitest'
import { Hono } from '../../hono'
import { languageDetector } from '.'

it('detects the first path segment using the default path index', async () => {
  const app = new Hono()
  app.use('/*', languageDetector({ order: ['path'], supportedLanguages: ['en', 'fr'] }))
  app.get('/*', (c) => c.text(c.get('language')))

  const res = await app.request('/fr/products')

  expect(await res.text()).toBe('fr')
})

it('prefers an explicit query language over an existing language cookie by default', async () => {
  const app = new Hono()
  app.use('/*', languageDetector({ supportedLanguages: ['en', 'fr', 'es'] }))
  app.get('/*', (c) => c.text(c.get('language')))

  const res = await app.request('/?lang=fr', {
    headers: { cookie: 'language=es', 'accept-language': 'en' },
  })

  expect(await res.text()).toBe('fr')
  expect(res.headers.get('set-cookie')).toContain('language=fr')
})

it('detects a query language surrounded by whitespace', async () => {
  const app = new Hono()
  app.use('/*', languageDetector({ order: ['querystring'], supportedLanguages: ['en', 'fr'] }))
  app.get('/*', (c) => c.text(c.get('language')))

  const res = await app.request('/?lang=%20fr%20')

  expect(await res.text()).toBe('fr')
})

it('selects a mixed-case converted language with case-sensitive matching', async () => {
  const app = new Hono()
  app.use(
    '/*',
    languageDetector({
      order: ['querystring'],
      supportedLanguages: ['en', 'pt-BR'],
      ignoreCase: false,
      convertDetectedLanguage: (lang) => (lang === 'brazilian' ? 'pt-BR' : lang),
    })
  )
  app.get('/*', (c) => c.text(c.get('language')))

  const res = await app.request('/?lang=brazilian')

  expect(await res.text()).toBe('pt-BR')
})

it('selects the exact supported regional language from the query string', async () => {
  const app = new Hono()
  app.use(
    '/*',
    languageDetector({ order: ['querystring'], supportedLanguages: ['en', 'pt', 'pt-BR'] })
  )
  app.get('/*', (c) => c.text(c.get('language')))

  const res = await app.request('/?lang=pt-BR')

  expect(await res.text()).toBe('pt-BR')
})

it('detects a supported header language with a positive fractional quality', async () => {
  const app = new Hono()
  app.use('/*', languageDetector({ order: ['header'], supportedLanguages: ['en', 'fr'] }))
  app.get('/*', (c) => c.text(c.get('language')))

  const res = await app.request('/', { headers: { 'accept-language': 'fr;q=0.5' } })

  expect(await res.text()).toBe('fr')
})

it('saves a detected language preference for one year by default', async () => {
  const app = new Hono()
  app.use('/*', languageDetector({ supportedLanguages: ['en', 'fr'] }))
  app.get('/*', (c) => c.text(c.get('language')))

  const res = await app.request('/?lang=fr')

  expect(await res.text()).toBe('fr')
  expect(res.headers.get('set-cookie')).toMatch(/(?:^|;\s*)Max-Age=31536000(?:;|$)/i)
})
