import { expect, it } from 'vitest'
import { HtmlEscapedCallbackPhase } from '../../utils/html'
import type { HtmlEscapedString } from '../../utils/html'
import { createCssContext } from './index'

it('returns a style insertion script when rendering without a buffer', async () => {
  const { css } = createCssContext({ id: 'test-styles' })
  const className = (await css`color: red;`) as HtmlEscapedString
  const context = {}
  const options = { phase: HtmlEscapedCallbackPhase.Stream, context }
  const pendingStyle = (await className.callbacks?.[0](options)) as HtmlEscapedString
  const script = await pendingStyle.callbacks?.[0](options)

  expect(script).toContain("document.querySelector('#test-styles').textContent+=")
  expect(script).toContain(`.${className}{color:red}`)
})
