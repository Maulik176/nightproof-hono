import { expect, it } from 'vitest'
import { HtmlEscapedCallbackPhase, resolveCallback } from '../../utils/html'
import { jsx, jsxs } from '../jsx-runtime'

it('keeps an SVG title inside its SVG rather than the document head', async () => {
  const Label = async () => jsx('title', { children: 'Chart title' })
  const template = jsxs('html', {
    children: [
      jsx('head', {}),
      jsxs('body', {
        children: [
          jsxs('svg', {
            children: [
              jsx(Label, {}),
              jsx('circle', { cx: 5, cy: 5, r: 4 }),
            ],
          }),
        ],
      }),
    ],
  })

  const rendered = await template.toString()
  expect(String(await resolveCallback(rendered, HtmlEscapedCallbackPhase.Stringify, false, {}))).toBe(
    '<html><head></head><body><svg><title>Chart title</title><circle cx="5" cy="5" r="4"></circle></svg></body></html>'
  )
})
