import { expect, it } from 'vitest'
import { buildStyleString, keyframesCommon } from './common'

it('preserves fractional numbers in interpolated CSS declarations', () => {
  const style = (strings: TemplateStringsArray, ...values: number[]) =>
    buildStyleString(strings, values)[1]

  expect(style`opacity: ${0.25}; width: ${12.75}px;`).toBe('opacity:0.25;width:12.75px')
})

it('does not add an extra space to a quoted interpolated keyframe name', () => {
  const keyframes = (strings: TemplateStringsArray) => keyframesCommon(strings, [], () => 'spin')
  const spin = keyframes`to { opacity: 1; }`
  const style = (strings: TemplateStringsArray, ...values: (typeof spin)[]) =>
    buildStyleString(strings, values)[1]

  expect(style`animation-name: "${spin}";`).toBe('animation-name:" spin "')
})
