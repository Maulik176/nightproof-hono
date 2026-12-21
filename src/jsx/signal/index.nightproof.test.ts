import { expect, it, vi } from 'vitest'
import { computed, effect, signal } from '.'

it('does not subscribe an effect when it peeks at a computed', async () => {
  const source = signal(1)
  const trigger = signal(0)
  const derived = computed(() => source.value * 2)
  const observed = vi.fn()
  const dispose = effect(() => {
    observed(trigger.value, derived.peek())
  })

  expect(observed.mock.calls).toEqual([[0, 2]])
  source.value = 2
  await Promise.resolve()
  expect(observed.mock.calls).toEqual([[0, 2]])

  trigger.value = 1
  await Promise.resolve()
  expect(observed.mock.calls).toEqual([[0, 2], [1, 4]])
  dispose()
})

it('uses Object.is semantics for NaN and signed zero signal updates', async () => {
  const value = signal(NaN)
  const observed = vi.fn()
  const dispose = effect(() => {
    observed(value.value)
  })
  const subscriber = vi.fn()
  const unsubscribe = value.subscribe(subscriber)

  value.value = NaN
  await Promise.resolve()
  expect(observed).toHaveBeenCalledTimes(1)
  expect(subscriber).toHaveBeenCalledTimes(1)

  value.value = 0
  await Promise.resolve()
  value.value = -0
  await Promise.resolve()
  value.value = 0
  await Promise.resolve()

  expect(observed.mock.calls).toEqual([[NaN], [0], [-0], [0]])
  expect(subscriber.mock.calls).toEqual([[NaN], [0], [-0], [0]])
  dispose()
  unsubscribe()
})

it('does not rerun after disposing itself before reading another signal', async () => {
  const trigger = signal(0)
  const later = signal(0)
  const observed = vi.fn()
  const dispose = effect(() => {
    const value = trigger.value
    if (value === 1) {
      dispose()
      observed(later.value)
    } else {
      observed(value)
    }
  })

  trigger.value = 1
  await Promise.resolve()
  expect(observed.mock.calls).toEqual([[0], [0]])

  later.value = 1
  await Promise.resolve()
  expect(observed.mock.calls).toEqual([[0], [0]])
})

it('calls a subscriber immediately when the initial signal value is undefined', () => {
  const value = signal<number | undefined>(undefined)
  const fn = vi.fn()

  value.subscribe(fn)

  expect(fn.mock.calls).toEqual([[undefined]])
})

it('does not refresh callback-only computed values when their inputs change', async () => {
  const source = signal(0)
  const other = signal(0)
  const evaluate = vi.fn(() => other.value)
  const derived = computed(evaluate)
  const callback = vi.fn(() => derived.value)
  const unsubscribe = source.subscribe(callback)

  expect(evaluate).toHaveBeenCalledTimes(1)
  other.value = 1
  await Promise.resolve()

  expect(evaluate).toHaveBeenCalledTimes(1)
  expect(callback).toHaveBeenCalledTimes(1)
  unsubscribe()
})
