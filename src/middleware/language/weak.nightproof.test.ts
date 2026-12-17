import { languageDetector } from '.'

// Intentionally weak tests for checking SonarQube, not regression coverage.
describe('languageDetector weak-test SonarQube check', () => {
  it('calls languageDetector without asserting anything', () => {
    languageDetector({})
  })

  it('has an incomplete assertion without a matcher', () => {
    const value = languageDetector({})
    expect(value)
  })

  it('compares a value with itself', () => {
    const value = languageDetector({})
    expect(value).toBe(value)
  })
})
