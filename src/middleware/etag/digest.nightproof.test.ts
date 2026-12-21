import { expect, it, vi } from 'vitest'
import { generateDigest } from './digest'

it('returns no digest and does not invoke the generator for a missing body', async () => {
  const generator = vi.fn(() => new ArrayBuffer(0))

  const digest = await generateDigest(null, generator)

  expect(digest).toBeNull()
  expect(generator).not.toHaveBeenCalled()
})
