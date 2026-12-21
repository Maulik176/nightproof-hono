import { expect, it } from 'vitest'
import { html, raw } from '.'

it('renders deeply nested arrays as individual HTML children', () => {
  const values = ['start', [[['<unsafe>', raw('<b>safe</b>'), null, 'end']]]]

  expect(html`<p>${values}</p>`.toString()).toBe(
    '<p>start&lt;unsafe&gt;<b>safe</b>end</p>'
  )
})

it('preserves fractional numbers when interpolating HTML children', () => {
  expect(html`<p>${1.75} ${-2.5}</p>`.toString()).toBe('<p>1.75 -2.5</p>')
})
